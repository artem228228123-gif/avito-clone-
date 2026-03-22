const express = require("express");
const router = express.Router();
const pool = require("../db/db");
const upload = require("../middleware/upload");
const auth = require("../middleware/auth");
const { moderator } = require("../middleware/roles");

// ===== ПОИСК ПО РАДИУСУ =====
router.get("/nearby", async (req, res) => {
    try {
        const { lat, lon, radius, strict, category, minPrice, maxPrice, city } = req.query;
        
        if (!lat || !lon) {
            return res.status(400).json({ error: "Не указаны координаты" });
        }

        let query = `
            SELECT 
                l.*,
                c.name as category_name,
                u.name as user_name,
                u.avatar as user_avatar,
                u.rating as user_rating,
                cb.name as brand_name,
                cm.name as model_name,
                (
                    6371 * acos(
                        cos(radians($1)) * 
                        cos(radians(l.latitude)) * 
                        cos(radians(l.longitude) - radians($2)) + 
                        sin(radians($1)) * 
                        sin(radians(l.latitude))
                    )
                ) AS distance,
                (
                    SELECT json_agg(
                        json_build_object('id', i.id, 'url', i.image_url, 'is_main', i.is_main)
                        ORDER BY i.is_main DESC, i.id
                    )
                    FROM listing_images i
                    WHERE i.listing_id = l.id
                ) as images
            FROM listings l
            LEFT JOIN categories c ON l.category_id = c.id
            LEFT JOIN users u ON l.user_id = u.id
            LEFT JOIN car_brands cb ON l.brand_id = cb.id
            LEFT JOIN car_models cm ON l.model_id = cm.id
            WHERE l.status = 'active'
                AND l.latitude IS NOT NULL 
                AND l.longitude IS NOT NULL
        `;
        
        const params = [lat, lon];
        let paramIndex = 3;
        
        if (radius && parseInt(radius) > 0) {
            query += ` HAVING distance <= $${paramIndex}`;
            params.push(parseInt(radius));
            paramIndex++;
        }
        
        if (category) {
            query += ` AND l.category_id = $${paramIndex}`;
            params.push(category);
            paramIndex++;
        }
        
        if (minPrice) {
            query += ` AND l.price >= $${paramIndex}`;
            params.push(minPrice);
            paramIndex++;
        }
        
        if (maxPrice) {
            query += ` AND l.price <= $${paramIndex}`;
            params.push(maxPrice);
            paramIndex++;
        }
        
        if (strict === 'true' && city) {
            query += ` AND l.city = $${paramIndex}`;
            params.push(city);
            paramIndex++;
        }
        
        query += ` ORDER BY distance`;
        
        const result = await pool.query(query, params);
        
        const listings = result.rows.map(row => ({
            ...row,
            distance_km: Math.round(row.distance * 10) / 10
        }));
        
        res.json(listings);
        
    } catch (e) {
        console.error("Ошибка поиска по радиусу:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// ===== GET ВСЕ ОБЪЯВЛЕНИЯ (с фильтрацией по марке, модели, году) =====
router.get("/", async (req, res) => {
    try {
        const { 
            search, city, category, subcategory,
            brand_id, brand_name, model_id, model_name,
            minPrice, maxPrice, sort, 
            year_from, year_to, class_type,
            page = 1, limit = 20 
        } = req.query;
        
        const offset = (page - 1) * limit;
        
        let query = `
            SELECT 
                l.*,
                c.name as category_name,
                u.name as user_name,
                u.avatar as user_avatar,
                u.rating as user_rating,
                cb.name as brand_display,
                cm.name as model_display,
                cm.class as car_class,
                cm.year_from as model_year_from,
                cm.year_to as model_year_to,
                (
                    SELECT json_agg(
                        json_build_object('id', i.id, 'url', i.image_url, 'is_main', i.is_main)
                        ORDER BY i.is_main DESC, i.id
                    )
                    FROM listing_images i
                    WHERE i.listing_id = l.id
                ) as images
            FROM listings l
            LEFT JOIN categories c ON l.category_id = c.id
            LEFT JOIN users u ON l.user_id = u.id
            LEFT JOIN car_brands cb ON l.brand_id = cb.id
            LEFT JOIN car_models cm ON l.model_id = cm.id
            WHERE l.status = 'active'
        `;
        
        const params = [];
        let paramCount = 1;
        
        // Поиск по тексту
        if (search) {
            query += ` AND (l.title ILIKE $${paramCount} OR l.description ILIKE $${paramCount})`;
            params.push(`%${search}%`);
            paramCount++;
        }
        
        // Город
        if (city) {
            query += ` AND l.city ILIKE $${paramCount}`;
            params.push(`%${city}%`);
            paramCount++;
        }
        
        // Категория
        if (category) {
            query += ` AND l.category_id = $${paramCount}`;
            params.push(category);
            paramCount++;
        }
        
        // Подкатегория
        if (subcategory) {
            query += ` AND l.category_id = $${paramCount}`;
            params.push(subcategory);
            paramCount++;
        }
        
        // Марка (по ID или по названию)
        if (brand_id) {
            query += ` AND l.brand_id = $${paramCount}`;
            params.push(brand_id);
            paramCount++;
        } else if (brand_name) {
            query += ` AND l.brand_name ILIKE $${paramCount}`;
            params.push(`%${brand_name}%`);
            paramCount++;
        }
        
        // Модель (по ID или по названию)
        if (model_id) {
            query += ` AND l.model_id = $${paramCount}`;
            params.push(model_id);
            paramCount++;
        } else if (model_name) {
            query += ` AND l.model_name ILIKE $${paramCount}`;
            params.push(`%${model_name}%`);
            paramCount++;
        }
        
        // Год выпуска
        if (year_from) {
            query += ` AND l.year >= $${paramCount}`;
            params.push(year_from);
            paramCount++;
        }
        
        if (year_to) {
            query += ` AND l.year <= $${paramCount}`;
            params.push(year_to);
            paramCount++;
        }
        
        // Цена
        if (minPrice) {
            query += ` AND l.price >= $${paramCount}`;
            params.push(minPrice);
            paramCount++;
        }
        
        if (maxPrice) {
            query += ` AND l.price <= $${paramCount}`;
            params.push(maxPrice);
            paramCount++;
        }
        
        // Сортировка
        switch (sort) {
            case 'price_asc':
                query += ` ORDER BY l.price ASC`;
                break;
            case 'price_desc':
                query += ` ORDER BY l.price DESC`;
                break;
            case 'year_desc':
                query += ` ORDER BY l.year DESC`;
                break;
            case 'year_asc':
                query += ` ORDER BY l.year ASC`;
                break;
            case 'nearest':
                query += ` ORDER BY l.created_at DESC`; // заменим на реальную геолокацию позже
                break;
            default:
                query += ` ORDER BY l.created_at DESC`;
        }
        
        query += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
        params.push(limit, offset);
        
        const result = await pool.query(query, params);
        
        // Получаем общее количество для пагинации
        const countQuery = `
            SELECT COUNT(*) 
            FROM listings l
            WHERE l.status = 'active'
        `;
        const countResult = await pool.query(countQuery);
        
        res.json({
            listings: result.rows,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: parseInt(countResult.rows[0].count),
                pages: Math.ceil(countResult.rows[0].count / limit)
            }
        });
        
    } catch (e) {
        console.error("Ошибка GET /listings:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// ===== GET ОДНО ОБЪЯВЛЕНИЕ =====
router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        
        const result = await pool.query(`
            SELECT 
                l.*,
                c.name as category_name,
                u.name as user_name,
                u.avatar as user_avatar,
                u.phone as user_phone,
                u.email as user_email,
                u.rating as user_rating,
                u.reviews_count,
                cb.name as brand_display,
                cb.id as brand_id,
                cm.name as model_display,
                cm.id as model_id,
                cm.class as car_class,
                cm.year_from as model_year_from,
                cm.year_to as model_year_to,
                (
                    SELECT json_agg(
                        json_build_object('id', i.id, 'url', i.image_url, 'is_main', i.is_main)
                        ORDER BY i.is_main DESC, i.id
                    )
                    FROM listing_images i
                    WHERE i.listing_id = l.id
                ) as images
            FROM listings l
            LEFT JOIN categories c ON l.category_id = c.id
            LEFT JOIN users u ON l.user_id = u.id
            LEFT JOIN car_brands cb ON l.brand_id = cb.id
            LEFT JOIN car_models cm ON l.model_id = cm.id
            WHERE l.id = $1
        `, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Объявление не найдено" });
        }
        
        // Увеличиваем счетчик просмотров
        await pool.query("UPDATE listings SET views_count = views_count + 1 WHERE id = $1", [id]);
        
        res.json(result.rows[0]);
        
    } catch (e) {
        console.error("Ошибка GET /listings/:id:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// ===== GET МОИ ОБЪЯВЛЕНИЯ =====
router.get("/my/listings", auth, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                l.*,
                c.name as category_name,
                cb.name as brand_display,
                cm.name as model_display,
                (
                    SELECT json_agg(image_url)
                    FROM listing_images
                    WHERE listing_id = l.id
                ) as images
            FROM listings l
            LEFT JOIN categories c ON l.category_id = c.id
            LEFT JOIN car_brands cb ON l.brand_id = cb.id
            LEFT JOIN car_models cm ON l.model_id = cm.id
            WHERE l.user_id = $1
            ORDER BY 
                CASE 
                    WHEN l.status = 'moderation' THEN 1
                    WHEN l.status = 'active' THEN 2
                    WHEN l.status = 'sold' THEN 3
                    ELSE 4
                END,
                l.created_at DESC
        `, [req.user.id]);
        
        res.json(result.rows);
        
    } catch (e) {
        console.error("Ошибка GET /my/listings:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// ===== GET ОБЪЯВЛЕНИЯ НА МОДЕРАЦИИ =====
router.get("/moderation/pending", auth, moderator, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                l.*,
                u.name as user_name,
                u.email as user_email,
                u.phone as user_phone,
                c.name as category_name,
                cb.name as brand_display,
                cm.name as model_display
            FROM listings l
            LEFT JOIN users u ON l.user_id = u.id
            LEFT JOIN categories c ON l.category_id = c.id
            LEFT JOIN car_brands cb ON l.brand_id = cb.id
            LEFT JOIN car_models cm ON l.model_id = cm.id
            WHERE l.status = 'moderation'
            ORDER BY l.created_at ASC
        `);
        
        res.json(result.rows);
        
    } catch (e) {
        console.error("Ошибка GET /moderation/pending:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// ===== POST СОЗДАТЬ ОБЪЯВЛЕНИЕ =====
router.post("/", auth, (req, res) => {
    const uploadMiddleware = upload.array("images", 30);
    
    uploadMiddleware(req, res, async (err) => {
        if (err) {
            return res.status(400).json({ error: err.message });
        }
        
        try {
            const { 
                title, price, description, category_id, 
                city, address, full_address, street, house,
                address_lat, address_lon,
                brand_id, brand_name, model_id, model_name,
                year, mileage, steering, condition, pts_type,
                owners_count, color, interior_color,
                engine_type, engine_volume, engine_power,
                transmission, drive, body_type, doors, seats,
                exchange, auto_renew, is_reseller,
                meetingAddress, phone_number, videoUrl,
                options, damages
            } = req.body;
            
            const user_id = req.user.id;
            
            // Обработка brand_id и brand_name
            let finalBrandId = null;
            let finalBrandName = null;
            
            if (brand_id && !isNaN(parseInt(brand_id))) {
                finalBrandId = parseInt(brand_id);
            } else if (brand_name && brand_name.trim()) {
                finalBrandName = brand_name.trim();
            }
            
            // Обработка model_id и model_name
            let finalModelId = null;
            let finalModelName = null;
            
            if (model_id && !isNaN(parseInt(model_id))) {
                finalModelId = parseInt(model_id);
            } else if (model_name && model_name.trim()) {
                finalModelName = model_name.trim();
            }
            
            const result = await pool.query(
                `INSERT INTO listings (
                    title, price, description, category_id, user_id, 
                    city, address, full_address, street, house,
                    latitude, longitude, status,
                    brand_id, brand_name, model_id, model_name,
                    year, mileage, steering, condition, pts_type,
                    owners_count, color, interior_color,
                    engine_type, engine_volume, engine_power,
                    transmission, drive, body_type, doors, seats,
                    exchange, auto_renew, is_reseller,
                    meeting_address, phone, video_url,
                    options_data, damages_data
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'moderation',
                    $13, $14, $15, $16,
                    $17, $18, $19, $20, $21, $22,
                    $23, $24, $25,
                    $26, $27, $28,
                    $29, $30, $31, $32, $33,
                    $34, $35, $36,
                    $37, $38, $39, $40, $41) 
                RETURNING *`,
                [
                    title, price, description, category_id, user_id,
                    city, address, full_address, street, house,
                    address_lat, address_lon,
                    finalBrandId, finalBrandName, finalModelId, finalModelName,
                    year, mileage, steering, condition, pts_type, owners_count,
                    color, interior_color,
                    engine_type, engine_volume, engine_power,
                    transmission, drive, body_type, doors, seats,
                    exchange, auto_renew, is_reseller,
                    meetingAddress, phone_number, videoUrl,
                    options || null, damages || null
                ]
            );
            
            const listing = result.rows[0];
            
            // Сохраняем изображения
            if (req.files && req.files.length > 0) {
                const imagePromises = req.files.map((file, index) => {
                    return pool.query(
                        `INSERT INTO listing_images (listing_id, image_url, is_main, sort_order) 
                         VALUES ($1, $2, $3, $4)`,
                        [listing.id, "/uploads/listings/" + file.filename, index === 0, index]
                    );
                });
                await Promise.all(imagePromises);
            }
            
            // Уведомляем модераторов
            await pool.query(
                `INSERT INTO notifications (user_id, type, title, message, data)
                 SELECT id, 'moderation', 'Новое объявление на модерации', 
                        'Требуется проверка объявления "' || $1 || '"',
                        jsonb_build_object('listing_id', $2, 'user_id', $3)
                 FROM users WHERE role IN ('admin', 'moderator')`,
                [title, listing.id, user_id]
            );
            
            // Удаляем черновик
            if (req.user && req.user.id) {
                // Черновик удаляется на фронтенде
            }
            
            res.status(201).json({
                message: "Объявление отправлено на модерацию",
                listing
            });
            
        } catch (e) {
            console.error("Ошибка при создании объявления:", e);
            res.status(500).json({ error: "Ошибка сервера: " + e.message });
        }
    });
});

// ===== PUT ОДОБРИТЬ ОБЪЯВЛЕНИЕ =====
router.put("/:id/approve", auth, moderator, async (req, res) => {
    try {
        const { id } = req.params;
        
        const result = await pool.query(
            `UPDATE listings 
             SET status = 'active', 
                 moderated_by = $1, 
                 moderated_at = CURRENT_TIMESTAMP,
                 published_at = CURRENT_TIMESTAMP
             WHERE id = $2 AND status = 'moderation'
             RETURNING *`,
            [req.user.id, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Объявление не найдено" });
        }
        
        // Уведомляем пользователя
        await pool.query(
            `INSERT INTO notifications (user_id, type, title, message, data)
             VALUES ($1, 'listing_approved', 'Объявление опубликовано', 
                     'Ваше объявление "' || $2 || '" прошло модерацию и опубликовано',
                     jsonb_build_object('listing_id', $3))`,
            [result.rows[0].user_id, result.rows[0].title, id]
        );
        
        res.json({ 
            message: "Объявление одобрено",
            listing: result.rows[0]
        });
        
    } catch (e) {
        console.error("Ошибка при одобрении:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// ===== PUT ОТКЛОНИТЬ ОБЪЯВЛЕНИЕ =====
router.put("/:id/reject", auth, moderator, async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;
        
        const result = await pool.query(
            `UPDATE listings 
             SET status = 'rejected', 
                 moderation_comment = $1,
                 moderated_by = $2, 
                 moderated_at = CURRENT_TIMESTAMP
             WHERE id = $3 AND status = 'moderation'
             RETURNING *`,
            [reason, req.user.id, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Объявление не найдено" });
        }
        
        await pool.query(
            `INSERT INTO notifications (user_id, type, title, message, data)
             VALUES ($1, 'listing_rejected', 'Объявление отклонено', 
                     'Ваше объявление "' || $2 || '" отклонено. Причина: ' || $3,
                     jsonb_build_object('listing_id', $4, 'reason', $3))`,
            [result.rows[0].user_id, result.rows[0].title, reason, id]
        );
        
        res.json({ 
            message: "Объявление отклонено",
            listing: result.rows[0]
        });
        
    } catch (e) {
        console.error("Ошибка при отклонении:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// ===== PUT ОБНОВИТЬ ОБЪЯВЛЕНИЕ =====
router.put("/:id", auth, async (req, res) => {
    try {
        const { id } = req.params;
        const { title, price, description, category_id, city, address } = req.body;
        const user_id = req.user.id;
        
        const check = await pool.query(
            "SELECT * FROM listings WHERE id = $1 AND user_id = $2",
            [id, user_id]
        );
        
        if (check.rows.length === 0) {
            return res.status(403).json({ error: "Нет прав на редактирование" });
        }
        
        const result = await pool.query(
            `UPDATE listings 
             SET title = COALESCE($1, title),
                 price = COALESCE($2, price),
                 description = COALESCE($3, description),
                 category_id = COALESCE($4, category_id),
                 city = COALESCE($5, city),
                 address = COALESCE($6, address),
                 status = 'moderation'
             WHERE id = $7 RETURNING *`,
            [title, price, description, category_id, city, address, id]
        );
        
        res.json(result.rows[0]);
        
    } catch (e) {
        console.error("Ошибка PUT /listings/:id:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

// ===== DELETE УДАЛИТЬ ОБЪЯВЛЕНИЕ =====
router.delete("/:id", auth, async (req, res) => {
    try {
        const { id } = req.params;
        const user_id = req.user.id;
        
        const check = await pool.query(
            "SELECT * FROM listings WHERE id = $1 AND user_id = $2",
            [id, user_id]
        );
        
        if (check.rows.length === 0) {
            return res.status(403).json({ error: "Нет прав на удаление" });
        }
        
        await pool.query("DELETE FROM listings WHERE id = $1", [id]);
        
        res.json({ message: "Объявление удалено" });
        
    } catch (e) {
        console.error("Ошибка DELETE /listings/:id:", e);
        res.status(500).json({ error: "Ошибка сервера" });
    }
});

module.exports = router;