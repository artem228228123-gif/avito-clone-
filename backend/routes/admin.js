// routes/admin.js
const express = require("express");
const router = express.Router();
const pool = require("../db/db");
const auth = require("../middleware/auth");
const { admin } = require("../middleware/roles");

// Статистика для админа
router.get("/stats", auth, admin, async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM users WHERE created_at > NOW() - INTERVAL '1 day') as new_users_today,
        (SELECT COUNT(*) FROM listings) as total_listings,
        (SELECT COUNT(*) FROM listings WHERE status = 'moderation') as pending_moderation,
        (SELECT COUNT(*) FROM listings WHERE status = 'active') as active_listings,
        (SELECT COUNT(*) FROM listings WHERE created_at > NOW() - INTERVAL '1 day') as new_listings_today,
        (SELECT COUNT(*) FROM complaints WHERE status = 'pending') as pending_complaints,
        (SELECT COUNT(*) FROM messages WHERE created_at > NOW() - INTERVAL '1 day') as messages_today,
        (SELECT ROUND(AVG(rating)::numeric, 2) FROM reviews) as avg_rating
    `);

    res.json(stats.rows[0]);

  } catch (e) {
    console.error("Ошибка получения статистики:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Управление пользователями
router.get("/users", auth, admin, async (req, res) => {
  try {
    const { search, role, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        id, name, email, phone, role, rating, reviews_count, 
        listings_count, created_at, last_seen, is_blocked, blocked_until
      FROM users
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 1;

    if (search) {
      query += ` AND (name ILIKE $${paramCount} OR email ILIKE $${paramCount})`;
      params.push(`%${search}%`);
      paramCount++;
    }

    if (role) {
      query += ` AND role = $${paramCount}`;
      params.push(role);
      paramCount++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount+1}`;
    params.push(limit, offset);

    const users = await pool.query(query, params);
    
    const total = await pool.query("SELECT COUNT(*) FROM users");

    res.json({
      users: users.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(total.rows[0].count)
      }
    });

  } catch (e) {
    console.error("Ошибка получения пользователей:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Блокировка пользователя
router.put("/users/:userId/block", auth, admin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { days, reason } = req.body;

    let blocked_until = null;
    if (days) {
      blocked_until = new Date();
      blocked_until.setDate(blocked_until.getDate() + days);
    }

    await pool.query(
      `UPDATE users 
       SET is_blocked = true, 
           blocked_until = $1,
           moderation_status = 'blocked'
       WHERE id = $2`,
      [blocked_until, userId]
    );

    // Уведомление пользователю
    await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, data)
       VALUES ($1, 'account_blocked', 'Аккаунт заблокирован', 
               'Ваш аккаунт заблокирован' || CASE WHEN $2 IS NOT NULL 
               THEN ' до ' || $2::text ELSE '' END,
               jsonb_build_object('reason', $3))`,
      [userId, blocked_until, reason]
    );

    res.json({ message: "Пользователь заблокирован" });

  } catch (e) {
    console.error("Ошибка блокировки пользователя:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Разблокировка пользователя
router.put("/users/:userId/unblock", auth, admin, async (req, res) => {
  try {
    const { userId } = req.params;

    await pool.query(
      `UPDATE users 
       SET is_blocked = false, 
           blocked_until = null,
           moderation_status = 'approved'
       WHERE id = $1`,
      [userId]
    );

    res.json({ message: "Пользователь разблокирован" });

  } catch (e) {
    console.error("Ошибка разблокировки пользователя:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Назначение модератора
router.put("/users/:userId/make-moderator", auth, admin, async (req, res) => {
  try {
    const { userId } = req.params;

    await pool.query(
      "UPDATE users SET role = 'moderator' WHERE id = $1",
      [userId]
    );

    res.json({ message: "Пользователь назначен модератором" });

  } catch (e) {
    console.error("Ошибка назначения модератора:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Получение всех жалоб
router.get("/complaints", auth, admin, async (req, res) => {
  try {
    const { status = 'pending' } = req.query;

    const result = await pool.query(`
      SELECT 
        c.*,
        u1.name as complainant_name,
        u2.name as complainant_email,
        l.title as listing_title,
        l.user_id as listing_owner_id,
        u3.name as listing_owner_name
      FROM complaints c
      LEFT JOIN users u1 ON c.complainant_id = u1.id
      LEFT JOIN listings l ON c.listing_id = l.id
      LEFT JOIN users u3 ON l.user_id = u3.id
      WHERE c.status = $1
      ORDER BY c.created_at DESC
    `, [status]);

    res.json(result.rows);

  } catch (e) {
    console.error("Ошибка получения жалоб:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Решение по жалобе
router.put("/complaints/:id/resolve", auth, admin, async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    const { id } = req.params;
    const { action, comment } = req.body; // action: 'ignore', 'warn', 'block', 'delete'

    // Обновляем жалобу
    await client.query(
      `UPDATE complaints 
       SET status = 'resolved', 
           resolved_by = $1, 
           resolved_at = CURRENT_TIMESTAMP,
           description = description || '\nРешение: ' || $2
       WHERE id = $3`,
      [req.user.id, comment, id]
    );

    // Получаем информацию о жалобе
    const complaint = await client.query(
      "SELECT * FROM complaints WHERE id = $1",
      [id]
    );

    if (action === 'delete' && complaint.rows[0].listing_id) {
      // Удаляем объявление
      await client.query(
        "UPDATE listings SET status = 'deleted' WHERE id = $1",
        [complaint.rows[0].listing_id]
      );
    }

    await client.query('COMMIT');

    res.json({ message: "Жалоба обработана" });

  } catch (e) {
    await client.query('ROLLBACK');
    console.error("Ошибка обработки жалобы:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  } finally {
    client.release();
  }
});

module.exports = router;