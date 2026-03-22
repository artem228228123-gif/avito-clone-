// ==================== КОНФИГУРАЦИЯ ====================
const API_URL = 'http://localhost:3000';
let currentUser = null;
let currentStep = 1;
let selectedCategory = '';
let selectedSubcategory = '';
let allCategories = [];

let listingData = {
    photos: [],
    description: '',
    title: '',
    price: '',
    meetingAddress: '',
    contactChat: true,
    contactPhone: false,
    phoneNumber: '',
    autoRenew: false,
    // Автомобильные данные
    brand_id: null,
    brand_name: '',
    model_id: null,
    model_name: '',
    year: '',
    mileage: '',
    color: '',
    bodyType: '',
    transmission: '',
    drive: '',
    engineType: '',
    engineVolume: '',
    enginePower: '',
    condition: '',
    ownersCount: '',
    ptsType: '',
    steering: '',
    options: [],
    // Мотоциклы
    motoType: '',
    // Квартиры
    area: '',
    rooms: '',
    floor: '',
    totalFloors: '',
    buildingType: '',
    renovation: '',
    hasFurniture: false,
    hasAppliances: false,
    hasBalcony: false,
    hasParking: false,
    // Вакансии
    jobTitle: '',
    salary: '',
    schedule: '',
    experience: '',
    skills: '',
    education: '',
    // Телефоны
    memory: '',
    hasCharger: false,
    hasBox: false,
    hasWarranty: false,
    // Одежда
    size: '',
    clothesType: '',
    clothesCategory: '',
    clothesBrand: '',
    clothesCondition: '',
    hasTags: false,
    // Животные
    petType: '',
    petBreed: '',
    petAge: '',
    petGender: '',
    petColor: '',
    petSize: '',
    petVaccinated: false,
    petSterilized: false,
    petDocs: false,
    petPersonality: ''
};

// ==================== АВТОРИЗАЦИЯ ====================
document.addEventListener('DOMContentLoaded', async () => {
    await checkAuth();
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }
    document.getElementById('userName').textContent = currentUser.name;

    await loadAllCategories();
    renderCategories();
    setupNavigation();
    setupPhotoUpload();
    setupPhoneField();
    updateProgress();

    setTimeout(() => {
        initAutocomplete();
    }, 500);
});

async function checkAuth() {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) currentUser = JSON.parse(userData);
}

// ===== ЗАГРУЗКА КАТЕГОРИЙ =====
async function loadAllCategories() {
    try {
        const response = await fetch(`${API_URL}/categories`);
        allCategories = await response.json();
        console.log('✅ Загружено категорий:', allCategories.length);
    } catch (error) {
        console.error('Ошибка загрузки категорий:', error);
    }
}

function getSubcategories(parentId) {
    if (!allCategories) return [];
    return allCategories.filter(cat => cat.parent_id === parentId);
}

// ===== ОТОБРАЖЕНИЕ КАТЕГОРИЙ =====
function renderCategories() {
    const container = document.getElementById('categoriesGrid');
    if (!container) return;

    const mainCategories = allCategories.filter(cat => !cat.parent_id);

    container.innerHTML = mainCategories.map(cat => `
        <div class="category-card" data-cat="${cat.name}" data-cat-id="${cat.id}">
            <i class="${getCategoryIcon(cat.name)}"></i>
            <span>${cat.name}</span>
        </div>
    `).join('');

    container.querySelectorAll('.category-card').forEach(card => {
        card.addEventListener('click', () => {
            selectedCategory = card.dataset.cat;
            const categoryId = parseInt(card.dataset.catId);
            const subcategories = getSubcategories(categoryId);

            if (subcategories.length === 0) {
                goToStep(2);
                loadCategoryForm(selectedCategory);
            } else {
                showSubcategories(subcategories);
            }
            document.getElementById('step1Error').style.display = 'none';
        });
    });
}

function getCategoryIcon(name) {
    const icons = {
        'Транспорт': 'fas fa-car',
        'Недвижимость': 'fas fa-home',
        'Работа': 'fas fa-briefcase',
        'Услуги': 'fas fa-tools',
        'Электроника': 'fas fa-mobile-alt',
        'Хобби и отдых': 'fas fa-bicycle',
        'Животные': 'fas fa-dog',
        'Личные вещи': 'fas fa-tshirt',
        'Для дома и дачи': 'fas fa-couch',
        'Бизнес и оборудование': 'fas fa-chart-line'
    };
    return icons[name] || 'fas fa-tag';
}

function showSubcategories(subcategories) {
    const container = document.getElementById('categoriesGrid');
    container.innerHTML = `
        <button class="btn btn-outline" id="backToMainCategories" style="grid-column: span 2; margin-bottom: 12px;">← Назад к категориям</button>
        ${subcategories.map(sub => `
            <div class="category-card" data-sub="${sub.name}" data-sub-id="${sub.id}">
                <i class="${getSubcategoryIcon(sub.name)}"></i>
                <span>${sub.name}</span>
            </div>
        `).join('')}
    `;

    document.getElementById('backToMainCategories')?.addEventListener('click', () => {
        renderCategories();
    });

    container.querySelectorAll('[data-sub]').forEach(card => {
        card.addEventListener('click', () => {
            selectedSubcategory = card.dataset.sub;
            goToStep(2);
            loadCategoryForm(selectedCategory, selectedSubcategory);
        });
    });
}

function getSubcategoryIcon(name) {
    const icons = {
        'Автомобили': 'fas fa-car',
        'Мотоциклы и мототехника': 'fas fa-motorcycle',
        'Квартиры': 'fas fa-building',
        'Дома, дачи, коттеджи': 'fas fa-home',
        'Вакансии': 'fas fa-bullhorn',
        'Резюме': 'fas fa-file-alt',
        'Телефоны': 'fas fa-mobile-alt',
        'Ноутбуки': 'fas fa-laptop',
        'Одежда': 'fas fa-tshirt',
        'Обувь': 'fas fa-shoe-prints',
        'Собаки': 'fas fa-dog',
        'Кошки': 'fas fa-cat'
    };
    return icons[name] || 'fas fa-tag';
}

// ==================== ЗАГРУЗКА ФОРМ ПО КАТЕГОРИЯМ (РАСШИРЕННАЯ ВЕРСИЯ) ====================
function loadCategoryForm(category, subcategory = '') {
    const container = document.getElementById('categoryFormContainer');
    if (!container) return;

    // Автомобили
    if (category === 'Транспорт' && subcategory === 'Автомобили') {
        renderCarFormEnhanced(container);
    }
    // Мотоциклы
    else if (category === 'Транспорт' && (subcategory === 'Мотоциклы и мототехника' || subcategory === 'Мотоциклы')) {
        renderMotorcycleFormEnhanced(container);
    }
    // Квартиры
    else if (category === 'Недвижимость' && subcategory === 'Квартиры') {
        renderApartmentFormEnhanced(container);
    }
    // Вакансии
    else if (category === 'Работа' && subcategory === 'Вакансии') {
        renderJobFormEnhanced(container);
    }
    // Телефоны
    else if (category === 'Электроника' && subcategory === 'Телефоны') {
        renderPhoneFormEnhanced(container);
    }
    // Одежда
    else if (category === 'Личные вещи' && subcategory === 'Одежда') {
        renderClothesFormEnhanced(container);
    }
    // Собаки
    else if (category === 'Животные' && subcategory === 'Собаки') {
        renderDogFormEnhanced(container);
    }
    // Услуги
    else if (category === 'Услуги') {
        renderServicesFormEnhanced(container);
    }
    // Если ничего не подошло — используем простую форму
    else {
        renderSimpleFormEnhanced(container);
    }
}

