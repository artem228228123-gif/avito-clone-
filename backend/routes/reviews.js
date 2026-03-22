// routes/reviews.js
const express = require("express");
const router = express.Router();
const pool = require("../db/db");
const auth = require("../middleware/auth");

// Получить отзывы о пользователе
router.get("/user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const reviews = await pool.query(`
      SELECT 
        r.*,
        u.name as from_user_name,
        u.avatar as from_user_avatar,
        l.title as listing_title
      FROM reviews r
      LEFT JOIN users u ON r.from_user_id = u.id
      LEFT JOIN listings l ON r.listing_id = l.id
      WHERE r.to_user_id = $1
      ORDER BY r.created_at DESC
      LIMIT $2 OFFSET $3
    `, [userId, limit, offset]);

    const total = await pool.query(
      "SELECT COUNT(*) FROM reviews WHERE to_user_id = $1",
      [userId]
    );

    res.json({
      reviews: reviews.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(total.rows[0].count),
        pages: Math.ceil(total.rows[0].count / limit)
      }
    });

  } catch (e) {
    console.error("Ошибка получения отзывов:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Создать отзыв
router.post("/", auth, async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    const { to_user_id, listing_id, rating, comment } = req.body;
    const from_user_id = req.user.id;

    // Проверка, что пользователь не оставляет отзыв сам себе
    if (from_user_id === to_user_id) {
      return res.status(400).json({ error: "Нельзя оставить отзыв самому себе" });
    }

    // Проверка, что отзыв еще не оставлен
    const existingReview = await client.query(
      "SELECT * FROM reviews WHERE from_user_id = $1 AND to_user_id = $2 AND listing_id = $3",
      [from_user_id, to_user_id, listing_id]
    );

    if (existingReview.rows.length > 0) {
      return res.status(400).json({ error: "Вы уже оставили отзыв" });
    }

    // Создаем отзыв
    const reviewResult = await client.query(
      `INSERT INTO reviews (from_user_id, to_user_id, listing_id, rating, comment) 
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [from_user_id, to_user_id, listing_id, rating, comment]
    );

    // Обновляем рейтинг пользователя
    await client.query(`
      UPDATE users 
      SET rating = (
        SELECT AVG(rating)::DECIMAL(3,2) 
        FROM reviews 
        WHERE to_user_id = $1
      ),
      reviews_count = (
        SELECT COUNT(*) 
        FROM reviews 
        WHERE to_user_id = $1
      )
      WHERE id = $1
    `, [to_user_id]);

    await client.query('COMMIT');

    res.status(201).json(reviewResult.rows[0]);

  } catch (e) {
    await client.query('ROLLBACK');
    console.error("Ошибка создания отзыва:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  } finally {
    client.release();
  }
});

// Обновить отзыв
router.put("/:id", auth, async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    const { id } = req.params;
    const { rating, comment } = req.body;
    const from_user_id = req.user.id;

    // Проверка, что отзыв принадлежит пользователю
    const reviewCheck = await client.query(
      "SELECT * FROM reviews WHERE id = $1 AND from_user_id = $2",
      [id, from_user_id]
    );

    if (reviewCheck.rows.length === 0) {
      return res.status(403).json({ error: "Нет прав на редактирование" });
    }

    // Обновляем отзыв
    const reviewResult = await client.query(
      `UPDATE reviews 
       SET rating = $1, comment = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3 RETURNING *`,
      [rating, comment, id]
    );

    const to_user_id = reviewCheck.rows[0].to_user_id;

    // Обновляем рейтинг пользователя
    await client.query(`
      UPDATE users 
      SET rating = (
        SELECT AVG(rating)::DECIMAL(3,2) 
        FROM reviews 
        WHERE to_user_id = $1
      )
      WHERE id = $1
    `, [to_user_id]);

    await client.query('COMMIT');

    res.json(reviewResult.rows[0]);

  } catch (e) {
    await client.query('ROLLBACK');
    console.error("Ошибка обновления отзыва:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  } finally {
    client.release();
  }
});

// Удалить отзыв
router.delete("/:id", auth, async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    const { id } = req.params;
    const from_user_id = req.user.id;

    // Получаем информацию об отзыве
    const review = await client.query(
      "SELECT * FROM reviews WHERE id = $1 AND from_user_id = $2",
      [id, from_user_id]
    );

    if (review.rows.length === 0) {
      return res.status(403).json({ error: "Нет прав на удаление" });
    }

    const to_user_id = review.rows[0].to_user_id;

    // Удаляем отзыв
    await client.query("DELETE FROM reviews WHERE id = $1", [id]);

    // Обновляем рейтинг пользователя
    await client.query(`
      UPDATE users 
      SET rating = COALESCE((
        SELECT AVG(rating)::DECIMAL(3,2) 
        FROM reviews 
        WHERE to_user_id = $1
      ), 0),
      reviews_count = (
        SELECT COUNT(*) 
        FROM reviews 
        WHERE to_user_id = $1
      )
      WHERE id = $1
    `, [to_user_id]);

    await client.query('COMMIT');

    res.json({ message: "Отзыв удален" });

  } catch (e) {
    await client.query('ROLLBACK');
    console.error("Ошибка удаления отзыва:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  } finally {
    client.release();
  }
});

module.exports = router;