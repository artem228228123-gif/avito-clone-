// Конфигурация
const API_URL = 'http://localhost:3000';
const YANDEX_API_KEY = '537af1ed-7ea7-4fe7-879a-76e8f408596c';

let currentUser = null;
let currentFilters = {
    search: '',
    city: '',
    category: '',
    minPrice: '',
    maxPrice: '',
    sort: 'newest'
};

let map;
let placemark;
let circle;
let currentCity = null;
let currentRadius = 0;
let searchResults = [];
let userLocation = null;
let addressMap = null;
let addressPlacemark = null;

// ===== ИНИЦИАЛИЗАЦИЯ =====
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Страница загружена, инициализация...');
    await checkAuth();
    await loadCategories();
    
    if (window.location.pathname.includes('index.html') || window.location.pathname === '/') {
        await loadListings();
        setupEventListeners();
        
        setTimeout(() => {
            detectUserLocation();
        }, 1000);
    }
    
    if (window.location.pathname.includes('add-listing.html')) {
        await loadCategoriesForForm();
        setupAddListingForm();
        setupPhotoUpload();
        setupAddressSearch();
    }
    
    if (window.location.pathname.includes('login.html')) {
        setupLoginForm();
    }
    
    if (window.location.pathname.includes('register.html')) {
        setupRegisterForm();
    }
});

// ===== ПРОВЕРКА АВТОРИЗАЦИИ =====
async function checkAuth() {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
        try {
            currentUser = JSON.parse(userData);
            updateUIForAuth();
        } catch (e) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            updateUIForGuest();
        }
    } else {
        updateUIForGuest();
    }
}

function updateUIForAuth() {
    const authButtons = document.getElementById('authButtons');
    const userMenu = document.getElementById('userMenu');
    const userName = document.getElementById('userName');
    
    if (authButtons) authButtons.style.display = 'none';
    if (userMenu) userMenu.style.display = 'flex';
    if (userName && currentUser) userName.textContent = currentUser.name;
}

function updateUIForGuest() {
    const authButtons = document.getElementById('authButtons');
    const userMenu = document.getElementById('userMenu');
    
    if (authButtons) authButtons.style.display = 'flex';
    if (userMenu) userMenu.style.display = 'none';
}

// ===== ВЫХОД =====
document.getElementById('logoutBtn')?.addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentUser = null;
    updateUIForGuest();
    window.location.href = 'index.html';
});

// ===== ЗАГРУЗКА КАТЕГОРИЙ =====
async function loadCategories() {
    try {
        const response = await fetch(`${API_URL}/categories`);
        const categories = await response.json();
        
        const categorySelect = document.getElementById('categorySelect');
        
        if (categorySelect) {
            const mainCategories = categories.filter(cat => !cat.parent_id);
            mainCategories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat.id;
                option.textContent = cat.name;
                categorySelect.appendChild(option);
            });
        }
        
    } catch (error) {
        console.error('Ошибка загрузки категорий:', error);
    }
}

// ===== ЗАГРУЗКА КАТЕГОРИЙ ДЛЯ ФОРМЫ =====
async function loadCategoriesForForm() {
    try {
        const response = await fetch(`${API_URL}/categories`);
        const categories = await response.json();
        
        const categorySelect = document.getElementById('category');
        if (categorySelect) {
            const mainCategories = categories.filter(cat => !cat.parent_id);
            mainCategories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat.id;
                option.textContent = cat.name;
                categorySelect.appendChild(option);
            });
        }
        
    } catch (error) {
        console.error('Ошибка загрузки категорий для формы:', error);
    }
}

// ===== ЗАГРУЗКА ОБЪЯВЛЕНИЙ =====
async function loadListings() {
    const listingsGrid = document.getElementById('listingsGrid');
    if (!listingsGrid) return;
    
    listingsGrid.innerHTML = '<div class="loading">Загрузка...</div>';
    
    try {
        let url = `${API_URL}/listings`;
        const params = new URLSearchParams();
        
        if (currentFilters.search) params.append('search', currentFilters.search);
        if (currentFilters.city) params.append('city', currentFilters.city);
        if (currentFilters.category) params.append('category', currentFilters.category);
        if (currentFilters.minPrice) params.append('minPrice', currentFilters.minPrice);
        if (currentFilters.maxPrice) params.append('maxPrice', currentFilters.maxPrice);
        if (currentFilters.sort) params.append('sort', currentFilters.sort);
        
        if (params.toString()) url += '?' + params.toString();
        
        const response = await fetch(url);
        const listings = await response.json();
        
        if (listings.length === 0) {
            listingsGrid.innerHTML = '<div class="loading">Объявлений не найдено</div>';
            return;
        }
        
        const countElement = document.getElementById('listingsCount');
        if (countElement) countElement.textContent = `Найдено: ${listings.length}`;
        
        listingsGrid.innerHTML = listings.map(listing => createListingCard(listing)).join('');
        
    } catch (error) {
        console.error('Ошибка загрузки объявлений:', error);
        listingsGrid.innerHTML = '<div class="loading">Ошибка загрузки</div>';
    }
}

function createListingCard(listing) {
    const imageUrl = listing.images && listing.images[0] ? `${API_URL}${listing.images[0].url}` : null;
    
    return `
        <div class="listing-card" onclick="window.location.href='listing.html?id=${listing.id}'">
            <div class="listing-image">
                ${imageUrl ? `<img src="${imageUrl}" alt="${listing.title}">` : '<div class="no-image">Нет фото</div>'}
            </div>
            <div class="listing-info">
                <div class="listing-title">${listing.title}</div>
                <div class="listing-price">${Number(listing.price).toLocaleString()} ₽</div>
                <div class="listing-details">
                    <span class="listing-city">${listing.city || 'Не указан'}</span>
                    ${listing.distance_km ? `<span class="listing-distance">${listing.distance_km} км</span>` : ''}
                </div>
                <div class="listing-footer">
                    <span>${listing.user_name || 'Пользователь'}</span>
                </div>
            </div>
        </div>
    `;
}

// ===== НАСТРОЙКА СОБЫТИЙ =====
function setupEventListeners() {
    const searchBtn = document.getElementById('searchBtn');
    const searchInput = document.getElementById('searchInput');
    
    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            currentFilters.search = searchInput.value;
            loadListings();
        });
    }
    
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                currentFilters.search = searchInput.value;
                loadListings();
            }
        });
    }
}

// ===== ФОРМА ВХОДА =====
function setupLoginForm() {
    const form = document.getElementById('loginForm');
    if (!form) return;
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                alert('Успешный вход!');
                window.location.href = 'index.html';
            } else {
                alert(data.error || 'Ошибка входа');
            }
            
        } catch (error) {
            console.error('Ошибка:', error);
            alert('Ошибка сервера: ' + error.message);
        }
    });
}

// ===== ФОРМА РЕГИСТРАЦИИ =====
function setupRegisterForm() {
    const form = document.getElementById('registerForm');
    if (!form) return;
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        try {
            const response = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                alert('Регистрация успешна! Теперь войдите.');
                window.location.href = 'login.html';
            } else {
                alert(data.error || 'Ошибка регистрации');
            }
            
        } catch (error) {
            console.error('Ошибка:', error);
            alert('Ошибка сервера: ' + error.message);
        }
    });
}

