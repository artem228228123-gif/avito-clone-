// Конфигурация
const API_URL = 'http://localhost:3000';
let currentUser = null;
let currentChat = null;
let allChats = [];
let messageInterval = null;

// ===== ИНИЦИАЛИЗАЦИЯ =====
document.addEventListener('DOMContentLoaded', async () => {
    await checkAuth();
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }
    
    document.getElementById('userName').textContent = currentUser.name;
    await loadChats();
    
    // Автоматическое обновление сообщений каждые 3 секунды
    messageInterval = setInterval(() => {
        if (currentChat) {
            loadMessages(currentChat.id);
        }
    }, 3000);
});

// ===== ПРОВЕРКА АВТОРИЗАЦИИ =====
async function checkAuth() {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
        currentUser = JSON.parse(userData);
    } else {
        window.location.href = 'login.html';
    }
}

// ===== ЗАГРУЗКА СПИСКА ЧАТОВ =====
async function loadChats() {
    try {
        const response = await fetch(`${API_URL}/chats`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (response.ok) {
            allChats = await response.json();
            
            // Добавляем чат поддержки
            const supportChat = {
                id: 'support',
                name: 'Поддержка',
                avatar: '🤝',
                is_support: true,
                online: true,
                last_message: 'Здравствуйте! Чем можем помочь?',
                last_message_time: new Date().toISOString(),
                unread: 0
            };
            allChats.unshift(supportChat);
            
            renderChatsList();
        }
    } catch (error) {
        console.error('Ошибка загрузки чатов:', error);
    }
}

// ===== ОТОБРАЖЕНИЕ СПИСКА ЧАТОВ =====
function renderChatsList() {
    const container = document.getElementById('chatsContainer');
    const searchTerm = document.getElementById('searchChats').value.toLowerCase();
    
    let filteredChats = allChats.filter(chat => 
        chat.name.toLowerCase().includes(searchTerm) ||
        (chat.listing_title && chat.listing_title.toLowerCase().includes(searchTerm))
    );
    
    if (filteredChats.length === 0) {
        container.innerHTML = '<div class="loading">Нет чатов</div>';
        return;
    }
    
    container.innerHTML = filteredChats.map(chat => `
        <div class="chat-item ${chat.unread > 0 ? 'unread' : ''} ${currentChat && currentChat.id === chat.id ? 'active' : ''}" 
             onclick="selectChat('${chat.id}')"
             data-chat-id="${chat.id}">
            <div class="chat-avatar" style="background: ${chat.is_support ? '#764ba2' : '#2196F3'}">
                ${chat.avatar || chat.name.charAt(0).toUpperCase()}
            </div>
            <div class="chat-info">
                <div class="chat-name">
                    ${chat.name}
                    ${chat.online ? '<span class="online-dot" title="Онлайн"></span>' : '<span class="offline-dot" title="Офлайн"></span>'}
                    ${chat.unread > 0 ? `<span class="unread-badge">${chat.unread}</span>` : ''}
                </div>
                ${chat.listing_title ? `
                    <div class="chat-listing">${chat.listing_title}</div>
                    <div class="chat-price">${chat.price ? Number(chat.price).toLocaleString() + ' ₽' : ''}</div>
                ` : ''}
                ${chat.last_message ? `
                    <div class="chat-time">${formatDate(chat.last_message_time)}</div>
                    <div style="font-size: 12px; color: #666; margin-top: 4px;">${chat.last_message.substring(0, 40)}${chat.last_message.length > 40 ? '...' : ''}</div>
                ` : ''}
            </div>
        </div>
    `).join('');
}

// ===== ФОРМАТИРОВАНИЕ ДАТЫ =====
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date >= today) {
        return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    } else if (date >= yesterday) {
        return 'вчера';
    } else if (date.getFullYear() === now.getFullYear()) {
        return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
    } else {
        return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
    }
}

