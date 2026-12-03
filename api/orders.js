const DB = require('../db.js');
const Yalidine = require('../yalidine.js');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method === 'POST') {
    try {
      const data = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const {
        customerName,
        phone,
        wilaya,
        baladia,
        address,
        perfumes,
        deliveryType,
        notes,
        b_field_address,
        _loadTime
      } = data || {};

      // Honeypot check
      if (b_field_address && b_field_address.trim() !== '') {
        return res.status(201).json({
          success: true,
          order: { orderRef: `LUM-${Date.now()}`, perfumes: [], totalPrice: 4800, deliveryType: 'domicile' }
        });
      }

      // Timing check (< 2s = bot)
      if (_loadTime && typeof _loadTime === 'number' && Date.now() - _loadTime < 2000) {
        return res.status(201).json({
          success: true,
          order: { orderRef: `LUM-${Date.now()}`, perfumes: [], totalPrice: 4800, deliveryType: 'domicile' }
        });
      }

      if (!customerName || customerName.trim().length < 2) {
        return res.status(400).json({ success: false, error: 'يرجى إدخال الاسم الكامل.' });
      }

      if (!phone || !/^(0|\+213)[567][0-9]{8}$/.test(phone.replace(/[\s\-\.]/g, ''))) {
        return res.status(400).json({ success: false, error: 'رقم هاتف جزائري غير صحيح (مثال: 0553212633).' });
      }

      if (!wilaya) {
        return res.status(400).json({ success: false, error: 'يرجى اختيار الولاية.' });
      }

      if (!baladia) {
        return res.status(400).json({ success: false, error: 'يرجى تحديد البلدية.' });
      }

      if (!Array.isArray(perfumes) || perfumes.length === 0) {
        return res.status(400).json({ success: false, error: 'يرجى اختيار العطور الثلاثة.' });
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
        perfumes,
        packPrice,
        deliveryType: isStopdesk ? 'stopdesk' : 'domicile',
        shippingPrice,
        totalPrice,
        notes: notes || ''
      });

      // Telegram notification — properly awaited so Vercel doesn't terminate it early
      try {
        const Telegram = require('../telegram.js');
        await Telegram.sendOrderNotification(order);
      } catch (tgErr) {
        console.error('[TELEGRAM NOTIFICATION ERROR]', tgErr.message);
        // Never block order confirmation on Telegram failure
      }

      return res.status(201).json({ success: true, order });
    } catch (err) {
      console.error('[ORDERS API ERROR]', err);
      return res.status(500).json({ success: false, error: 'حدث خطأ في معالجة الطلب.' });
    }
  }

  return res.status(405).json({ success: false, error: 'Method Not Allowed' });
};
