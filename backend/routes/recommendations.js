const express = require("express");
const router = express.Router();
const pool = require("../db/db");

// ===== РЕКОМЕНДАЦИИ НА ОСНОВЕ ПОИСКА =====
router.get("/", async (req, res) => {
    try {
        const { userId, searchQuery, category, limit = 20 } = req.query;
        
        if (searchQuery && userId) {
            await pool.query(
                `INSERT INTO search_history (user_id, query, category, created_at) 
                 VALUES ($1, $2, $3, NOW())`,
                [userId, searchQuery, category]
            );
        }
        
        const userHistory = await pool.query(
            `SELECT query, category FROM search_history 
             WHERE user_id = $1 
             ORDER BY created_at DESC 
             LIMIT 10`,
            [userId || 0]
        );
        
        let recommendations;
        
        if (userHistory.rows.length > 0) {
            const searchTerms = userHistory.rows.map(r => r.query).join(' ');
            const categories = userHistory.rows.map(r => r.category).filter(Boolean);
            
            recommendations = await pool.query(
                `SELECT 
                    l.*,
                    c.name as category_name,
                    u.name as user_name,
                    u.avatar as user_avatar,
                    u.rating as user_rating,
                    u.reviews_count,
                    (
                        SELECT json_agg(
                            json_build_object('id', i.id, 'url', i.image_url)
                            ORDER BY i.is_main DESC, i.id
                        )
                        FROM listing_images i
                        WHERE i.listing_id = l.id
                    ) as images,
                    ts_rank(to_tsvector('russian', l.title || ' ' || l.description), 
                           plainto_tsquery('russian', $1)) as rank
                FROM listings l
                LEFT JOIN categories c ON l.category_id = c.id
                LEFT JOIN users u ON l.user_id = u.id
                WHERE l.status = 'active'
                    ${categories.length > 0 ? 'AND l.category_id = ANY($2)' : ''}
                ORDER BY rank DESC, l.created_at DESC
                LIMIT $3`,
                categories.length > 0 
                    ? [searchTerms, categories, limit]
                    : [searchTerms, limit]
            );
        } else {
            recommendations = await pool.query(
                `SELECT 
                    l.*,
                    c.name as category_name,
                    u.name as user_name,
                    u.avatar as user_avatar,
                    u.rating as user_rating,
                    u.reviews_count,
                    (
                        SELECT json_agg(
                            json_build_object('id', i.id, 'url', i.image_url)
                            ORDER BY i.is_main DESC, i.id
                        )
                        FROM listing_images i
                        WHERE i.listing_id = l.id
                    ) as images
                FROM listings l
                LEFT JOIN categories c ON l.category_id = c.id
                LEFT JOIN users u ON l.user_id = u.id
                WHERE l.status = 'active'
                ORDER BY l.views_count DESC, l.created_at DESC
                LIMIT $1`,
                [limit]
            );
        }
        
        res.json(recommendations.rows);
        
    } catch (e) {
        console.error("Ошибка рекомендаций:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

module.exports = router;