// ==================== ФОРМА АВТОМОБИЛЕЙ ====================
function renderCarForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-car"></i> Основная информация</div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Марка</label>
                    <input type="text" id="brand" placeholder="Например: BMW, Toyota..." value="${listingData.brand_name || ''}">
                    <div class="error-text" id="brandError">Укажите марку</div>
                </div>
                <div class="form-group">
                    <label class="required">Модель</label>
                    <input type="text" id="model" placeholder="Сначала выберите марку" disabled value="${listingData.model_name || ''}">
                    <div class="error-text" id="modelError">Укажите модель</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Год выпуска</label>
                    <input type="number" id="year" placeholder="2022" value="${listingData.year || ''}">
                    <div class="error-text" id="yearError">Укажите год</div>
                </div>
                <div class="form-group">
                    <label class="required">Пробег (км)</label>
                    <input type="number" id="mileage" placeholder="50000" value="${listingData.mileage || ''}">
                    <div class="error-text" id="mileageError">Укажите пробег</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Цвет</label>
                    <select id="color">
                        <option value="">Выберите цвет</option>
                        <option value="Белый" ${listingData.color === 'Белый' ? 'selected' : ''}>Белый</option>
                        <option value="Черный" ${listingData.color === 'Черный' ? 'selected' : ''}>Черный</option>
                        <option value="Серебристый" ${listingData.color === 'Серебристый' ? 'selected' : ''}>Серебристый</option>
                        <option value="Серый" ${listingData.color === 'Серый' ? 'selected' : ''}>Серый</option>
                        <option value="Красный" ${listingData.color === 'Красный' ? 'selected' : ''}>Красный</option>
                        <option value="Синий" ${listingData.color === 'Синий' ? 'selected' : ''}>Синий</option>
                        <option value="Зеленый" ${listingData.color === 'Зеленый' ? 'selected' : ''}>Зеленый</option>
                        <option value="Коричневый" ${listingData.color === 'Коричневый' ? 'selected' : ''}>Коричневый</option>
                        <option value="Бежевый" ${listingData.color === 'Бежевый' ? 'selected' : ''}>Бежевый</option>
                        <option value="Золотой" ${listingData.color === 'Золотой' ? 'selected' : ''}>Золотой</option>
                        <option value="Оранжевый" ${listingData.color === 'Оранжевый' ? 'selected' : ''}>Оранжевый</option>
                        <option value="Фиолетовый" ${listingData.color === 'Фиолетовый' ? 'selected' : ''}>Фиолетовый</option>
                    </select>
                    <div class="error-text" id="colorError">Выберите цвет</div>
                </div>
                <div class="form-group">
                    <label class="required">Тип кузова</label>
                    <select id="bodyType">
                        <option value="">Выберите тип</option>
                        <option value="Седан" ${listingData.bodyType === 'Седан' ? 'selected' : ''}>Седан</option>
                        <option value="Хэтчбек" ${listingData.bodyType === 'Хэтчбек' ? 'selected' : ''}>Хэтчбек</option>
                        <option value="Универсал" ${listingData.bodyType === 'Универсал' ? 'selected' : ''}>Универсал</option>
                        <option value="Внедорожник" ${listingData.bodyType === 'Внедорожник' ? 'selected' : ''}>Внедорожник</option>
                        <option value="Кроссовер" ${listingData.bodyType === 'Кроссовер' ? 'selected' : ''}>Кроссовер</option>
                        <option value="Минивэн" ${listingData.bodyType === 'Минивэн' ? 'selected' : ''}>Минивэн</option>
                        <option value="Купе" ${listingData.bodyType === 'Купе' ? 'selected' : ''}>Купе</option>
                        <option value="Кабриолет" ${listingData.bodyType === 'Кабриолет' ? 'selected' : ''}>Кабриолет</option>
                        <option value="Пикап" ${listingData.bodyType === 'Пикап' ? 'selected' : ''}>Пикап</option>
                    </select>
                    <div class="error-text" id="bodyTypeError">Выберите тип кузова</div>
                </div>
            </div>
        </div>

        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-cogs"></i> Технические характеристики</div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Коробка передач</label>
                    <select id="transmission">
                        <option value="">Выберите</option>
                        <option value="Механика" ${listingData.transmission === 'Механика' ? 'selected' : ''}>Механика</option>
                        <option value="Автомат" ${listingData.transmission === 'Автомат' ? 'selected' : ''}>Автомат</option>
                        <option value="Вариатор" ${listingData.transmission === 'Вариатор' ? 'selected' : ''}>Вариатор</option>
                        <option value="Робот" ${listingData.transmission === 'Робот' ? 'selected' : ''}>Робот</option>
                    </select>
                    <div class="error-text" id="transmissionError">Выберите КПП</div>
                </div>
                <div class="form-group">
                    <label class="required">Привод</label>
                    <select id="drive">
                        <option value="">Выберите</option>
                        <option value="Передний" ${listingData.drive === 'Передний' ? 'selected' : ''}>Передний</option>
                        <option value="Задний" ${listingData.drive === 'Задний' ? 'selected' : ''}>Задний</option>
                        <option value="Полный" ${listingData.drive === 'Полный' ? 'selected' : ''}>Полный</option>
                    </select>
                    <div class="error-text" id="driveError">Выберите привод</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Тип топлива</label>
                    <select id="engineType">
                        <option value="">Выберите</option>
                        <option value="Бензин" ${listingData.engineType === 'Бензин' ? 'selected' : ''}>Бензин</option>
                        <option value="Дизель" ${listingData.engineType === 'Дизель' ? 'selected' : ''}>Дизель</option>
                        <option value="Электро" ${listingData.engineType === 'Электро' ? 'selected' : ''}>Электро</option>
                        <option value="Гибрид" ${listingData.engineType === 'Гибрид' ? 'selected' : ''}>Гибрид</option>
                        <option value="Газ" ${listingData.engineType === 'Газ' ? 'selected' : ''}>Газ</option>
                    </select>
                    <div class="error-text" id="engineTypeError">Выберите тип топлива</div>
                </div>
                <div class="form-group">
                    <label>Объем двигателя (л)</label>
                    <input type="text" id="engineVolume" placeholder="2.0" value="${listingData.engineVolume || ''}">
                </div>
            </div>
            <div class="form-group">
                <label>Мощность (л.с.)</label>
                <input type="number" id="enginePower" placeholder="150" value="${listingData.enginePower || ''}">
            </div>
        </div>

        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-clipboard-list"></i> Состояние и документы</div>
            <div class="form-row">
                <div class="form-group">
                    <label>Состояние</label>
                    <select id="condition">
                        <option value="Не битый" ${listingData.condition === 'Не битый' ? 'selected' : ''}>Не битый</option>
                        <option value="Битый" ${listingData.condition === 'Битый' ? 'selected' : ''}>Битый</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>ПТС</label>
                    <select id="ptsType">
                        <option value="Оригинал" ${listingData.ptsType === 'Оригинал' ? 'selected' : ''}>Оригинал</option>
                        <option value="Дубликат" ${listingData.ptsType === 'Дубликат' ? 'selected' : ''}>Дубликат</option>
                        <option value="Электронный" ${listingData.ptsType === 'Электронный' ? 'selected' : ''}>Электронный</option>
                        <option value="Не оформлен" ${listingData.ptsType === 'Не оформлен' ? 'selected' : ''}>Не оформлен</option>
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Владельцев по ПТС</label>
                    <select id="ownersCount">
                        <option value="1" ${listingData.ownersCount === '1' ? 'selected' : ''}>1</option>
                        <option value="2" ${listingData.ownersCount === '2' ? 'selected' : ''}>2</option>
                        <option value="3" ${listingData.ownersCount === '3' ? 'selected' : ''}>3</option>
                        <option value="4" ${listingData.ownersCount === '4' ? 'selected' : ''}>4</option>
                        <option value="5+" ${listingData.ownersCount === '5+' ? 'selected' : ''}>5+</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Руль</label>
                    <select id="steering">
                        <option value="Левый" ${listingData.steering === 'Левый' ? 'selected' : ''}>Левый</option>
                        <option value="Правый" ${listingData.steering === 'Правый' ? 'selected' : ''}>Правый</option>
                    </select>
                </div>
            </div>
        </div>

        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-star"></i> Опции</div>
            <div class="options-grid" id="optionsGrid"></div>
        </div>
    `;

    renderOptionsGrid();
    setupCarAutocomplete();
    setupCarValidation();
}

function renderOptionsGrid() {
    const container = document.getElementById('optionsGrid');
    if (!container) return;

    const options = [
        { name: 'Климат-контроль', icon: '🌡️', checked: listingData.options.includes('Климат-контроль') },
        { name: 'Подогрев сидений', icon: '🔥', checked: listingData.options.includes('Подогрев сидений') },
        { name: 'Камера заднего вида', icon: '📹', checked: listingData.options.includes('Камера заднего вида') },
        { name: 'Парктроник', icon: '📡', checked: listingData.options.includes('Парктроник') },
        { name: 'Круиз-контроль', icon: '⚡', checked: listingData.options.includes('Круиз-контроль') },
        { name: 'Навигация', icon: '🗺️', checked: listingData.options.includes('Навигация') },
        { name: 'Bluetooth', icon: '📱', checked: listingData.options.includes('Bluetooth') },
        { name: 'Сигнализация', icon: '🔔', checked: listingData.options.includes('Сигнализация') },
        { name: 'Люк', icon: '☀️', checked: listingData.options.includes('Люк') },
        { name: 'Кожаный салон', icon: '🧵', checked: listingData.options.includes('Кожаный салон') },
        { name: 'Подогрев руля', icon: '🔥', checked: listingData.options.includes('Подогрев руля') },
        { name: 'Электростеклоподъемники', icon: '🪟', checked: listingData.options.includes('Электростеклоподъемники') }
    ];

    container.innerHTML = options.map(opt => `
        <div class="option-card ${opt.checked ? 'selected' : ''}" data-option="${opt.name}" onclick="toggleOption(this)">
            <i>${opt.icon}</i>
            <span>${opt.name}</span>
        </div>
    `).join('');
}

window.toggleOption = function(card) {
    card.classList.toggle('selected');
    const optionName = card.dataset.option;
    if (card.classList.contains('selected')) {
        if (!listingData.options.includes(optionName)) {
            listingData.options.push(optionName);
        }
    } else {
        listingData.options = listingData.options.filter(opt => opt !== optionName);
    }
};

function setupCarAutocomplete() {
    const brandInput = document.getElementById('brand');
    const modelInput = document.getElementById('model');
    if (!brandInput || !modelInput) return;

    let brandTimeout;
    const brandContainer = document.createElement('div');
    brandContainer.className = 'autocomplete-items';
    brandContainer.style.display = 'none';
    brandInput.parentNode.appendChild(brandContainer);

    brandInput.addEventListener('input', async function() {
        const query = this.value.trim();
        clearTimeout(brandTimeout);

        if (query.length < 2) {
            brandContainer.innerHTML = '';
            brandContainer.style.display = 'none';
            return;
        }

        brandTimeout = setTimeout(async () => {
            try {
                const res = await fetch(`${API_URL}/api/cars/brands/search?q=${encodeURIComponent(query)}`);
                const results = await res.json();
                brandContainer.innerHTML = '';

                if (results.length === 0) {
                    brandContainer.style.display = 'none';
                    return;
                }

                results.forEach(item => {
                    const div = document.createElement('div');
                    div.textContent = `${item.name} (${item.country || ''})`;
                    div.onclick = () => {
                        brandInput.value = item.name;
                        listingData.brand_id = item.id;
                        listingData.brand_name = item.name;
                        brandContainer.style.display = 'none';
                        modelInput.disabled = false;
                        modelInput.placeholder = 'Введите модель...';
                        modelInput.value = '';
                        validateCarField('brand');
                    };
                    brandContainer.appendChild(div);
                });
                brandContainer.style.display = 'block';
            } catch (e) {
                console.error('Ошибка поиска марок:', e);
            }
        }, 300);
    });

    document.addEventListener('click', (e) => {
        if (!brandInput.contains(e.target) && !brandContainer.contains(e.target)) {
            brandContainer.style.display = 'none';
        }
    });

    modelInput.disabled = true;
    modelInput.placeholder = 'Сначала выберите марку';
}

function setupCarValidation() {
    const carFields = ['brand', 'model', 'year', 'mileage', 'color', 'bodyType', 'transmission', 'drive', 'engineType'];
    carFields.forEach(id => {
        const field = document.getElementById(id);
        if (field) {
            field.addEventListener('input', () => validateCarField(id));
            field.addEventListener('change', () => validateCarField(id));
        }
    });
}

function validateCarField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl) {
        if (!field.value.trim()) {
            field.classList.add('error');
            errorEl.style.display = 'block';
        } else {
            field.classList.remove('error');
            errorEl.style.display = 'none';
        }
    }
}

// ==================== ФОРМА МОТОЦИКЛОВ ====================
function renderMotorcycleForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-motorcycle"></i> Основная информация</div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Марка</label>
                    <input type="text" id="motoBrand" placeholder="Например: BMW, Honda..." value="${listingData.brand_name || ''}">
                    <div class="error-text" id="motoBrandError">Укажите марку</div>
                </div>
                <div class="form-group">
                    <label class="required">Модель</label>
                    <input type="text" id="motoModel" placeholder="Например: R 1250 GS" value="${listingData.model_name || ''}">
                    <div class="error-text" id="motoModelError">Укажите модель</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Год выпуска</label>
                    <input type="number" id="motoYear" placeholder="2022" value="${listingData.year || ''}">
                    <div class="error-text" id="motoYearError">Укажите год</div>
                </div>
                <div class="form-group">
                    <label class="required">Пробег (км)</label>
                    <input type="number" id="motoMileage" placeholder="25000" value="${listingData.mileage || ''}">
                    <div class="error-text" id="motoMileageError">Укажите пробег</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Объем двигателя (см³)</label>
                    <input type="number" id="motoEngine" placeholder="1250" value="${listingData.engineVolume || ''}">
                    <div class="error-text" id="motoEngineError">Укажите объем</div>
                </div>
                <div class="form-group">
                    <label>Тип мотоцикла</label>
                    <select id="motoType">
                        <option value="">Выберите тип</option>
                        <option value="Спорт" ${listingData.motoType === 'Спорт' ? 'selected' : ''}>Спорт</option>
                        <option value="Эндуро" ${listingData.motoType === 'Эндуро' ? 'selected' : ''}>Эндуро</option>
                        <option value="Круизер" ${listingData.motoType === 'Круизер' ? 'selected' : ''}>Круизер</option>
                        <option value="Туристический" ${listingData.motoType === 'Туристический' ? 'selected' : ''}>Туристический</option>
                        <option value="Чоппер" ${listingData.motoType === 'Чоппер' ? 'selected' : ''}>Чоппер</option>
                        <option value="Скутер" ${listingData.motoType === 'Скутер' ? 'selected' : ''}>Скутер</option>
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Цвет</label>
                    <select id="motoColor">
                        <option value="">Выберите цвет</option>
                        <option value="Белый" ${listingData.color === 'Белый' ? 'selected' : ''}>Белый</option>
                        <option value="Черный" ${listingData.color === 'Черный' ? 'selected' : ''}>Черный</option>
                        <option value="Красный" ${listingData.color === 'Красный' ? 'selected' : ''}>Красный</option>
                        <option value="Синий" ${listingData.color === 'Синий' ? 'selected' : ''}>Синий</option>
                        <option value="Зеленый" ${listingData.color === 'Зеленый' ? 'selected' : ''}>Зеленый</option>
                        <option value="Желтый" ${listingData.color === 'Желтый' ? 'selected' : ''}>Желтый</option>
                    </select>
                    <div class="error-text" id="motoColorError">Выберите цвет</div>
                </div>
                <div class="form-group">
                    <label>Состояние</label>
                    <select id="motoCondition">
                        <option value="Отличное" ${listingData.condition === 'Отличное' ? 'selected' : ''}>Отличное</option>
                        <option value="Хорошее" ${listingData.condition === 'Хорошее' ? 'selected' : ''}>Хорошее</option>
                        <option value="Среднее" ${listingData.condition === 'Среднее' ? 'selected' : ''}>Среднее</option>
                        <option value="Требует ремонта" ${listingData.condition === 'Требует ремонта' ? 'selected' : ''}>Требует ремонта</option>
                    </select>
                </div>
            </div>
        </div>
        
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-cogs"></i> Опции</div>
            <div class="checkbox-group">
                <label class="checkbox-item"><input type="checkbox" id="motoABS" ${listingData.options.includes('ABS') ? 'checked' : ''}> ABS</label>
                <label class="checkbox-item"><input type="checkbox" id="motoHeatedGrips" ${listingData.options.includes('Подогрев ручек') ? 'checked' : ''}> Подогрев ручек</label>
                <label class="checkbox-item"><input type="checkbox" id="motoPanniers" ${listingData.options.includes('Кофры') ? 'checked' : ''}> Кофры</label>
                <label class="checkbox-item"><input type="checkbox" id="motoWindshield" ${listingData.options.includes('Ветрозащита') ? 'checked' : ''}> Ветрозащита</label>
                <label class="checkbox-item"><input type="checkbox" id="motoAlarm" ${listingData.options.includes('Сигнализация') ? 'checked' : ''}> Сигнализация</label>
            </div>
        </div>
    `;
    
    setupMotoValidation();
}