// ===== ФОРМА ДОБАВЛЕНИЯ ОБЪЯВЛЕНИЯ =====
function setupAddListingForm() {
    const form = document.getElementById('addListingForm');
    if (!form) return;
    
    const token = localStorage.getItem('token');
    if (!token) {
        alert('Необходимо войти');
        window.location.href = 'login.html';
        return;
    }
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData();
        formData.append('title', document.getElementById('title').value);
        formData.append('price', document.getElementById('price').value);
        formData.append('description', document.getElementById('description').value);
        formData.append('category_id', document.getElementById('category').value);
        formData.append('city', document.getElementById('city').value);
        formData.append('address', document.getElementById('addressInput').value || '');
        formData.append('full_address', document.getElementById('addressFull').value || '');
        formData.append('street', document.getElementById('addressStreet').value || '');
        formData.append('house', document.getElementById('addressHouse').value || '');
        formData.append('address_lat', document.getElementById('addressLat').value || '');
        formData.append('address_lon', document.getElementById('addressLon').value || '');
        
        const photos = document.getElementById('photos').files;
        for (let i = 0; i < photos.length; i++) {
            formData.append('images', photos[i]);
        }
        
        try {
            const response = await fetch(`${API_URL}/listings`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });
            
            const data = await response.json();
            
            if (response.ok) {
                alert('Объявление создано!');
                window.location.href = 'index.html';
            } else {
                alert(data.error || 'Ошибка');
            }
            
        } catch (error) {
            console.error('Ошибка:', error);
            alert('Ошибка сервера');
        }
    });
}

// ===== ЗАГРУЗКА ФОТО =====
function setupPhotoUpload() {
    const input = document.getElementById('photos');
    const preview = document.getElementById('photoPreview');
    if (!input || !preview) return;
    
    input.addEventListener('change', function() {
        preview.innerHTML = '';
        for (let file of this.files) {
            const reader = new FileReader();
            reader.onload = e => {
                const img = document.createElement('img');
                img.src = e.target.result;
                img.className = 'preview-image';
                preview.appendChild(img);
            };
            reader.readAsDataURL(file);
        }
    });
}

// ===== ИНИЦИАЛИЗАЦИЯ КАРТЫ =====
ymaps.ready(initMap);

function initMap() {
    map = new ymaps.Map('map', {
        center: [55.7558, 37.6176],
        zoom: 10,
        controls: ['zoomControl', 'searchControl', 'typeSelector']
    });

    const searchControl = new ymaps.control.SearchControl({
        options: {
            provider: 'yandex#search',
            useMapBounds: true,
            noCentering: true
        }
    });
    map.controls.add(searchControl);

    map.events.add('click', function(e) {
        const coords = e.get('coords');
        getCityByCoords(coords[0], coords[1]);
    });

    searchControl.events.add('resultselect', function(e) {
        const index = e.get('index');
        searchControl.getResult(index).then(function(res) {
            const coords = res.geometry.getCoordinates();
            const name = res.properties.get('name');
            selectCity(name, coords[0], coords[1]);
        });
    });

    setupRadiusButtons();
    setupCitySearch();
}

// ===== ОПРЕДЕЛЕНИЕ МЕСТОПОЛОЖЕНИЯ =====
async function detectUserLocation() {
    const savedLocation = localStorage.getItem('userLocation');
    if (savedLocation) {
        const location = JSON.parse(savedLocation);
        const oneDay = 24 * 60 * 60 * 1000;
        if (Date.now() - location.timestamp < oneDay) {
            userLocation = location;
            updateUIForLocation(location);
            return;
        }
    }
    
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                await getCityByCoords(latitude, longitude);
            },
            (error) => {
                console.log('Геолокация не разрешена:', error);
                showLocationDialog(null);
            },
            { 
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    } else {
        console.log('Браузер не поддерживает геолокацию');
        showLocationDialog(null);
    }
}

// ===== ПОЛУЧЕНИЕ ГОРОДА ПО КООРДИНАТАМ =====
async function getCityByCoords(lat, lon) {
    try {
        const response = await fetch(
            `https://geocode-maps.yandex.ru/1.x/?format=json&geocode=${lon},${lat}&apikey=${YANDEX_API_KEY}&kind=locality`
        );
        const data = await response.json();
        
        const geoObject = data.response.GeoObjectCollection.featureMember[0]?.GeoObject;
        if (geoObject) {
            const fullAddress = geoObject.metaDataProperty.GeocoderMetaData.text;
            const components = geoObject.metaDataProperty.GeocoderMetaData.Address.Components;
            
            const cityComponent = components.find(c => 
                c.kind === 'locality' || c.kind === 'province' || c.kind === 'area'
            );
            
            const regionComponent = components.find(c => 
                c.kind === 'province' || c.kind === 'area'
            );
            
            const locationInfo = {
                lat: lat,
                lon: lon,
                city: cityComponent?.name || 'Неизвестно',
                region: regionComponent?.name || '',
                fullAddress: fullAddress,
                timestamp: Date.now()
            };
            
            showLocationDialog(locationInfo);
        }
    } catch (error) {
        console.error('Ошибка определения города:', error);
        showLocationDialog(null);
    }
}

// ===== ДИАЛОГ ПОДТВЕРЖДЕНИЯ =====
function showLocationDialog(location) {
    const dialog = document.getElementById('locationDialog');
    if (!dialog) return;
    
    if (!location) {
        dialog.innerHTML = `
            <div class="location-dialog-content">
                <h3>📍 Определение местоположения</h3>
                <p>Не удалось определить ваше местоположение.</p>
                <p>Вы можете выбрать город вручную:</p>
                <div class="location-search">
                    <input type="text" id="manualCityInput" placeholder="Введите название города...">
                    <div id="manualCitySuggestions" class="suggestions"></div>
                </div>
                <div class="location-dialog-buttons">
                    <button class="btn btn-primary" onclick="closeLocationDialog()">Закрыть</button>
                </div>
            </div>
        `;
        setupManualCitySearch();
    } else {
        dialog.innerHTML = `
            <div class="location-dialog-content">
                <h3>📍 Ваше местоположение</h3>
                <p>Мы определили ваш город как:</p>
                <p class="detected-city"><strong>${location.city}</strong> ${location.region ? `(${location.region})` : ''}</p>
                <p class="detected-address">${location.fullAddress}</p>
                <p>Это правильно?</p>
                <div class="location-dialog-buttons">
                    <button class="btn btn-primary" onclick="confirmLocation(${location.lat}, ${location.lon}, '${location.city}', '${location.region}')">Да, верно</button>
                    <button class="btn btn-outline" onclick="showCitySearchDialog()">Нет, выбрать другой</button>
                </div>
            </div>
        `;
    }
    
    dialog.style.display = 'flex';
}

// ===== ПОДТВЕРЖДЕНИЕ МЕСТОПОЛОЖЕНИЯ =====
function confirmLocation(lat, lon, city, region) {
    userLocation = {
        lat: lat,
        lon: lon,
        city: city,
        region: region,
        timestamp: Date.now()
    };
    
    localStorage.setItem('userLocation', JSON.stringify(userLocation));
    updateUIForLocation(userLocation);
    closeLocationDialog();
}

