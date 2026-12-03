// Yalidine Express Algeria Integration
// Departure Wilaya: Constantine (25) as per official price sheet
const fs = require('node:fs');
const path = require('node:path');

const isVercel = Boolean(process.env.VERCEL);
const SETTINGS_FILE = isVercel
  ? path.join('/tmp', 'yalidine_settings.json')
  : path.join(__dirname, 'data', 'yalidine_settings.json');

if (isVercel) {
  try {
    const repoSettings = path.join(__dirname, 'data', 'yalidine_settings.json');
    if (fs.existsSync(repoSettings) && !fs.existsSync(SETTINGS_FILE)) {
      fs.copyFileSync(repoSettings, SETTINGS_FILE);
    }
  } catch (e) {}
}

// Exact delivery rates from Constantine (as per official PDF July 2026 sheet)
const YALIDINE_RATES = {
  // Zone 0
  "25 - Constantine": { zone: 0, domicile: 590, stopdesk: 450 },
  "Constantine": { zone: 0, domicile: 590, stopdesk: 450 },

  // Zone 1
  "16 - Alger": { zone: 1, domicile: 700, stopdesk: 550 },
  "04 - Oum El Bouaghi": { zone: 1, domicile: 700, stopdesk: 550 },
  "19 - Sétif": { zone: 1, domicile: 700, stopdesk: 550 },
  "21 - Skikda": { zone: 1, domicile: 700, stopdesk: 550 },
  "23 - Annaba": { zone: 1, domicile: 700, stopdesk: 550 },
  "24 - Guelma": { zone: 1, domicile: 700, stopdesk: 550 },
  "43 - Mila": { zone: 1, domicile: 700, stopdesk: 550 },

  // Zone 2
  "02 - Chlef": { zone: 2, domicile: 800, stopdesk: 650 },
  "05 - Batna": { zone: 2, domicile: 800, stopdesk: 650 },
  "06 - Béjaïa": { zone: 2, domicile: 800, stopdesk: 650 },
  "07 - Biskra": { zone: 2, domicile: 800, stopdesk: 650 },
  "09 - Blida": { zone: 2, domicile: 800, stopdesk: 650 },
  "10 - Bouira": { zone: 2, domicile: 800, stopdesk: 650 },
  "12 - Tébessa": { zone: 2, domicile: 800, stopdesk: 650 },
  "13 - Tlemcen": { zone: 2, domicile: 800, stopdesk: 650 },
  "15 - Tizi Ouzou": { zone: 2, domicile: 800, stopdesk: 650 },
  "18 - Jijel": { zone: 2, domicile: 800, stopdesk: 650 },
  "22 - Sidi Bel Abbès": { zone: 2, domicile: 800, stopdesk: 650 },
  "26 - Médéa": { zone: 2, domicile: 800, stopdesk: 650 },
  "27 - Mostaganem": { zone: 2, domicile: 800, stopdesk: 650 },
  "28 - M'Sila": { zone: 2, domicile: 800, stopdesk: 650 },
  "29 - Mascara": { zone: 2, domicile: 800, stopdesk: 650 },
  "31 - Oran": { zone: 2, domicile: 800, stopdesk: 650 },
  "34 - Bordj Bou Arreridj": { zone: 2, domicile: 800, stopdesk: 650 },
  "35 - Boumerdès": { zone: 2, domicile: 800, stopdesk: 650 },
  "36 - El Tarf": { zone: 2, domicile: 800, stopdesk: 650 },
  "40 - Khenchela": { zone: 2, domicile: 800, stopdesk: 650 },
  "41 - Souk Ahras": { zone: 2, domicile: 800, stopdesk: 650 },
  "42 - Tipaza": { zone: 2, domicile: 800, stopdesk: 650 },
  "44 - Aïn Defla": { zone: 2, domicile: 800, stopdesk: 650 },
  "48 - Relizane": { zone: 2, domicile: 800, stopdesk: 650 },

  // Zone 3
  "14 - Tiaret": { zone: 3, domicile: 900, stopdesk: 750 },
  "17 - Djelfa": { zone: 3, domicile: 900, stopdesk: 750 },
  "20 - Saïda": { zone: 3, domicile: 900, stopdesk: 750 },
  "38 - Tissemsilt": { zone: 3, domicile: 900, stopdesk: 750 },
  "46 - Aïn Témouchent": { zone: 3, domicile: 900, stopdesk: 750 },

  // Zone 4
  "03 - Laghouat": { zone: 4, domicile: 1150, stopdesk: 950 },
  "30 - Ouargla": { zone: 4, domicile: 1150, stopdesk: 950 },
  "39 - El Oued": { zone: 4, domicile: 1150, stopdesk: 950 },
  "47 - Ghardaïa": { zone: 4, domicile: 1150, stopdesk: 950 },
  "51 - Ouled Djellal": { zone: 4, domicile: 1150, stopdesk: 950 },
  "55 - Touggourt": { zone: 4, domicile: 1150, stopdesk: 950 },
  "57 - El M'Ghair": { zone: 4, domicile: 1150, stopdesk: 950 },
  "58 - El Meniaa": { zone: 4, domicile: 1150, stopdesk: 950 },

  // Zone 5
  "01 - Adrar": { zone: 5, domicile: 1650, stopdesk: 1450 },
  "08 - Béchar": { zone: 5, domicile: 1650, stopdesk: 1450 },
  "11 - Tamanrasset": { zone: 5, domicile: 1650, stopdesk: 1450 },
  "32 - El Bayadh": { zone: 5, domicile: 1650, stopdesk: 1450 },
  "33 - Illizi": { zone: 5, domicile: 1650, stopdesk: 1450 },
  "37 - Tindouf": { zone: 5, domicile: 1650, stopdesk: 1450 },
  "45 - Naâma": { zone: 5, domicile: 1650, stopdesk: 1450 },
  "49 - Timimoun": { zone: 5, domicile: 1650, stopdesk: 1450 },
  "52 - Béni Abbès": { zone: 5, domicile: 1650, stopdesk: 1450 },
  "53 - In Salah": { zone: 5, domicile: 1650, stopdesk: 1450 },
  "56 - Djanet": { zone: 5, domicile: 1650, stopdesk: 1450 }
};

