const express = require('express');
const db = require('../db/database');
const { authRequired, roleRequired } = require('../middleware/auth');
const { sendAppointmentReminder, getNotificationsForAppointment } = require('../services/notify');

const router = express.Router();

const DAILY_SLOTS = [
  '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
  '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM'
];

function withDetails(row) {
  const service = db.prepare('SELECT * FROM services WHERE id = ?').get(row.service_id);
  const patient = db.prepare('SELECT id, name, phone, email FROM users WHERE id = ?').get(row.patient_id);
  const doctor = db.prepare('SELECT id, name FROM users WHERE id = ?').get(row.doctor_id);
  return { ...row, service, patient, doctor };
}

// Available time slots for a doctor on a given date
router.get('/slots', (req, res) => {
  const { doctor_id, date } = req.query;
  if (!doctor_id || !date) return res.status(400).json({ error: 'doctor_id and date are required.' });
  const taken = db
    .prepare(
      `SELECT appt_time FROM appointments WHERE doctor_id = ? AND appt_date = ? AND status != 'cancelled'`
    )
    .all(doctor_id, date)
    .map((r) => r.appt_time);
  const available = DAILY_SLOTS.filter((s) => !taken.includes(s));
  res.json({ slots: available });
});

router.get('/', authRequired, (req, res) => {
  let rows;
  if (req.user.role === 'doctor') {
    const { status, date } = req.query;
    let sql = 'SELECT * FROM appointments WHERE doctor_id = ?';
    const params = [req.user.id];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (date) { sql += ' AND appt_date = ?'; params.push(date); }
    sql += ' ORDER BY appt_date, appt_time';
    rows = db.prepare(sql).all(...params);
  } else {
    rows = db
      .prepare('SELECT * FROM appointments WHERE patient_id = ? ORDER BY appt_date DESC, appt_time')
      .all(req.user.id);
  }
  res.json({ appointments: rows.map(withDetails) });
});

router.post('/', authRequired, roleRequired('patient'), (req, res) => {
  const { doctor_id, service_id, appt_date, appt_time, patient_note } = req.body || {};
  if (!doctor_id || !service_id || !appt_date || !appt_time) {
    return res.status(400).json({ error: 'Doctor, service, date and time are required.' });
  }
  if (!DAILY_SLOTS.includes(appt_time)) return res.status(400).json({ error: 'Invalid time slot.' });

  const clash = db
    .prepare(`SELECT id FROM appointments WHERE doctor_id = ? AND appt_date = ? AND appt_time = ? AND status != 'cancelled'`)
    .get(doctor_id, appt_date, appt_time);
  if (clash) return res.status(409).json({ error: 'This time slot was just booked. Please pick another.' });

  const info = db
    .prepare(
      `INSERT INTO appointments (patient_id, doctor_id, service_id, appt_date, appt_time, patient_note)
       VALUES (?,?,?,?,?,?)`
    )
    .run(req.user.id, doctor_id, service_id, appt_date, appt_time, patient_note || '');
  const row = db.prepare('SELECT * FROM appointments WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ appointment: withDetails(row) });
});

router.put('/:id/status', authRequired, roleRequired('doctor'), async (req, res) => {
  const { status } = req.body || {};
  if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  const appt = db.prepare('SELECT * FROM appointments WHERE id = ? AND doctor_id = ?').get(req.params.id, req.user.id);
  if (!appt) return res.status(404).json({ error: 'Appointment not found.' });
  db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, appt.id);
  const updated = withDetails(db.prepare('SELECT * FROM appointments WHERE id = ?').get(appt.id));

  // Auto-send a confirmation reminder (email + SMS) the moment a doctor confirms a visit.
  if (status === 'confirmed') {
    sendAppointmentReminder(updated).catch((e) => console.error('Reminder send failed:', e.message));
  }

  res.json({ appointment: updated });
});

// Doctor can manually (re)send a reminder for any of their appointments.
router.post('/:id/remind', authRequired, roleRequired('doctor'), async (req, res) => {
  const appt = db.prepare('SELECT * FROM appointments WHERE id = ? AND doctor_id = ?').get(req.params.id, req.user.id);
  if (!appt) return res.status(404).json({ error: 'Appointment not found.' });
  const result = await sendAppointmentReminder(withDetails(appt));
  res.json({ result, notifications: getNotificationsForAppointment(appt.id) });
});

// Hard delete — doctor only, for cleaning up cancelled/completed clutter.
router.delete('/:id', authRequired, roleRequired('doctor'), (req, res) => {
  const appt = db.prepare('SELECT * FROM appointments WHERE id = ? AND doctor_id = ?').get(req.params.id, req.user.id);
  if (!appt) return res.status(404).json({ error: 'Appointment not found.' });
  db.prepare('DELETE FROM appointments WHERE id = ?').run(appt.id);
  res.json({ ok: true });
});

router.put('/:id/cancel', authRequired, roleRequired('patient'), (req, res) => {
  const appt = db.prepare('SELECT * FROM appointments WHERE id = ? AND patient_id = ?').get(req.params.id, req.user.id);
  if (!appt) return res.status(404).json({ error: 'Appointment not found.' });
  if (['completed', 'cancelled'].includes(appt.status)) {
    return res.status(400).json({ error: 'This appointment can no longer be cancelled.' });
  }
  db.prepare(`UPDATE appointments SET status = 'cancelled' WHERE id = ?`).run(appt.id);
  res.json({ appointment: withDetails(db.prepare('SELECT * FROM appointments WHERE id = ?').get(appt.id)) });
});

module.exports = router;
