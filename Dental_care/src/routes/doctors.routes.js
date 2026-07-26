const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db/database');
const { authRequired, roleRequired } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

function doctorWithProfile(row) {
  const rating = db
    .prepare('SELECT AVG(rating) avg, COUNT(*) c FROM reviews WHERE doctor_id = ? AND approved = 1')
    .get(row.id);
  return { ...row, avg_rating: rating.avg ? Math.round(rating.avg * 10) / 10 : null, review_count: rating.c };
}

router.get('/', (req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.name, u.email, p.* FROM users u
       JOIN doctor_profiles p ON p.user_id = u.id
       WHERE u.role = 'doctor'`
    )
    .all();
  res.json({ doctors: rows.map(doctorWithProfile) });
});

router.get('/:id', (req, res) => {
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, p.* FROM users u
       JOIN doctor_profiles p ON p.user_id = u.id
       WHERE u.role = 'doctor' AND u.id = ?`
    )
    .get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Doctor not found.' });
  res.json({ doctor: doctorWithProfile(row) });
});

router.put('/me', authRequired, roleRequired('doctor'), (req, res) => {
  const b = req.body || {};
  db.prepare(
    `UPDATE doctor_profiles SET specialty_en=@specialty_en, specialty_bn=@specialty_bn, bio_en=@bio_en, bio_bn=@bio_bn,
     experience_years=@experience_years, qualifications=@qualifications, chamber_days=@chamber_days, chamber_time=@chamber_time
     WHERE user_id=@user_id`
  ).run({ ...b, user_id: req.user.id });
  const row = db
    .prepare(`SELECT u.id, u.name, u.email, p.* FROM users u JOIN doctor_profiles p ON p.user_id = u.id WHERE u.id = ?`)
    .get(req.user.id);
  res.json({ doctor: doctorWithProfile(row) });
});

// An existing doctor can add another doctor to the clinic (models a clinic
// owner adding staff — public self-registration as a doctor is intentionally
// not allowed for security reasons).
router.post('/register', authRequired, roleRequired('doctor'), (req, res) => {
  const b = req.body || {};
  if (!b.name || !b.email || !b.password) {
    return res.status(400).json({ error: 'Name, email and password are required.' });
  }
  if (b.password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(b.email.toLowerCase());
  if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

  const hash = bcrypt.hashSync(b.password, 10);
  const info = db
    .prepare('INSERT INTO users (name, email, phone, password_hash, role) VALUES (?,?,?,?,?)')
    .run(b.name.trim(), b.email.toLowerCase().trim(), b.phone || '', hash, 'doctor');

  db.prepare(
    `INSERT INTO doctor_profiles (user_id, specialty_en, specialty_bn, bio_en, bio_bn, experience_years, qualifications, chamber_days, chamber_time)
     VALUES (?,?,?,?,?,?,?,?,?)`
  ).run(
    info.lastInsertRowid,
    b.specialty_en || 'General Dentistry',
    b.specialty_bn || 'জেনারেল ডেন্টিস্ট্রি',
    b.bio_en || '',
    b.bio_bn || '',
    b.experience_years || 0,
    b.qualifications || 'BDS',
    b.chamber_days || 'Sat - Thu',
    b.chamber_time || '10:00 AM - 8:00 PM'
  );

  const row = db
    .prepare(`SELECT u.id, u.name, u.email, p.* FROM users u JOIN doctor_profiles p ON p.user_id = u.id WHERE u.id = ?`)
    .get(info.lastInsertRowid);
  res.status(201).json({ doctor: doctorWithProfile(row) });
});

router.post('/me/photo', authRequired, roleRequired('doctor'), upload.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file received.' });
  const photoPath = `/uploads/${req.file.filename}`;
  db.prepare('UPDATE doctor_profiles SET photo_path = ? WHERE user_id = ?').run(photoPath, req.user.id);
  res.json({ photo_path: photoPath });
});

module.exports = router;
