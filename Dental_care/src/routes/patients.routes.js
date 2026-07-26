const express = require('express');
const db = require('../db/database');
const { authRequired, roleRequired } = require('../middleware/auth');

const router = express.Router();

// List every patient who has ever booked with this doctor
router.get('/', authRequired, roleRequired('doctor'), (req, res) => {
  const rows = db
    .prepare(
      `SELECT DISTINCT u.id, u.name, u.email, u.phone, u.created_at
       FROM users u JOIN appointments a ON a.patient_id = u.id
       WHERE a.doctor_id = ? ORDER BY u.name`
    )
    .all(req.user.id);
  res.json({ patients: rows });
});

// Logged-in patient viewing their own medical history
router.get('/me/records', authRequired, roleRequired('patient'), (req, res) => {
  const records = db
    .prepare('SELECT * FROM medical_records WHERE patient_id = ? ORDER BY created_at DESC')
    .all(req.user.id);
  res.json({ records });
});

router.get('/:id', authRequired, roleRequired('doctor'), (req, res) => {
  const patient = db.prepare(`SELECT id, name, email, phone, created_at FROM users WHERE id = ? AND role = 'patient'`).get(req.params.id);
  if (!patient) return res.status(404).json({ error: 'Patient not found.' });

  const appointments = db
    .prepare(
      `SELECT a.*, s.name_en as service_name_en, s.name_bn as service_name_bn FROM appointments a
       JOIN services s ON s.id = a.service_id
       WHERE a.patient_id = ? AND a.doctor_id = ? ORDER BY a.appt_date DESC`
    )
    .all(patient.id, req.user.id);

  const records = db
    .prepare('SELECT * FROM medical_records WHERE patient_id = ? ORDER BY created_at DESC')
    .all(patient.id);

  res.json({ patient, appointments, records });
});

router.post('/:id/records', authRequired, roleRequired('doctor'), (req, res) => {
  const { diagnosis, prescription, notes, appointment_id } = req.body || {};
  const patient = db.prepare(`SELECT id FROM users WHERE id = ? AND role = 'patient'`).get(req.params.id);
  if (!patient) return res.status(404).json({ error: 'Patient not found.' });

  const info = db
    .prepare(
      `INSERT INTO medical_records (patient_id, appointment_id, diagnosis, prescription, notes) VALUES (?,?,?,?,?)`
    )
    .run(patient.id, appointment_id || null, diagnosis || '', prescription || '', notes || '');
  res.status(201).json({ record: db.prepare('SELECT * FROM medical_records WHERE id = ?').get(info.lastInsertRowid) });
});

module.exports = router;
