const { Pool } = require('pg');

const pool = new Pool({
    user: 'avito_user',
    host: 'localhost',
    database: 'avito',
    password: 'avito123',
    port: 5432,
});

async function importCars() {
    console.log('🚀 Начинаем импорт моделей...\n');
    
    try {
        console.log('📡 Загрузка данных из API...');
        const response = await fetch('https://api.cars-base.ru/full');
        const data = await response.json();
        
        console.log(`✅ Загружено ${data.data.length} марок\n`);
        
        let totalModels = 0;
        let brandsProcessed = 0;
        
        for (const brand of data.data) {
            // Находим ID марки в нашей базе
            const brandResult = await pool.query(
                'SELECT id FROM car_brands WHERE name = $1',
                [brand.name]
            );
            
            if (brandResult.rows.length === 0) {
                // Если марки нет — пропускаем
                continue;
            }
            
            const brandId = brandResult.rows[0].id;
            let modelsAdded = 0;
            
            // Добавляем модели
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
            
            brandsProcessed++;
            if (modelsAdded > 0) {
                console.log(`   ✅ ${brand.name}: добавлено ${modelsAdded} моделей`);
            }
            
            if (brandsProcessed % 20 === 0) {
                console.log(`📊 Обработано ${brandsProcessed} марок, добавлено ${totalModels} моделей`);
            }
        }
        
        console.log('\n' + '='.repeat(50));
        console.log('🎉 ИМПОРТ ЗАВЕРШЕН!');
        console.log('='.repeat(50));
        console.log(`✅ Всего добавлено моделей: ${totalModels}`);
        console.log(`📊 Обработано марок: ${brandsProcessed}`);
        
    } catch (err) {
        console.error('❌ Ошибка:', err);
    } finally {
        await pool.end();
    }
}

importCars();
