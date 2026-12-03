const DB = require('../db.js');
const crypto = require('node:crypto');
const Yalidine = require('../yalidine.js');
const Telegram = require('../telegram.js');

const activeSessions = new Map();

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  try {
    const parsedUrl = new URL(req.url, 'http://localhost');
    const pathname = parsedUrl.pathname;
    let action = (req.query && req.query.action) || '';
    let id = (req.query && req.query.id) || '';

    // Route matching from pathname if not in query
    const orderMatch = pathname.match(/\/orders\/(\d+)/);
    if (orderMatch) {
      action = 'orders';
      id = orderMatch[1];
    } else if (pathname.includes('/orders')) {
      action = 'orders';
    }

    if (pathname.includes('/telegram/settings')) action = 'telegram_settings';
    if (pathname.includes('/telegram/test')) action = 'telegram_test';
    if (pathname.includes('/yalidine/settings')) action = 'yalidine_settings';
    if (pathname.includes('/batch-status')) action = 'batch_status';
    if (pathname.includes('/batch-yalidine')) action = 'batch_yalidine';
    if (pathname.includes('/batch-delete')) action = 'batch_delete';

    // Parse body safely
    let body = {};
    if (req.body) {
      body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    }

    // Login
    if (req.method === 'POST' && (action === 'login' || pathname.endsWith('/login'))) {
      const { username, password } = body || {};
      if (!username || !password) {
        return res.status(400).json({ success: false, error: 'Identifiants requis.' });
      }
      const isValid = DB.verifyAdmin(username.trim(), password);
      if (!isValid) {
        return res.status(401).json({ success: false, error: 'Identifiant ou mot de passe incorrect.' });
      }
      const token = crypto.randomBytes(32).toString('hex');
      activeSessions.set(token, { username: username.trim(), at: Date.now() });
      return res.status(200).json({ success: true, token, user: { username: username.trim() } });
    }

    // Auth check helper
    const authHeader = req.headers['authorization'] || '';
    const token = authHeader.replace('Bearer ', '').trim();
    const session = activeSessions.get(token);

    if (req.method === 'GET' && (action === 'me' || pathname.endsWith('/me'))) {
      if (!session) return res.status(401).json({ success: false });
      return res.status(200).json({ success: true, user: { username: session.username } });
    }

    // Protected operations
    if (!session) {
      return res.status(401).json({ success: false, error: 'Non autorisé.' });
    }

    // Telegram Settings
    if (action === 'telegram_settings') {
      if (req.method === 'GET') {
        const s = Telegram.getSettings();
        return res.status(200).json({
          success: true,
          settings: {
            botToken: s.botToken ? '••••••••' + s.botToken.slice(-6) : '',
            chatId: s.chatId || '',
            isConfigured: Boolean(s.botToken && s.chatId)
          }
        });
      }
      if (req.method === 'POST') {
        const current = Telegram.getSettings();
        const newBotToken = (body.botToken && !body.botToken.startsWith('••••')) ? body.botToken.trim() : current.botToken;
        Telegram.saveSettings({
          botToken: newBotToken,
          chatId: (body.chatId || '').trim()
        });
        return res.status(200).json({ success: true, message: 'تم حفظ إعدادات تيليجرام بنجاح.' });
      }
    }

    // Telegram Test
    if (action === 'telegram_test' && req.method === 'POST') {
      await Telegram.sendTestMessage();
      return res.status(200).json({ success: true, message: 'تم إرسال رسالة الاختبار بنجاح إلى حسابك في تيليجرام!' });
    }

    // Yalidine Settings
    if (action === 'yalidine_settings') {
      if (req.method === 'GET') {
        const s = Yalidine.getSettings();
        return res.status(200).json({ success: true, settings: { apiId: s.apiId, fromWilaya: s.fromWilaya } });
      }
      if (req.method === 'POST') {
        Yalidine.saveSettings({
          apiId: (body.apiId || '').trim(),
          apiToken: (body.apiToken || '').trim(),
          fromWilaya: 'Constantine'
        });
        return res.status(200).json({ success: true, message: 'Paramètres Yalidine enregistrés.' });
      }
    }

    // Batch Status Update
    if (action === 'batch_status' && req.method === 'POST') {
      const { ids, status } = body;
      if (!Array.isArray(ids) || !ids.length) {
        return res.status(400).json({ success: false, error: 'Aucune commande sélectionnée.' });
      }
      const updated = ids.map(orderId => DB.updateOrderStatus(orderId, status)).filter(Boolean);
      return res.status(200).json({ success: true, count: updated.length, orders: updated });
    }

    // Batch Yalidine Dispatch
    if (action === 'batch_yalidine' && req.method === 'POST') {
      const { ids } = body;
      if (!Array.isArray(ids) || !ids.length) {
        return res.status(400).json({ success: false, error: 'Aucune commande sélectionnée.' });
      }
      const settings = Yalidine.getSettings();
      const updatedList = [];
      for (const orderId of ids) {
        const order = DB.getOrderById(orderId);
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
        const up = DB.updateYalidineTracking(orderId, trackingCode, 'Dispatched');
        if (up) updatedList.push(up);
      }
      return res.status(200).json({ success: true, count: updatedList.length, orders: updatedList });
    }

    // Batch Delete
    if (action === 'batch_delete' && req.method === 'POST') {
      const { ids } = body;
      if (!Array.isArray(ids) || !ids.length) {
        return res.status(400).json({ success: false, error: 'Aucune commande sélectionnée.' });
      }
      let deleted = 0;
      for (const orderId of ids) {
        if (DB.deleteOrder(orderId)) deleted++;
      }
      return res.status(200).json({ success: true, count: deleted, message: `${deleted} commande(s) supprimée(s).` });
    }

    // Get orders
    if (req.method === 'GET' && action === 'orders' && !id) {
      const orders = DB.getAllOrders();
      return res.status(200).json({ success: true, orders });
    }

    // Update status
    if (req.method === 'PATCH' && action === 'orders' && id) {
      const { status } = body;
      const updated = DB.updateOrderStatus(id, status);
      return res.status(200).json({ success: true, order: updated });
    }

    // Single Yalidine Dispatch
    if (req.method === 'POST' && pathname.includes('/yalidine') && id) {
      const order = DB.getOrderById(id);
      if (!order) return res.status(404).json({ success: false, error: 'Commande introuvable' });
      const settings = Yalidine.getSettings();
      let trackingCode = `yal-${Math.floor(10000000 + Math.random() * 90000000)}`;
      if (settings.apiId && settings.apiToken) {
        try {
          const resYal = await Yalidine.createYalidineParcel(order);
          trackingCode = (resYal && resYal[order.orderRef] && resYal[order.orderRef].tracking) || trackingCode;
        } catch (e) {}
      }
      const updated = DB.updateYalidineTracking(id, trackingCode, 'Dispatched');
      return res.status(200).json({ success: true, order: updated, tracking: trackingCode });
    }

    // Delete
    if (req.method === 'DELETE' && action === 'orders' && id) {
      DB.deleteOrder(id);
      return res.status(200).json({ success: true, deleted: true });
    }

    return res.status(404).json({ success: false, error: 'Not found' });
  } catch (err) {
    console.error('[API ADMIN ERROR]', err);
    return res.status(500).json({ success: false, error: err.message || 'Erreur serveur' });
  }
};