require('dotenv').config();
const express = require('express');
const path = require('path');

require('./src/db/seed'); // runs once, no-ops if data already exists

const app = express();
app.use(express.json());

app.use('/api/auth', require('./src/routes/auth.routes'));
app.use('/api/services', require('./src/routes/services.routes'));
app.use('/api/doctors', require('./src/routes/doctors.routes'));
app.use('/api/appointments', require('./src/routes/appointments.routes'));
app.use('/api/patients', require('./src/routes/patients.routes'));
app.use('/api/reviews', require('./src/routes/reviews.routes'));
app.use('/api/gallery', require('./src/routes/gallery.routes'));

app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found.' });
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

// Catches multer errors (bad file type, too large) and anything else that
// reaches next(err), so API clients always get JSON instead of an HTML crash page.
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 400;
  res.status(status).json({ error: err.message || 'Something went wrong.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Dental Care Platform running at http://localhost:${PORT}`);
});
