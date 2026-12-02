const Yalidine = require('../yalidine.js');

module.exports = (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const { wilaya, type } = req.query || {};
  const isStopdesk = type === 'stopdesk';
  const rate = Yalidine.calculateShipping(wilaya || 'Alger', isStopdesk);

  return res.status(200).json({ success: true, rate, isStopdesk });
};
