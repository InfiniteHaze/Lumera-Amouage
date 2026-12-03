const fs = require('node:fs');
const path = require('node:path');

const isVercel = Boolean(process.env.VERCEL);
const SETTINGS_FILE = isVercel
  ? path.join('/tmp', 'telegram_settings.json')
  : path.join(__dirname, 'data', 'telegram_settings.json');

if (isVercel) {
  try {
    const repoSettings = path.join(__dirname, 'data', 'telegram_settings.json');
    if (fs.existsSync(repoSettings) && !fs.existsSync(SETTINGS_FILE)) {
      fs.copyFileSync(repoSettings, SETTINGS_FILE);
    }
  } catch (e) {}
}

function getSettings() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const data = fs.readFileSync(SETTINGS_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('[TELEGRAM] Error reading settings:', err.message);
  }
  // Read cleanly from env with .trim()
  return {
    botToken: (process.env.TELEGRAM_BOT_TOKEN || '').trim(),
    chatId: (process.env.TELEGRAM_CHAT_ID || '').trim()
  };
}

function saveSettings(settings) {
  try {
    const dir = path.dirname(SETTINGS_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[TELEGRAM] Error saving settings:', err.message);
    throw err;
  }
}

async function sendTelegramMessage(text) {
  const settings = getSettings();
  if (!settings.botToken || !settings.chatId) {
    console.log('[TELEGRAM] Bot token or chat ID not configured. Notification skipped.');
    return { success: false, skipped: true };
  }

  const url = `https://api.telegram.org/bot${settings.botToken.trim()}/sendMessage`;

  const payload = {
    chat_id: settings.chatId.trim(),
    text: text,
    parse_mode: 'HTML'
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const resJson = await response.json();
  if (!response.ok || !resJson.ok) {
    throw new Error(resJson.description || 'Erreur Telegram API');
  }

  return { success: true, result: resJson };
}

async function sendOrderNotification(order) {
  try {
    const perfumesList = (order.perfumes || [])
      .map(p => `  • <b>${p}</b>`)
      .join('\n');

    const deliveryTypeName = order.deliveryType === 'stopdesk' ? '🏢 مكتب Yalidine (Stopdesk)' : '🏠 للمنزل (Domicile)';
    const packPrice = order.packPrice || 4800;
    const shippingPrice = order.shippingPrice || 0;
    const totalPrice = order.totalPrice || packPrice + shippingPrice;
    const orderRef = order.orderNumber || order.orderRef;

    const message = `🛍️ <b>طلب جديد — LUMERA PARFUM</b>\n` +
      `━━━━━━━━━━━━━━━━━━━\n` +
      `🔖 <b>رقم الطلب:</b> <code>${orderRef}</code>\n` +
      `👤 <b>الزبون:</b> ${order.customerName}\n` +
      `📞 <b>الهاتف:</b> <code>${order.phone}</code>\n` +
      `📍 <b>الولاية:</b> ${order.wilaya}\n` +
      `🏙️ <b>البلدية:</b> ${order.baladia || '-'}\n` +
      (order.address ? `🏠 <b>العنوان:</b> ${order.address}\n` : '') +
      `🚚 <b>التوصيل:</b> ${deliveryTypeName}\n` +
      `📦 <b>سعر الشحن:</b> ${shippingPrice} دج\n` +
      `💰 <b>الإجمالي:</b> <b>${totalPrice} دج</b>\n\n` +
      `🧴 <b>العطور المختارة:</b>\n${perfumesList}\n` +
      (order.notes ? `\n📝 <b>ملاحظة:</b> ${order.notes}\n` : '') +
      `━━━━━━━━━━━━━━━━━━━\n` +
      `⏰ ${new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Algiers' })}`;

    return await sendTelegramMessage(message);
  } catch (err) {
    console.error('[TELEGRAM NOTIFICATION ERROR]', err.message);
    return { success: false, error: err.message };
  }
}

async function sendTestMessage() {
  const message = `✅ <b>اختبار إشعارات LUMERA PARFUM</b>\n\nتم ربط البوت بنجاح! ستصلك إشعارات فورية عند كل طلبية جديدة 🚀`;
  return await sendTelegramMessage(message);
}

module.exports = {
  getSettings,
  saveSettings,
  sendOrderNotification,
  sendTestMessage
};
