const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const isVercel = Boolean(process.env.VERCEL);

const DB_PATH = isVercel ? path.join('/tmp', 'lumera.db') : path.join(__dirname, 'lumera.db');
const JSON_BACKUP_PATH = isVercel ? path.join('/tmp', 'orders.json') : path.join(__dirname, 'data', 'orders.json');

// Ensure writable directories and initial files exist
if (isVercel) {
  try {
    const repoDb = path.join(__dirname, 'lumera.db');
    if (fs.existsSync(repoDb) && !fs.existsSync(DB_PATH)) {
      fs.copyFileSync(repoDb, DB_PATH);
    }
    const repoJson = path.join(__dirname, 'data', 'orders.json');
    if (fs.existsSync(repoJson) && !fs.existsSync(JSON_BACKUP_PATH)) {
      fs.copyFileSync(repoJson, JSON_BACKUP_PATH);
    }
  } catch (copyErr) {
    console.warn('[DB] Vercel /tmp copy note:', copyErr.message);
  }
} else {
  const dataDir = path.join(__dirname, 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

let db = null;
let useSqlite = false;

// Attempt to load built-in node:sqlite
try {
  const { DatabaseSync } = require('node:sqlite');
  db = new DatabaseSync(DB_PATH);
  useSqlite = true;
  console.log('[DB] Using native SQLite database:', DB_PATH);

  // Initialize tables with delivery and Yalidine support
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_ref TEXT UNIQUE,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      wilaya TEXT NOT NULL,
      baladia TEXT NOT NULL,
      address TEXT DEFAULT '',
      perfumes TEXT NOT NULL,
      pack_price INTEGER DEFAULT 4800,
      delivery_type TEXT DEFAULT 'domicile',
      shipping_price INTEGER DEFAULT 0,
      total_price INTEGER DEFAULT 4800,
      status TEXT DEFAULT 'Pending',
      yalidine_tracking TEXT DEFAULT '',
      yalidine_status TEXT DEFAULT '',
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Safely ensure new columns exist if table was created previously
  try { db.exec("ALTER TABLE orders ADD COLUMN address TEXT DEFAULT ''"); } catch(e){}
  try { db.exec("ALTER TABLE orders ADD COLUMN delivery_type TEXT DEFAULT 'domicile'"); } catch(e){}
  try { db.exec("ALTER TABLE orders ADD COLUMN shipping_price INTEGER DEFAULT 0"); } catch(e){}
  try { db.exec("ALTER TABLE orders ADD COLUMN total_price INTEGER DEFAULT 4800"); } catch(e){}
  try { db.exec("ALTER TABLE orders ADD COLUMN yalidine_tracking TEXT DEFAULT ''"); } catch(e){}
  try { db.exec("ALTER TABLE orders ADD COLUMN yalidine_status TEXT DEFAULT ''"); } catch(e){}

} catch (err) {
  console.log('[DB] Note: node:sqlite not loaded, using JSON store fallback.', err.message);
  useSqlite = false;
  if (!fs.existsSync(JSON_BACKUP_PATH)) {
    fs.writeFileSync(JSON_BACKUP_PATH, JSON.stringify([], null, 2));
  }
}

// Password hashing helper
function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
}

// Initialize default admin
const DEFAULT_ADMIN_USER = process.env.ADMIN_USER || 'admin';
const DEFAULT_ADMIN_PASS = process.env.ADMIN_PASSWORD || 'lumera2026';

if (useSqlite) {
  const stmt = db.prepare('SELECT id FROM admins WHERE username = ?');
  const existing = stmt.get(DEFAULT_ADMIN_USER);
  if (!existing) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(DEFAULT_ADMIN_PASS, salt);
    const insertStmt = db.prepare('INSERT INTO admins (username, password_hash, salt) VALUES (?, ?, ?)');
    insertStmt.run(DEFAULT_ADMIN_USER, hash, salt);
    console.log(`[DB] Default admin initialized: ${DEFAULT_ADMIN_USER}`);
  }
}

function readJsonOrders() {
  try {
    if (!fs.existsSync(JSON_BACKUP_PATH)) return [];
    return JSON.parse(fs.readFileSync(JSON_BACKUP_PATH, 'utf8') || '[]');
  } catch (e) {
    return [];
  }
}

function writeJsonOrders(orders) {
  fs.writeFileSync(JSON_BACKUP_PATH, JSON.stringify(orders, null, 2));
}

