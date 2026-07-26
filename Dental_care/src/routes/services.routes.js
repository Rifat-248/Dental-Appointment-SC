const express = require('express');
const db = require('../db/database');
const { authRequired, roleRequired } = require('../middleware/auth');

const router = express.Router();

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM services WHERE active = 1 ORDER BY id').all();
  res.json({ services: rows });
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Service not found.' });
  res.json({ service: row });
});

router.post('/', authRequired, roleRequired('doctor'), (req, res) => {
  const b = req.body || {};
  const required = ['name_en', 'name_bn', 'short_en', 'short_bn', 'detail_en', 'detail_bn', 'treats_en', 'treats_bn', 'price', 'duration_minutes'];
  for (const f of required) {
    if (b[f] === undefined || b[f] === '') return res.status(400).json({ error: `Field "${f}" is required.` });
  }
  const info = db
    .prepare(`INSERT INTO services (name_en,name_bn,short_en,short_bn,detail_en,detail_bn,treats_en,treats_bn,price,duration_minutes,icon)
              VALUES (@name_en,@name_bn,@short_en,@short_bn,@detail_en,@detail_bn,@treats_en,@treats_bn,@price,@duration_minutes,@icon)`)
    .run({ icon: 'tooth', ...b });
  res.status(201).json({ service: db.prepare('SELECT * FROM services WHERE id = ?').get(info.lastInsertRowid) });
});

router.put('/:id', authRequired, roleRequired('doctor'), (req, res) => {
  const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Service not found.' });
  const merged = { ...existing, ...req.body, id: existing.id };
  db.prepare(`UPDATE services SET name_en=@name_en,name_bn=@name_bn,short_en=@short_en,short_bn=@short_bn,
              detail_en=@detail_en,detail_bn=@detail_bn,treats_en=@treats_en,treats_bn=@treats_bn,
              price=@price,duration_minutes=@duration_minutes,icon=@icon,active=@active WHERE id=@id`).run(merged);
  res.json({ service: db.prepare('SELECT * FROM services WHERE id = ?').get(existing.id) });
});

router.delete('/:id', authRequired, roleRequired('doctor'), (req, res) => {
  const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Service not found.' });
  db.prepare('UPDATE services SET active = 0 WHERE id = ?').run(existing.id);
  res.json({ ok: true });
});

module.exports = router;
