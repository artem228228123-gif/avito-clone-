// Конфигурация
const API_URL = 'http://localhost:3000';
let currentUser = null;

// ===== ИНИЦИАЛИЗАЦИЯ =====
document.addEventListener('DOMContentLoaded', async () => {
    await checkAuth();
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }
    
    await loadProfileData();
    await loadUserListings();
    await loadUserCars();
    await loadUserReviews();
    await loadPendingReviews();
    await loadUserDevices();
    
    setupTabs();
});

// ===== ПРОВЕРКА АВТОРИЗАЦИИ =====
async function checkAuth() {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
        currentUser = JSON.parse(userData);
        document.getElementById('userName').textContent = currentUser.name;
    } else {
        window.location.href = 'login.html';
    }
}

// ===== ЗАГРУЗКА ДАННЫХ ПРОФИЛЯ =====
async function loadProfileData() {
    try {
        const response = await fetch(`${API_URL}/profile/me`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (response.ok) {
            const user = await response.json();
            
            const avatarContainer = document.querySelector('.profile-avatar-large');
            if (avatarContainer) {
                if (user.avatar) {
                    avatarContainer.innerHTML = `<img src="${API_URL}${user.avatar}" alt="avatar">`;
                } else {
                    avatarContainer.innerHTML = `<i class="fas fa-user-circle"></i>`;
                }
            }
            
            document.getElementById('profileName').textContent = user.name;
            document.getElementById('profileEmail').textContent = user.email;
            document.getElementById('profileCity').textContent = user.city || 'Не указан';
            document.getElementById('userName').textContent = user.name;
            document.getElementById('salesCount').textContent = user.sales_count || 0;
            document.getElementById('ratingValue').textContent = user.rating || '0.0';
            document.getElementById('reviewsCount').textContent = user.reviews_count || 0;
        }
    } catch (error) {
        console.error('Ошибка загрузки профиля:', error);
    }
}

// ===== ЗАГРУЗКА ОБЪЯВЛЕНИЙ =====
async function loadUserListings() {
    try {
        const response = await fetch(`${API_URL}/listings/my/listings`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (response.ok) {
            const listings = await response.json();
            
            let active = 0, moderation = 0, rejected = 0, sold = 0;
            listings.forEach(l => {
                if (l.status === 'active') active++;
                else if (l.status === 'moderation') moderation++;
                else if (l.status === 'rejected') rejected++;
                else if (l.status === 'sold') sold++;
            });
            
            document.getElementById('activeListings').textContent = active;
            document.getElementById('moderationListings').textContent = moderation;
            document.getElementById('rejectedListings').textContent = rejected;
            document.getElementById('soldListings').textContent = sold;
            
            const container = document.getElementById('userListings');
            if (listings.length === 0) {
                container.innerHTML = '<div class="loading">У вас пока нет объявлений</div>';
                return;
            }
            
            container.innerHTML = listings.map(listing => `
                <div class="listing-card" onclick="window.location.href='listing.html?id=${listing.id}'">
                    <div class="listing-image">
                        ${listing.images && listing.images[0] 
                            ? `<img src="${API_URL}${listing.images[0].url}" alt="${listing.title}">`
                            : '<div class="no-image">Нет фото</div>'}
                        <div class="listing-badge ${listing.status}">${getStatusText(listing.status)}</div>
                    </div>
                    <div class="listing-info">
                        <div class="listing-title">${listing.title}</div>
                        <div class="listing-price">${Number(listing.price).toLocaleString()} ₽</div>
                        <div class="listing-details">
                            <span class="listing-city">${listing.city || 'Не указан'}</span>
                        </div>
                        <div class="listing-footer">
                            <span>👁️ ${listing.views_count || 0}</span>
                            <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); editListing(${listing.id})">✎</button>
                            <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); deleteListing(${listing.id})">🗑️</button>
                        </div>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Ошибка загрузки объявлений:', error);
    }
}

function getStatusText(status) {
    const statuses = {
        'active': 'Активно',
        'moderation': 'На проверке',
        'rejected': 'Отклонено',
        'sold': 'Продано'
    };
    return statuses[status] || status;
}

// ===== ЗАГРУЗКА АВТОМОБИЛЕЙ =====
async function loadUserCars() {
    try {
        const response = await fetch(`${API_URL}/profile/cars`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const container = document.getElementById('userCars');
        
        if (response.ok) {
            const cars = await response.json();
            
            if (cars.length === 0) {
                container.innerHTML = '<div class="loading">У вас пока нет добавленных автомобилей</div>';
                return;
            }
            
            container.innerHTML = cars.map(car => `
                <div class="car-card">
                    <div class="car-image">
                        <img src="${car.image_url || 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=300'}" alt="${car.brand} ${car.model}">
                    </div>
                    <div class="car-info">
                        <div class="car-title">${car.brand} ${car.model}</div>
                        <div class="car-year">${car.year} год</div>
                        <div class="car-vin">VIN: ${car.vin}</div>
                        <div class="car-actions">
                            <button class="btn btn-sm btn-primary" onclick="searchPartsByCar(${car.id})">🔧 Найти запчасти</button>
                            <button class="btn btn-sm btn-outline" onclick="deleteCar(${car.id})">🗑️</button>
                        </div>
                    </div>
                </div>
            `).join('');
        } else {
            container.innerHTML = '<div class="loading">Ошибка загрузки автомобилей</div>';
        }
    } catch (error) {
        console.error('Ошибка загрузки автомобилей:', error);
        document.getElementById('userCars').innerHTML = '<div class="loading">Ошибка загрузки</div>';
    }
}

// ===== ЗАГРУЗКА ОТЗЫВОВ =====
async function loadUserReviews() {
    try {
        const response = await fetch(`${API_URL}/reviews/user/${currentUser.id}`);
        
        if (response.ok) {
            const reviews = await response.json();
            const container = document.getElementById('userReviews');
            
            if (reviews.length === 0) {
                container.innerHTML = '<div class="loading">У вас пока нет отзывов</div>';
                return;
            }
            
            container.innerHTML = reviews.map(review => `
                <div class="review-card">
                    <div class="review-header">
                        <strong>${review.from_user_name || 'Пользователь'}</strong>
                        <div class="review-rating">${'★'.repeat(review.rating)}${'☆'.repeat(5-review.rating)}</div>
                    </div>
                    <div class="review-text">${review.comment || 'Без комментария'}</div>
                    <div class="review-footer">
                        <small>${new Date(review.created_at).toLocaleDateString()}</small>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Ошибка загрузки отзывов:', error);
    }
}

// ===== ЗАГРУЗКА ОТЗЫВОВ, ЖДУЩИХ ОЦЕНКИ =====
async function loadPendingReviews() {
    try {
        const response = await fetch(`${API_URL}/reviews/pending`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (response.ok) {
            const reviews = await response.json();
            const container = document.getElementById('pendingReviews');
            
            if (reviews.length === 0) {
                container.innerHTML = '<div class="loading">Нет отзывов, ожидающих оценки</div>';
                return;
            }
            
            container.innerHTML = reviews.map(review => `
                <div class="review-card">
                    <div class="review-header">
                        <strong>Отзыв о: ${review.listing_title}</strong>
                        <div class="review-rating">${'★'.repeat(review.rating)}${'☆'.repeat(5-review.rating)}</div>
                    </div>
                    <div class="review-text">${review.comment || 'Без комментария'}</div>
                    <div class="review-actions">
                        <button class="btn btn-sm btn-primary" onclick="respondToReview(${review.id}, 'accept')">✅ Принять</button>
                        <button class="btn btn-sm btn-outline" onclick="respondToReview(${review.id}, 'reject')">❌ Отклонить</button>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Ошибка загрузки отзывов на оценку:', error);
    }
}

// ===== ЗАГРУЗКА УСТРОЙСТВ =====
async function loadUserDevices() {
    try {
        const response = await fetch(`${API_URL}/profile/devices`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const container = document.getElementById('userDevices');
        
        if (response.ok) {
            const devices = await response.json();
            
            if (devices.length === 0) {
                container.innerHTML = '<div class="loading">Нет активных сессий</div>';
                document.getElementById('devicesCount').textContent = '0';
                return;
            }
            
            document.getElementById('devicesCount').textContent = devices.length;
            
            container.innerHTML = devices.map(device => `
                <div class="listing-card">
                    <div class="listing-image" style="height: 100px; background: #f0f0f0; display: flex; align-items: center; justify-content: center;">
                        <i class="fas fa-${device.type === 'mobile' ? 'mobile-alt' : 'laptop'}" style="font-size: 48px; color: #666;"></i>
                    </div>
                    <div class="listing-info">
                        <div class="listing-title">${device.name || 'Устройство'}</div>
                        <div class="listing-details">
                            <span>${device.browser || 'Браузер'}</span>
                            <span>${device.os || 'ОС'}</span>
                        </div>
                        <div class="listing-footer">
                            <span>Последний вход: ${new Date(device.last_active).toLocaleDateString()}</span>
                            <button class="btn btn-sm btn-outline" onclick="logoutDevice(${device.id})">Завершить сессию</button>
                        </div>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Ошибка загрузки устройств:', error);
    }
}

// ===== ПОИСК ПО VIN =====
function searchByVIN() {
    const vin = document.getElementById('vinInput').value.trim().toUpperCase();
    
    if (vin.length !== 17) {
        alert('VIN должен содержать 17 символов');
        return;
    }
    
    const resultDiv = document.getElementById('vinResult');
    resultDiv.innerHTML = '<div class="loading">Поиск информации...</div>';
    
    setTimeout(() => {
        const mockCars = {
            'WBA': { brand: 'BMW', model: 'X5', year: 2022, engine: '3.0 дизель', body: 'SUV' },
            'WDD': { brand: 'Mercedes', model: 'E-Class', year: 2021, engine: '2.0 бензин', body: 'Sedan' },
            'LFV': { brand: 'Volkswagen', model: 'Passat', year: 2020, engine: '2.0 TSI', body: 'Sedan' },
            'JHM': { brand: 'Honda', model: 'CR-V', year: 2021, engine: '2.4 бензин', body: 'SUV' }
        };
        
        const prefix = vin.substring(0, 3);
        const car = mockCars[prefix] || { brand: 'Unknown', model: 'Unknown', year: 2020, engine: 'Неизвестно', body: 'Unknown' };
        
        resultDiv.innerHTML = `
            <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; margin-top: 15px;">
                <p><strong>Найдена информация:</strong></p>
                <p>Марка: ${car.brand}</p>
                <p>Модель: ${car.model}</p>
                <p>Год: ${car.year}</p>
                <p>Двигатель: ${car.engine}</p>
                <p>Кузов: ${car.body}</p>
                <input type="hidden" id="carData" value='${JSON.stringify(car)}'>
            </div>
        `;
    }, 1000);
}

function saveCarByVIN() {
    const vin = document.getElementById('vinInput').value;
    const carData = document.getElementById('carData')?.value;
    
    if (!carData) {
        alert('Сначала найдите автомобиль по VIN');
        return;
    }
    
    const car = JSON.parse(carData);
    
    fetch(`${API_URL}/profile/cars`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
            vin: vin,
            brand: car.brand,
            model: car.model,
            year: car.year
        })
    }).then(() => {
        alert('Автомобиль добавлен!');
        closeAddCarModal();
        loadUserCars();
    });
}

// ===== ДЕЙСТВИЯ =====
function editListing(id) {
    window.location.href = `edit-listing.html?id=${id}`;
}

async function deleteListing(id) {
    if (confirm('Удалить объявление?')) {
        await fetch(`${API_URL}/listings/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        loadUserListings();
    }
}

function searchPartsByCar(carId) {
    window.location.href = `index.html?car=${carId}&search=запчасти`;
}

async function deleteCar(carId) {
    if (confirm('Удалить автомобиль?')) {
        await fetch(`${API_URL}/profile/cars/${carId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        loadUserCars();
    }
}

function respondToReview(reviewId, action) {
    alert(`Отзыв ${action === 'accept' ? 'принят' : 'отклонен'}`);
    loadPendingReviews();
}

function logoutDevice(deviceId) {
    if (confirm('Завершить сессию на этом устройстве?')) {
        fetch(`${API_URL}/profile/devices/${deviceId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        }).then(() => loadUserDevices());
    }
}

// ===== РЕДАКТИРОВАНИЕ ПРОФИЛЯ =====
function editProfile() {
    const newName = prompt('Введите новое имя:', document.getElementById('profileName').textContent);
    if (newName && newName.trim()) {
        fetch(`${API_URL}/profile/me`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ name: newName.trim() })
        }).then(() => {
            loadProfileData();
            alert('Имя обновлено!');
        });
    }
}

function changeAvatar() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            const formData = new FormData();
            formData.append('avatar', file);
            
            try {
                const response = await fetch(`${API_URL}/profile/avatar`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    },
                    body: formData
                });
                
                if (response.ok) {
                    alert('Аватар обновлен!');
                    loadProfileData();
                } else {
                    alert('Ошибка загрузки');
                }
            } catch (error) {
                console.error('Ошибка:', error);
                alert('Ошибка загрузки');
            }
        }
    };
    input.click();
}

// ===== НАСТРОЙКИ =====
function openSettings() {
    document.getElementById('settingsSidebar').classList.add('active');
}

function closeSettings() {
    document.getElementById('settingsSidebar').classList.remove('active');
}

function openSetting(setting) {
    const pages = {
        'notifications': 'Уведомления - скоро',
        'security': 'Безопасность - смена пароля',
        'ads': 'Реклама на сайте - информация',
        'fullVersion': 'Полная версия сайта',
        'help': 'Помощь - FAQ',
        'about': 'О компании - версия 1.0',
        'offer': 'Пользовательское соглашение',
        'privacy': 'Политика обработки данных',
        'rules': 'Правила размещения',
        'recommendations': 'Рекомендательные технологии'
    };
    alert(pages[setting] || 'В разработке');
    closeSettings();
}

function openNotifications() {
    alert('Уведомления: нет новых');
}

// ===== МОДАЛЬНЫЕ ОКНА =====
function openAddCarModal() {
    document.getElementById('addCarModal').classList.add('active');
    document.getElementById('vinInput').value = '';
    document.getElementById('vinResult').innerHTML = '';
}

function closeAddCarModal() {
    document.getElementById('addCarModal').classList.remove('active');
}

// ===== ТАБЫ =====
function setupTabs() {
    const tabs = document.querySelectorAll('.tab-btn');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            const tabName = tab.dataset.tab;
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
            });
            document.getElementById(`tab-${tabName}`).classList.add('active');
        });
    });
}

// ===== ВЫХОД =====
document.getElementById('logoutBtn')?.addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
});