// ===== ОБНОВЛЕНИЕ ИНТЕРФЕЙСА =====
function updateUIForLocation(location) {
    let indicator = document.getElementById('locationIndicator');
    
    if (!indicator) {
        indicator = document.createElement('div');
        indicator.id = 'locationIndicator';
        indicator.className = 'location-indicator';
        
        const headerContent = document.querySelector('.header-content');
        if (headerContent) {
            headerContent.appendChild(indicator);
        }
    }
    
    indicator.innerHTML = `
        <span class="location-icon">📍</span>
        <span class="location-text">${location.city}</span>
        <button class="location-change" onclick="detectUserLocation()">✎</button>
    `;
    
    const cityInput = document.getElementById('citySearchInput');
    if (cityInput) {
        cityInput.value = location.city;
        selectCity(location.city, location.lat, location.lon);
    }
}

// ===== ВЫБОР ГОРОДА =====
function selectCity(name, lat, lon) {
    currentCity = { name, lat, lon };
    
    const infoDiv = document.getElementById('selectedCityInfo');
    const nameSpan = document.getElementById('selectedCityName');
    
    if (infoDiv) infoDiv.style.display = 'block';
    if (nameSpan) nameSpan.textContent = name;
    
    const cityInput = document.getElementById('citySearchInput');
    if (cityInput) cityInput.value = name;
    
    if (map) {
        map.setCenter([lat, lon], 12);
        
        if (placemark) {
            map.geoObjects.remove(placemark);
        }
        placemark = new ymaps.Placemark([lat, lon], {
            hintContent: name,
            balloonContent: name
        }, {
            preset: 'islands#redDotIcon'
        });
        map.geoObjects.add(placemark);
        
        updateRadiusCircle();
    }
    
    currentFilters.city = name;
    currentFilters.lat = lat;
    currentFilters.lon = lon;
}

// ===== ОБНОВЛЕНИЕ КРУГА РАДИУСА =====
function updateRadiusCircle() {
    if (!currentCity || !map) return;
    
    if (circle) {
        map.geoObjects.remove(circle);
    }
    
    if (currentRadius > 0) {
        circle = new ymaps.Circle([
            [currentCity.lat, currentCity.lon],
            currentRadius * 1000
        ], {
            hintContent: `Радиус ${currentRadius} км`,
            balloonContent: `Поиск в радиусе ${currentRadius} км`
        }, {
            fillColor: '#2196F380',
            strokeColor: '#2196F3',
            strokeWidth: 3
        });
        map.geoObjects.add(circle);
    }
}

// ===== НАСТРОЙКА КНОПОК РАДИУСА =====
function setupRadiusButtons() {
    const buttons = document.querySelectorAll('.radius-btn');
    
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            currentRadius = parseInt(btn.dataset.radius) || 0;
            updateRadiusCircle();
            
            if (currentCity) {
                searchByRadius();
            }
        });
    });
}

// ===== ПОИСК ПО РАДИУСУ =====
async function searchByRadius() {
    if (!currentCity) {
        alert('Выберите город на карте');
        return;
    }
    
    const strict = document.getElementById('strictCity').checked;
    
    let url = `${API_URL}/listings/nearby?lat=${currentCity.lat}&lon=${currentCity.lon}`;
    
    if (currentRadius > 0) {
        url += `&radius=${currentRadius}`;
    }
    
    url += `&strict=${strict}&city=${encodeURIComponent(currentCity.name)}`;
    
    const category = document.getElementById('categorySelect')?.value;
    const minPrice = document.getElementById('minPrice')?.value;
    const maxPrice = document.getElementById('maxPrice')?.value;
    
    if (category) url += `&category=${category}`;
    if (minPrice) url += `&minPrice=${minPrice}`;
    if (maxPrice) url += `&maxPrice=${maxPrice}`;
    
    try {
        const response = await fetch(url);
        const listings = await response.json();
        
        showListingsOnMap(listings);
        
        const listingsGrid = document.getElementById('listingsGrid');
        if (listingsGrid) {
            if (listings.length === 0) {
                listingsGrid.innerHTML = '<div class="loading">Объявлений не найдено</div>';
            } else {
                listingsGrid.innerHTML = listings.map(listing => createListingCard(listing)).join('');
            }
        }
        
        const countElement = document.getElementById('listingsCount');
        if (countElement) countElement.textContent = `Найдено: ${listings.length}`;
        
    } catch (error) {
        console.error('Ошибка поиска по радиусу:', error);
    }
}

// ===== ПОКАЗ ОБЪЯВЛЕНИЙ НА КАРТЕ =====
function showListingsOnMap(listings) {
    if (!map) return;
    
    if (searchResults.length > 0) {
        searchResults.forEach(marker => map.geoObjects.remove(marker));
        searchResults = [];
    }
    
    listings.forEach(listing => {
        if (listing.latitude && listing.longitude) {
            const marker = new ymaps.Placemark([listing.latitude, listing.longitude], {
                hintContent: listing.title,
                balloonContent: `
                    <strong>${listing.title}</strong><br>
                    Цена: ${listing.price} ₽<br>
                    <a href="listing.html?id=${listing.id}">Подробнее</a>
                `
            }, {
                preset: 'islands#blueDotIcon'
            });
            
            map.geoObjects.add(marker);
            searchResults.push(marker);
        }
    });
}

// ===== НАСТРОЙКА ПОИСКА ГОРОДОВ =====
function setupCitySearch() {
    const input = document.getElementById('citySearchInput');
    const suggestions = document.getElementById('citySearchSuggestions');
    
    if (!input || !suggestions) return;
    
    let timeout;
    
    input.addEventListener('input', () => {
        clearTimeout(timeout);
        
        const value = input.value;
        
        if (value.length < 2) {
            suggestions.innerHTML = '';
            return;
        }
        
        timeout = setTimeout(async () => {
            try {
                const response = await fetch(
                    `https://suggest-maps.yandex.ru/v1/suggest?apikey=${YANDEX_API_KEY}&text=${encodeURIComponent(value)}&type=locality`
                );
                const data = await response.json();
                
                if (!data.results || data.results.length === 0) {
                    suggestions.innerHTML = '<div class="suggestion-item">Ничего не найдено</div>';
                    return;
                }
                
                suggestions.innerHTML = data.results
                    .map(item => `
                        <div class="suggestion-item" data-address="${item.address}">
                            ${item.address}
                        </div>
                    `)
                    .join('');
                
                suggestions.querySelectorAll('.suggestion-item').forEach(item => {
                    item.addEventListener('click', async () => {
                        const address = item.dataset.address;
                        input.value = address;
                        suggestions.innerHTML = '';
                        
                        const coords = await getCityCoordinates(address);
                        if (coords) {
                            selectCity(address, coords.lat, coords.lon);
                        }
                    });
                });
            } catch (error) {
                console.error('Ошибка поиска городов:', error);
            }
        }, 300);
    });
    
    document.addEventListener('click', (e) => {
        if (!input.contains(e.target) && !suggestions.contains(e.target)) {
            suggestions.innerHTML = '';
        }
    });
}

// ===== ПОЛУЧЕНИЕ КООРДИНАТ ГОРОДА =====
async function getCityCoordinates(cityName) {
    try {
        const response = await fetch(
            `https://geocode-maps.yandex.ru/1.x/?format=json&geocode=${encodeURIComponent(cityName)}&apikey=${YANDEX_API_KEY}&kind=locality`
        );
        const data = await response.json();
        
        const pos = data.response.GeoObjectCollection.featureMember[0]?.GeoObject.Point.pos;
        if (pos) {
            const [lon, lat] = pos.split(' ');
            return { lat: parseFloat(lat), lon: parseFloat(lon) };
        }
        return null;
    } catch (error) {
        console.error('Ошибка получения координат:', error);
        return null;
    }
}

