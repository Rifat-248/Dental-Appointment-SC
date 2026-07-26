const express = require('express');
const db = require('../db/database');
const { authRequired, roleRequired } = require('../middleware/auth');

const router = express.Router();

router.get('/', (req, res) => {
  const { doctor_id } = req.query;
  let sql = `SELECT r.*, u.name as patient_name FROM reviews r JOIN users u ON u.id = r.patient_id WHERE r.approved = 1`;
  const params = [];
  if (doctor_id) { sql += ' AND r.doctor_id = ?'; params.push(doctor_id); }
  sql += ' ORDER BY r.created_at DESC';
  res.json({ reviews: db.prepare(sql).all(...params) });
});

router.post('/', authRequired, roleRequired('patient'), (req, res) => {
  const { doctor_id, rating, comment } = req.body || {};
  if (!doctor_id || !rating) return res.status(400).json({ error: 'Doctor and rating are required.' });
  const hasCompleted = db
    .prepare(`SELECT id FROM appointments WHERE patient_id = ? AND doctor_id = ? AND status = 'completed'`)
    .get(req.user.id, doctor_id);
  if (!hasCompleted) return res.status(403).json({ error: 'You can review a doctor after a completed appointment.' });

  const info = db
    .prepare('INSERT INTO reviews (patient_id, doctor_id, rating, comment, approved) VALUES (?,?,?,?,0)')
    .run(req.user.id, doctor_id, rating, comment || '');
  res.status(201).json({ review: db.prepare('SELECT * FROM reviews WHERE id = ?').get(info.lastInsertRowid) });
});

// Doctor moderation
router.get('/pending', authRequired, roleRequired('doctor'), (req, res) => {
  const rows = db
    .prepare(`SELECT r.*, u.name as patient_name FROM reviews r JOIN users u ON u.id = r.patient_id WHERE r.doctor_id = ? AND r.approved = 0`)
    .all(req.user.id);
  res.json({ reviews: rows });
});

router.put('/:id/approve', authRequired, roleRequired('doctor'), (req, res) => {
  const review = db.prepare('SELECT * FROM reviews WHERE id = ? AND doctor_id = ?').get(req.params.id, req.user.id);
  if (!review) return res.status(404).json({ error: 'Review not found.' });
  db.prepare('UPDATE reviews SET approved = 1 WHERE id = ?').run(review.id);
  res.json({ ok: true });
});

module.exports = router;
