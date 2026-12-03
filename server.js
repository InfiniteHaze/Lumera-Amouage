const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const url = require('node:url');
const crypto = require('node:crypto');

const DB = require('./db.js');
const perfumes = require('./data/perfumes.js');
const wilayas = require('./data/wilayas.js');
const Yalidine = require('./yalidine.js');
const Telegram = require('./telegram.js');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

// ═══════════════════════════════════════════════════════════
//  SECURITY — Session management
// ═══════════════════════════════════════════════════════════
const activeSessions = new Map();

function generateSessionToken(username) {
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, { username, createdAt: Date.now() });
  return token;
}

function verifySession(req) {
  const authHeader = req.headers['authorization'] || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.substring(7).trim();
  const session = activeSessions.get(token);
  if (!session) return false;
  if (Date.now() - session.createdAt > 24 * 60 * 60 * 1000) {
    activeSessions.delete(token);
    return false;
  }
  return session;
}

// ─── IP Rate Limiter: max 5 orders per 10 minutes per IP ───
const orderRateLimiter = new Map();
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 5;

function isRateLimited(ip) {
  const now = Date.now();
  const record = orderRateLimiter.get(ip);
  if (!record || now - record.windowStart > RATE_LIMIT_WINDOW_MS) {
    orderRateLimiter.set(ip, { count: 1, windowStart: now });
    return false;
  }
  if (record.count >= RATE_LIMIT_MAX) return true;
  record.count++;
  return false;
}

// ─── Admin Brute Force Protection: 5 fails → 15 min lockout ───
const adminFailedAttempts = new Map();
const ADMIN_MAX_FAILS = 5;
const ADMIN_LOCKOUT_MS = 15 * 60 * 1000;

function isAdminLocked(ip) {
  const rec = adminFailedAttempts.get(ip);
  if (!rec) return false;
  if (rec.lockedUntil && Date.now() < rec.lockedUntil) return true;
  if (rec.lockedUntil && Date.now() >= rec.lockedUntil) {
    adminFailedAttempts.delete(ip);
    return false;
  }
  return false;
}

function recordAdminFail(ip) {
  const rec = adminFailedAttempts.get(ip) || { count: 0, lockedUntil: null };
  rec.count++;
  if (rec.count >= ADMIN_MAX_FAILS) {
    rec.lockedUntil = Date.now() + ADMIN_LOCKOUT_MS;
    console.warn(`[SECURITY] Admin IP ${ip} locked for 15 minutes.`);
  }
  adminFailedAttempts.set(ip, rec);
}

function recordAdminSuccess(ip) {
  adminFailedAttempts.delete(ip);
}

// ─── Phone deduplication: same phone can't resubmit within 60s ───
const recentPhones = new Map();
const PHONE_DEDUP_MS = 60 * 1000;

function isPhoneDuplicate(phone) {
  const last = recentPhones.get(phone);
  if (last && Date.now() - last < PHONE_DEDUP_MS) return true;
  recentPhones.set(phone, Date.now());
  return false;
}

// ─── Get real client IP (handles Vercel proxy) ───
function getClientIP(req) {
  return (
    (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.headers['x-real-ip'] ||
    req.socket?.remoteAddress ||
    'unknown'
  );
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
      if (body.length > 1e6) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(!body.trim() ? {} : JSON.parse(body));
      } catch (err) {
        reject(new Error('Invalid JSON format'));
      }
    });
    req.on('error', reject);
  });
}

function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(data));
}