const DB = {
  createOrder: ({
    customerName,
    phone,
    wilaya,
    baladia,
    address = '',
    perfumes,
    packPrice = 4800,
    deliveryType = 'domicile',
    shippingPrice = 0,
    totalPrice = 4800,
    notes = ''
  }) => {
    const orderRef = 'LUM-' + Math.floor(100000 + Math.random() * 900000);
    const perfumesStr = JSON.stringify(perfumes);
    const now = new Date().toISOString();

    if (useSqlite) {
      const stmt = db.prepare(`
        INSERT INTO orders (
          order_ref, customer_name, phone, wilaya, baladia, address,
          perfumes, pack_price, delivery_type, shipping_price, total_price,
          status, yalidine_tracking, yalidine_status, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', '', '', ?, ?)
      `);
      const result = stmt.run(
        orderRef, customerName, phone, wilaya, baladia, address,
        perfumesStr, packPrice, deliveryType, shippingPrice, totalPrice,
        notes, now
      );
      return {
        id: Number(result.lastInsertRowid),
        orderRef,
        customerName,
        phone,
        wilaya,
        baladia,
        address,
        perfumes,
        packPrice,
        deliveryType,
        shippingPrice,
        totalPrice,
        status: 'Pending',
        yalidineTracking: '',
        yalidineStatus: '',
        notes,
        createdAt: now
      };
    } else {
      const orders = readJsonOrders();
      const newOrder = {
        id: orders.length > 0 ? Math.max(...orders.map(o => o.id)) + 1 : 1,
        orderRef,
        customerName,
        phone,
        wilaya,
        baladia,
        address,
        perfumes,
        packPrice,
        deliveryType,
        shippingPrice,
        totalPrice,
        status: 'Pending',
        yalidineTracking: '',
        yalidineStatus: '',
        notes,
        createdAt: now
      };
      orders.unshift(newOrder);
      writeJsonOrders(orders);
      return newOrder;
    }
  },

  getAllOrders: () => {
    if (useSqlite) {
      const stmt = db.prepare('SELECT * FROM orders ORDER BY id DESC');
      const rows = stmt.all();
      return rows.map(r => ({
        id: r.id,
        orderRef: r.order_ref || r.order_number,
        customerName: r.customer_name,
        phone: r.phone,
        wilaya: r.wilaya,
        baladia: r.baladia,
        address: r.address || '',
        perfumes: JSON.parse(r.perfumes || '[]'),
        packPrice: r.pack_price,
        deliveryType: r.delivery_type || 'domicile',
        shippingPrice: r.shipping_price || 0,
        totalPrice: r.total_price || r.pack_price || 4800,
        status: r.status,
        yalidineTracking: r.yalidine_tracking || '',
        yalidineStatus: r.yalidine_status || '',
        notes: r.notes,
        createdAt: r.created_at
      }));
    } else {
      return readJsonOrders();
    }
  },

  getOrderById: (id) => {
    if (useSqlite) {
      const stmt = db.prepare('SELECT * FROM orders WHERE id = ?');
      const r = stmt.get(Number(id));
      if (!r) return null;
      return {
        id: r.id,
        orderRef: r.order_ref || r.order_number,
        customerName: r.customer_name,
        phone: r.phone,
        wilaya: r.wilaya,
        baladia: r.baladia,
        address: r.address || '',
        perfumes: JSON.parse(r.perfumes || '[]'),
        packPrice: r.pack_price,
        deliveryType: r.delivery_type || 'domicile',
        shippingPrice: r.shipping_price || 0,
        totalPrice: r.total_price || r.pack_price || 4800,
        status: r.status,
        yalidineTracking: r.yalidine_tracking || '',
        yalidineStatus: r.yalidine_status || '',
        notes: r.notes,
        createdAt: r.created_at
      };
    } else {
      const orders = readJsonOrders();
      return orders.find(o => o.id === Number(id)) || null;
    }
  },

  updateOrderStatus: (id, status) => {
    if (useSqlite) {
      const stmt = db.prepare('UPDATE orders SET status = ? WHERE id = ?');
      stmt.run(status, Number(id));
      return DB.getOrderById(id);
    } else {
      const orders = readJsonOrders();
      const idx = orders.findIndex(o => o.id === Number(id));
      if (idx !== -1) {
        orders[idx].status = status;
        writeJsonOrders(orders);
        return orders[idx];
      }
      return null;
    }
  },

  updateYalidineTracking: (id, tracking, status = 'Dispatched') => {
    if (useSqlite) {
      const stmt = db.prepare('UPDATE orders SET yalidine_tracking = ?, yalidine_status = ?, status = ? WHERE id = ?');
      stmt.run(tracking, status, 'Confirmed', Number(id));
      return DB.getOrderById(id);
    } else {
      const orders = readJsonOrders();
      const idx = orders.findIndex(o => o.id === Number(id));
      if (idx !== -1) {
        orders[idx].yalidineTracking = tracking;
        orders[idx].yalidineStatus = status;
        orders[idx].status = 'Confirmed';
        writeJsonOrders(orders);
        return orders[idx];
      }
      return null;
    }
  },

  deleteOrder: (id) => {
    if (useSqlite) {
      const stmt = db.prepare('DELETE FROM orders WHERE id = ?');
      stmt.run(Number(id));
      return true;
    } else {
      let orders = readJsonOrders();
      orders = orders.filter(o => o.id !== Number(id));
      writeJsonOrders(orders);
      return true;
    }
  },

  verifyAdmin: (username, password) => {
    if (useSqlite) {
      const stmt = db.prepare('SELECT * FROM admins WHERE username = ?');
      const admin = stmt.get(username);
      if (!admin) return false;
      const computedHash = hashPassword(password, admin.salt);
      return computedHash === admin.password_hash;
    } else {
      return username === DEFAULT_ADMIN_USER && password === DEFAULT_ADMIN_PASS;
    }
  }
};

module.exports = DB;