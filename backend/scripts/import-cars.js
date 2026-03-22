const { Pool } = require('pg');

const pool = new Pool({
    user: 'avito_user',
    host: 'localhost',
    database: 'avito',
    password: 'avito123',
    port: 5432,
});

async function importCars() {
    console.log('\n' + '='.repeat(60));
    console.log('🚀 ИМПОРТ МОДЕЛЕЙ АВТОМОБИЛЕЙ');
    console.log('='.repeat(60));
    console.log(`📅 Время: ${new Date().toLocaleString()}\n`);

    try {
        console.log('📡 ШАГ 1: Загрузка данных из API cars-base.ru...');
        const response = await fetch('https://api.cars-base.ru/full');
        const data = await response.json();
        console.log(`✅ Загружено ${data.data.length} марок\n`);

        console.log('📡 ШАГ 2: Подключение к базе данных...');
        await pool.connect();
        console.log('✅ Подключено\n');

        console.log('📡 ШАГ 3: Импорт моделей...\n');

        let totalModels = 0;
        let brandsWithModels = 0;

        for (let i = 0; i < data.data.length; i++) {
            const brand = data.data[i];
            
            // Находим ID марки в нашей базе
            const brandResult = await pool.query(
                'SELECT id FROM car_brands WHERE name = $1',
                [brand.name]
            );
            
            if (brandResult.rows.length === 0) {
                continue;
            }
            
            const brandId = brandResult.rows[0].id;
            let modelsAdded = 0;
            
            if (brand.models && brand.models.length > 0) {
                for (const model of brand.models) {
                    // Проверяем, есть ли уже такая модель
                    const existing = await pool.query(
                        `SELECT id FROM car_models 
                         WHERE brand_id = $1 AND name = $2`,
                        [brandId, model.name]
                    );
                    
                    if (existing.rows.length === 0) {
                        await pool.query(
                            `INSERT INTO car_models 
                             (brand_id, name, cyrillic_name, year_from, year_to, class)
                             VALUES ($1, $2, $3, $4, $5, $6)`,
                            [
                                brandId,
                                model.name,
                                model.cyrillic_name || null,
                                model.year_from || null,
                                model.year_to || null,
                                model.class || null
                            ]
                        );
                        modelsAdded++;
                        totalModels++;
                    }
                }
            }
            
            if (modelsAdded > 0) {
                brandsWithModels++;
                console.log(`   ✅ ${brand.name}: +${modelsAdded} моделей`);
            }
            
            // Показываем прогресс каждые 20 марок
            if ((i + 1) % 20 === 0) {
                console.log(`   📊 Прогресс: ${i + 1}/${data.data.length} марок, добавлено ${totalModels} моделей`);
            }
        }
        
        console.log('\n' + '='.repeat(60));
        console.log('🎉 ИМПОРТ ЗАВЕРШЕН!');
        console.log('='.repeat(60));
        console.log(`✅ Всего добавлено моделей: ${totalModels}`);
        console.log(`📊 Обработано марок с моделями: ${brandsWithModels}`);
        console.log(`📅 Время окончания: ${new Date().toLocaleString()}\n`);

    } catch (err) {
        console.error('\n❌ ОШИБКА:', err.message);
        console.error(err);
    } finally {
        await pool.end();
        console.log('🔌 Соединение закрыто\n');
    }
}

importCars();
