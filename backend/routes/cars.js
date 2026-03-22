const express = require("express");
const router = express.Router();
const pool = require("../db/db");

// ===== ПОИСК МАРОК ПО ПОДСТРОКЕ (для автодополнения) =====
router.get("/brands/search", async (req, res) => {
    try {
        const { q } = req.query;
        if (!q || q.length < 2) {
            return res.json([]);
        }
        
        const result = await pool.query(
            `SELECT id, name, country 
             FROM car_brands 
             WHERE name ILIKE $1 
             ORDER BY 
                CASE WHEN name ILIKE $2 THEN 1 ELSE 2 END,
                name 
             LIMIT 15`,
            [`%${q}%`, `${q}%`]
        );
        
        res.json(result.rows);
    } catch (e) {
        console.error("Ошибка поиска марок:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// ===== ПОИСК МОДЕЛЕЙ ПО ПОДСТРОКЕ (для автодополнения) =====
router.get("/models/search", async (req, res) => {
    try {
        const { q, brand_id } = req.query;
        if (!q || q.length < 2) {
            return res.json([]);
        }
        
        let query = `
            SELECT cm.id, cm.name, cm.cyrillic_name, cm.year_from, cm.year_to, 
                   cb.name as brand_name, cb.id as brand_id
            FROM car_models cm
            JOIN car_brands cb ON cm.brand_id = cb.id
            WHERE cm.name ILIKE $1 OR cm.cyrillic_name ILIKE $1
        `;
        const params = [`%${q}%`];
        
        if (brand_id) {
            query += ` AND cm.brand_id = $2`;
            params.push(brand_id);
        }
        
        query += ` ORDER BY 
            CASE WHEN cm.name ILIKE $${params.length + 1} THEN 1 ELSE 2 END,
            cm.name 
            LIMIT 15`;
        params.push(`${q}%`);
        
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (e) {
        console.error("Ошибка поиска моделей:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// ===== ПОЛУЧЕНИЕ ВСЕХ МАРОК =====
router.get("/brands", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT id, name, country FROM car_brands ORDER BY sort_order, name LIMIT 100"
        );
        res.json(result.rows);
    } catch (e) {
        console.error("Ошибка получения марок:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// ===== ПОЛУЧЕНИЕ МОДЕЛЕЙ ПО МАРКЕ =====
router.get("/models", async (req, res) => {
    try {
        const { brand_id } = req.query;
        
        let query = "SELECT id, name, year_from, year_to FROM car_models";
        const params = [];
        
        if (brand_id) {
            query += " WHERE brand_id = $1 ORDER BY name LIMIT 50";
            params.push(brand_id);
        } else {
            query += " ORDER BY name LIMIT 50";
        }
        
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (e) {
        console.error("Ошибка получения моделей:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

module.exports = router;