function setupMotoValidation() {
    const motoFields = ['motoBrand', 'motoModel', 'motoYear', 'motoMileage', 'motoEngine', 'motoColor'];
    motoFields.forEach(id => {
        const field = document.getElementById(id);
        if (field) {
            field.addEventListener('input', () => validateMotoField(id));
            field.addEventListener('change', () => validateMotoField(id));
        }
    });
}

function validateMotoField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl) {
        if (!field.value.trim()) {
            field.classList.add('error');
            errorEl.style.display = 'block';
        } else {
            field.classList.remove('error');
            errorEl.style.display = 'none';
        }
    }
}

// ==================== ФОРМА КВАРТИР ====================
function renderApartmentForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-building"></i> Параметры квартиры</div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Площадь (м²)</label>
                    <input type="number" id="aptArea" placeholder="45" value="${listingData.area || ''}">
                    <div class="error-text" id="aptAreaError">Укажите площадь</div>
                </div>
                <div class="form-group">
                    <label class="required">Количество комнат</label>
                    <select id="aptRooms">
                        <option value="">Выберите</option>
                        <option value="1" ${listingData.rooms === '1' ? 'selected' : ''}>1</option>
                        <option value="2" ${listingData.rooms === '2' ? 'selected' : ''}>2</option>
                        <option value="3" ${listingData.rooms === '3' ? 'selected' : ''}>3</option>
                        <option value="4" ${listingData.rooms === '4' ? 'selected' : ''}>4</option>
                        <option value="5+" ${listingData.rooms === '5+' ? 'selected' : ''}>5+</option>
                    </select>
                    <div class="error-text" id="aptRoomsError">Укажите количество комнат</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Этаж</label>
                    <input type="number" id="aptFloor" placeholder="5" value="${listingData.floor || ''}">
                    <div class="error-text" id="aptFloorError">Укажите этаж</div>
                </div>
                <div class="form-group">
                    <label>Этажность дома</label>
                    <input type="number" id="aptTotalFloors" placeholder="9" value="${listingData.totalFloors || ''}">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Тип дома</label>
                    <select id="aptBuildingType">
                        <option value="">Выберите</option>
                        <option value="Панельный" ${listingData.buildingType === 'Панельный' ? 'selected' : ''}>Панельный</option>
                        <option value="Кирпичный" ${listingData.buildingType === 'Кирпичный' ? 'selected' : ''}>Кирпичный</option>
                        <option value="Монолитный" ${listingData.buildingType === 'Монолитный' ? 'selected' : ''}>Монолитный</option>
                        <option value="Блочный" ${listingData.buildingType === 'Блочный' ? 'selected' : ''}>Блочный</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Ремонт</label>
                    <select id="aptRenovation">
                        <option value="">Выберите</option>
                        <option value="Без ремонта" ${listingData.renovation === 'Без ремонта' ? 'selected' : ''}>Без ремонта</option>
                        <option value="Косметический" ${listingData.renovation === 'Косметический' ? 'selected' : ''}>Косметический</option>
                        <option value="Евро" ${listingData.renovation === 'Евро' ? 'selected' : ''}>Евро</option>
                        <option value="Дизайнерский" ${listingData.renovation === 'Дизайнерский' ? 'selected' : ''}>Дизайнерский</option>
                    </select>
                </div>
            </div>
        </div>
        
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-home"></i> Удобства</div>
            <div class="checkbox-group">
                <label class="checkbox-item"><input type="checkbox" id="aptFurniture" ${listingData.hasFurniture ? 'checked' : ''}> Мебель</label>
                <label class="checkbox-item"><input type="checkbox" id="aptAppliances" ${listingData.hasAppliances ? 'checked' : ''}> Бытовая техника</label>
                <label class="checkbox-item"><input type="checkbox" id="aptBalcony" ${listingData.hasBalcony ? 'checked' : ''}> Балкон/лоджия</label>
                <label class="checkbox-item"><input type="checkbox" id="aptParking" ${listingData.hasParking ? 'checked' : ''}> Парковка</label>
                <label class="checkbox-item"><input type="checkbox" id="aptConditioner" ${listingData.options.includes('Кондиционер') ? 'checked' : ''}> Кондиционер</label>
            </div>
        </div>
    `;
    
    setupApartmentValidation();
}

function setupApartmentValidation() {
    ['aptArea', 'aptRooms', 'aptFloor'].forEach(id => {
        const field = document.getElementById(id);
        if (field) {
            field.addEventListener('input', () => validateApartmentField(id));
            field.addEventListener('change', () => validateApartmentField(id));
        }
    });
}

function validateApartmentField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl) {
        if (!field.value.trim()) {
            field.classList.add('error');
            errorEl.style.display = 'block';
        } else {
            field.classList.remove('error');
            errorEl.style.display = 'none';
        }
    }
}

// ==================== ФОРМА ДОМА ====================
function renderHouseForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-home"></i> Параметры дома</div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Площадь дома (м²)</label>
                    <input type="number" id="houseArea" placeholder="120" value="${listingData.area || ''}">
                    <div class="error-text" id="houseAreaError">Укажите площадь</div>
                </div>
                <div class="form-group">
                    <label class="required">Площадь участка (соток)</label>
                    <input type="number" id="houseLand" placeholder="10">
                    <div class="error-text" id="houseLandError">Укажите площадь участка</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Этажность</label>
                    <input type="number" id="houseFloors" placeholder="2">
                </div>
                <div class="form-group">
                    <label>Материал стен</label>
                    <select id="houseMaterial">
                        <option value="Кирпич">Кирпич</option>
                        <option value="Газобетон">Газобетон</option>
                        <option value="Дерево">Дерево</option>
                        <option value="СИП-панели">СИП-панели</option>
                        <option value="Каркас">Каркас</option>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label>Год постройки</label>
                <input type="number" id="houseYear" placeholder="2015">
            </div>
        </div>
        
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-tint"></i> Коммуникации</div>
            <div class="checkbox-group">
                <label class="checkbox-item"><input type="checkbox" id="houseElectricity"> Электричество</label>
                <label class="checkbox-item"><input type="checkbox" id="houseGas"> Газ</label>
                <label class="checkbox-item"><input type="checkbox" id="houseWater"> Водоснабжение</label>
                <label class="checkbox-item"><input type="checkbox" id="houseSewerage"> Канализация</label>
                <label class="checkbox-item"><input type="checkbox" id="houseHeating"> Отопление</label>
            </div>
        </div>
    `;
}

// ==================== ФОРМА ВАКАНСИЙ ====================
function renderJobForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-briefcase"></i> Информация о вакансии</div>
            <div class="form-group">
                <label class="required">Должность</label>
                <input type="text" id="jobTitle" placeholder="Например: Программист 1С" value="${listingData.jobTitle || ''}">
                <div class="error-text" id="jobTitleError">Укажите должность</div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Зарплата (₽)</label>
                    <input type="number" id="jobSalary" placeholder="150000" value="${listingData.salary || ''}">
                    <div class="error-text" id="jobSalaryError">Укажите зарплату</div>
                </div>
                <div class="form-group">
                    <label>График работы</label>
                    <select id="jobSchedule">
                        <option value="Полный день" ${listingData.schedule === 'Полный день' ? 'selected' : ''}>Полный день</option>
                        <option value="Гибкий график" ${listingData.schedule === 'Гибкий график' ? 'selected' : ''}>Гибкий график</option>
                        <option value="Удаленная работа" ${listingData.schedule === 'Удаленная работа' ? 'selected' : ''}>Удаленная работа</option>
                        <option value="Сменный график" ${listingData.schedule === 'Сменный график' ? 'selected' : ''}>Сменный график</option>
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Опыт работы</label>
                    <select id="jobExperience">
                        <option value="Без опыта" ${listingData.experience === 'Без опыта' ? 'selected' : ''}>Без опыта</option>
                        <option value="1-3 года" ${listingData.experience === '1-3 года' ? 'selected' : ''}>1-3 года</option>
                        <option value="3-6 лет" ${listingData.experience === '3-6 лет' ? 'selected' : ''}>3-6 лет</option>
                        <option value="Более 6 лет" ${listingData.experience === 'Более 6 лет' ? 'selected' : ''}>Более 6 лет</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Образование</label>
                    <select id="jobEducation">
                        <option value="Не имеет значения" ${listingData.education === 'Не имеет значения' ? 'selected' : ''}>Не имеет значения</option>
                        <option value="Среднее" ${listingData.education === 'Среднее' ? 'selected' : ''}>Среднее</option>
                        <option value="Среднее специальное" ${listingData.education === 'Среднее специальное' ? 'selected' : ''}>Среднее специальное</option>
                        <option value="Высшее" ${listingData.education === 'Высшее' ? 'selected' : ''}>Высшее</option>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label>Навыки</label>
                <input type="text" id="jobSkills" placeholder="1С:Предприятие, SQL, JavaScript" value="${listingData.skills || ''}">
            </div>
        </div>
    `;
    
    setupJobValidation();
}

function setupJobValidation() {
    ['jobTitle', 'jobSalary'].forEach(id => {
        const field = document.getElementById(id);
        if (field) {
            field.addEventListener('input', () => validateJobField(id));
            field.addEventListener('change', () => validateJobField(id));
        }
    });
}

function validateJobField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl) {
        if (!field.value.trim()) {
            field.classList.add('error');
            errorEl.style.display = 'block';
        } else {
            field.classList.remove('error');
            errorEl.style.display = 'none';
        }
    }
}

// ==================== ФОРМА РЕЗЮМЕ ====================
function renderResumeForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-file-alt"></i> Информация о соискателе</div>
            <div class="form-group">
                <label class="required">Желаемая должность</label>
                <input type="text" id="resumeTitle" placeholder="Например: Программист 1С">
                <div class="error-text" id="resumeTitleError">Укажите должность</div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Желаемая зарплата (₽)</label>
                    <input type="number" id="resumeSalary" placeholder="150000">
                </div>
                <div class="form-group">
                    <label>График работы</label>
                    <select id="resumeSchedule">
                        <option value="Полный день">Полный день</option>
                        <option value="Гибкий график">Гибкий график</option>
                        <option value="Удаленная работа">Удаленная работа</option>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label>Опыт работы</label>
                <textarea id="resumeExperience" rows="3" placeholder="Опишите ваш опыт работы..."></textarea>
            </div>
            <div class="form-group">
                <label>Образование</label>
                <textarea id="resumeEducation" rows="2" placeholder="Укажите учебное заведение, специальность, год окончания"></textarea>
            </div>
            <div class="form-group">
                <label>Ключевые навыки</label>
                <input type="text" id="resumeSkills" placeholder="1С:Предприятие, SQL, JavaScript">
            </div>
        </div>
    `;
}

