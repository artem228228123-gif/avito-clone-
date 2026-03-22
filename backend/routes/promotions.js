// routes/promotions.js
const express = require("express");
const router = express.Router();
const pool = require("../db/db");
const auth = require("../middleware/auth");

// Доступные пакеты продвижения
const PROMOTION_PACKAGES = {
  vip: {
    name: "VIP объявление",
    price: 500,
    duration: 7, // дней
    description: "Объявление в топе списка, специальная метка"
  },
  urgent: {
    name: "Срочное",
    price: 300,
    duration: 3,
    description: "Поднятие в поиске, метка 'Срочно'"
  },
  highlight: {
    name: "Выделение",
    price: 200,
    duration: 7,
    description: "Выделение цветом в списке"
  }
};

// Получить доступные пакеты
router.get("/packages", (req, res) => {
  res.json(PROMOTION_PACKAGES);
});

// Активировать продвижение
router.post("/listing/:listingId", auth, async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    const { listingId } = req.params;
    const { type } = req.body; // vip, urgent, highlight

    const pkg = PROMOTION_PACKAGES[type];
    if (!pkg) {
      return res.status(400).json({ error: "Неверный тип продвижения" });
    }

    // Проверяем, что объявление принадлежит пользователю
    const listing = await client.query(
      "SELECT * FROM listings WHERE id = $1 AND user_id = $2",
      [listingId, req.user.id]
    );

    if (listing.rows.length === 0) {
      return res.status(404).json({ error: "Объявление не найдено" });
    }

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + pkg.duration);

    // Создаем запись о продвижении
    const promotion = await client.query(
      `INSERT INTO promotions (listing_id, type, start_date, end_date, payment_status, amount) 
       VALUES ($1, $2, $3, $4, 'paid', $5) RETURNING *`,
      [listingId, type, startDate, endDate, pkg.price]
    );

    // Здесь можно добавить интеграцию с платежной системой

    await client.query('COMMIT');

    res.status(201).json({
      message: `Продвижение "${pkg.name}" активировано до ${endDate.toLocaleDateString()}`,
      promotion: promotion.rows[0]
    });

  } catch (e) {
    await client.query('ROLLBACK');
    console.error("Ошибка активации продвижения:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  } finally {
    client.release();
  }
});

// Проверить статус продвижения объявления
router.get("/listing/:listingId/status", auth, async (req, res) => {
  try {
    const { listingId } = req.params;

    const result = await pool.query(`
      SELECT * FROM promotions 
      WHERE listing_id = $1 
        AND end_date > NOW() 
        AND payment_status = 'paid'
      ORDER BY end_date DESC
    `, [listingId]);

    const activePromotions = result.rows.map(p => ({
      type: p.type,
      name: PROMOTION_PACKAGES[p.type]?.name || p.type,
      end_date: p.end_date,
      days_left: Math.ceil((new Date(p.end_date) - new Date()) / (1000 * 60 * 60 * 24))
    }));

    res.json({
      has_active: activePromotions.length > 0,
      promotions: activePromotions
    });

  } catch (e) {
    console.error("Ошибка проверки статуса продвижения:", e);
    res.status(500).json({ error: "Ошибка сервера" });
  }
});

module.exports = router;