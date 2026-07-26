const express = require('express');
const fs = require('fs');
const path = require('path');
const db = require('../db/database');
const { authRequired, roleRequired } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM gallery ORDER BY sort_order ASC, created_at DESC').all();
  res.json({ gallery: rows });
});

router.post('/', authRequired, roleRequired('doctor'), upload.single('image'), (req, res) => {
  const b = req.body || {};
  if (!req.file) return res.status(400).json({ error: 'An image file is required.' });
  if (!b.caption_en || !b.caption_bn) {
    fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: 'Caption (EN & BN) is required.' });
  }
  const imagePath = `/uploads/${req.file.filename}`;
  const info = db
    .prepare(
      `INSERT INTO gallery (doctor_id, image_path, caption_en, caption_bn, detail_en, detail_bn, sort_order)
       VALUES (?,?,?,?,?,?,?)`
    )
    .run(req.user.id, imagePath, b.caption_en, b.caption_bn, b.detail_en || '', b.detail_bn || '', Number(b.sort_order) || 0);
  res.status(201).json({ item: db.prepare('SELECT * FROM gallery WHERE id = ?').get(info.lastInsertRowid) });
});

router.delete('/:id', authRequired, roleRequired('doctor'), (req, res) => {
  const item = db.prepare('SELECT * FROM gallery WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Gallery item not found.' });
  if (item.image_path) {
    const filePath = path.join(__dirname, '..', '..', 'public', item.image_path.replace(/^\//, ''));
    fs.unlink(filePath, () => {});
  }
  db.prepare('DELETE FROM gallery WHERE id = ?').run(item.id);
  res.json({ ok: true });
});

module.exports = router;