// ==================== ФОРМА ТЕЛЕФОНОВ ====================
function renderPhoneForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-mobile-alt"></i> Информация о телефоне</div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Бренд</label>
                    <select id="phoneBrand">
                        <option value="">Выберите</option>
                        <option value="Apple" ${listingData.brand_name === 'Apple' ? 'selected' : ''}>Apple</option>
                        <option value="Samsung" ${listingData.brand_name === 'Samsung' ? 'selected' : ''}>Samsung</option>
                        <option value="Xiaomi" ${listingData.brand_name === 'Xiaomi' ? 'selected' : ''}>Xiaomi</option>
                        <option value="Google" ${listingData.brand_name === 'Google' ? 'selected' : ''}>Google</option>
                        <option value="Huawei" ${listingData.brand_name === 'Huawei' ? 'selected' : ''}>Huawei</option>
                    </select>
                    <div class="error-text" id="phoneBrandError">Выберите бренд</div>
                </div>
                <div class="form-group">
                    <label class="required">Модель</label>
                    <input type="text" id="phoneModel" placeholder="iPhone 15 Pro Max" value="${listingData.model_name || ''}">
                    <div class="error-text" id="phoneModelError">Укажите модель</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Память (ГБ)</label>
                    <select id="phoneMemory">
                        <option value="">Выберите</option>
                        <option value="64" ${listingData.memory === '64' ? 'selected' : ''}>64 ГБ</option>
                        <option value="128" ${listingData.memory === '128' ? 'selected' : ''}>128 ГБ</option>
                        <option value="256" ${listingData.memory === '256' ? 'selected' : ''}>256 ГБ</option>
                        <option value="512" ${listingData.memory === '512' ? 'selected' : ''}>512 ГБ</option>
                        <option value="1024" ${listingData.memory === '1024' ? 'selected' : ''}>1 ТБ</option>
                    </select>
                    <div class="error-text" id="phoneMemoryError">Выберите память</div>
                </div>
                <div class="form-group">
                    <label class="required">Цвет</label>
                    <select id="phoneColor">
                        <option value="">Выберите</option>
                        <option value="Черный" ${listingData.color === 'Черный' ? 'selected' : ''}>Черный</option>
                        <option value="Белый" ${listingData.color === 'Белый' ? 'selected' : ''}>Белый</option>
                        <option value="Синий" ${listingData.color === 'Синий' ? 'selected' : ''}>Синий</option>
                        <option value="Золотой" ${listingData.color === 'Золотой' ? 'selected' : ''}>Золотой</option>
                        <option value="Фиолетовый" ${listingData.color === 'Фиолетовый' ? 'selected' : ''}>Фиолетовый</option>
                    </select>
                    <div class="error-text" id="phoneColorError">Выберите цвет</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Состояние</label>
                    <select id="phoneCondition">
                        <option value="Новый" ${listingData.condition === 'Новый' ? 'selected' : ''}>Новый</option>
                        <option value="Отличное" ${listingData.condition === 'Отличное' ? 'selected' : ''}>Отличное</option>
                        <option value="Хорошее" ${listingData.condition === 'Хорошее' ? 'selected' : ''}>Хорошее</option>
                        <option value="Среднее" ${listingData.condition === 'Среднее' ? 'selected' : ''}>Среднее</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Гарантия (мес)</label>
                    <input type="number" id="phoneWarranty" placeholder="12" value="${listingData.hasWarranty ? listingData.hasWarranty : ''}">
                </div>
            </div>
            <div class="checkbox-group">
                <label class="checkbox-item"><input type="checkbox" id="phoneCharger" ${listingData.hasCharger ? 'checked' : ''}> Зарядное устройство</label>
                <label class="checkbox-item"><input type="checkbox" id="phoneBox" ${listingData.hasBox ? 'checked' : ''}> Оригинальная упаковка</label>
                <label class="checkbox-item"><input type="checkbox" id="phoneHeadphones"> Наушники</label>
            </div>
        </div>
    `;
    
    setupPhoneValidation();
}

function setupPhoneValidation() {
    ['phoneBrand', 'phoneModel', 'phoneMemory', 'phoneColor'].forEach(id => {
        const field = document.getElementById(id);
        if (field) {
            field.addEventListener('change', () => validatePhoneField(id));
        }
    });
}

function validatePhoneField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl) {
        if (!field.value) {
            field.classList.add('error');
            errorEl.style.display = 'block';
        } else {
            field.classList.remove('error');
            errorEl.style.display = 'none';
        }
    }
}

// ==================== ФОРМА НОУТБУКОВ ====================
function renderLaptopForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-laptop"></i> Информация о ноутбуке</div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Бренд</label>
                    <select id="laptopBrand">
                        <option value="">Выберите</option>
                        <option value="Apple">Apple</option>
                        <option value="ASUS">ASUS</option>
                        <option value="Lenovo">Lenovo</option>
                        <option value="HP">HP</option>
                        <option value="Dell">Dell</option>
                        <option value="Acer">Acer</option>
                    </select>
                    <div class="error-text" id="laptopBrandError">Выберите бренд</div>
                </div>
                <div class="form-group">
                    <label class="required">Модель</label>
                    <input type="text" id="laptopModel" placeholder="MacBook Pro 14">
                    <div class="error-text" id="laptopModelError">Укажите модель</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Процессор</label>
                    <input type="text" id="laptopCPU" placeholder="Apple M3, Intel Core i7">
                </div>
                <div class="form-group">
                    <label>Оперативная память (ГБ)</label>
                    <select id="laptopRAM">
                        <option value="8">8 ГБ</option>
                        <option value="16">16 ГБ</option>
                        <option value="32">32 ГБ</option>
                        <option value="64">64 ГБ</option>
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Накопитель</label>
                    <select id="laptopStorage">
                        <option value="256">256 ГБ SSD</option>
                        <option value="512">512 ГБ SSD</option>
                        <option value="1024">1 ТБ SSD</option>
                        <option value="2048">2 ТБ SSD</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Диагональ экрана</label>
                    <select id="laptopScreen">
                        <option value="13.3">13.3"</option>
                        <option value="14">14"</option>
                        <option value="15.6">15.6"</option>
                        <option value="16">16"</option>
                        <option value="17.3">17.3"</option>
                    </select>
                </div>
            </div>
        </div>
    `;
}

// ==================== ФОРМА ОДЕЖДЫ ====================
function renderClothesForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-tshirt"></i> Информация об одежде</div>
            <div class="form-row">
                <div class="form-group">
                    <label>Тип</label>
                    <select id="clothesType">
                        <option value="Женская" ${listingData.clothesType === 'Женская' ? 'selected' : ''}>Женская</option>
                        <option value="Мужская" ${listingData.clothesType === 'Мужская' ? 'selected' : ''}>Мужская</option>
                        <option value="Детская" ${listingData.clothesType === 'Детская' ? 'selected' : ''}>Детская</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Категория</label>
                    <select id="clothesCategory">
                        <option value="Верхняя одежда" ${listingData.clothesCategory === 'Верхняя одежда' ? 'selected' : ''}>Верхняя одежда</option>
                        <option value="Платья" ${listingData.clothesCategory === 'Платья' ? 'selected' : ''}>Платья</option>
                        <option value="Брюки" ${listingData.clothesCategory === 'Брюки' ? 'selected' : ''}>Брюки</option>
                        <option value="Джинсы" ${listingData.clothesCategory === 'Джинсы' ? 'selected' : ''}>Джинсы</option>
                        <option value="Футболки" ${listingData.clothesCategory === 'Футболки' ? 'selected' : ''}>Футболки</option>
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Размер</label>
                    <input type="text" id="clothesSize" placeholder="S, M, L, XL или 42, 44" value="${listingData.size || ''}">
                    <div class="error-text" id="clothesSizeError">Укажите размер</div>
                </div>
                <div class="form-group">
                    <label class="required">Цвет</label>
                    <input type="text" id="clothesColor" placeholder="Черный, Белый, Синий" value="${listingData.color || ''}">
                    <div class="error-text" id="clothesColorError">Укажите цвет</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Бренд</label>
                    <input type="text" id="clothesBrand" placeholder="Nike, Adidas, Zara" value="${listingData.clothesBrand || ''}">
                </div>
                <div class="form-group">
                    <label>Состояние</label>
                    <select id="clothesCondition">
                        <option value="Новое с бирками" ${listingData.clothesCondition === 'Новое с бирками' ? 'selected' : ''}>Новое с бирками</option>
                        <option value="Новое" ${listingData.clothesCondition === 'Новое' ? 'selected' : ''}>Новое</option>
                        <option value="Как новое" ${listingData.clothesCondition === 'Как новое' ? 'selected' : ''}>Как новое</option>
                        <option value="Хорошее" ${listingData.clothesCondition === 'Хорошее' ? 'selected' : ''}>Хорошее</option>
                    </select>
                </div>
            </div>
            <div class="checkbox-group">
                <label class="checkbox-item"><input type="checkbox" id="clothesTags" ${listingData.hasTags ? 'checked' : ''}> Есть бирки</label>
                <label class="checkbox-item"><input type="checkbox" id="clothesOriginal"> Оригинал</label>
            </div>
        </div>
    `;
    
    setupClothesValidation();
}

function setupClothesValidation() {
    ['clothesSize', 'clothesColor'].forEach(id => {
        const field = document.getElementById(id);
        if (field) {
            field.addEventListener('input', () => validateClothesField(id));
        }
    });
}

function validateClothesField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl) {
        if (!field.value.trim()) {
            field.classList.add('error');
            errorEl.style.display = 'block';
        } else {
            field.classList.remove('error');
            errorEl.style.display = 'none';
        }
    }
}

// ==================== ФОРМА ОБУВИ ====================
function renderShoesForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-shoe-prints"></i> Информация об обуви</div>
            <div class="form-row">
                <div class="form-group">
                    <label>Тип</label>
                    <select id="shoesType">
                        <option value="Женская">Женская</option>
                        <option value="Мужская">Мужская</option>
                        <option value="Детская">Детская</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Категория</label>
                    <select id="shoesCategory">
                        <option value="Кроссовки">Кроссовки</option>
                        <option value="Ботинки">Ботинки</option>
                        <option value="Туфли">Туфли</option>
                        <option value="Сандалии">Сандалии</option>
                        <option value="Сапоги">Сапоги</option>
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Размер (RU)</label>
                    <input type="number" id="shoesSize" placeholder="36, 37, 38...">
                    <div class="error-text" id="shoesSizeError">Укажите размер</div>
                </div>
                <div class="form-group">
                    <label class="required">Цвет</label>
                    <input type="text" id="shoesColor" placeholder="Черный, Белый, Коричневый">
                    <div class="error-text" id="shoesColorError">Укажите цвет</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Бренд</label>
                    <input type="text" id="shoesBrand" placeholder="Nike, Adidas, Timberland">
                </div>
                <div class="form-group">
                    <label>Состояние</label>
                    <select id="shoesCondition">
                        <option value="Новые">Новые</option>
                        <option value="Отличное">Отличное</option>
                        <option value="Хорошее">Хорошее</option>
                    </select>
                </div>
            </div>
        </div>
    `;
}

