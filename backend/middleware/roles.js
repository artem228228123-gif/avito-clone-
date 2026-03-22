// middleware/roles.js

// Проверка на администратора
const admin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: "Не авторизован" });
  }
  
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: "Требуются права администратора" });
  }
  
  next();
};

// Проверка на модератора или администратора
const moderator = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: "Не авторизован" });
  }
  
  if (req.user.role !== 'admin' && req.user.role !== 'moderator') {
    return res.status(403).json({ error: "Недостаточно прав" });
  }
  
  next();
};

// Проверка владельца ресурса или администратора
const ownerOrAdmin = (resourceType) => async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Не авторизован" });
    }

    // Администратор может всё
    if (req.user.role === 'admin') {
      return next();
    }

    const pool = require("../db/db");
    let resource;

    // Проверяем владельца в зависимости от типа ресурса
    if (resourceType === 'listing') {
      resource = await pool.query(
        "SELECT user_id FROM listings WHERE id = $1",
        [req.params.id]
      );
      
      if (resource.rows.length === 0) {
        return res.status(404).json({ error: "Объявление не найдено" });
      }

      if (resource.rows[0].user_id !== req.user.id) {
        return res.status(403).json({ error: "Это не ваше объявление" });
      }
    }

    if (resourceType === 'review') {
      resource = await pool.query(
        "SELECT from_user_id FROM reviews WHERE id = $1",
        [req.params.id]
      );
      
      if (resource.rows.length === 0) {
        return res.status(404).json({ error: "Отзыв не найден" });
      }

      if (resource.rows[0].from_user_id !== req.user.id) {
        return res.status(403).json({ error: "Это не ваш отзыв" });
      }
    }

    next();

  } catch (err) {
    console.error("Ошибка проверки владельца:", err);
    res.status(500).json({ error: "Ошибка сервера" });
  }
};

module.exports = { admin, moderator, ownerOrAdmin };