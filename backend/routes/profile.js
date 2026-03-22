// routes/profile.js
const express = require("express");
const router = express.Router();
const pool = require("../db/db");
const auth = require("../middleware/auth");
const { uploadAvatar } = require("../middleware/upload");

// Получить профиль текущего пользователя
router.get("/me", auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id, name, email, phone, avatar, city, about, 
        rating, reviews_count, listings_count, created_at, last_seen
      FROM users 
      WHERE id = $1
    `, [req.user.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Пользователь не найден" });
    }

    res.json(result.rows[0]);

  } catch (e) {
    console.error("Ошибка получения профиля:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Получить публичный профиль пользователя по ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT 
        id, name, avatar, city, about, rating, reviews_count, 
        listings_count, created_at, last_seen
      FROM users 
      WHERE id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Пользователь не найден" });
    }

    res.json(result.rows[0]);

  } catch (e) {
    console.error("Ошибка получения профиля:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Обновить профиль
router.put("/me", auth, async (req, res) => {
  try {
    const { name, phone, city, about } = req.body;

    const result = await pool.query(`
      UPDATE users 
      SET name = COALESCE($1, name),
          phone = COALESCE($2, phone),
          city = COALESCE($3, city),
          about = COALESCE($4, about)
      WHERE id = $5 
      RETURNING id, name, email, phone, avatar, city, about
    `, [name, phone, city, about, req.user.id]);

    res.json(result.rows[0]);

  } catch (e) {
    console.error("Ошибка обновления профиля:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Загрузить аватар
router.post("/me/avatar", auth, (req, res) => {
  uploadAvatar(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }

    try {
      const avatarUrl = "/uploads/avatars/" + req.file.filename;

      await pool.query(
        "UPDATE users SET avatar = $1 WHERE id = $2",
        [avatarUrl, req.user.id]
      );

      res.json({ avatar: avatarUrl });

    } catch (e) {
      console.error("Ошибка загрузки аватара:", e);
      res.status(500).json({ error: "Ошибка сервера" });
    }
  });
});

// Получить объявления пользователя с фильтром по статусу
router.get("/:id/listings", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.query; // active, inactive, moderation, all

    let query = `
      SELECT 
        l.*,
        c.name as category_name,
        (SELECT json_agg(image_url) FROM listing_images WHERE listing_id = l.id) as images
      FROM listings l
      LEFT JOIN categories c ON l.category_id = c.id
      WHERE l.user_id = $1
    `;
    
    const params = [id];

    if (status && status !== 'all') {
      query += ` AND l.status = $2`;
      params.push(status);
    }

    query += ` ORDER BY l.created_at DESC`;

    const result = await pool.query(query, params);

    res.json({
      user_id: id,
      total: result.rows.length,
      listings: result.rows
    });

  } catch (e) {
    console.error("Ошибка получения объявлений пользователя:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

module.exports = router;