// ===== НАСТРОЙКА ПОИСКА АДРЕСОВ =====
function setupAddressSearch() {
    const input = document.getElementById('addressInput');
    const suggestions = document.getElementById('addressSuggestions');
    const latField = document.getElementById('addressLat');
    const lonField = document.getElementById('addressLon');
    const fullField = document.getElementById('addressFull');
    const streetField = document.getElementById('addressStreet');
    const houseField = document.getElementById('addressHouse');
    const mapContainer = document.getElementById('addressMapContainer');
    
    if (!input) return;
    
    let timeout;
    
    input.addEventListener('input', () => {
        clearTimeout(timeout);
        
        const value = input.value;
        
        if (value.length < 3) {
            suggestions.innerHTML = '';
            return;
        }
        
        timeout = setTimeout(async () => {
            try {
                const response = await fetch(
                    `https://suggest-maps.yandex.ru/v1/suggest?apikey=${YANDEX_API_KEY}&text=${encodeURIComponent(value)}&type=street,house`
                );
                const data = await response.json();
                
                if (!data.results || data.results.length === 0) {
                    suggestions.innerHTML = '<div class="suggestion-item">Ничего не найдено</div>';
                    return;
                }
                
                suggestions.innerHTML = data.results
                    .map(item => `
                        <div class="suggestion-item" data-address="${item.address}">
                            <strong>${item.address}</strong>
                            ${item.subtitle ? `<br><small>${item.subtitle}</small>` : ''}
                        </div>
                    `)
                    .join('');
                
                suggestions.querySelectorAll('.suggestion-item').forEach(item => {
                    item.addEventListener('click', async () => {
                        const address = item.dataset.address;
                        input.value = address;
                        suggestions.innerHTML = '';
                        
                        const details = await getAddressDetails(address);
                        if (details) {
                            latField.value = details.lat;
                            lonField.value = details.lon;
                            fullField.value = details.fullAddress;
                            streetField.value = details.street || '';
                            houseField.value = details.house || '';
                            
                            showAddressOnMap(details, mapContainer);
                        }
                    });
                });
            } catch (error) {
                console.error('Ошибка поиска адресов:', error);
            }
        }, 300);
    });
    
    document.addEventListener('click', (e) => {
        if (!input.contains(e.target) && !suggestions.contains(e.target)) {
            suggestions.innerHTML = '';
        }
    });
}

// ===== ПОЛУЧЕНИЕ ДЕТАЛЕЙ АДРЕСА =====
async function getAddressDetails(address) {
    try {
        const response = await fetch(
            `https://geocode-maps.yandex.ru/1.x/?format=json&geocode=${encodeURIComponent(address)}&apikey=${YANDEX_API_KEY}`
        );
        const data = await response.json();
        
        const feature = data.response.GeoObjectCollection.featureMember[0];
        if (!feature) return null;
        
        const pos = feature.GeoObject.Point.pos.split(' ');
        const fullAddress = feature.GeoObject.metaDataProperty.GeocoderMetaData.text;
        const components = feature.GeoObject.metaDataProperty.GeocoderMetaData.Address.Components;
        
        return {
            lat: parseFloat(pos[1]),
            lon: parseFloat(pos[0]),
            fullAddress: fullAddress,
            street: components.find(c => c.kind === 'street')?.name || '',
            house: components.find(c => c.kind === 'house')?.name || ''
        };
    } catch (error) {
        console.error('Ошибка получения деталей адреса:', error);
        return null;
    }
}

// ===== ПОКАЗ АДРЕСА НА КАРТЕ =====
function showAddressOnMap(details, container) {
    if (!container) return;
    
    container.style.display = 'block';
    
    if (!addressMap) {
        addressMap = new ymaps.Map('addressMapContainer', {
            center: [details.lat, details.lon],
            zoom: 17,
            controls: []
        });
        
        addressPlacemark = new ymaps.Placemark([details.lat, details.lon], {
            hintContent: details.fullAddress,
            balloonContent: details.fullAddress
        });
        
        addressMap.geoObjects.add(addressPlacemark);
    } else {
        addressMap.setCenter([details.lat, details.lon], 17);
        if (addressPlacemark) {
            addressMap.geoObjects.remove(addressPlacemark);
        }
        addressPlacemark = new ymaps.Placemark([details.lat, details.lon], {
            hintContent: details.fullAddress,
            balloonContent: details.fullAddress
        });
        addressMap.geoObjects.add(addressPlacemark);
    }
}

// ===== РУЧНОЙ ПОИСК ГОРОДА =====
function setupManualCitySearch() {
    const input = document.getElementById('manualCityInput');
    const suggestions = document.getElementById('manualCitySuggestions');
    
    if (!input) return;
    
    let timeout;
    
    input.addEventListener('input', () => {
        clearTimeout(timeout);
        
        const value = input.value;
        
        if (value.length < 2) {
            suggestions.innerHTML = '';
            return;
        }
        
        timeout = setTimeout(async () => {
            try {
                const response = await fetch(
                    `https://suggest-maps.yandex.ru/v1/suggest?apikey=${YANDEX_API_KEY}&text=${encodeURIComponent(value)}&type=locality`
                );
                const data = await response.json();
                
                if (!data.results || data.results.length === 0) {
                    suggestions.innerHTML = '<div class="suggestion-item">Ничего не найдено</div>';
                    return;
                }
                
                suggestions.innerHTML = data.results
                    .map(item => `
                        <div class="suggestion-item" data-address="${item.address}">
                            ${item.address}
                        </div>
                    `)
                    .join('');
                
                suggestions.querySelectorAll('.suggestion-item').forEach(item => {
                    item.addEventListener('click', async () => {
                        const address = item.dataset.address;
                        input.value = address;
                        suggestions.innerHTML = '';
                        
                        const coords = await getCityCoordinates(address);
                        if (coords) {
                            confirmLocation(coords.lat, coords.lon, address, '');
                        }
                    });
                });
            } catch (error) {
                console.error('Ошибка поиска городов:', error);
            }
        }, 300);
    });
}

// ===== ДИАЛОГ ПОИСКА ГОРОДА =====
function showCitySearchDialog() {
    const dialog = document.getElementById('locationDialog');
    if (!dialog) return;
    
    dialog.innerHTML = `
        <div class="location-dialog-content">
            <h3>📍 Выберите город</h3>
            <div class="location-search">
                <input type="text" id="manualCityInput" placeholder="Введите название города..." autocomplete="off">
                <div id="manualCitySuggestions" class="suggestions"></div>
            </div>
            <div class="location-dialog-buttons">
                <button class="btn btn-outline" onclick="closeLocationDialog()">Закрыть</button>
            </div>
        </div>
    `;
    
    dialog.style.display = 'flex';
    setupManualCitySearch();
}

// ===== ЗАКРЫТИЕ ДИАЛОГА =====
function closeLocationDialog() {
    const dialog = document.getElementById('locationDialog');
    if (dialog) {
        dialog.style.display = 'none';
    }
}

