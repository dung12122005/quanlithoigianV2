/**
 * Notification Component for TimeSkill
 * Bell icon với dropdown menu hiển thị notifications
 */

const NotificationComponent = {
    notifications: [],
    unreadCount: 0,
    isOpen: false,

    /**
     * Render notification bell
     * @returns {string} HTML string
     */
    render() {
        return `
        <div class="notification-container">
            <button class="notification-bell" onclick="NotificationComponent.toggle()">
                <i class="fas fa-bell"></i>
                ${this.unreadCount > 0 ? `<span class="notification-badge">${this.unreadCount > 99 ? '99+' : this.unreadCount}</span>` : ''}
            </button>
            
            <div class="notification-dropdown" id="notificationDropdown" style="display: none;">
                <div class="notification-header">
                    <h4>Thông báo</h4>
                    ${this.unreadCount > 0 ? `
                    <button class="mark-all-read" onclick="NotificationComponent.markAllAsRead()">
                        <i class="fas fa-check-double"></i> Đánh dấu tất cả
                    </button>
                    ` : ''}
                </div>
                
                <div class="notification-list" id="notificationList">
                    ${this.renderNotificationList()}
                </div>
                
                <div class="notification-footer">
                    <a href="notifications.html">Xem tất cả thông báo</a>
                </div>
            </div>
        </div>
        `;
    },

    /**
     * Render notification list
     * @returns {string} HTML string
     */
    renderNotificationList() {
        if (this.notifications.length === 0) {
            return `
                <div class="notification-empty">
                    <i class="fas fa-bell-slash"></i>
                    <p>Không có thông báo</p>
                </div>
            `;
        }

        return this.notifications.slice(0, 5).map(notif => `
            <div class="notification-item ${notif.isRead ? 'read' : 'unread'}" 
                 onclick="NotificationComponent.markAsRead('${notif._id}')"
                 data-id="${notif._id}">
                <div class="notif-icon ${this.getNotifIconClass(notif.type)}">
                    ${notif.icon || '<i class="fas fa-bell"></i>'}
                </div>
                <div class="notif-content">
                    <div class="notif-title">${notif.title}</div>
                    <div class="notif-message">${notif.message}</div>
                    <div class="notif-time">${this.formatTime(notif.createdAt)}</div>
                </div>
                ${!notif.isRead ? '<div class="unread-dot"></div>' : ''}
            </div>
        `).join('');
    },

    /**
     * Get notification icon class based on type
     * @param {string} type - Notification type
     * @returns {string} CSS class
     */
    getNotifIconClass(type) {
        const classMap = {
            'friend_request': 'notif-social',
            'friend_accepted': 'notif-success',
            'challenge_invite': 'notif-challenge',
            'challenge_started': 'notif-info',
            'challenge_completed': 'notif-success',
            'achievement_unlocked': 'notif-achievement',
            'level_up': 'notif-level',
            'streak_warning': 'notif-warning',
            'room_invite': 'notif-info',
            'task_reminder': 'notif-warning',
            'deadline_approaching': 'notif-danger'
        };
        return classMap[type] || 'notif-default';
    },

    /**
     * Format timestamp
     * @param {string} timestamp - ISO timestamp
     * @returns {string} Formatted time
     */
    formatTime(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (minutes < 1) return 'Vừa xong';
        if (minutes < 60) return `${minutes} phút trước`;
        if (hours < 24) return `${hours} giờ trước`;
        if (days < 7) return `${days} ngày trước`;
        return date.toLocaleDateString('vi-VN');
    },

    /**
     * Inject notification component vào page
     * @param {string} containerId - ID của container element
     */
    inject(containerId = 'notificationContainer') {
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = this.render();
        }
    },

    /**
     * Toggle dropdown
     */
    toggle() {
        this.isOpen = !this.isOpen;
        const dropdown = document.getElementById('notificationDropdown');
        if (dropdown) {
            dropdown.style.display = this.isOpen ? 'block' : 'none';
        }

        if (this.isOpen) {
            this.loadNotifications();
        }
    },

    /**
     * Load notifications from API
     */
    async loadNotifications() {
        try {
            if (typeof api === 'undefined') return;
            
            const response = await api.getNotifications(5, 0);
            if (response.success) {
                this.notifications = response.data;
                this.unreadCount = response.unreadCount || 0;
                this.updateList();
            }
        } catch (error) {
            console.error('Error loading notifications:', error);
        }
    },

    /**
     * Update notification list
     */
    updateList() {
        const listEl = document.getElementById('notificationList');
        if (listEl) {
            listEl.innerHTML = this.renderNotificationList();
        }

        // Update badge
        const badge = document.querySelector('.notification-badge');
        if (badge) {
            badge.textContent = this.unreadCount > 99 ? '99+' : this.unreadCount;
        }
    },

    /**
     * Mark notification as read
     * @param {string} notificationId - Notification ID
     */
    async markAsRead(notificationId) {
        try {
            if (typeof api === 'undefined') return;
            
            const response = await api.markNotificationAsRead(notificationId);
            if (response.success) {
                const notif = this.notifications.find(n => n._id === notificationId);
                if (notif && !notif.isRead) {
                    notif.isRead = true;
                    this.unreadCount = Math.max(0, this.unreadCount - 1);
                    this.updateList();
                }

                // Navigate if there's an action URL
                if (notif && notif.actionUrl) {
                    window.location.href = notif.actionUrl;
                }
            }
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    },

    /**
     * Mark all notifications as read
     */
    async markAllAsRead() {
        try {
            if (typeof api === 'undefined') return;
            
            const response = await api.markAllNotificationsAsRead();
            if (response.success) {
                this.notifications.forEach(n => n.isRead = true);
                this.unreadCount = 0;
                this.updateList();
            }
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    },

    /**
     * Auto refresh notifications every minute
     */
    startAutoRefresh(intervalMs = 60000) {
        setInterval(() => {
            if (!this.isOpen) {
                this.loadNotifications();
            }
        }, intervalMs);
    }
};

// Close dropdown khi click outside
document.addEventListener('click', (e) => {
    if (!e.target.closest('.notification-container')) {
        const dropdown = document.getElementById('notificationDropdown');
        if (dropdown && NotificationComponent.isOpen) {
            dropdown.style.display = 'none';
            NotificationComponent.isOpen = false;
        }
    }
});

// Export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NotificationComponent;
}