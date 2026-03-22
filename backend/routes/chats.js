// routes/chats.js
const express = require("express");
const router = express.Router();
const pool = require("../db/db");
const auth = require("../middleware/auth");

// Получить все чаты пользователя
router.get("/", auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        c.*,
        l.title as listing_title,
        l.price as listing_price,
        l.status as listing_status,
        (
          SELECT json_agg(
            json_build_object(
              'user_id', u.id,
              'user_name', u.name,
              'user_avatar', u.avatar
            )
          )
          FROM chat_participants cp
          JOIN users u ON cp.user_id = u.id
          WHERE cp.chat_id = c.id AND cp.user_id != $1
        ) as participants,
        (
          SELECT json_build_object(
            'id', m.id,
            'text', m.text,
            'user_id', m.user_id,
            'created_at', m.created_at,
            'is_read', m.is_read
          )
          FROM messages m
          WHERE m.chat_id = c.id
          ORDER BY m.created_at DESC
          LIMIT 1
        ) as last_message,
        (
          SELECT COUNT(*)
          FROM messages m
          WHERE m.chat_id = c.id 
            AND m.user_id != $1 
            AND m.is_read = false
            AND m.created_at > COALESCE(
              (SELECT last_read_at FROM chat_participants WHERE chat_id = c.id AND user_id = $1),
              '1970-01-01'
            )
        ) as unread_count
      FROM chats c
      LEFT JOIN listings l ON c.listing_id = l.id
      WHERE EXISTS (
        SELECT 1 FROM chat_participants 
        WHERE chat_id = c.id AND user_id = $1
      )
      ORDER BY c.updated_at DESC
    `, [req.user.id]);

    res.json(result.rows);

  } catch (e) {
    console.error("Ошибка получения чатов:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Создать новый чат
router.post("/", auth, async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    const { listing_id, user_id } = req.body; // user_id - кому пишем
    const current_user_id = req.user.id;

    // Проверяем, существует ли уже чат между этими пользователями по этому объявлению
    const existingChat = await client.query(`
      SELECT c.* 
      FROM chats c
      JOIN chat_participants cp1 ON c.id = cp1.chat_id
      JOIN chat_participants cp2 ON c.id = cp2.chat_id
      WHERE c.listing_id = $1 
        AND cp1.user_id = $2 
        AND cp2.user_id = $3
    `, [listing_id, current_user_id, user_id]);

    if (existingChat.rows.length > 0) {
      return res.json({ chat_id: existingChat.rows[0].id, exists: true });
    }

    // Создаем новый чат
    const chatResult = await client.query(
      "INSERT INTO chats (listing_id) VALUES ($1) RETURNING *",
      [listing_id]
    );

    const chat_id = chatResult.rows[0].id;

    // Добавляем участников
    await client.query(
      "INSERT INTO chat_participants (chat_id, user_id) VALUES ($1, $2), ($1, $3)",
      [chat_id, current_user_id, user_id]
    );

    await client.query('COMMIT');

    res.status(201).json({ chat_id, exists: false });

  } catch (e) {
    await client.query('ROLLBACK');
    console.error("Ошибка создания чата:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  } finally {
    client.release();
  }
});

// Получить сообщения чата
router.get("/:chatId/messages", auth, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    // Проверяем, является ли пользователь участником чата
    const participantCheck = await pool.query(
      "SELECT * FROM chat_participants WHERE chat_id = $1 AND user_id = $2",
      [chatId, req.user.id]
    );

    if (participantCheck.rows.length === 0) {
      return res.status(403).json({ error: "Нет доступа к чату" });
    }

    // Получаем сообщения
    const messages = await pool.query(`
      SELECT 
        m.*,
        u.name as user_name,
        u.avatar as user_avatar
      FROM messages m
      JOIN users u ON m.user_id = u.id
      WHERE m.chat_id = $1
      ORDER BY m.created_at DESC
      LIMIT $2 OFFSET $3
    `, [chatId, limit, offset]);

    // Помечаем сообщения как прочитанные
    await pool.query(`
      UPDATE messages 
      SET is_read = true 
      WHERE chat_id = $1 AND user_id != $2 AND is_read = false
    `, [chatId, req.user.id]);

    // Обновляем время последнего прочтения
    await pool.query(`
      UPDATE chat_participants 
      SET last_read_at = CURRENT_TIMESTAMP 
      WHERE chat_id = $1 AND user_id = $2
    `, [chatId, req.user.id]);

    res.json({
      messages: messages.rows.reverse(),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });

  } catch (e) {
    console.error("Ошибка получения сообщений:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Отправить сообщение
router.post("/:chatId/messages", auth, async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    const { chatId } = req.params;
    const { text } = req.body;
    const user_id = req.user.id;

    // Проверяем, является ли пользователь участником чата
    const participantCheck = await client.query(
      "SELECT * FROM chat_participants WHERE chat_id = $1 AND user_id = $2",
      [chatId, user_id]
    );

    if (participantCheck.rows.length === 0) {
      return res.status(403).json({ error: "Нет доступа к чату" });
    }

    // Создаем сообщение
    const messageResult = await client.query(
      `INSERT INTO messages (chat_id, user_id, text) 
       VALUES ($1, $2, $3) RETURNING *`,
      [chatId, user_id, text]
    );

    // Обновляем время чата
    await client.query(
      "UPDATE chats SET updated_at = CURRENT_TIMESTAMP WHERE id = $1",
      [chatId]
    );

    await client.query('COMMIT');

    res.status(201).json(messageResult.rows[0]);

  } catch (e) {
    await client.query('ROLLBACK');
    console.error("Ошибка отправки сообщения:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  } finally {
    client.release();
  }
});

// Получить информацию о чате
router.get("/:chatId", auth, async (req, res) => {
  try {
    const { chatId } = req.params;

    const result = await pool.query(`
      SELECT 
        c.*,
        l.title as listing_title,
        l.price as listing_price,
        l.status as listing_status,
        (
          SELECT json_agg(
            json_build_object(
              'id', u.id,
              'name', u.name,
              'avatar', u.avatar
            )
          )
          FROM chat_participants cp
          JOIN users u ON cp.user_id = u.id
          WHERE cp.chat_id = c.id
        ) as participants
      FROM chats c
      LEFT JOIN listings l ON c.listing_id = l.id
      WHERE c.id = $1
    `, [chatId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Чат не найден" });
    }

    res.json(result.rows[0]);

  } catch (e) {
    console.error("Ошибка получения информации о чате:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

module.exports = router;