// ==================== ФОРМА СОБАК ====================
function renderDogForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-dog"></i> Информация о собаке</div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Порода</label>
                    <input type="text" id="dogBreed" placeholder="Немецкая овчарка" value="${listingData.petBreed || ''}">
                    <div class="error-text" id="dogBreedError">Укажите породу</div>
                </div>
                <div class="form-group">
                    <label class="required">Пол</label>
                    <select id="dogGender">
                        <option value="Мальчик" ${listingData.petGender === 'Мальчик' ? 'selected' : ''}>Мальчик</option>
                        <option value="Девочка" ${listingData.petGender === 'Девочка' ? 'selected' : ''}>Девочка</option>
                    </select>
                    <div class="error-text" id="dogGenderError">Выберите пол</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Возраст</label>
                    <input type="text" id="dogAge" placeholder="2 года" value="${listingData.petAge || ''}">
                    <div class="error-text" id="dogAgeError">Укажите возраст</div>
                </div>
                <div class="form-group">
                    <label>Окрас</label>
                    <input type="text" id="dogColor" placeholder="Черно-подпалый" value="${listingData.petColor || ''}">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Размер</label>
                    <select id="dogSize">
                        <option value="Маленький" ${listingData.petSize === 'Маленький' ? 'selected' : ''}>Маленький (до 10 кг)</option>
                        <option value="Средний" ${listingData.petSize === 'Средний' ? 'selected' : ''}>Средний (10-25 кг)</option>
                        <option value="Большой" ${listingData.petSize === 'Большой' ? 'selected' : ''}>Большой (25+ кг)</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Характер</label>
                    <input type="text" id="dogPersonality" placeholder="Спокойный, ласковый, игривый" value="${listingData.petPersonality || ''}">
                </div>
            </div>
            <div class="checkbox-group">
                <label class="checkbox-item"><input type="checkbox" id="dogVaccinated" ${listingData.petVaccinated ? 'checked' : ''}> Привит</label>
                <label class="checkbox-item"><input type="checkbox" id="dogSterilized" ${listingData.petSterilized ? 'checked' : ''}> Стерилизован/кастрирован</label>
                <label class="checkbox-item"><input type="checkbox" id="dogDocs" ${listingData.petDocs ? 'checked' : ''}> Есть документы</label>
                <label class="checkbox-item"><input type="checkbox" id="dogKids"> Ладит с детьми</label>
                <label class="checkbox-item"><input type="checkbox" id="dogAnimals"> Ладит с другими животными</label>
            </div>
        </div>
    `;
    
    setupDogValidation();
}

function setupDogValidation() {
    ['dogBreed', 'dogGender', 'dogAge'].forEach(id => {
        const field = document.getElementById(id);
        if (field) {
            field.addEventListener('change', () => validateDogField(id));
            if (id !== 'dogGender') field.addEventListener('input', () => validateDogField(id));
        }
    });
}

function validateDogField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl) {
        if (!field.value.trim()) {
            field.classList.add('error');
            errorEl.style.display = 'block';
        } else {
            field.classList.remove('error');
            errorEl.style.display = 'none';
        }
    }
}

// ==================== ФОРМА КОШЕК ====================
function renderCatForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-cat"></i> Информация о кошке</div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Порода</label>
                    <input type="text" id="catBreed" placeholder="Британская, Шотландская, Мейн-кун" value="${listingData.petBreed || ''}">
                    <div class="error-text" id="catBreedError">Укажите породу</div>
                </div>
                <div class="form-group">
                    <label class="required">Пол</label>
                    <select id="catGender">
                        <option value="Мальчик" ${listingData.petGender === 'Мальчик' ? 'selected' : ''}>Мальчик</option>
                        <option value="Девочка" ${listingData.petGender === 'Девочка' ? 'selected' : ''}>Девочка</option>
                    </select>
                    <div class="error-text" id="catGenderError">Выберите пол</div>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Возраст</label>
                    <input type="text" id="catAge" placeholder="2 года" value="${listingData.petAge || ''}">
                    <div class="error-text" id="catAgeError">Укажите возраст</div>
                </div>
                <div class="form-group">
                    <label>Окрас</label>
                    <input type="text" id="catColor" placeholder="Рыжий, серый, черный" value="${listingData.petColor || ''}">
                </div>
            </div>
            <div class="checkbox-group">
                <label class="checkbox-item"><input type="checkbox" id="catVaccinated" ${listingData.petVaccinated ? 'checked' : ''}> Привит</label>
                <label class="checkbox-item"><input type="checkbox" id="catSterilized" ${listingData.petSterilized ? 'checked' : ''}> Стерилизован/кастрирован</label>
                <label class="checkbox-item"><input type="checkbox" id="catDocs" ${listingData.petDocs ? 'checked' : ''}> Есть документы</label>
                <label class="checkbox-item"><input type="checkbox" id="catLitterTrained"> Приучен к лотку</label>
            </div>
        </div>
    `;
}

// ==================== ФОРМА МЕБЕЛИ ====================
function renderFurnitureForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-couch"></i> Информация о мебели</div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Тип мебели</label>
                    <select id="furnitureType">
                        <option value="Диван">Диван</option>
                        <option value="Кровать">Кровать</option>
                        <option value="Шкаф">Шкаф</option>
                        <option value="Стол">Стол</option>
                        <option value="Стул">Стул</option>
                        <option value="Комод">Комод</option>
                    </select>
                    <div class="error-text" id="furnitureTypeError">Выберите тип</div>
                </div>
                <div class="form-group">
                    <label>Материал</label>
                    <select id="furnitureMaterial">
                        <option value="Дерево">Дерево</option>
                        <option value="МДФ">МДФ</option>
                        <option value="ЛДСП">ЛДСП</option>
                        <option value="Металл">Металл</option>
                        <option value="Пластик">Пластик</option>
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Цвет</label>
                    <input type="text" id="furnitureColor" placeholder="Белый, черный, дуб">
                </div>
                <div class="form-group">
                    <label>Состояние</label>
                    <select id="furnitureCondition">
                        <option value="Новое">Новое</option>
                        <option value="Отличное">Отличное</option>
                        <option value="Хорошее">Хорошее</option>
                        <option value="Среднее">Среднее</option>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label>Размеры (Д x Ш x В)</label>
                <input type="text" id="furnitureDimensions" placeholder="200 x 90 x 80 см">
            </div>
        </div>
    `;
}

// ==================== ФОРМА БЫТОВОЙ ТЕХНИКИ ====================
function renderAppliancesForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-blender"></i> Информация о технике</div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Тип техники</label>
                    <select id="applianceType">
                        <option value="Холодильник">Холодильник</option>
                        <option value="Стиральная машина">Стиральная машина</option>
                        <option value="Плита">Плита</option>
                        <option value="Посудомоечная машина">Посудомоечная машина</option>
                        <option value="Микроволновка">Микроволновка</option>
                        <option value="Пылесос">Пылесос</option>
                    </select>
                    <div class="error-text" id="applianceTypeError">Выберите тип</div>
                </div>
                <div class="form-group">
                    <label>Бренд</label>
                    <input type="text" id="applianceBrand" placeholder="LG, Samsung, Bosch">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Модель</label>
                    <input type="text" id="applianceModel" placeholder="F-1234">
                </div>
                <div class="form-group">
                    <label>Состояние</label>
                    <select id="applianceCondition">
                        <option value="Новый">Новый</option>
                        <option value="Отличное">Отличное</option>
                        <option value="Хорошее">Хорошее</option>
                        <option value="Требует ремонта">Требует ремонта</option>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label>Гарантия</label>
                <input type="number" id="applianceWarranty" placeholder="12 (месяцев)">
            </div>
        </div>
    `;
}

// ==================== ФОРМА УСЛУГ ====================
function renderServicesForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-tools"></i> Информация об услуге</div>
            <div class="form-group">
                <label class="required">Название услуги</label>
                <input type="text" id="serviceTitle" placeholder="Ремонт квартир, Маникюр, Разработка сайтов">
                <div class="error-text" id="serviceTitleError">Укажите название услуги</div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="required">Стоимость</label>
                    <input type="number" id="servicePrice" placeholder="5000">
                    <div class="error-text" id="servicePriceError">Укажите стоимость</div>
                </div>
                <div class="form-group">
                    <label>Единица измерения</label>
                    <select id="serviceUnit">
                        <option value="за услугу">за услугу</option>
                        <option value="за час">за час</option>
                        <option value="за м²">за м²</option>
                        <option value="за день">за день</option>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label>Опыт работы (лет)</label>
                <input type="number" id="serviceExperience" placeholder="5">
            </div>
            <div class="form-group">
                <label>Портфолио</label>
                <input type="text" id="servicePortfolio" placeholder="Ссылка на портфолио или Instagram">
            </div>
        </div>
    `;
    
    setupServiceValidation();
}

function setupServiceValidation() {
    ['serviceTitle', 'servicePrice'].forEach(id => {
        const field = document.getElementById(id);
        if (field) {
            field.addEventListener('input', () => validateServiceField(id));
        }
    });
}

function validateServiceField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl) {
        if (!field.value.trim()) {
            field.classList.add('error');
            errorEl.style.display = 'block';
        } else {
            field.classList.remove('error');
            errorEl.style.display = 'none';
        }
    }
}

// ==================== ПРОСТАЯ ФОРМА ====================
function renderSimpleForm(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-info-circle"></i> Основная информация</div>
            <div class="form-group">
                <label class="required">Название</label>
                <input type="text" id="simpleTitle" placeholder="Введите название" value="${listingData.title || ''}">
                <div class="error-text" id="simpleTitleError">Введите название</div>
            </div>
            <div class="form-group">
                <label class="required">Цена</label>
                <input type="number" id="simplePrice" placeholder="Цена" value="${listingData.price || ''}">
                <div class="error-text" id="simplePriceError">Укажите цену</div>
            </div>
            <div class="form-group">
                <label>Описание</label>
                <textarea id="simpleDescription" rows="4" placeholder="Подробное описание...">${listingData.description || ''}</textarea>
            </div>
        </div>
    `;
    
    setupSimpleValidation();
}

function setupSimpleValidation() {
    const titleField = document.getElementById('simpleTitle');
    const priceField = document.getElementById('simplePrice');
    if (titleField) {
        titleField.addEventListener('input', () => validateSimpleField('simpleTitle'));
    }
    if (priceField) {
        priceField.addEventListener('input', () => validateSimpleField('simplePrice'));
    }
}

function validateSimpleField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl) {
        if (!field.value.trim()) {
            field.classList.add('error');
            errorEl.style.display = 'block';
        } else {
            field.classList.remove('error');
            errorEl.style.display = 'none';
        }
    }
}

