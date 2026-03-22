// middleware/auth.js
const jwt = require("jsonwebtoken");
const pool = require("../db/db");
require("dotenv").config();

const SECRET = process.env.JWT_SECRET || "SUPER_SECRET_KEY";

module.exports = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({ error: "Не авторизован" });
    }

    const token = authHeader.split(" ")[1];
    
    if (!token) {
      return res.status(401).json({ error: "Не авторизован" });
    }

    // Проверяем токен
    const decoded = jwt.verify(token, SECRET);
    
    // Получаем актуальные данные пользователя из БД
    const user = await pool.query(
      `SELECT id, name, email, role, is_blocked, blocked_until 
       FROM users WHERE id = $1`,
      [decoded.id]
    );

    if (user.rows.length === 0) {
      return res.status(401).json({ error: "Пользователь не найден" });
    }

    const userData = user.rows[0];

    // Проверяем, не заблокирован ли пользователь
    if (userData.is_blocked) {
      if (userData.blocked_until && new Date() < userData.blocked_until) {
        return res.status(403).json({ 
          error: "Ваш аккаунт заблокирован до " + userData.blocked_until 
        });
      } else if (userData.is_blocked) {
        // Если блокировка истекла, разблокируем
        await pool.query(
          "UPDATE users SET is_blocked = false WHERE id = $1",
          [userData.id]
        );
      }
    }

    req.user = userData;
    next();
    
  } catch (err) {
    console.error("Ошибка auth:", err);
    return res.status(401).json({ error: "Не авторизован" });
  }
};