const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Создаем папки если их нет
const uploadDir = "uploads";
const listingsDir = "uploads/listings";

[uploadDir, listingsDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// Настройка хранилища
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/listings/");
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, "listing-" + uniqueSuffix + ext);
    }
});

// Фильтр для изображений
const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb(new Error("Только изображения разрешены!"));
    }
};

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: fileFilter
});

module.exports = {
    single: upload.single.bind(upload),
    array: upload.array.bind(upload),
    any: upload.any.bind(upload),
    upload
};