// ===== ОЧИСТКА ВЫБРАННОГО ГОРОДА =====
document.getElementById('clearCityBtn')?.addEventListener('click', () => {
    currentCity = null;
    currentRadius = 0;
    
    document.getElementById('selectedCityInfo').style.display = 'none';
    document.getElementById('citySearchInput').value = '';
    
    if (placemark) {
        map.geoObjects.remove(placemark);
        placemark = null;
    }
    
    if (circle) {
        map.geoObjects.remove(circle);
        circle = null;
    }
    
    delete currentFilters.city;
    delete currentFilters.lat;
    delete currentFilters.lon;
    
    document.querySelectorAll('.radius-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector('[data-radius="0"]').classList.add('active');
    
    loadListings();
});

// ===== ПОИСК ПО КАРТЕ =====
document.getElementById('mapSearchBtn')?.addEventListener('click', searchByRadius);

// ===== ГЛОБАЛЬНЫЕ ФУНКЦИИ ДЛЯ HTML =====
window.switchMode = function(mode) {
    console.log('Переключение режима на:', mode);
    
    const mapContainer = document.getElementById('mapContainer');
    const tiktokContainer = document.getElementById('tiktokContainer');
    const gridListings = document.getElementById('gridListings');
    const modeBtns = document.querySelectorAll('.mode-btn');
    
    modeBtns.forEach(btn => {
        btn.classList.remove('active');
        if (btn.innerHTML.includes(mode === 'grid' ? 'Сетка' : 'Лента')) {
            btn.classList.add('active');
        }
    });
    
    if (mode === 'grid') {
        if (mapContainer) mapContainer.style.display = 'block';
        if (tiktokContainer) tiktokContainer.style.display = 'none';
        if (gridListings) gridListings.style.display = 'block';
        localStorage.setItem('viewMode', 'grid');
    } else {
        if (mapContainer) mapContainer.style.display = 'none';
        if (tiktokContainer) tiktokContainer.style.display = 'block';
        if (gridListings) gridListings.style.display = 'none';
        localStorage.setItem('viewMode', 'tiktok');
        
        if (typeof window.loadTikTokFeed === 'function') {
            window.loadTikTokFeed();
        }
    }
};

window.loadTikTokFeed = async function(searchQuery = '') {
    const container = document.getElementById('tiktokContainer');
    if (!container) return;
    
    container.innerHTML = '<div class="loading">Загрузка...</div>';
    
    try {
        const token = localStorage.getItem('token');
        const userData = localStorage.getItem('user');
        let userId = null;
        
        if (token && userData) {
            const user = JSON.parse(userData);
            userId = user.id;
        }
        
        let url = `${API_URL}/tiktok/feed?page=1&type=recommended`;
        if (userId) url += `&userId=${userId}`;
        if (searchQuery) url += `&search=${encodeURIComponent(searchQuery)}`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (!data.listings || data.listings.length === 0) {
            container.innerHTML = '<div class="loading">Объявлений не найдено</div>';
            return;
        }
        
        window.tiktokListings = data.listings;
        window.tiktokCarouselIndex = {};
        window.renderTikTokFeed();
        
    } catch (error) {
        console.error('Ошибка:', error);
        container.innerHTML = '<div class="loading">Ошибка загрузки</div>';
    }
};

window.renderTikTokFeed = function() {
    const container = document.getElementById('tiktokContainer');
    if (!container || !window.tiktokListings) return;
    
    container.innerHTML = '';
    
    window.tiktokListings.forEach((listing, index) => {
        container.appendChild(window.createTikTokItem(listing, index));
    });
    
    window.initTikTokCarousels();
};

window.createTikTokItem = function(listing, index) {
    const item = document.createElement('div');
    item.className = 'tiktok-item';
    item.dataset.index = index;
    
    if (!window.tiktokCarouselIndex) window.tiktokCarouselIndex = {};
    window.tiktokCarouselIndex[index] = 0;
    
    const images = listing.images || [];
    const price = Number(listing.price).toLocaleString('ru-RU');
    const location = listing.city || 'Город не указан';
    const rating = listing.user_rating ? listing.user_rating.toFixed(1) : '0.0';
    
    item.innerHTML = `
        <div class="carousel-container" data-index="${index}">
            <div class="carousel-track" style="transform: translateX(0px)">
                ${images.map((img, i) => `
                    <div class="carousel-slide">
                        <img src="${API_URL}${img.url}" alt="${listing.title}" onerror="this.src='https://via.placeholder.com/600x400?text=Нет+фото'">
                    </div>
                `).join('')}
                ${images.length === 0 ? `
                    <div class="carousel-slide">
                        <div style="width:100%; height:100%; background:#333; display:flex; align-items:center; justify-content:center; color:white">
                            📷 Нет фото
                        </div>
                    </div>
                ` : ''}
            </div>
            
            ${images.length > 1 ? `
                <div class="carousel-indicators">
                    ${images.map((_, i) => `
                        <div class="indicator ${i === 0 ? 'active' : ''}"></div>
                    `).join('')}
                </div>
            ` : ''}
        </div>
        
        <div class="listing-info-overlay">
            <div class="listing-price-large">${price} ₽</div>
            <div class="listing-title-large">${listing.title}</div>
            
            <div class="listing-location">
                <i class="fas fa-map-marker-alt" style="color: #2196F3;"></i>
                ${location}
                ${listing.distance_km ? ` • ${listing.distance_km} км` : ''}
            </div>
            
            <div class="user-info-horizontal" onclick="window.goToUser(${listing.user_id})">
                <div class="user-avatar-small">
                    ${listing.user_avatar ? `<img src="${API_URL}${listing.user_avatar}" style="width:40px; height:40px; border-radius:50%; object-fit:cover;">` : '👤'}
                </div>
                <div class="user-details-compact">
                    <div class="user-name-small">${listing.user_name || 'Пользователь'}</div>
                    <div class="user-rating-small">
                        <i class="fas fa-star" style="color: #FFD700;"></i> ${rating}
                        • ${listing.reviews_count || 0} отзывов
                    </div>
                </div>
            </div>
        </div>
        
        <div class="action-buttons-vertical">
            <div>
                <button class="action-btn-circle ${listing.is_favorite ? 'favorite' : ''}" onclick="window.toggleFavorite(${listing.id}, ${index})">
                    <i class="fas fa-heart"></i>
                </button>
                <div class="action-count-small">${listing.favorites_count || 0}</div>
            </div>
            
            <div>
                <button class="action-btn-circle" onclick="window.openChat(${listing.user_id})">
                    <i class="fas fa-comment"></i>
                </button>
                <div class="action-count-small">${listing.chats_count || 0}</div>
            </div>
            
            <div>
                <button class="action-btn-circle" onclick="window.shareListing(${listing.id})">
                    <i class="fas fa-share"></i>
                </button>
            </div>
        </div>
    `;
    
    return item;
};

window.initTikTokCarousels = function() {
    const carousels = document.querySelectorAll('.carousel-container');
    
    carousels.forEach(carousel => {
        const index = parseInt(carousel.dataset.index);
        let startX;
        
        carousel.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
        });
        
        carousel.addEventListener('touchend', (e) => {
            if (!startX) return;
            
            const endX = e.changedTouches[0].clientX;
            const diff = startX - endX;
            
            const slides = carousel.querySelectorAll('.carousel-slide');
            const maxIndex = slides.length - 1;
            
            if (Math.abs(diff) > 50) {
                if (diff > 0 && window.tiktokCarouselIndex[index] < maxIndex) {
                    window.tiktokCarouselIndex[index]++;
                } else if (diff < 0 && window.tiktokCarouselIndex[index] > 0) {
                    window.tiktokCarouselIndex[index]--;
                }
                
                const track = carousel.querySelector('.carousel-track');
                track.style.transform = `translateX(-${window.tiktokCarouselIndex[index] * 100}%)`;
                
                const indicators = carousel.querySelectorAll('.indicator');
                indicators.forEach((ind, i) => {
                    ind.classList.toggle('active', i === window.tiktokCarouselIndex[index]);
                });
            }
            
            startX = null;
        });
    });
};