function getSettings() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
    }
  } catch (e) {}
  return {
    apiId: process.env.YALIDINE_API_ID || '',
    apiToken: process.env.YALIDINE_API_TOKEN || '',
    fromWilaya: 'Constantine'
  };
}

function saveSettings(settings) {
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf8');
  return true;
}

function calculateShipping(wilayaName, isStopdesk = false) {
  // Stopdesk (استلام من المكتب) is FREE (0 دج) across all 69 wilayas
  if (isStopdesk) {
    return 0;
  }

  // Domicile (للمنزل) = difference between original domicile and stopdesk prices per wilaya
  let rate = YALIDINE_RATES[wilayaName];
  if (!rate) {
    // Try fuzzy match
    const clean = wilayaName.toLowerCase();
    for (const key of Object.keys(YALIDINE_RATES)) {
      if (clean.includes(key.toLowerCase()) || key.toLowerCase().includes(clean)) {
        rate = YALIDINE_RATES[key];
        break;
      }
    }
  }

  if (!rate) {
    return 200; // default fallback
  }

  // Return the difference: domicile - stopdesk
  return Math.max(0, rate.domicile - rate.stopdesk);
}

// Send Parcel to Yalidine API
async function createYalidineParcel(order) {
  const settings = getSettings();
  if (!settings.apiId || !settings.apiToken) {
    throw new Error('Identifiants API Yalidine non configurés. Veuillez renseigner votre API ID et Token dans les réglages admin.');
  }

  // Parse customer name into first & family name
  const nameParts = (order.customerName || 'Client').trim().split(/\s+/);
  const firstname = nameParts[0] || 'Client';
  const familyname = nameParts.slice(1).join(' ') || firstname;

  // Extract clean wilaya name
  let wilayaClean = order.wilaya.replace(/^\d+\s*-\s*/, '').trim();

  const parcelData = {
    order_id: order.orderRef,
    firstname: firstname,
    familyname: familyname,
    contact_phone: order.phone,
    address: `${order.baladia || ''}, ${wilayaClean}`,
    to_commune_name: order.baladia || wilayaClean,
    to_wilaya_name: wilayaClean,
    product_list: `Pack Amouage Trio: Decision, Purpose, Reflection (30ml each)`,
    price: Number(order.packPrice || 4800) + Number(order.shippingPrice || 0),
    freeshipping: false,
    is_stopdesk: order.deliveryType === 'stopdesk' ? true : false,
    has_exchange: 0
  };

  const response = await fetch('https://api.yalidine.app/v1/parcels', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-ID': settings.apiId,
      'X-API-TOKEN': settings.apiToken
    },
    body: JSON.stringify([parcelData])
  });

  const resJson = await response.json();

  if (!response.ok) {
    throw new Error(resJson.message || resJson.error || 'Erreur API Yalidine');
  }

  return resJson;
}

module.exports = {
  YALIDINE_RATES,
  calculateShipping,
  getSettings,
  saveSettings,
  createYalidineParcel
};