// ===== ВЫБОР ЧАТА =====
async function selectChat(chatId) {
    currentChat = allChats.find(c => c.id == chatId);
    if (!currentChat) return;
    
    // Обновляем активный класс
    document.querySelectorAll('.chat-item').forEach(el => {
        el.classList.remove('active');
        if (el.dataset.chatId == chatId) {
            el.classList.add('active');
            el.classList.remove('unread');
        }
    });
    
    await loadMessages(chatId);
    
    // Показываем область сообщений
    document.getElementById('messagesArea').innerHTML = `
        <div class="messages-header">
            <div class="messages-header-info">
                <div class="messages-header-avatar" style="background: ${currentChat.is_support ? '#764ba2' : '#2196F3'}">
                    ${currentChat.avatar || currentChat.name.charAt(0).toUpperCase()}
                </div>
                <div>
                    <h4>${currentChat.name}</h4>
                    <small>${currentChat.online ? 'Онлайн' : 'Был(а) недавно'}</small>
                </div>
            </div>
            <button class="icon-btn" onclick="deleteChat('${chatId}')" style="background: #f0f0f0; color: #f44336;">
                <i class="fas fa-trash"></i>
            </button>
        </div>
        
        <!-- Предупреждение о мошенниках -->
        <div class="warning-banner">
            <i class="fas fa-shield-alt"></i>
            <div>
                <strong>⚠️ Будьте бдительны!</strong><br>
                • Никогда не переходите по ссылкам из чата<br>
                • Не переводите предоплату<br>
                • Не сообщайте коды из СМС и данные карт<br>
                • Общайтесь только через сайт
            </div>
        </div>
        
        <div class="messages-container" id="messagesContainer">
            <div class="loading">Загрузка сообщений...</div>
        </div>
        
        <div class="message-input-area">
            <textarea class="message-input" id="messageInput" placeholder="Введите сообщение..." rows="1"></textarea>
            <button class="send-btn" onclick="sendMessage()">
                <i class="fas fa-paper-plane"></i>
            </button>
        </div>
    `;
    
    // Добавляем обработчик Enter
    document.getElementById('messageInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
}

// ===== ЗАГРУЗКА СООБЩЕНИЙ =====
async function loadMessages(chatId) {
    try {
        let url = `${API_URL}/chats/${chatId}/messages`;
        if (chatId === 'support') {
            url = `${API_URL}/chats/support/messages`;
        }
        
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (response.ok) {
            const messages = await response.json();
            renderMessages(messages);
        }
    } catch (error) {
        console.error('Ошибка загрузки сообщений:', error);
    }
}

// ===== ОТОБРАЖЕНИЕ СООБЩЕНИЙ =====
function renderMessages(messages) {
    const container = document.getElementById('messagesContainer');
    if (!container) return;
    
    if (messages.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 40px; color: #999;">Нет сообщений. Начните диалог!</div>';
        return;
    }
    
    container.innerHTML = messages.map(msg => {
        const isOutgoing = msg.user_id === currentUser.id;
        const hasPhone = /[\d\s\+\-\(\)]{10,}/.test(msg.text);
        const isWarning = msg.is_warning;
        
        let extraClass = '';
        let extraIcon = '';
        
        if (isWarning) {
            extraClass = 'warning-message';
        }
        if (hasPhone && !isWarning && !isOutgoing) {
            extraClass = 'phone-warning';
            extraIcon = '<div style="margin-bottom: 5px;"><i class="fas fa-phone"></i> ⚠️ Внимание! Собеседник отправил номер телефона</div>';
        }
        
        return `
            <div class="message ${isOutgoing ? 'outgoing' : 'incoming'} ${extraClass}">
                ${extraIcon}
                <div class="message-text">${escapeHtml(msg.text)}</div>
                <div class="message-time">${formatDate(msg.created_at)}</div>
            </div>
        `;
    }).join('');
    
    // Скролл вниз
    container.scrollTop = container.scrollHeight;
}

// ===== ОТПРАВКА СООБЩЕНИЯ =====
async function sendMessage() {
    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    
    if (!text || !currentChat) return;
    
    // Проверка на номер телефона
    const hasPhone = /[\d\s\+\-\(\)]{10,}/.test(text);
    
    try {
        let url = `${API_URL}/chats/${currentChat.id}/messages`;
        if (currentChat.id === 'support') {
            url = `${API_URL}/chats/support/messages`;
        }
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ text })
        });
        
        if (response.ok) {
            input.value = '';
            
            // Если отправили номер телефона - показываем предупреждение
            if (hasPhone) {
                setTimeout(() => {
                    const container = document.getElementById('messagesContainer');
                    const warningMsg = document.createElement('div');
                    warningMsg.className = 'message incoming warning-message phone-warning';
                    warningMsg.innerHTML = `
                        <div><i class="fas fa-shield-alt"></i> ⚠️ Вы отправили контактную информацию!</div>
                        <div style="font-size: 12px; margin-top: 5px;">Будьте бдительны: не сообщайте данные карт и коды из СМС</div>
                    `;
                    container.appendChild(warningMsg);
                    container.scrollTop = container.scrollHeight;
                }, 100);
            }
            
            await loadMessages(currentChat.id);
            
            // Обновляем последнее сообщение в списке чатов
            const chatIndex = allChats.findIndex(c => c.id == currentChat.id);
            if (chatIndex !== -1) {
                allChats[chatIndex].last_message = text;
                allChats[chatIndex].last_message_time = new Date().toISOString();
                renderChatsList();
            }
        }
    } catch (error) {
        console.error('Ошибка отправки:', error);
        alert('Не удалось отправить сообщение');
    }
}

