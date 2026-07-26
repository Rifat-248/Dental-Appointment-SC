const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_DIR = path.join(__dirname, '..', '..', 'data');
if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

const db = new Database(path.join(DB_DIR, 'dental.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('patient','doctor')) DEFAULT 'patient',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS doctor_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  specialty_en TEXT DEFAULT 'General & Cosmetic Dentistry',
  specialty_bn TEXT DEFAULT 'জেনারেল ও কসমেটিক ডেন্টিস্ট্রি',
  bio_en TEXT DEFAULT '',
  bio_bn TEXT DEFAULT '',
  experience_years INTEGER DEFAULT 0,
  qualifications TEXT DEFAULT 'BDS',
  chamber_days TEXT DEFAULT 'Sat-Thu',
  chamber_time TEXT DEFAULT '10:00 AM - 8:00 PM',
  photo_path TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS gallery (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doctor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  image_path TEXT DEFAULT '',
  caption_en TEXT DEFAULT '',
  caption_bn TEXT DEFAULT '',
  detail_en TEXT DEFAULT '',
  detail_bn TEXT DEFAULT '',
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  appointment_id INTEGER REFERENCES appointments(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK(channel IN ('email','sms')),
  recipient TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'simulated',
  message TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  short_en TEXT NOT NULL,
  short_bn TEXT NOT NULL,
  detail_en TEXT NOT NULL,
  detail_bn TEXT NOT NULL,
  treats_en TEXT NOT NULL,
  treats_bn TEXT NOT NULL,
  price INTEGER NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  icon TEXT DEFAULT 'tooth',
  active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_id INTEGER NOT NULL REFERENCES services(id),
  appt_date TEXT NOT NULL,
  appt_time TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','confirmed','completed','cancelled')) DEFAULT 'pending',
  patient_note TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS medical_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  appointment_id INTEGER REFERENCES appointments(id) ON DELETE SET NULL,
  diagnosis TEXT DEFAULT '',
  prescription TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  comment TEXT DEFAULT '',
  approved INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
`);

// Safe migration for anyone who already had a database file from an earlier
// version of this project (CREATE TABLE IF NOT EXISTS won't add new columns
// to a table that already exists).
try {
  db.exec("ALTER TABLE doctor_profiles ADD COLUMN photo_path TEXT DEFAULT ''");
} catch (e) {
  /* column already exists, ignore */
}

module.exports = db;