window.toggleFavorite = async function(listingId, index) {
    const token = localStorage.getItem('token');
    if (!token) {
        alert('Войдите в систему');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/favorites/${listingId}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const btn = event.currentTarget;
            btn.classList.toggle('favorite');
            
            if (window.tiktokListings && window.tiktokListings[index]) {
                window.tiktokListings[index].is_favorite = !window.tiktokListings[index].is_favorite;
                window.tiktokListings[index].favorites_count += 
                    window.tiktokListings[index].is_favorite ? 1 : -1;
                
                const countDiv = btn.parentElement.querySelector('.action-count-small');
                if (countDiv) {
                    countDiv.textContent = window.tiktokListings[index].favorites_count;
                }
            }
        }
    } catch (error) {
        console.error('Ошибка:', error);
    }
};

window.openChat = function(userId) {
    const token = localStorage.getItem('token');
    if (!token) {
        alert('Войдите в систему');
        return;
    }
    window.location.href = `chat.html?userId=${userId}`;
};

window.shareListing = function(listingId) {
    const url = `${window.location.origin}/listing.html?id=${listingId}`;
    navigator.clipboard.writeText(url).then(() => {
        alert('Ссылка скопирована!');
    });
};

window.goToUser = function(userId) {
    window.location.href = `profile.html?id=${userId}`;
};

window.showCitySearchDialog = function() {
    const dialog = document.getElementById('locationDialog');
    if (!dialog) return;
    
    dialog.innerHTML = `
        <div class="location-dialog-content">
            <h3>📍 Выберите город</h3>
            <div class="location-search">
                <input type="text" id="manualCityInput" placeholder="Введите название города..." autocomplete="off">
                <div id="manualCitySuggestions" class="suggestions"></div>
            </div>
            <div class="location-dialog-buttons">
                <button class="btn btn-outline" onclick="closeLocationDialog()">Закрыть</button>
            </div>
        </div>
    `;
    
    dialog.style.display = 'flex';
    setTimeout(() => {
        const input = document.getElementById('manualCityInput');
        if (input) {
            input.focus();
            setupManualCitySearch();
        }
    }, 100);
};

// Инициализация после загрузки страницы
document.addEventListener('DOMContentLoaded', function() {
    console.log('Страница загружена, инициализация...');
    const savedMode = localStorage.getItem('viewMode') || 'grid';
    setTimeout(() => {
        if (typeof window.switchMode === 'function') {
            window.switchMode(savedMode);
        }
    }, 500);
});
// ===== ИСПРАВЛЕННАЯ ФУНКЦИЯ ДЛЯ TIKTOK ЛЕНТЫ =====
// Добавь это в самый конец файла, после всех существующих функций

window.createTikTokItem = function(listing, index) {
    const item = document.createElement('div');
    item.className = 'tiktok-item';
    item.dataset.index = index;
    
    if (!window.tiktokCarouselIndex) window.tiktokCarouselIndex = {};
    window.tiktokCarouselIndex[index] = 0;
    
    const images = listing.images || [];
    const price = Number(listing.price).toLocaleString('ru-RU');
    const location = listing.city || 'Город не указан';
    
    // БЕЗОПАСНО получаем рейтинг
    let rating = '0.0';
    if (listing.user_rating !== null && listing.user_rating !== undefined) {
        rating = Number(listing.user_rating).toFixed(1);
    }
    
    const reviewsCount = listing.reviews_count || 0;
    const favoritesCount = listing.favorites_count || 0;
    const chatsCount = listing.chats_count || 0;
    
    item.innerHTML = `
        <div class="carousel-container" data-index="${index}">
            <div class="carousel-track" style="transform: translateX(0px)">
                ${images.map((img, i) => `
                    <div class="carousel-slide">
                        <img src="${API_URL}${img.url}" alt="${listing.title}" onerror="this.src='https://via.placeholder.com/600x400?text=Нет+фото'">
                    </div>
                `).join('')}
                ${images.length === 0 ? `
                    <div class="carousel-slide">
                        <div style="width:100%; height:100%; background:#333; display:flex; align-items:center; justify-content:center; color:white">
                            📷 Нет фото
                        </div>
                    </div>
                ` : ''}
            </div>
            
            ${images.length > 1 ? `
                <div class="carousel-indicators">
                    ${images.map((_, i) => `
                        <div class="indicator ${i === 0 ? 'active' : ''}"></div>
                    `).join('')}
                </div>
            ` : ''}
        </div>
        
        <div class="listing-info-overlay">
            <div class="listing-price-large">${price} ₽</div>
            <div class="listing-title-large">${listing.title}</div>
            
            <div class="listing-location">
                <i class="fas fa-map-marker-alt" style="color: #2196F3;"></i>
                ${location}
                ${listing.distance_km ? ` • ${listing.distance_km} км` : ''}
            </div>
            
            <div class="user-info-horizontal" onclick="window.goToUser(${listing.user_id})">
                <div class="user-avatar-small">
                    ${listing.user_avatar ? `<img src="${API_URL}${listing.user_avatar}" style="width:40px; height:40px; border-radius:50%; object-fit:cover;">` : '👤'}
                </div>
                <div class="user-details-compact">
                    <div class="user-name-small">${listing.user_name || 'Пользователь'}</div>
                    <div class="user-rating-small">
                        <i class="fas fa-star" style="color: #FFD700;"></i> ${rating}
                        • ${reviewsCount} отзывов
                    </div>
                </div>
            </div>
        </div>
        
        <div class="action-buttons-vertical">
            <div>
                <button class="action-btn-circle ${listing.is_favorite ? 'favorite' : ''}" onclick="window.toggleFavorite(${listing.id}, ${index})">
                    <i class="fas fa-heart"></i>
                </button>
                <div class="action-count-small">${favoritesCount}</div>
            </div>
            
            <div>
                <button class="action-btn-circle" onclick="window.openChat(${listing.user_id})">
                    <i class="fas fa-comment"></i>
                </button>
                <div class="action-count-small">${chatsCount}</div>
            </div>
            
            <div>
                <button class="action-btn-circle" onclick="window.shareListing(${listing.id})">
                    <i class="fas fa-share"></i>
                </button>
            </div>
        </div>
    `;
    
    return item;
};

console.log('✅ Исправленная функция createTikTokItem загружена');
// ===== ИСПРАВЛЕННАЯ ФУНКЦИЯ ДЛЯ ФОТО =====
// Добавь это в самый конец файла main.js