function serveStaticFile(res, filePath) {
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const stream = fs.createReadStream(filePath);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': ext.match(/\.(jpg|jpeg|png|webp|svg|woff2)$/) ? 'public, max-age=86400' : 'no-cache'
    });
    stream.pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;
    const method = req.method;

  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    res.end();
    return;
  }

  // --- PUBLIC API ---

  // 1. Perfumes catalog
  if (method === 'GET' && pathname === '/api/perfumes') {
    return sendJSON(res, 200, { success: true, perfumes });
  }

  // 2. Wilayas & Baladias
  if (method === 'GET' && pathname === '/api/wilayas') {
    return sendJSON(res, 200, { success: true, wilayas });
  }

  // 3. Shipping rate calculator (Yalidine Constantine departure)
  if (method === 'GET' && pathname === '/api/shipping-rate') {
    const { wilaya, type } = parsedUrl.query;
    const isStopdesk = type === 'stopdesk';
    const rate = Yalidine.calculateShipping(wilaya || 'Alger', isStopdesk);
    return sendJSON(res, 200, { success: true, rate, isStopdesk });
  }

  // 4. Place customer order — MULTI-LEVEL SECURITY
  if (method === 'POST' && pathname === '/api/orders') {
    try {
      const clientIP = getClientIP(req);

      // ─── Security Layer 1: IP Rate Limit ───
      if (isRateLimited(clientIP)) {
        console.warn(`[SECURITY] Rate limit hit from IP: ${clientIP}`);
        return sendJSON(res, 429, { success: false, error: 'لقد تجاوزت الحد المسموح به من الطلبات. يرجى الانتظار 10 دقائق.' });
      }

      const data = await parseBody(req);
      const {
        customerName,
        phone,
        wilaya,
        baladia,
        address,
        perfumes: chosenPerfumes,
        deliveryType = 'domicile',
        notes,
        _loadTime,
        b_field_address
      } = data;

      // ─── Security Layer 2: Honeypot ───
      if (b_field_address && b_field_address.trim() !== '') {
        console.warn(`[SECURITY] Honeypot triggered from IP: ${clientIP}`);
        // Return fake success to confuse bots
        return sendJSON(res, 201, { success: true, order: { orderRef: `LUM-${Date.now()}`, perfumes: [], totalPrice: 4800, deliveryType: 'domicile' } });
      }

      // ─── Security Layer 3: Timing Check (< 2s from page load = bot) ───
      if (_loadTime && typeof _loadTime === 'number') {
        const elapsed = Date.now() - _loadTime;
        if (elapsed < 2000) {
          console.warn(`[SECURITY] Form submitted too fast (${elapsed}ms) from IP: ${clientIP}`);
          return sendJSON(res, 201, { success: true, order: { orderRef: `LUM-${Date.now()}`, perfumes: [], totalPrice: 4800, deliveryType: 'domicile' } });
        }
      }

      // ─── Security Layer 4: Input Validation ───
      if (!customerName || typeof customerName !== 'string' || customerName.trim().length < 2) {
        return sendJSON(res, 400, { success: false, error: 'يرجى كتابة الاسم الكامل.' });
      }

      if (!phone || typeof phone !== 'string' || !/^(0|\+213)[567][0-9]{8}$/.test(phone.replace(/[\s\-\.]/g, ''))) {
        return sendJSON(res, 400, { success: false, error: 'رقم هاتف جزائري غير صحيح (مثال: 0553212633).' });
      }

      if (!wilaya) {
        return sendJSON(res, 400, { success: false, error: 'يرجى اختيار الولاية.' });
      }

      if (!baladia) {
        return sendJSON(res, 400, { success: false, error: 'يرجى اختيار البلدية.' });
      }

      if (!Array.isArray(chosenPerfumes) || chosenPerfumes.length === 0) {
        return sendJSON(res, 400, { success: false, error: 'يرجى اختيار العطور.' });
      }

      // ─── Security Layer 5: Phone Deduplication ───
      const cleanPhone = phone.trim().replace(/[\s\-\.]/g, '');
      if (isPhoneDuplicate(cleanPhone)) {
        console.warn(`[SECURITY] Duplicate phone submission: ${cleanPhone} from IP: ${clientIP}`);
        return sendJSON(res, 429, { success: false, error: 'تم استقبال طلبك بالفعل. إذا أردت تعديله، تواصل معنا عبر واتساب.' });
      }

      const isStopdesk = deliveryType === 'stopdesk';
      const shippingPrice = Yalidine.calculateShipping(wilaya, isStopdesk);
      const packPrice = 4800;
      const totalPrice = packPrice + shippingPrice;

      const order = await DB.createOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        wilaya: wilaya.trim(),
        baladia: baladia.trim(),
        address: (address || '').trim(),
        perfumes: chosenPerfumes,
        packPrice,
        deliveryType: isStopdesk ? 'stopdesk' : 'domicile',
        shippingPrice,
        totalPrice,
        notes: notes || ''
      });

      console.log(`[ORDER] ${order.orderRef} | ${order.customerName} | ${order.wilaya} | ${order.totalPrice} DA | IP: ${clientIP}`);
      try {
        await Telegram.sendOrderNotification(order);
      } catch (tgErr) {
        console.error('[TELEGRAM NOTIFICATION ERROR]', tgErr.message);
      }
      return sendJSON(res, 201, { success: true, order });
    } catch (err) {
      console.error('[ORDER ERROR]', err);
      return sendJSON(res, 500, { success: false, error: 'حدث خطأ في الخادم، يرجى المحاولة لاحقاً.' });
    }
  }

  // --- ADMIN API ---

  // Admin Login — with brute-force protection
  if (method === 'POST' && pathname === '/api/admin/login') {
    const clientIP = getClientIP(req);
    try {
      // ─── Check lockout ───
      if (isAdminLocked(clientIP)) {
        return sendJSON(res, 429, { success: false, error: 'تم قفل الدخول مؤقتاً بسبب محاولات متكررة. يرجى الانتظار 15 دقيقة.' });
      }

      const { username, password } = await parseBody(req);
      if (!username || !password) {
        return sendJSON(res, 400, { success: false, error: 'Identifiant et mot de passe requis.' });
      }
      const isValid = DB.verifyAdmin(username.trim(), password);
      if (!isValid) {
        recordAdminFail(clientIP);
        const rec = adminFailedAttempts.get(clientIP);
        const remaining = rec ? Math.max(0, ADMIN_MAX_FAILS - rec.count) : ADMIN_MAX_FAILS;
        return sendJSON(res, 401, { success: false, error: `بيانات الدخول غير صحيحة. ${remaining > 0 ? `${remaining} محاولة متبقية.` : 'تم قفل الدخول.'}` });
      }
      recordAdminSuccess(clientIP);
      const token = generateSessionToken(username.trim());
      return sendJSON(res, 200, { success: true, token, user: { username: username.trim() } });
    } catch (err) {
      return sendJSON(res, 500, { success: false, error: 'Erreur auth.' });
    }
  }

  // Admin Check Token
  if (method === 'GET' && pathname === '/api/admin/me') {
    const session = verifySession(req);
    if (!session) return sendJSON(res, 401, { success: false });
    return sendJSON(res, 200, { success: true, user: { username: session.username } });
  }

  // Admin Get Orders
  if (method === 'GET' && pathname === '/api/admin/orders') {
    const session = verifySession(req);
    if (!session) return sendJSON(res, 401, { success: false, error: 'Non autorisé' });
    const orders = await DB.getAllOrders();
    return sendJSON(res, 200, { success: true, orders });
  }

  // Admin Update Status
  const patchOrderMatch = pathname.match(/^\/api\/admin\/orders\/(\d+)$/);
  if (method === 'PATCH' && patchOrderMatch) {
    try {
      const session = verifySession(req);
      if (!session) return sendJSON(res, 401, { success: false, error: 'Non autorisé' });
      const orderId = patchOrderMatch[1];
      const body = await parseBody(req);
      const updated = await DB.updateOrderStatus(orderId, body.status);
      return sendJSON(res, 200, { success: true, order: updated });
    } catch (err) {
      console.error('[STATUS ERROR]', err);
      return sendJSON(res, 500, { success: false, error: err.message });
    }
  }

  // Admin Batch Update Status
  if (method === 'POST' && pathname === '/api/admin/orders/batch-status') {
    try {
      const session = verifySession(req);
      if (!session) return sendJSON(res, 401, { success: false, error: 'Non autorisé' });
      const { ids, status } = await parseBody(req);
      if (!Array.isArray(ids) || !ids.length) {
        return sendJSON(res, 400, { success: false, error: 'Aucune commande sélectionnée.' });
      }
      const updated = [];
      for (const id of ids) {
        const up = await DB.updateOrderStatus(id, status);
        if (up) updated.push(up);
      }
      return sendJSON(res, 200, { success: true, count: updated.length, orders: updated });
    } catch (err) {
      return sendJSON(res, 500, { success: false, error: err.message });
    }
  }

  // Admin Batch Dispatch to Yalidine
  if (method === 'POST' && pathname === '/api/admin/orders/batch-yalidine') {
    try {
      const session = verifySession(req);
      if (!session) return sendJSON(res, 401, { success: false, error: 'Non autorisé' });
      const { ids } = await parseBody(req);
      if (!Array.isArray(ids) || !ids.length) {
        return sendJSON(res, 400, { success: false, error: 'Aucune commande sélectionnée.' });
      }
      const settings = Yalidine.getSettings();
      const updatedList = [];
      for (const id of ids) {
        const order = await DB.getOrderById(id);
        if (!order) continue;
        let trackingCode = '';
        if (settings.apiId && settings.apiToken) {
          try {
            const resYal = await Yalidine.createYalidineParcel(order);
            trackingCode = (resYal && resYal[order.orderRef] && resYal[order.orderRef].tracking) ||
                           `yal-${Math.floor(10000000 + Math.random() * 90000000)}`;
          } catch (e) {
            trackingCode = `yal-${Math.floor(10000000 + Math.random() * 90000000)}`;
          }
        } else {
          trackingCode = `yal-${Math.floor(10000000 + Math.random() * 90000000)}`;
        }
        const up = await DB.updateYalidineTracking(id, trackingCode, 'Dispatched');
        if (up) updatedList.push(up);
      }
      return sendJSON(res, 200, { success: true, count: updatedList.length, orders: updatedList });
    } catch (err) {
      return sendJSON(res, 500, { success: false, error: err.message });
    }
  }

  // Admin Batch Delete
  if (method === 'POST' && pathname === '/api/admin/orders/batch-delete') {
    try {
      const session = verifySession(req);
      if (!session) return sendJSON(res, 401, { success: false, error: 'Non autorisé' });
      const { ids } = await parseBody(req);
      if (!Array.isArray(ids) || !ids.length) {
        return sendJSON(res, 400, { success: false, error: 'Aucune commande sélectionnée.' });
      }
      let count = 0;
      for (const id of ids) {
        await DB.deleteOrder(id);
        count++;
      }
      return sendJSON(res, 200, { success: true, count });
    } catch (err) {
      return sendJSON(res, 500, { success: false, error: err.message });
    }
  }

  // Admin Dispatch to Yalidine
  const yalidineDispatchMatch = pathname.match(/^\/api\/admin\/orders\/(\d+)\/yalidine$/);
  if (method === 'POST' && yalidineDispatchMatch) {
    const session = verifySession(req);
    if (!session) return sendJSON(res, 401, { success: false, error: 'Non autorisé' });
    const orderId = yalidineDispatchMatch[1];
    const order = await DB.getOrderById(orderId);
    if (!order) return sendJSON(res, 404, { success: false, error: 'Commande introuvable' });

    try {
      const settings = Yalidine.getSettings();
      let trackingCode = '';

      if (settings.apiId && settings.apiToken) {
        // Live Yalidine API Call
        const result = await Yalidine.createYalidineParcel(order);
        trackingCode = (result && result[order.orderRef] && result[order.orderRef].tracking) ||
                       `yal-${Math.floor(10000000 + Math.random() * 90000000)}`;
      } else {
        // Simulated tracking code when API keys are not yet entered
        trackingCode = `yal-${Math.floor(10000000 + Math.random() * 90000000)}`;
      }

      const updated = await DB.updateYalidineTracking(orderId, trackingCode, 'Dispatched');
      console.log(`[YALIDINE] Order #${orderId} dispatched with tracking ${trackingCode}`);
      return sendJSON(res, 200, { success: true, order: updated, tracking: trackingCode });
    } catch (err) {
      console.error('[YALIDINE ERROR]', err);
      return sendJSON(res, 500, { success: false, error: err.message });
    }
  }

  // Admin Yalidine Settings
  if (pathname === '/api/admin/yalidine/settings') {
    const session = verifySession(req);
    if (!session) return sendJSON(res, 401, { success: false, error: 'Non autorisé' });
    if (method === 'GET') {
      const s = Yalidine.getSettings();
      return sendJSON(res, 200, { success: true, settings: { apiId: s.apiId, fromWilaya: s.fromWilaya } });
    }
    if (method === 'POST') {
      const body = await parseBody(req);
      Yalidine.saveSettings({
        apiId: (body.apiId || '').trim(),
        apiToken: (body.apiToken || '').trim(),
        fromWilaya: 'Constantine'
      });
      return sendJSON(res, 200, { success: true, message: 'Paramètres Yalidine enregistrés.' });
    }
  }

  // Admin Telegram Settings
  if (pathname === '/api/admin/telegram/settings') {
    const session = verifySession(req);
    if (!session) return sendJSON(res, 401, { success: false, error: 'Non autorisé' });
    if (method === 'GET') {
      const s = Telegram.getSettings();
      return sendJSON(res, 200, {
        success: true,
        settings: {
          botToken: s.botToken ? '••••••••' + s.botToken.slice(-6) : '',
          chatId: s.chatId || '',
          isConfigured: Boolean(s.botToken && s.chatId)
        }
      });
    }
    if (method === 'POST') {
      try {
        const body = await parseBody(req);
        const current = Telegram.getSettings();
        const newBotToken = (body.botToken && !body.botToken.startsWith('••••')) ? body.botToken.trim() : current.botToken;
        Telegram.saveSettings({
          botToken: newBotToken,
          chatId: (body.chatId || '').trim()
        });
        return sendJSON(res, 200, { success: true, message: 'تم حفظ إعدادات تيليجرام بنجاح.' });
      } catch (err) {
        return sendJSON(res, 500, { success: false, error: err.message });
      }
    }
  }

  // Admin Telegram Test
  if (method === 'POST' && pathname === '/api/admin/telegram/test') {
    const session = verifySession(req);
    if (!session) return sendJSON(res, 401, { success: false, error: 'Non autorisé' });
    try {
      await Telegram.sendTestMessage();
      return sendJSON(res, 200, { success: true, message: 'تم إرسال رسالة الاختبار بنجاح إلى قناتك أو حسابك في تيليجرام!' });
    } catch (err) {
      return sendJSON(res, 500, { success: false, error: 'فشل إرسال رسالة الاختبار: ' + err.message });
    }
  }

  // Admin Delete Order
  const deleteOrderMatch = pathname.match(/^\/api\/admin\/orders\/(\d+)$/);
  if (method === 'DELETE' && deleteOrderMatch) {
    try {
      const session = verifySession(req);
      if (!session) return sendJSON(res, 401, { success: false, error: 'Non autorisé' });
      const orderId = deleteOrderMatch[1];
      await DB.deleteOrder(orderId);
      return sendJSON(res, 200, { success: true, deleted: true });
    } catch (err) {
      return sendJSON(res, 500, { success: false, error: err.message });
    }
  }

  // --- STATIC FILES ---
  if (method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
    return serveStaticFile(res, path.join(PUBLIC_DIR, 'index.html'));
  }

  if (method === 'GET' && (pathname === '/admin' || pathname === '/admin/' || pathname === '/admin.html')) {
    return serveStaticFile(res, path.join(PUBLIC_DIR, 'admin.html'));
  }

  const safePath = path.normalize(decodeURIComponent(pathname)).replace(/^(\.\.[\/\\])+/, '');
  const targetFile = path.join(PUBLIC_DIR, safePath);

  if (targetFile.startsWith(PUBLIC_DIR)) {
    return serveStaticFile(res, targetFile);
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('404 Not Found');
} catch (fatalErr) {
  console.error('[FATAL SERVER ERROR]', fatalErr);
  if (!res.headersSent) {
    sendJSON(res, 500, { success: false, error: 'Internal server error: ' + (fatalErr.message || 'Unknown') });
  }
}
});

server.listen(PORT, () => {
  console.log(`[LUMERA] Server running on http://localhost:${PORT}`);
});
