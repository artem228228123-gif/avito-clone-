const express = require("express");
const router = express.Router();
const pool = require("../db/db");

// Получить все города
router.get("/", async (req, res) => {
    try {
        const { search } = req.query;
        
        let query = `
            SELECT id, name, region, latitude, longitude, population 
            FROM cities 
            WHERE is_active = true
        `;
        
        const params = [];
        
        if (search) {
            query += ` AND name ILIKE $1`;
            params.push(`%${search}%`);
        }
        
        query += ` ORDER BY population DESC NULLS LAST, name LIMIT 100`;
        
        const result = await pool.query(query, params);
        res.json(result.rows);
        
    } catch (e) {
        console.error("Ошибка получения городов:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// Получить город по названию
router.get("/:name", async (req, res) => {
    try {
        const { name } = req.params;
        
        const result = await pool.query(
            "SELECT * FROM cities WHERE name ILIKE $1",
            [name]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Город не найден" });
        }
        
        res.json(result.rows[0]);
        
    } catch (e) {
        console.error("Ошибка получения города:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

module.exports = router;