// ==================== СОХРАНЕНИЕ ДАННЫХ ====================
function saveCategoryData() {
    // Автомобили
    if (selectedCategory === 'Транспорт' && selectedSubcategory === 'Автомобили') {
        listingData.brand_name = document.getElementById('brand')?.value || '';
        listingData.model_name = document.getElementById('model')?.value || '';
        listingData.year = document.getElementById('year')?.value || '';
        listingData.mileage = document.getElementById('mileage')?.value || '';
        listingData.color = document.getElementById('color')?.value || '';
        listingData.bodyType = document.getElementById('bodyType')?.value || '';
        listingData.transmission = document.getElementById('transmission')?.value || '';
        listingData.drive = document.getElementById('drive')?.value || '';
        listingData.engineType = document.getElementById('engineType')?.value || '';
        listingData.engineVolume = document.getElementById('engineVolume')?.value || '';
        listingData.enginePower = document.getElementById('enginePower')?.value || '';
        listingData.condition = document.getElementById('condition')?.value || '';
        listingData.ptsType = document.getElementById('ptsType')?.value || '';
        listingData.ownersCount = document.getElementById('ownersCount')?.value || '';
        listingData.steering = document.getElementById('steering')?.value || '';
        
        // Сохраняем опции
        const selectedOptions = document.querySelectorAll('#optionsGrid .option-card.selected');
        listingData.options = Array.from(selectedOptions).map(opt => opt.dataset.option);
    }
    // Мотоциклы
    else if (selectedCategory === 'Транспорт' && (selectedSubcategory === 'Мотоциклы и мототехника' || selectedSubcategory === 'Мотоциклы')) {
        listingData.brand_name = document.getElementById('motoBrand')?.value || '';
        listingData.model_name = document.getElementById('motoModel')?.value || '';
        listingData.year = document.getElementById('motoYear')?.value || '';
        listingData.mileage = document.getElementById('motoMileage')?.value || '';
        listingData.engineVolume = document.getElementById('motoEngine')?.value || '';
        listingData.motoType = document.getElementById('motoType')?.value || '';
        listingData.color = document.getElementById('motoColor')?.value || '';
        listingData.condition = document.getElementById('motoCondition')?.value || '';
        
        // Опции мотоцикла
        listingData.options = [];
        if (document.getElementById('motoABS')?.checked) listingData.options.push('ABS');
        if (document.getElementById('motoHeatedGrips')?.checked) listingData.options.push('Подогрев ручек');
        if (document.getElementById('motoPanniers')?.checked) listingData.options.push('Кофры');
        if (document.getElementById('motoWindshield')?.checked) listingData.options.push('Ветрозащита');
        if (document.getElementById('motoAlarm')?.checked) listingData.options.push('Сигнализация');
    }
    // Квартиры
    else if (selectedCategory === 'Недвижимость' && selectedSubcategory === 'Квартиры') {
        listingData.area = document.getElementById('aptArea')?.value || '';
        listingData.rooms = document.getElementById('aptRooms')?.value || '';
        listingData.floor = document.getElementById('aptFloor')?.value || '';
        listingData.totalFloors = document.getElementById('aptTotalFloors')?.value || '';
        listingData.buildingType = document.getElementById('aptBuildingType')?.value || '';
        listingData.renovation = document.getElementById('aptRenovation')?.value || '';
        listingData.hasFurniture = document.getElementById('aptFurniture')?.checked || false;
        listingData.hasAppliances = document.getElementById('aptAppliances')?.checked || false;
        listingData.hasBalcony = document.getElementById('aptBalcony')?.checked || false;
        listingData.hasParking = document.getElementById('aptParking')?.checked || false;
        if (document.getElementById('aptConditioner')?.checked) listingData.options.push('Кондиционер');
    }
    // Вакансии
    else if (selectedCategory === 'Работа' && selectedSubcategory === 'Вакансии') {
        listingData.jobTitle = document.getElementById('jobTitle')?.value || '';
        listingData.salary = document.getElementById('jobSalary')?.value || '';
        listingData.schedule = document.getElementById('jobSchedule')?.value || '';
        listingData.experience = document.getElementById('jobExperience')?.value || '';
        listingData.skills = document.getElementById('jobSkills')?.value || '';
        listingData.education = document.getElementById('jobEducation')?.value || '';
    }
    // Телефоны
    else if (selectedCategory === 'Электроника' && selectedSubcategory === 'Телефоны') {
        listingData.brand_name = document.getElementById('phoneBrand')?.value || '';
        listingData.model_name = document.getElementById('phoneModel')?.value || '';
        listingData.memory = document.getElementById('phoneMemory')?.value || '';
        listingData.color = document.getElementById('phoneColor')?.value || '';
        listingData.condition = document.getElementById('phoneCondition')?.value || '';
        listingData.hasWarranty = document.getElementById('phoneWarranty')?.value || false;
        listingData.hasCharger = document.getElementById('phoneCharger')?.checked || false;
        listingData.hasBox = document.getElementById('phoneBox')?.checked || false;
        if (document.getElementById('phoneHeadphones')?.checked) listingData.options.push('Наушники');
    }
    // Одежда
    else if (selectedCategory === 'Личные вещи' && selectedSubcategory === 'Одежда') {
        listingData.clothesType = document.getElementById('clothesType')?.value || '';
        listingData.clothesCategory = document.getElementById('clothesCategory')?.value || '';
        listingData.size = document.getElementById('clothesSize')?.value || '';
        listingData.color = document.getElementById('clothesColor')?.value || '';
        listingData.clothesBrand = document.getElementById('clothesBrand')?.value || '';
        listingData.clothesCondition = document.getElementById('clothesCondition')?.value || '';
        listingData.hasTags = document.getElementById('clothesTags')?.checked || false;
        if (document.getElementById('clothesOriginal')?.checked) listingData.options.push('Оригинал');
    }
    // Собаки
    else if (selectedCategory === 'Животные' && selectedSubcategory === 'Собаки') {
        listingData.petBreed = document.getElementById('dogBreed')?.value || '';
        listingData.petGender = document.getElementById('dogGender')?.value || '';
        listingData.petAge = document.getElementById('dogAge')?.value || '';
        listingData.petColor = document.getElementById('dogColor')?.value || '';
        listingData.petSize = document.getElementById('dogSize')?.value || '';
        listingData.petPersonality = document.getElementById('dogPersonality')?.value || '';
        listingData.petVaccinated = document.getElementById('dogVaccinated')?.checked || false;
        listingData.petSterilized = document.getElementById('dogSterilized')?.checked || false;
        listingData.petDocs = document.getElementById('dogDocs')?.checked || false;
    }
    // Кошки
    else if (selectedCategory === 'Животные' && selectedSubcategory === 'Кошки') {
        listingData.petBreed = document.getElementById('catBreed')?.value || '';
        listingData.petGender = document.getElementById('catGender')?.value || '';
        listingData.petAge = document.getElementById('catAge')?.value || '';
        listingData.petColor = document.getElementById('catColor')?.value || '';
        listingData.petVaccinated = document.getElementById('catVaccinated')?.checked || false;
        listingData.petSterilized = document.getElementById('catSterilized')?.checked || false;
        listingData.petDocs = document.getElementById('catDocs')?.checked || false;
    }
    // Услуги
    else if (selectedCategory === 'Услуги') {
        listingData.title = document.getElementById('serviceTitle')?.value || '';
        listingData.price = document.getElementById('servicePrice')?.value || '';
        listingData.serviceUnit = document.getElementById('serviceUnit')?.value || '';
        listingData.serviceExperience = document.getElementById('serviceExperience')?.value || '';
        listingData.servicePortfolio = document.getElementById('servicePortfolio')?.value || '';
    }
    // Простая форма
    else {
        listingData.title = document.getElementById('simpleTitle')?.value || '';
        listingData.price = document.getElementById('simplePrice')?.value || '';
        listingData.description = document.getElementById('simpleDescription')?.value || '';
    }
}

// ==================== ФОТО ====================
function setupPhotoUpload() {
    const input = document.getElementById('photos');
    const preview = document.getElementById('photoPreview');
    input.addEventListener('change', function() {
        preview.innerHTML = '';
        listingData.photos = [];
        const files = Array.from(this.files);
        if (files.length > 30) {
            alert('Максимум 30 фото');
            this.value = '';
            return;
        }
        files.forEach(file => {
            listingData.photos.push(file);
            const reader = new FileReader();
            reader.onload = e => {
                const img = document.createElement('img');
                img.src = e.target.result;
                img.className = 'preview-image';
                preview.appendChild(img);
            };
            reader.readAsDataURL(file);
        });
        document.getElementById('photosError').style.display = listingData.photos.length ? 'none' : 'block';
    });
}

// ==================== ФИНАЛЬНЫЕ ДАННЫЕ ====================
function saveFinalData() {
    listingData.title = document.getElementById('finalTitle')?.value || '';
    listingData.price = document.getElementById('finalPrice')?.value || '';
    listingData.description = document.getElementById('description')?.value || '';
    listingData.meetingAddress = document.getElementById('meetingAddress')?.value || '';
    listingData.contactChat = document.getElementById('contactChat')?.checked || false;
    listingData.contactPhone = document.getElementById('contactPhone')?.checked || false;
    listingData.phoneNumber = document.getElementById('phoneNumber')?.value || '';
    listingData.autoRenew = document.getElementById('autoRenew')?.checked || false;
}

// ==================== ВАЛИДАЦИЯ ШАГОВ ====================
function validateStep(step) {
    if (step === 1) {
        if (!selectedCategory) {
            document.getElementById('step1Error').style.display = 'block';
            return false;
        }
        return true;
    }
    if (step === 2) {
        let valid = true;
        
        if (selectedCategory === 'Транспорт' && selectedSubcategory === 'Автомобили') {
            const carFields = ['brand', 'model', 'year', 'mileage', 'color', 'bodyType', 'transmission', 'drive', 'engineType'];
            carFields.forEach(id => {
                const field = document.getElementById(id);
                if (field && !field.value.trim()) {
                    field.classList.add('error');
                    const errorEl = document.getElementById(`${id}Error`);
                    if (errorEl) errorEl.style.display = 'block';
                    valid = false;
                }
            });
        } else if (selectedCategory === 'Транспорт' && (selectedSubcategory === 'Мотоциклы и мототехника' || selectedSubcategory === 'Мотоциклы')) {
            const motoFields = ['motoBrand', 'motoModel', 'motoYear', 'motoMileage', 'motoEngine', 'motoColor'];
            motoFields.forEach(id => {
                const field = document.getElementById(id);
                if (field && !field.value.trim()) {
                    field.classList.add('error');
                    const errorEl = document.getElementById(`${id}Error`);
                    if (errorEl) errorEl.style.display = 'block';
                    valid = false;
                }
            });
        } else if (selectedCategory === 'Недвижимость' && selectedSubcategory === 'Квартиры') {
            const aptFields = ['aptArea', 'aptRooms', 'aptFloor'];
            aptFields.forEach(id => {
                const field = document.getElementById(id);
                if (field && !field.value.trim()) {
                    field.classList.add('error');
                    const errorEl = document.getElementById(`${id}Error`);
                    if (errorEl) errorEl.style.display = 'block';
                    valid = false;
                }
            });
        } else if (selectedCategory === 'Работа' && selectedSubcategory === 'Вакансии') {
            const jobFields = ['jobTitle', 'jobSalary'];
            jobFields.forEach(id => {
                const field = document.getElementById(id);
                if (field && !field.value.trim()) {
                    field.classList.add('error');
                    const errorEl = document.getElementById(`${id}Error`);
                    if (errorEl) errorEl.style.display = 'block';
                    valid = false;
                }
            });
        } else if (selectedCategory === 'Электроника' && selectedSubcategory === 'Телефоны') {
            const phoneFields = ['phoneBrand', 'phoneModel', 'phoneMemory', 'phoneColor'];
            phoneFields.forEach(id => {
                const field = document.getElementById(id);
                if (field && !field.value) {
                    field.classList.add('error');
                    const errorEl = document.getElementById(`${id}Error`);
                    if (errorEl) errorEl.style.display = 'block';
                    valid = false;
                }
            });
        } else if (selectedCategory === 'Личные вещи' && selectedSubcategory === 'Одежда') {
            const clothesFields = ['clothesSize', 'clothesColor'];
            clothesFields.forEach(id => {
                const field = document.getElementById(id);
                if (field && !field.value.trim()) {
                    field.classList.add('error');
                    const errorEl = document.getElementById(`${id}Error`);
                    if (errorEl) errorEl.style.display = 'block';
                    valid = false;
                }
            });
        } else if (selectedCategory === 'Животные' && selectedSubcategory === 'Собаки') {
            const dogFields = ['dogBreed', 'dogGender', 'dogAge'];
            dogFields.forEach(id => {
                const field = document.getElementById(id);
                if (field && !field.value.trim()) {
                    field.classList.add('error');
                    const errorEl = document.getElementById(`${id}Error`);
                    if (errorEl) errorEl.style.display = 'block';
                    valid = false;
                }
            });
        } else if (selectedCategory === 'Услуги') {
            const serviceFields = ['serviceTitle', 'servicePrice'];
            serviceFields.forEach(id => {
                const field = document.getElementById(id);
                if (field && !field.value.trim()) {
                    field.classList.add('error');
                    const errorEl = document.getElementById(`${id}Error`);
                    if (errorEl) errorEl.style.display = 'block';
                    valid = false;
                }
            });
        } else {
            const titleField = document.getElementById('simpleTitle');
            const priceField = document.getElementById('simplePrice');
            if (titleField && !titleField.value.trim()) {
                titleField.classList.add('error');
                document.getElementById('simpleTitleError').style.display = 'block';
                valid = false;
            }
            if (priceField && !priceField.value.trim()) {
                priceField.classList.add('error');
                document.getElementById('simplePriceError').style.display = 'block';
                valid = false;
            }
        }
        
        return valid;
    }
    if (step === 3) {
        if (listingData.photos.length === 0) {
            document.getElementById('photosError').style.display = 'block';
            return false;
        }
        return true;
    }
    if (step === 4) {
        let valid = true;
        if (!document.getElementById('finalTitle')?.value.trim()) {
            document.getElementById('finalTitleError').style.display = 'block';
            document.getElementById('finalTitle')?.classList.add('error');
            valid = false;
        }
        if (!document.getElementById('finalPrice')?.value) {
            document.getElementById('finalPriceError').style.display = 'block';
            document.getElementById('finalPrice')?.classList.add('error');
            valid = false;
        }
        return valid;
    }
    return true;
}

// ==================== НАВИГАЦИЯ ====================
function setupNavigation() {
    document.getElementById('nextBtn').addEventListener('click', () => {
        if (validateStep(currentStep)) {
            if (currentStep === 2) saveCategoryData();
            if (currentStep === 3) saveFinalData();
            if (currentStep < 4) goToStep(currentStep + 1);
            else publishListing();
        } else {
            alert('❌ Заполните все обязательные поля');
        }
    });
    document.getElementById('prevBtn').addEventListener('click', () => {
        if (currentStep > 1) goToStep(currentStep - 1);
    });
}

function goToStep(step) {
    for (let i = 1; i <= 4; i++) {
        const panel = document.getElementById(`stepPanel${i}`);
        if (panel) panel.classList.remove('active');
        const stepEl = document.getElementById(`step${i}`);
        if (stepEl) {
            if (i < step) stepEl.classList.add('completed');
            else if (i === step) stepEl.classList.add('active');
            else stepEl.classList.remove('active', 'completed');
        }
    }
    document.getElementById(`stepPanel${step}`).classList.add('active');
    currentStep = step;
    document.getElementById('prevBtn').style.display = step === 1 ? 'none' : 'inline-block';
    document.getElementById('nextBtn').textContent = step === 4 ? '✅ Опубликовать' : 'Далее →';
    updateProgress();
}