window.createTikTokItem = function(listing, index) {
    console.log('🖼️ Создание элемента для:', listing?.title);
    
    const item = document.createElement('div');
    item.className = 'tiktok-item';
    item.dataset.index = index;
    
    if (!window.tiktokCarouselIndex) window.tiktokCarouselIndex = {};
    window.tiktokCarouselIndex[index] = 0;
    
    const images = listing.images || [];
    const price = listing.price ? Number(listing.price).toLocaleString('ru-RU') : '0';
    const location = listing.city || 'Город не указан';
    const title = listing.title || 'Без названия';
    const description = listing.description || 'Нет описания';
    const userName = listing.user_name || 'Пользователь';
    const userId = listing.user_id || 0;
    
    let rating = '0.0';
    if (listing.user_rating !== null && listing.user_rating !== undefined) {
        rating = Number(listing.user_rating).toFixed(1);
    }
    
    const reviewsCount = listing.reviews_count || 0;
    
    let imagesHTML = '';
    if (images.length > 0) {
        imagesHTML = images.map((img, i) => {
            let imgUrl = 'https://via.placeholder.com/600x400?text=Нет+фото';
            if (img && img.url) {
                imgUrl = img.url.startsWith('http') ? img.url : `http://localhost:3000${img.url}`;
            }
            return `
                <div class="carousel-slide">
                    <img src="${imgUrl}" 
                         alt="${title}" 
                         onerror="this.src='https://via.placeholder.com/600x400?text=Ошибка'"
                         style="width:100%; height:100%; object-fit:cover;">
                </div>
            `;
        }).join('');
    } else {
        imagesHTML = `
            <div class="carousel-slide">
                <div style="width:100%; height:100%; background:#333; display:flex; align-items:center; justify-content:center; color:white;">
                    📷 Нет фото
                </div>
            </div>
        `;
    }
    
    let indicatorsHTML = '';
    if (images.length > 1) {
        indicatorsHTML = `
            <div class="carousel-indicators">
                ${images.map((_, i) => `<div class="indicator ${i === 0 ? 'active' : ''}"></div>`).join('')}
            </div>
        `;
    }
    
    item.innerHTML = `
        <div class="carousel-container" data-index="${index}">
            <div class="carousel-track" style="transform: translateX(0px)">
                ${imagesHTML}
            </div>
            ${indicatorsHTML}
        </div>
        
        <div class="listing-info-overlay">
            <div class="listing-price-large">${price} ₽</div>
            <div class="listing-title-large">${title}</div>
            <div class="listing-description" style="margin:5px 0; font-size:14px; color:#ccc;">${description}</div>
            <div class="listing-location">
                <i class="fas fa-map-marker-alt" style="color: #2196F3;"></i> ${location}
            </div>
            <div class="user-info-horizontal" onclick="window.goToUser(${userId})">
                <div class="user-avatar-small">${userAvatar || '👤'}</div>
                <div class="user-details-compact">
                    <div class="user-name-small">${userName}</div>
                    <div class="user-rating-small">
                        <i class="fas fa-star" style="color: #FFD700;"></i> ${rating} • ${reviewsCount} отзывов
                    </div>
                </div>
            </div>
        </div>
    `;
    
    return item;
};

console.log('✅ Функция createTikTokItem добавлена в конец файла');
// ===== ИСПРАВЛЕННАЯ ФУНКЦИЯ ДЛЯ ФОТО =====
window.createTikTokItem = function(listing, index) {
    console.log('🖼️ Создание элемента для:', listing?.title);
    
    const item = document.createElement('div');
    item.className = 'tiktok-item';
    item.dataset.index = index;
    
    if (!window.tiktokCarouselIndex) window.tiktokCarouselIndex = {};
    window.tiktokCarouselIndex[index] = 0;
    
    // Безопасное получение данных
    const images = listing.images || [];
    const price = listing.price ? Number(listing.price).toLocaleString('ru-RU') : '0';
    const location = listing.city || 'Город не указан';
    const title = listing.title || 'Без названия';
    const description = listing.description || 'Нет описания';
    const userName = listing.user_name || 'Пользователь';
    const userId = listing.user_id || 0;
    const userAvatar = listing.user_avatar || ''; // ← ЭТО БЫЛО ПРОПУЩЕНО!
    
    // Безопасный рейтинг
    let rating = '0.0';
    if (listing.user_rating !== null && listing.user_rating !== undefined) {
        rating = Number(listing.user_rating).toFixed(1);
    }
    
    const reviewsCount = listing.reviews_count || 0;
    const favoritesCount = listing.favorites_count || 0;
    const isFavorite = listing.is_favorite || false;
    
    // Формируем HTML для фото
    let imagesHTML = '';
    if (images.length > 0) {
        imagesHTML = images.map((img, i) => {
            // Определяем правильный URL фото
            let imgUrl = 'https://via.placeholder.com/600x400?text=Нет+фото';
            
            if (img && img.url) {
                // Если URL начинается с http - используем как есть, иначе добавляем API_URL
                imgUrl = img.url.startsWith('http') ? img.url : `http://localhost:3000${img.url}`;
            }
            
            return `
                <div class="carousel-slide">
                    <img src="${imgUrl}" 
                         alt="${title}" 
                         onerror="this.src='https://via.placeholder.com/600x400?text=Ошибка'"
                         style="width:100%; height:100%; object-fit:cover;">
                </div>
            `;
        }).join('');
    } else {
        imagesHTML = `
            <div class="carousel-slide">
                <div style="width:100%; height:100%; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display:flex; align-items:center; justify-content:center; color:white; font-size:24px;">
                    📷 Нет фото
                </div>
            </div>
        `;
    }
    
    let indicatorsHTML = '';
    if (images.length > 1) {
        indicatorsHTML = `
            <div class="carousel-indicators">
                ${images.map((_, i) => `<div class="indicator ${i === 0 ? 'active' : ''}"></div>`).join('')}
            </div>
        `;
    }
    
    item.innerHTML = `
        <div class="carousel-container" data-index="${index}">
            <div class="carousel-track" style="transform: translateX(0px)">
                ${imagesHTML}
            </div>
            ${indicatorsHTML}
        </div>
        
        <div class="listing-info-overlay">
            <div class="listing-price-large">${price} ₽</div>
            <div class="listing-title-large">${title}</div>
            
            <div class="listing-description" style="margin:10px 0; font-size:14px; color:#ccc; max-height:60px; overflow:hidden;">
                ${description}
            </div>
            
            <div class="listing-location">
                <i class="fas fa-map-marker-alt" style="color: #2196F3;"></i>
                ${location}
            </div>
            
            <div class="user-info-horizontal" onclick="window.goToUser(${userId})">
                <div class="user-avatar-small">
                    ${userAvatar ? `<img src="${userAvatar.startsWith('http') ? userAvatar : 'http://localhost:3000' + userAvatar}" style="width:40px; height:40px; border-radius:50%; object-fit:cover;">` : '👤'}
                </div>
                <div class="user-details-compact">
                    <div class="user-name-small">${userName}</div>
                    <div class="user-rating-small">
                        <i class="fas fa-star" style="color: #FFD700;"></i> ${rating}
                        • ${reviewsCount} отзывов
                    </div>
                </div>
            </div>
        </div>
        
        <div class="action-buttons-vertical">
            <div>
                <button class="action-btn-circle ${isFavorite ? 'favorite' : ''}" onclick="window.toggleFavorite(${listing.id}, ${index})">
                    <i class="fas fa-heart"></i>
                </button>
                <div class="action-count-small">${favoritesCount}</div>
            </div>
            
            <div>
                <button class="action-btn-circle" onclick="window.openChat(${userId})">
                    <i class="fas fa-comment"></i>
                </button>
            </div>
            
            <div>
                <button class="action-btn-circle" onclick="window.shareListing(${listing.id})">
                    <i class="fas fa-share"></i>
                </button>
            </div>
        </div>
    `;
    
    return item;
};

console.log('✅ Исправленная функция createTikTokItem загружена');
cat >> js/main.js << 'EOF'

