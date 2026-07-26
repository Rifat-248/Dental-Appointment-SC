const db = require('../db/database');

let transporter = null;
function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST) return null;
  const nodemailer = require('nodemailer');
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
  });
  return transporter;
}

function logNotification({ appointment_id, channel, recipient, status, message }) {
  db.prepare(
    `INSERT INTO notifications (appointment_id, channel, recipient, status, message) VALUES (?,?,?,?,?)`
  ).run(appointment_id, channel, recipient || '', status, message);
}

/**
 * Sends (or simulates) an email reminder for an appointment.
 * Configure SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / SMTP_FROM in .env
 * to send real emails. Without those set, the reminder is logged instead of
 * sent, so the whole feature works out of the box in a demo/dev environment.
 */
async function sendAppointmentEmail(appointment, subject, bodyText) {
  const to = appointment.patient.email;
  const t = getTransporter();
  if (!t) {
    console.log(`[email:simulated] to=${to} subject="${subject}"`);
    logNotification({ appointment_id: appointment.id, channel: 'email', recipient: to, status: 'simulated', message: subject });
    return { simulated: true };
  }
  try {
    await t.sendMail({ from: process.env.SMTP_FROM || 'no-reply@smilearchdental.test', to, subject, text: bodyText });
    logNotification({ appointment_id: appointment.id, channel: 'email', recipient: to, status: 'sent', message: subject });
    return { sent: true };
  } catch (e) {
    logNotification({ appointment_id: appointment.id, channel: 'email', recipient: to, status: 'failed', message: e.message });
    return { failed: true, error: e.message };
  }
}

/**
 * Sends (or simulates) an SMS reminder. No SMS gateway is wired up by
 * default (that needs a paid provider like Twilio). This logs the attempt
 * so the UI and database behave exactly as they would with a real
 * provider — plug your provider's API call in where marked below.
 */
async function sendAppointmentSms(appointment, message) {
  const to = appointment.patient.phone;
  if (!to) {
    logNotification({ appointment_id: appointment.id, channel: 'sms', recipient: '', status: 'failed', message: 'No phone number on file.' });
    return { failed: true, error: 'No phone number on file.' };
  }
  // TODO: plug in a real SMS provider here, e.g. Twilio:
  // const client = require('twilio')(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);
  // await client.messages.create({ to, from: process.env.TWILIO_FROM, body: message });
  console.log(`[sms:simulated] to=${to} message="${message}"`);
  logNotification({ appointment_id: appointment.id, channel: 'sms', recipient: to, status: 'simulated', message });
  return { simulated: true };
}

async function sendAppointmentReminder(appointment, lang = 'en') {
  const dateLabel = appointment.appt_date;
  const subjectEn = `Appointment reminder — ${dateLabel} at ${appointment.appt_time}`;
  const bodyEn = `Hi ${appointment.patient.name}, this is a reminder for your ${appointment.service.name_en} appointment with ${appointment.doctor.name} on ${dateLabel} at ${appointment.appt_time}.`;
  const smsEn = `Reminder: ${appointment.service.name_en} appointment on ${dateLabel} at ${appointment.appt_time} with ${appointment.doctor.name}.`;

  const [emailResult, smsResult] = await Promise.all([
    sendAppointmentEmail(appointment, subjectEn, bodyEn),
    sendAppointmentSms(appointment, smsEn)
  ]);
  return { email: emailResult, sms: smsResult };
}

function getNotificationsForAppointment(appointmentId) {
  return db.prepare('SELECT * FROM notifications WHERE appointment_id = ? ORDER BY created_at DESC').all(appointmentId);
}

module.exports = { sendAppointmentReminder, getNotificationsForAppointment };