function updateProgress() {
    const fill = document.getElementById('progressFill');
    if (fill) {
        const progress = (currentStep - 1) / 3 * 100;
        fill.style.width = `${progress}%`;
    }
}

function setupPhoneField() {
    const phoneCheck = document.getElementById('contactPhone');
    const phoneInput = document.getElementById('phoneNumber');
    if (phoneCheck && phoneInput) {
        phoneCheck.addEventListener('change', () => {
            phoneInput.style.display = phoneCheck.checked ? 'block' : 'none';
        });
    }
}

function initAutocomplete() {
    // Заглушка для совместимости
}

function showLocationPicker() {
    alert('Выбор места на карте (будет реализовано)');
}

// ==================== ПУБЛИКАЦИЯ ====================
async function publishListing() {
    if (!validateStep(4)) {
        alert('❌ Заполните все поля');
        return;
    }
    saveFinalData();
    saveCategoryData();

    const token = localStorage.getItem('token');
    const formData = new FormData();

    formData.append('title', listingData.title);
    formData.append('price', listingData.price);
    formData.append('description', listingData.description);
    formData.append('category', selectedCategory);
    formData.append('subcategory', selectedSubcategory);
    formData.append('meetingAddress', listingData.meetingAddress);
    formData.append('contactChat', listingData.contactChat);
    formData.append('contactPhone', listingData.contactPhone);
    formData.append('phoneNumber', listingData.phoneNumber);
    formData.append('autoRenew', listingData.autoRenew);

    // Добавляем данные в зависимости от категории
    if (selectedCategory === 'Транспорт' && selectedSubcategory === 'Автомобили') {
        formData.append('brand_name', listingData.brand_name);
        formData.append('model_name', listingData.model_name);
        formData.append('year', listingData.year);
        formData.append('mileage', listingData.mileage);
        formData.append('color', listingData.color);
        formData.append('bodyType', listingData.bodyType);
        formData.append('transmission', listingData.transmission);
        formData.append('drive', listingData.drive);
        formData.append('engineType', listingData.engineType);
        formData.append('engineVolume', listingData.engineVolume);
        formData.append('enginePower', listingData.enginePower);
        formData.append('condition', listingData.condition);
        formData.append('ptsType', listingData.ptsType);
        formData.append('ownersCount', listingData.ownersCount);
        formData.append('steering', listingData.steering);
        formData.append('options', JSON.stringify(listingData.options));
    } else if (selectedCategory === 'Транспорт' && (selectedSubcategory === 'Мотоциклы и мототехника' || selectedSubcategory === 'Мотоциклы')) {
        formData.append('brand_name', listingData.brand_name);
        formData.append('model_name', listingData.model_name);
        formData.append('year', listingData.year);
        formData.append('mileage', listingData.mileage);
        formData.append('engineVolume', listingData.engineVolume);
        formData.append('motoType', listingData.motoType);
        formData.append('color', listingData.color);
        formData.append('condition', listingData.condition);
        formData.append('options', JSON.stringify(listingData.options));
    } else if (selectedCategory === 'Недвижимость' && selectedSubcategory === 'Квартиры') {
        formData.append('area', listingData.area);
        formData.append('rooms', listingData.rooms);
        formData.append('floor', listingData.floor);
        formData.append('totalFloors', listingData.totalFloors);
        formData.append('buildingType', listingData.buildingType);
        formData.append('renovation', listingData.renovation);
        formData.append('hasFurniture', listingData.hasFurniture);
        formData.append('hasAppliances', listingData.hasAppliances);
        formData.append('hasBalcony', listingData.hasBalcony);
        formData.append('hasParking', listingData.hasParking);
    } else if (selectedCategory === 'Работа' && selectedSubcategory === 'Вакансии') {
        formData.append('jobTitle', listingData.jobTitle);
        formData.append('salary', listingData.salary);
        formData.append('schedule', listingData.schedule);
        formData.append('experience', listingData.experience);
        formData.append('skills', listingData.skills);
        formData.append('education', listingData.education);
    } else if (selectedCategory === 'Электроника' && selectedSubcategory === 'Телефоны') {
        formData.append('brand_name', listingData.brand_name);
        formData.append('model_name', listingData.model_name);
        formData.append('memory', listingData.memory);
        formData.append('color', listingData.color);
        formData.append('condition', listingData.condition);
        formData.append('hasCharger', listingData.hasCharger);
        formData.append('hasBox', listingData.hasBox);
    } else if (selectedCategory === 'Личные вещи' && selectedSubcategory === 'Одежда') {
        formData.append('size', listingData.size);
        formData.append('color', listingData.color);
        formData.append('clothesType', listingData.clothesType);
        formData.append('clothesCategory', listingData.clothesCategory);
        formData.append('clothesBrand', listingData.clothesBrand);
        formData.append('clothesCondition', listingData.clothesCondition);
        formData.append('hasTags', listingData.hasTags);
    } else if (selectedCategory === 'Животные' && selectedSubcategory === 'Собаки') {
        formData.append('petBreed', listingData.petBreed);
        formData.append('petGender', listingData.petGender);
        formData.append('petAge', listingData.petAge);
        formData.append('petColor', listingData.petColor);
        formData.append('petSize', listingData.petSize);
        formData.append('petPersonality', listingData.petPersonality);
        formData.append('petVaccinated', listingData.petVaccinated);
        formData.append('petSterilized', listingData.petSterilized);
        formData.append('petDocs', listingData.petDocs);
    } else if (selectedCategory === 'Услуги') {
        formData.append('serviceUnit', listingData.serviceUnit);
        formData.append('serviceExperience', listingData.serviceExperience);
        formData.append('servicePortfolio', listingData.servicePortfolio);
    }

    listingData.photos.forEach(photo => formData.append('images', photo));

    try {
        const response = await fetch(`${API_URL}/listings`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });
        if (response.ok) {
            alert('✅ Объявление отправлено на модерацию!');
            window.location.href = 'index.html';
        } else {
            const err = await response.json();
            alert(err.error || 'Ошибка');
        }
    } catch (e) {
        console.error(e);
        alert('❌ Ошибка соединения');
    }
}
// ==================== РАСШИРЕННЫЕ ФОРМЫ ДЛЯ КАТЕГОРИЙ ====================

function renderCarFormEnhanced(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-car"></i> Основная информация</div>
            <div class="form-row">
                <div class="form-group"><label class="required">Марка</label><input type="text" id="brand" placeholder="BMW, Toyota..."><div class="error-text" id="brandError">Укажите марку</div></div>
                <div class="form-group"><label class="required">Модель</label><input type="text" id="model" placeholder="X5" disabled><div class="error-text" id="modelError">Укажите модель</div></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label class="required">Год</label><input type="number" id="year" placeholder="2022"><div class="error-text" id="yearError">Укажите год</div></div>
                <div class="form-group"><label class="required">Пробег (км)</label><input type="number" id="mileage" placeholder="50000"><div class="error-text" id="mileageError">Укажите пробег</div></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label class="required">Цвет</label><select id="color"><option value="">Выберите</option><option value="Белый">Белый</option><option value="Черный">Черный</option><option value="Серебристый">Серебристый</option><option value="Красный">Красный</option><option value="Синий">Синий</option></select><div class="error-text" id="colorError">Выберите цвет</div></div>
                <div class="form-group"><label class="required">Кузов</label><select id="bodyType"><option value="">Выберите</option><option value="Седан">Седан</option><option value="Хэтчбек">Хэтчбек</option><option value="Внедорожник">Внедорожник</option><option value="Кроссовер">Кроссовер</option></select><div class="error-text" id="bodyTypeError">Выберите тип</div></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label class="required">Коробка</label><select id="transmission"><option value="">Выберите</option><option value="Механика">Механика</option><option value="Автомат">Автомат</option><option value="Вариатор">Вариатор</option></select><div class="error-text" id="transmissionError">Выберите КПП</div></div>
                <div class="form-group"><label class="required">Привод</label><select id="drive"><option value="">Выберите</option><option value="Передний">Передний</option><option value="Задний">Задний</option><option value="Полный">Полный</option></select><div class="error-text" id="driveError">Выберите привод</div></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label class="required">Топливо</label><select id="engineType"><option value="">Выберите</option><option value="Бензин">Бензин</option><option value="Дизель">Дизель</option><option value="Электро">Электро</option><option value="Гибрид">Гибрид</option></select><div class="error-text" id="engineTypeError">Выберите топливо</div></div>
                <div class="form-group"><label>Объем (л)</label><input type="text" id="engineVolume" placeholder="2.0"></div>
            </div>
            <div class="form-group"><label>Мощность (л.с.)</label><input type="number" id="enginePower" placeholder="150"></div>
        </div>
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-clipboard-list"></i> Состояние</div>
            <div class="form-row">
                <div class="form-group"><label>Состояние</label><select id="condition"><option value="Не битый">Не битый</option><option value="Битый">Битый</option></select></div>
                <div class="form-group"><label>ПТС</label><select id="ptsType"><option value="Оригинал">Оригинал</option><option value="Дубликат">Дубликат</option><option value="Электронный">Электронный</option></select></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Владельцев</label><select id="ownersCount"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4+</option></select></div>
                <div class="form-group"><label>Руль</label><select id="steering"><option value="Левый">Левый</option><option value="Правый">Правый</option></select></div>
            </div>
        </div>
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-star"></i> Опции</div>
            <div class="options-grid" id="optionsGrid">
                <div class="option-card" data-option="Климат-контроль"><i>🌡️</i><span>Климат</span></div>
                <div class="option-card" data-option="Подогрев сидений"><i>🔥</i><span>Подогрев</span></div>
                <div class="option-card" data-option="Камера заднего вида"><i>📹</i><span>Камера</span></div>
                <div class="option-card" data-option="Парктроник"><i>📡</i><span>Парктроник</span></div>
                <div class="option-card" data-option="Круиз-контроль"><i>⚡</i><span>Круиз</span></div>
                <div class="option-card" data-option="Навигация"><i>🗺️</i><span>Навигация</span></div>
            </div>
        </div>
    `;
    
    // Настройка автодополнения (если функция есть)
    if (typeof setupCarAutocomplete === 'function') {
        setupCarAutocomplete();
    } else {
        // Простая активация поля модели при вводе марки
        const brandInput = document.getElementById('brand');
        const modelInput = document.getElementById('model');
        if (brandInput && modelInput) {
            brandInput.addEventListener('input', () => {
                if (brandInput.value.trim()) {
                    modelInput.disabled = false;
                    modelInput.placeholder = 'Введите модель...';
                }
            });
        }
    }
    
    // Настройка валидации
    const carFields = ['brand', 'model', 'year', 'mileage', 'color', 'bodyType', 'transmission', 'drive', 'engineType'];
    carFields.forEach(id => {
        const field = document.getElementById(id);
        if (field) {
            field.addEventListener('input', () => validateCarField(id));
            field.addEventListener('change', () => validateCarField(id));
        }
    });
    
    // Настройка клика по опциям
    document.querySelectorAll('#optionsGrid .option-card').forEach(card => {
        card.addEventListener('click', () => card.classList.toggle('selected'));
    });
}

function renderMotorcycleFormEnhanced(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-motorcycle"></i> Основная информация</div>
            <div class="form-row">
                <div class="form-group"><label class="required">Марка</label><input type="text" id="motoBrand"><div class="error-text" id="motoBrandError">Укажите марку</div></div>
                <div class="form-group"><label class="required">Модель</label><input type="text" id="motoModel"><div class="error-text" id="motoModelError">Укажите модель</div></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label class="required">Год</label><input type="number" id="motoYear"><div class="error-text" id="motoYearError">Укажите год</div></div>
                <div class="form-group"><label class="required">Пробег (км)</label><input type="number" id="motoMileage"><div class="error-text" id="motoMileageError">Укажите пробег</div></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label class="required">Объем (см³)</label><input type="number" id="motoEngine"><div class="error-text" id="motoEngineError">Укажите объем</div></div>
                <div class="form-group"><label>Тип</label><select id="motoType"><option value="Спорт">Спорт</option><option value="Эндуро">Эндуро</option><option value="Круизер">Круизер</option></select></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label class="required">Цвет</label><select id="motoColor"><option value="Белый">Белый</option><option value="Черный">Черный</option><option value="Красный">Красный</option></select><div class="error-text" id="motoColorError">Выберите цвет</div></div>
                <div class="form-group"><label>Состояние</label><select id="motoCondition"><option value="Отличное">Отличное</option><option value="Хорошее">Хорошее</option></select></div>
            </div>
        </div>
    `;
    
    const motoFields = ['motoBrand', 'motoModel', 'motoYear', 'motoMileage', 'motoEngine', 'motoColor'];
    motoFields.forEach(id => {
        const field = document.getElementById(id);
        if (field) field.addEventListener('input', () => validateMotoField(id));
    });
}