// ===== ЗАГРУЗКА КАТЕГОРИЙ ДЛЯ ФИЛЬТРА =====
async function loadCategories() {
    try {
        const response = await fetch(`${API_URL}/categories`);
        const categories = await response.json();
        
        window.allCategories = categories;
        
        window.categoryMap = {};
        categories.forEach(cat => { window.categoryMap[cat.id] = cat; });
        
        const mainCategories = categories.filter(cat => !cat.parent_id);
        
        const categorySelect = document.getElementById('categorySelect');
        if (categorySelect) {
            categorySelect.innerHTML = '<option value="">Все категории</option>';
            mainCategories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat.id;
                option.textContent = cat.name;
                categorySelect.appendChild(option);
            });
        }
        
        const quickCategories = document.getElementById('quickCategories');
        if (quickCategories) {
            quickCategories.innerHTML = mainCategories.slice(0, 8).map(cat => 
                `<span class="category-chip" data-id="${cat.id}">${cat.name}</span>`
            ).join('');
            
            quickCategories.querySelectorAll('.category-chip').forEach(chip => {
                chip.addEventListener('click', () => {
                    const select = document.getElementById('categorySelect');
                    if (select) {
                        select.value = chip.dataset.id;
                        select.dispatchEvent(new Event('change'));
                        applyFilters();
                    }
                });
            });
        }
        
        setupCategoryFilter();
        
    } catch (error) {
        console.error('Ошибка загрузки категорий:', error);
    }
}

function setupCategoryFilter() {
    const categorySelect = document.getElementById('categorySelect');
    const subcategoryContainer = document.getElementById('subcategoryFilterContainer');
    const subcategorySelect = document.getElementById('subcategorySelect');
    
    if (categorySelect) {
        categorySelect.addEventListener('change', function() {
            const categoryId = parseInt(this.value);
            
            if (categoryId && window.allCategories) {
                const subcategories = window.allCategories.filter(cat => cat.parent_id === categoryId);
                
                if (subcategories.length > 0) {
                    subcategorySelect.innerHTML = '<option value="">Все подкатегории</option>';
                    subcategories.forEach(sub => {
                        const option = document.createElement('option');
                        option.value = sub.id;
                        option.textContent = sub.name;
                        subcategorySelect.appendChild(option);
                    });
                    subcategoryContainer.style.display = 'block';
                    currentFilters.category = categoryId;
                    delete currentFilters.subcategory;
                } else {
                    subcategoryContainer.style.display = 'none';
                    currentFilters.category = categoryId;
                    delete currentFilters.subcategory;
                    loadListings();
                }
            } else {
                subcategoryContainer.style.display = 'none';
                delete currentFilters.category;
                delete currentFilters.subcategory;
                loadListings();
            }
        });
    }
    
    if (subcategorySelect) {
        subcategorySelect.addEventListener('change', function() {
            const subcategoryId = parseInt(this.value);
            if (subcategoryId) {
                currentFilters.subcategory = subcategoryId;
            } else {
                delete currentFilters.subcategory;
            }
            loadListings();
        });
    }
}
EOF
// ===== ФИЛЬТР ПО МАРКЕ И МОДЕЛИ С ПОДСКАЗКАМИ =====
let brandSearchTimeout = null;
let selectedBrandId = null;

function setupFilterAutocomplete(input, type, onSelect) {
    if (!input) return;
    
    const container = document.createElement('div');
    container.className = 'autocomplete-items';
    container.style.display = 'none';
    input.parentNode.appendChild(container);
    
    input.addEventListener('input', function() {
        const query = this.value.trim();
        
        if (brandSearchTimeout) clearTimeout(brandSearchTimeout);
        
        if (query.length < 2) {
            container.innerHTML = '';
            container.style.display = 'none';
            if (onSelect) onSelect(null, null);
            return;
        }
        
        brandSearchTimeout = setTimeout(async () => {
            try {
                let url = '';
                if (type === 'brand') {
                    url = `${API_URL}/api/cars/brands/search?q=${encodeURIComponent(query)}`;
                } else {
                    url = `${API_URL}/api/cars/models/search?q=${encodeURIComponent(query)}`;
                    if (selectedBrandId) {
                        url += `&brand_id=${selectedBrandId}`;
                    }
                }
                
                const response = await fetch(url);
                const results = await response.json();
                
                container.innerHTML = '';
                
                if (results.length === 0) {
                    container.style.display = 'none';
                    return;
                }
                
                results.forEach(item => {
                    const div = document.createElement('div');
                    if (type === 'brand') {
                        div.textContent = `${item.name} ${item.country ? `(${item.country})` : ''}`;
                        div.dataset.id = item.id;
                        div.dataset.name = item.name;
                    } else {
                        div.textContent = `${item.name}`;
                        div.dataset.id = item.id;
                        div.dataset.name = item.name;
                        if (item.year_from) {
                            div.textContent += ` (${item.year_from}${item.year_to ? `-${item.year_to}` : '+'})`;
                        }
                    }
                    
                    div.addEventListener('click', () => {
                        input.value = item.name;
                        container.style.display = 'none';
                        if (onSelect) onSelect(item.id, item.name);
                    });
                    
                    container.appendChild(div);
                });
                
                container.style.display = 'block';
                
            } catch (error) {
                console.error('Ошибка поиска:', error);
            }
        }, 300);
    });
    
    input.addEventListener('blur', function() {
        setTimeout(() => {
            container.style.display = 'none';
        }, 200);
    });
    
    document.addEventListener('click', function(e) {
        if (!input.contains(e.target) && !container.contains(e.target)) {
            container.style.display = 'none';
        }
    });
}

async function initFilterAutocomplete() {
    const brandFilter = document.getElementById('brandFilter');
    const modelFilterContainer = document.getElementById('modelFilterContainer');
    const modelFilter = document.getElementById('modelFilter');
    
    if (brandFilter) {
        setupFilterAutocomplete(brandFilter, 'brand', (brandId, brandName) => {
            if (brandId) {
                selectedBrandId = brandId;
                currentFilters.brand_id = brandId;
                delete currentFilters.brand_name;
                
                if (modelFilterContainer) modelFilterContainer.style.display = 'block';
                if (modelFilter) {
                    modelFilter.disabled = false;
                    modelFilter.value = '';
                    modelFilter.placeholder = 'Начните вводить модель...';
                }
            } else {
                selectedBrandId = null;
                delete currentFilters.brand_id;
                delete currentFilters.brand_name;
                
                if (modelFilterContainer) modelFilterContainer.style.display = 'none';
                if (modelFilter) {
                    modelFilter.disabled = true;
                    modelFilter.value = '';
                    modelFilter.placeholder = 'Сначала выберите марку';
                }
                delete currentFilters.model_id;
                delete currentFilters.model_name;
            }
            loadListings();
        });
    }
    
    if (modelFilter) {
        setupFilterAutocomplete(modelFilter, 'model', (modelId, modelName) => {
            if (modelId) {
                currentFilters.model_id = modelId;
                delete currentFilters.model_name;
            } else {
                delete currentFilters.model_id;
                if (modelName) {
                    currentFilters.model_name = modelName;
                } else {
                    delete currentFilters.model_name;
                }
            }
            loadListings();
        });
        modelFilter.disabled = true;
        modelFilter.placeholder = 'Сначала выберите марку';
    }
}

// Вызови в DOMContentLoaded после loadCategories()
// initFilterAutocomplete();