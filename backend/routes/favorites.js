// routes/favorites.js
const express = require("express");
const router = express.Router();
const pool = require("../db/db");
const auth = require("../middleware/auth");

// Получить избранные объявления пользователя
router.get("/", auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        l.*,
        c.name as category_name,
        u.name as user_name,
        u.avatar as user_avatar,
        u.rating as user_rating,
        f.created_at as favorited_at,
        (
          SELECT json_agg(image_url) 
          FROM listing_images 
          WHERE listing_id = l.id
        ) as images
      FROM favorites f
      JOIN listings l ON f.listing_id = l.id
      JOIN categories c ON l.category_id = c.id
      JOIN users u ON l.user_id = u.id
      WHERE f.user_id = $1
      ORDER BY f.created_at DESC
    `, [req.user.id]);

    res.json(result.rows);

  } catch (e) {
    console.error("Ошибка получения избранного:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Добавить в избранное
router.post("/:listingId", auth, async (req, res) => {
  try {
    const { listingId } = req.params;

    await pool.query(
      "INSERT INTO favorites (user_id, listing_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [req.user.id, listingId]
    );

    res.status(201).json({ message: "Добавлено в избранное" });

  } catch (e) {
    console.error("Ошибка добавления в избранное:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Удалить из избранного
router.delete("/:listingId", auth, async (req, res) => {
  try {
    const { listingId } = req.params;

    await pool.query(
      "DELETE FROM favorites WHERE user_id = $1 AND listing_id = $2",
      [req.user.id, listingId]
    );

    res.json({ message: "Удалено из избранного" });

  } catch (e) {
    console.error("Ошибка удаления из избранного:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Проверить, в избранном ли объявление
router.get("/check/:listingId", auth, async (req, res) => {
  try {
    const { listingId } = req.params;

    const result = await pool.query(
      "SELECT * FROM favorites WHERE user_id = $1 AND listing_id = $2",
      [req.user.id, listingId]
    );

    res.json({ isFavorite: result.rows.length > 0 });

  } catch (e) {
    console.error("Ошибка проверки избранного:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

module.exports = router;