function renderApartmentFormEnhanced(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-building"></i> Параметры квартиры</div>
            <div class="form-row">
                <div class="form-group"><label class="required">Площадь (м²)</label><input type="number" id="aptArea"><div class="error-text" id="aptAreaError">Укажите площадь</div></div>
                <div class="form-group"><label class="required">Комнат</label><select id="aptRooms"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4+</option></select><div class="error-text" id="aptRoomsError">Укажите кол-во</div></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label class="required">Этаж</label><input type="number" id="aptFloor"><div class="error-text" id="aptFloorError">Укажите этаж</div></div>
                <div class="form-group"><label>Этажность</label><input type="number" id="aptTotalFloors"></div>
            </div>
            <div class="form-group"><label>Тип дома</label><select id="aptBuildingType"><option value="Панельный">Панельный</option><option value="Кирпичный">Кирпичный</option><option value="Монолитный">Монолитный</option></select></div>
        </div>
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-home"></i> Удобства</div>
            <div class="checkbox-group">
                <label><input type="checkbox" id="aptFurniture"> Мебель</label>
                <label><input type="checkbox" id="aptAppliances"> Техника</label>
                <label><input type="checkbox" id="aptBalcony"> Балкон</label>
            </div>
        </div>
    `;
    
    const aptFields = ['aptArea', 'aptRooms', 'aptFloor'];
    aptFields.forEach(id => {
        const field = document.getElementById(id);
        if (field) field.addEventListener('input', () => validateApartmentField(id));
    });
}

function renderJobFormEnhanced(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-briefcase"></i> Информация о вакансии</div>
            <div class="form-group"><label class="required">Должность</label><input type="text" id="jobTitle"><div class="error-text" id="jobTitleError">Укажите должность</div></div>
            <div class="form-row">
                <div class="form-group"><label class="required">Зарплата (₽)</label><input type="number" id="jobSalary"><div class="error-text" id="jobSalaryError">Укажите зарплату</div></div>
                <div class="form-group"><label>График</label><select id="jobSchedule"><option value="Полный день">Полный день</option><option value="Гибкий">Гибкий</option><option value="Удаленно">Удаленно</option></select></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Опыт</label><select id="jobExperience"><option value="Без опыта">Без опыта</option><option value="1-3 года">1-3 года</option><option value="3-6 лет">3-6 лет</option></select></div>
                <div class="form-group"><label>Образование</label><select id="jobEducation"><option value="Среднее">Среднее</option><option value="Высшее">Высшее</option></select></div>
            </div>
            <div class="form-group"><label>Навыки</label><input type="text" id="jobSkills" placeholder="1С, SQL, JavaScript"></div>
        </div>
    `;
    
    const jobFields = ['jobTitle', 'jobSalary'];
    jobFields.forEach(id => {
        const field = document.getElementById(id);
        if (field) field.addEventListener('input', () => validateJobField(id));
    });
}

function renderPhoneFormEnhanced(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-mobile-alt"></i> Информация о телефоне</div>
            <div class="form-row">
                <div class="form-group"><label class="required">Бренд</label><select id="phoneBrand"><option value="">Выберите</option><option value="Apple">Apple</option><option value="Samsung">Samsung</option><option value="Xiaomi">Xiaomi</option></select><div class="error-text" id="phoneBrandError">Выберите бренд</div></div>
                <div class="form-group"><label class="required">Модель</label><input type="text" id="phoneModel"><div class="error-text" id="phoneModelError">Укажите модель</div></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label class="required">Память (ГБ)</label><select id="phoneMemory"><option value="64">64</option><option value="128">128</option><option value="256">256</option><option value="512">512</option></select><div class="error-text" id="phoneMemoryError">Выберите память</div></div>
                <div class="form-group"><label class="required">Цвет</label><select id="phoneColor"><option value="Черный">Черный</option><option value="Белый">Белый</option><option value="Синий">Синий</option></select><div class="error-text" id="phoneColorError">Выберите цвет</div></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Состояние</label><select id="phoneCondition"><option value="Новый">Новый</option><option value="Отличное">Отличное</option><option value="Хорошее">Хорошее</option></select></div>
                <div class="form-group"><label>Гарантия (мес)</label><input type="number" id="phoneWarranty"></div>
            </div>
            <div class="checkbox-group">
                <label><input type="checkbox" id="phoneCharger"> Зарядка</label>
                <label><input type="checkbox" id="phoneBox"> Упаковка</label>
            </div>
        </div>
    `;
    
    const phoneFields = ['phoneBrand', 'phoneModel', 'phoneMemory', 'phoneColor'];
    phoneFields.forEach(id => {
        const field = document.getElementById(id);
        if (field) field.addEventListener('change', () => validatePhoneField(id));
    });
}

function renderClothesFormEnhanced(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-tshirt"></i> Информация об одежде</div>
            <div class="form-row">
                <div class="form-group"><label>Тип</label><select id="clothesType"><option value="Женская">Женская</option><option value="Мужская">Мужская</option></select></div>
                <div class="form-group"><label>Категория</label><select id="clothesCategory"><option value="Верхняя одежда">Верхняя одежда</option><option value="Платья">Платья</option><option value="Брюки">Брюки</option></select></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label class="required">Размер</label><input type="text" id="clothesSize"><div class="error-text" id="clothesSizeError">Укажите размер</div></div>
                <div class="form-group"><label class="required">Цвет</label><input type="text" id="clothesColor"><div class="error-text" id="clothesColorError">Укажите цвет</div></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Бренд</label><input type="text" id="clothesBrand"></div>
                <div class="form-group"><label>Состояние</label><select id="clothesCondition"><option value="Новое">Новое</option><option value="Хорошее">Хорошее</option></select></div>
            </div>
            <div class="checkbox-group"><label><input type="checkbox" id="clothesTags"> Есть бирки</label></div>
        </div>
    `;
    
    const clothesFields = ['clothesSize', 'clothesColor'];
    clothesFields.forEach(id => {
        const field = document.getElementById(id);
        if (field) field.addEventListener('input', () => validateClothesField(id));
    });
}

function renderDogFormEnhanced(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-dog"></i> Информация о собаке</div>
            <div class="form-row">
                <div class="form-group"><label class="required">Порода</label><input type="text" id="dogBreed"><div class="error-text" id="dogBreedError">Укажите породу</div></div>
                <div class="form-group"><label class="required">Пол</label><select id="dogGender"><option value="Мальчик">Мальчик</option><option value="Девочка">Девочка</option></select><div class="error-text" id="dogGenderError">Выберите пол</div></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label class="required">Возраст</label><input type="text" id="dogAge"><div class="error-text" id="dogAgeError">Укажите возраст</div></div>
                <div class="form-group"><label>Окрас</label><input type="text" id="dogColor"></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Размер</label><select id="dogSize"><option value="Маленький">Маленький</option><option value="Средний">Средний</option><option value="Большой">Большой</option></select></div>
                <div class="form-group"><label>Характер</label><input type="text" id="dogPersonality"></div>
            </div>
            <div class="checkbox-group">
                <label><input type="checkbox" id="dogVaccinated"> Привит</label>
                <label><input type="checkbox" id="dogSterilized"> Стерилизован</label>
                <label><input type="checkbox" id="dogDocs"> Документы</label>
            </div>
        </div>
    `;
    
    const dogFields = ['dogBreed', 'dogGender', 'dogAge'];
    dogFields.forEach(id => {
        const field = document.getElementById(id);
        if (field) field.addEventListener('change', () => validateDogField(id));
    });
}

function renderServicesFormEnhanced(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-tools"></i> Информация об услуге</div>
            <div class="form-group"><label class="required">Название услуги</label><input type="text" id="serviceTitle"><div class="error-text" id="serviceTitleError">Укажите название</div></div>
            <div class="form-row">
                <div class="form-group"><label class="required">Стоимость</label><input type="number" id="servicePrice"><div class="error-text" id="servicePriceError">Укажите стоимость</div></div>
                <div class="form-group"><label>За</label><select id="serviceUnit"><option value="за услугу">за услугу</option><option value="за час">за час</option><option value="за м²">за м²</option></select></div>
            </div>
            <div class="form-group"><label>Опыт (лет)</label><input type="number" id="serviceExperience"></div>
            <div class="form-group"><label>Портфолио</label><input type="text" id="servicePortfolio" placeholder="Ссылка на Instagram/сайт"></div>
        </div>
    `;
    
    const serviceFields = ['serviceTitle', 'servicePrice'];
    serviceFields.forEach(id => {
        const field = document.getElementById(id);
        if (field) field.addEventListener('input', () => validateServiceField(id));
    });
}

function renderSimpleFormEnhanced(container) {
    container.innerHTML = `
        <div class="form-section">
            <div class="form-section-title"><i class="fas fa-info-circle"></i> Основная информация</div>
            <div class="form-group"><label class="required">Название</label><input type="text" id="simpleTitle"><div class="error-text" id="simpleTitleError">Введите название</div></div>
            <div class="form-group"><label class="required">Цена</label><input type="number" id="simplePrice"><div class="error-text" id="simplePriceError">Укажите цену</div></div>
            <div class="form-group"><label>Описание</label><textarea id="simpleDescription" rows="4"></textarea></div>
        </div>
    `;
    
    const title = document.getElementById('simpleTitle');
    const price = document.getElementById('simplePrice');
    if (title) title.addEventListener('input', () => validateSimpleField('simpleTitle'));
    if (price) price.addEventListener('input', () => validateSimpleField('simplePrice'));
}

// ==================== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ВАЛИДАЦИИ ====================

function validateCarField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl) {
        if (!field.value.trim()) {
            field.classList.add('error');
            errorEl.style.display = 'block';
        } else {
            field.classList.remove('error');
            errorEl.style.display = 'none';
        }
    }
}

function validateMotoField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl && !field.value.trim()) {
        field.classList.add('error');
        errorEl.style.display = 'block';
    } else if (field && errorEl) {
        field.classList.remove('error');
        errorEl.style.display = 'none';
    }
}

function validateApartmentField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl && !field.value.trim()) {
        field.classList.add('error');
        errorEl.style.display = 'block';
    } else if (field && errorEl) {
        field.classList.remove('error');
        errorEl.style.display = 'none';
    }
}

function validateJobField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl && !field.value.trim()) {
        field.classList.add('error');
        errorEl.style.display = 'block';
    } else if (field && errorEl) {
        field.classList.remove('error');
        errorEl.style.display = 'none';
    }
}

function validatePhoneField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl && !field.value) {
        field.classList.add('error');
        errorEl.style.display = 'block';
    } else if (field && errorEl) {
        field.classList.remove('error');
        errorEl.style.display = 'none';
    }
}

function validateClothesField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl && !field.value.trim()) {
        field.classList.add('error');
        errorEl.style.display = 'block';
    } else if (field && errorEl) {
        field.classList.remove('error');
        errorEl.style.display = 'none';
    }
}

function validateDogField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl && !field.value.trim()) {
        field.classList.add('error');
        errorEl.style.display = 'block';
    } else if (field && errorEl) {
        field.classList.remove('error');
        errorEl.style.display = 'none';
    }
}

function validateServiceField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl && !field.value.trim()) {
        field.classList.add('error');
        errorEl.style.display = 'block';
    } else if (field && errorEl) {
        field.classList.remove('error');
        errorEl.style.display = 'none';
    }
}

function validateSimpleField(fieldId) {
    const field = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}Error`);
    if (field && errorEl && !field.value.trim()) {
        field.classList.add('error');
        errorEl.style.display = 'block';
    } else if (field && errorEl) {
        field.classList.remove('error');
        errorEl.style.display = 'none';
    }
}