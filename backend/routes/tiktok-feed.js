const express = require("express");
const router = express.Router();
const pool = require("../db/db");

// ===== TIKTOK-ЛЕНТА ОБЪЯВЛЕНИЙ =====
router.get("/feed", async (req, res) => {
    try {
        const { userId, type = 'recommended', category, search, page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;
        
        let query = `
            SELECT 
                l.*,
                c.name as category_name,
                u.id as user_id,
                u.name as user_name,
                u.avatar as user_avatar,
                u.rating as user_rating,
                u.reviews_count,
                u.city as user_city,
                COALESCE(
                    (
                        SELECT json_agg(
                            json_build_object(
                                'id', i.id, 
                                'url', i.image_url,
                                'is_main', i.is_main
                            )
                            ORDER BY i.is_main DESC, i.id
                        )
                        FROM listing_images i
                        WHERE i.listing_id = l.id
                    ), '[]'::json
                ) as images,
                (
                    SELECT COUNT(*) FROM favorites WHERE listing_id = l.id
                ) as favorites_count,
                CASE WHEN $1::int IS NOT NULL THEN
                    EXISTS(SELECT 1 FROM favorites WHERE user_id = $1 AND listing_id = l.id)
                ELSE false END as is_favorite
            FROM listings l
            LEFT JOIN categories c ON l.category_id = c.id
            LEFT JOIN users u ON l.user_id = u.id
            WHERE l.status = 'active'
        `;
        
        const params = [userId || null];
        let paramCount = 2;
        
        if (type === 'search' && search) {
            query += ` AND (l.title ILIKE $${paramCount} OR l.description ILIKE $${paramCount})`;
            params.push(`%${search}%`);
            paramCount++;
        }
        
        if (category) {
            query += ` AND l.category_id = $${paramCount}`;
            params.push(category);
            paramCount++;
        }
        
        query += ` ORDER BY l.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
        params.push(limit, offset);
        
        const result = await pool.query(query, params);
        
        const hasMore = result.rows.length === limit;
        
        res.json({
            listings: result.rows,
            nextPage: hasMore ? parseInt(page) + 1 : null,
            hasMore
        });
        
    } catch (e) {
        console.error("❌ Ошибка TikTok-ленты:", e);
        res.status(500).json({ error: "Ошибка сервера", details: e.message });
    }
});

module.exports = router;