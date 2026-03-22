// routes/complaints.js
const express = require("express");
const router = express.Router();
const pool = require("../db/db");
const auth = require("../middleware/auth");

// Подать жалобу на объявление
router.post("/listing/:listingId", auth, async (req, res) => {
  try {
    const { listingId } = req.params;
    const { reason, description } = req.body;

    // Проверяем, не подавал ли уже жалобу
    const existing = await pool.query(
      "SELECT * FROM complaints WHERE complainant_id = $1 AND listing_id = $2 AND status = 'pending'",
      [req.user.id, listingId]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: "Вы уже подали жалобу на это объявление" });
    }

    // Создаем жалобу
    await pool.query(
      `INSERT INTO complaints (complainant_id, listing_id, reason, description) 
       VALUES ($1, $2, $3, $4)`,
      [req.user.id, listingId, reason, description]
    );

    // Уведомляем администраторов
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, data)
       SELECT id, 'complaint', 'Новая жалоба', 
              'Поступила жалоба на объявление',
              jsonb_build_object('complaint_id', currval('complaints_id_seq'))
       FROM users WHERE role = 'admin'`
    );

    res.status(201).json({ message: "Жалоба отправлена" });

  } catch (e) {
    console.error("Ошибка при подаче жалобы:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Получить мои жалобы
router.get("/my", auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        c.*,
        l.title as listing_title
      FROM complaints c
      LEFT JOIN listings l ON c.listing_id = l.id
      WHERE c.complainant_id = $1
      ORDER BY c.created_at DESC
    `, [req.user.id]);

    res.json(result.rows);

  } catch (e) {
    console.error("Ошибка получения жалоб:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

module.exports = router;