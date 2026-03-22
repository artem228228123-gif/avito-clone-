const express = require("express");
const path = require("path");
const cors = require("cors");
require("dotenv").config();

// Импорт роутов
const authRoutes = require("./routes/auth");
const categoriesRoutes = require("./routes/categories");
const listingsRoutes = require("./routes/listings");
const citiesRoutes = require("./routes/cities");
const recommendationsRoutes = require("./routes/recommendations");
const tiktokFeedRoutes = require("./routes/tiktok-feed");
const profileRoutes = require("./routes/profile");
const reviewsRoutes = require("./routes/reviews");
const chatsRoutes = require("./routes/chats");
const favoritesRoutes = require("./routes/favorites");
const adminRoutes = require("./routes/admin");
const complaintsRoutes = require("./routes/complaints");
const promotionsRoutes = require("./routes/promotions");
const carsRoutes = require("./routes/cars");

const app = express();

// ========== НАСТРОЙКА CORS ==========
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Origin', 'X-Requested-With', 'Accept'],
    credentials: true
}));

// Дополнительная настройка CORS для безопасности
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
    if (req.method === "OPTIONS") {
        return res.status(200).end();
    }
    next();
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ========== ПОДКЛЮЧЕНИЕ РОУТОВ ==========
app.use("/auth", authRoutes);
app.use("/categories", categoriesRoutes);
app.use("/listings", listingsRoutes);
app.use("/cities", citiesRoutes);
app.use("/recommendations", recommendationsRoutes);
app.use("/tiktok", tiktokFeedRoutes);
app.use("/profile", profileRoutes);
app.use("/reviews", reviewsRoutes);
app.use("/chats", chatsRoutes);
app.use("/favorites", favoritesRoutes);
app.use("/admin", adminRoutes);
app.use("/complaints", complaintsRoutes);
app.use("/promotions", promotionsRoutes);
app.use("/api/cars", carsRoutes);

// ========== ГЛАВНАЯ СТРАНИЦА API ==========
app.get("/", (req, res) => {
    res.json({ 
        message: "✅ Avito clone API работает!",
        version: "5.0",
        features: [
            "Города и карта",
            "Геолокация",
            "Радиус поиска",
            "TikTok лента",
            "AI рекомендации",
            "Личный кабинет",
            "Чаты с защитой",
            "Отзывы и рейтинг",
            "Автомобильные объявления",
            "Проверка по VIN и госномеру",
            "Админ-панель",
            "Платные услуги"
        ],
        endpoints: {
            auth: "/auth (register, login)",
            categories: "/categories",
            listings: "/listings",
            profile: "/profile",
            chats: "/chats",
            reviews: "/reviews",
            favorites: "/favorites",
            cars: "/api/cars",
            tiktok: "/tiktok/feed"
        },
        time: new Date().toISOString()
    });
});

// ========== ОБРАБОТКА 404 ==========
app.use((req, res) => {
    res.status(404).json({ 
        error: "Маршрут не найден",
        path: req.originalUrl,
        method: req.method
    });
});

// ========== ЦЕНТРАЛИЗОВАННАЯ ОБРАБОТКА ОШИБОК ==========
app.use((err, req, res, next) => {
    console.error("❌ Ошибка сервера:", err);
    
    // Ошибка Multer (загрузка файлов)
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: "Файл слишком большой (макс. 5MB)" });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ error: "Слишком много файлов (макс. 10)" });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({ error: "Максимум 10 файлов" });
    }
    
    // Ошибка валидации
    if (err.name === 'ValidationError') {
        return res.status(400).json({ error: err.message });
    }
    
    // Ошибка JWT
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({ error: "Недействительный токен авторизации" });
    }
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: "Токен авторизации истек" });
    }
    
    // Ошибка базы данных (дубликат)
    if (err.code === '23505') {
        return res.status(400).json({ error: "Запись уже существует" });
    }
    
    // Ошибка внешнего ключа
    if (err.code === '23503') {
        return res.status(400).json({ error: "Связанная запись не найдена" });
    }
    
    // Ошибка PostgreSQL
    if (err.code) {
        console.error("❌ Ошибка БД:", err);
        return res.status(500).json({ error: "Ошибка базы данных" });
    }
    
    // Общая ошибка сервера
    res.status(500).json({ 
        error: "Внутренняя ошибка сервера",
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// ========== ЗАПУСК СЕРВЕРА ==========
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log("\n" + "=".repeat(50));
    console.log("🚀 Avito Clone API запущен!");
    console.log("=".repeat(50));
    console.log(`📍 Сервер: http://localhost:${PORT}`);
    console.log(`📅 Время: ${new Date().toLocaleString()}`);
    console.log(`🔧 Режим: ${process.env.NODE_ENV || 'development'}`);
    console.log("\n📋 Доступные эндпоинты:");
    console.log("   GET    /                    - Главная");
    console.log("   POST   /auth/register       - Регистрация");
    console.log("   POST   /auth/login          - Вход");
    console.log("   GET    /categories          - Категории");
    console.log("   GET    /listings            - Объявления");
    console.log("   POST   /listings            - Создать объявление");
    console.log("   GET    /profile/me          - Мой профиль");
    console.log("   GET    /chats               - Чаты");
    console.log("   GET    /tiktok/feed         - TikTok лента");
    console.log("   GET    /api/cars/check-by-plate/:plate - Проверка авто по госномеру");
    console.log("=".repeat(50) + "\n");
});