// ===== УДАЛЕНИЕ ЧАТА =====
async function deleteChat(chatId) {
    if (confirm('Удалить этот чат?')) {
        try {
            await fetch(`${API_URL}/chats/${chatId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            
            allChats = allChats.filter(c => c.id != chatId);
            if (currentChat && currentChat.id == chatId) {
                currentChat = null;
                document.getElementById('messagesArea').innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-comments" style="font-size: 64px; color: #ccc;"></i>
                        <p>Выберите чат для начала общения</p>
                    </div>
                `;
            }
            renderChatsList();
        } catch (error) {
            console.error('Ошибка удаления:', error);
        }
    }
}

// ===== УДАЛЕНИЕ ВСЕХ ЧАТОВ =====
async function deleteAllChats() {
    if (confirm('Удалить ВСЕ чаты? Это действие нельзя отменить!')) {
        try {
            await fetch(`${API_URL}/chats/all`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            
            allChats = [];
            currentChat = null;
            document.getElementById('messagesArea').innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-comments" style="font-size: 64px; color: #ccc;"></i>
                    <p>Все чаты удалены</p>
                </div>
            `;
            renderChatsList();
        } catch (error) {
            console.error('Ошибка удаления:', error);
        }
    }
}

// ===== ПОИСК ПО СООБЩЕНИЯМ =====
function searchInChat() {
    const searchTerm = prompt('Введите текст для поиска в этом чате:');
    if (searchTerm && currentChat) {
        const container = document.getElementById('messagesContainer');
        const messages = container.querySelectorAll('.message');
        let found = false;
        
        messages.forEach(msg => {
            const text = msg.querySelector('.message-text')?.innerText;
            if (text && text.toLowerCase().includes(searchTerm.toLowerCase())) {
                msg.style.background = '#fff3cd';
                msg.scrollIntoView({ behavior: 'smooth', block: 'center' });
                found = true;
                setTimeout(() => {
                    msg.style.background = '';
                }, 3000);
            }
        });
        
        if (!found) {
            alert('Ничего не найдено');
        }
    }
}

// ===== ЧЕРНЫЙ СПИСОК =====
async function openBlacklist() {
    try {
        const response = await fetch(`${API_URL}/chats/blacklist`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (response.ok) {
            const blacklist = await response.json();
            const container = document.getElementById('blacklistContainer');
            
            if (blacklist.length === 0) {
                container.innerHTML = '<p>Черный список пуст</p>';
            } else {
                container.innerHTML = blacklist.map(user => `
                    <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px; border-bottom: 1px solid #eee;">
                        <span>${user.name}</span>
                        <button class="btn btn-sm btn-outline" onclick="removeFromBlacklist(${user.id})">Удалить</button>
                    </div>
                `).join('');
            }
            
            document.getElementById('blacklistModal').classList.add('active');
        }
    } catch (error) {
        console.error('Ошибка загрузки черного списка:', error);
    }
}

function closeBlacklist() {
    document.getElementById('blacklistModal').classList.remove('active');
}

async function removeFromBlacklist(userId) {
    await fetch(`${API_URL}/chats/blacklist/${userId}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });
    openBlacklist();
}

// ===== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =====
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ===== ВЫХОД =====
document.getElementById('logoutBtn')?.addEventListener('click', () => {
    clearInterval(messageInterval);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
});