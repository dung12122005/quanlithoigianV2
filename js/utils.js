/**
 * TimeSkill - Utility Functions
 * ✅ FIX v2.2: Sửa lỗi showLoading() tạo overlay trùng gây loading vô tận
 */

const utils = {
    // ✅ FIX: Đếm số lần showLoading() được gọi để tránh xóa sớm
    _loadingCount: 0,
    _loadingTimeoutId: null,

    formatDate(date) {
        const d = new Date(date);
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        return `${day}/${month}/${year}`;
    },

    formatTime(date) {
        const d = new Date(date);
        const hours = String(d.getHours()).padStart(2, '0');
        const minutes = String(d.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    },

    formatDateTime(date) {
        return `${this.formatDate(date)} ${this.formatTime(date)}`;
    },

    getRelativeTime(date) {
        const d = new Date(date);
        const now = new Date();
        const diff = now - d;
        const seconds = Math.floor(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        const weeks = Math.floor(days / 7);
        const months = Math.floor(days / 30);

        if (seconds < 60) return 'Vừa xong';
        if (minutes < 60) return `${minutes} phút trước`;
        if (hours < 24) return `${hours} giờ trước`;
        if (days < 7) return `${days} ngày trước`;
        if (weeks < 4) return `${weeks} tuần trước`;
        if (months < 12) return `${months} tháng trước`;
        return this.formatDate(date);
    },

    showToast(message, type = 'info', duration = 3000) {
        const existingToasts = document.querySelectorAll('.toast');
        existingToasts.forEach(toast => toast.remove());

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;

        const icons = {
            success: 'fa-check-circle',
            error: 'fa-times-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };

        toast.innerHTML = `
            <i class="fas ${icons[type] || 'fa-info-circle'}"></i>
            <span>${message}</span>
        `;

        document.body.appendChild(toast);
        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },

    /**
     * ✅ FIX: showLoading() an toàn — không tạo overlay trùng
     * Dùng counter để track số lần gọi.
     * Tự động force-hide sau 20 giây phòng trường hợp hideLoading() không được gọi.
     */
    showLoading() {
        this._loadingCount++;

        // Nếu overlay đã tồn tại thì không tạo thêm
        if (document.getElementById('loadingOverlay')) {
            return;
        }

        const overlay = document.createElement('div');
        overlay.className = 'loading-overlay';
        overlay.id = 'loadingOverlay';
        overlay.innerHTML = '<div class="spinner"></div>';
        document.body.appendChild(overlay);

        // ✅ FIX: Safety net — tự động xóa sau 20 giây phòng bị treo
        if (this._loadingTimeoutId) clearTimeout(this._loadingTimeoutId);
        this._loadingTimeoutId = setTimeout(() => {
            console.warn('[Utils] Loading overlay tự động đóng sau 20 giây (safety timeout)');
            this._forceHideLoading();
        }, 20000);
    },

    /**
     * ✅ FIX: hideLoading() an toàn — xóa overlay và reset counter
     */
    hideLoading() {
        this._loadingCount = Math.max(0, this._loadingCount - 1);

        // Chỉ xóa overlay khi counter về 0
        if (this._loadingCount <= 0) {
            this._forceHideLoading();
        }
    },

    /**
     * Xóa overlay ngay lập tức bất kể counter (dùng nội bộ + emergency)
     */
    _forceHideLoading() {
        this._loadingCount = 0;
        if (this._loadingTimeoutId) {
            clearTimeout(this._loadingTimeoutId);
            this._loadingTimeoutId = null;
        }
        // Xóa tất cả overlay (kể cả trường hợp có nhiều cái)
        document.querySelectorAll('#loadingOverlay, .loading-overlay').forEach(el => el.remove());
    },

    confirm(message) {
        return confirm(message);
    },

    debounce(func, wait = 300) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    throttle(func, limit = 300) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },

    formatNumber(num) {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    },

    truncate(text, length = 50) {
        if (text.length <= length) return text;
        return text.substring(0, length) + '...';
    },

    getUser() {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    },

    getToken() {
        return localStorage.getItem('token');
    },

    isLoggedIn() {
        return !!this.getToken();
    },

    requireAuth() {
        if (!this.isLoggedIn()) {
            window.location.href = 'login.html';
        }
    },

    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    },

    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('Đã sao chép!', 'success', 2000);
        } catch (err) {
            this.showToast('Không thể sao chép', 'error', 2000);
        }
    },

    generateId() {
        return Math.random().toString(36).substring(2, 9);
    },

    isValidEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    getPriorityColor(priority) {
        const colors = { 'high': 'danger', 'medium': 'warning', 'low': 'info' };
        return colors[priority] || 'gray';
    },

    getStatusColor(status) {
        const colors = {
            'completed': 'success',
            'in-progress': 'info',
            'pending': 'warning',
            'cancelled': 'danger'
        };
        return colors[status] || 'gray';
    },

    calculateXPProgress(currentXP, nextLevelXP) {
        return Math.min(100, Math.round((currentXP / nextLevelXP) * 100));
    },

    formatDuration(minutes) {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        if (hours === 0) return `${mins} phút`;
        if (mins === 0) return `${hours} giờ`;
        return `${hours}h ${mins}p`;
    },

    getDayName(dayIndex) {
        const days = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
        return days[dayIndex];
    },

    getMonthName(monthIndex) {
        const months = [
            'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4',
            'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8',
            'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
        ];
        return months[monthIndex];
    },

    getWeekDates(date = new Date()) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(d.setDate(diff));
        const dates = [];
        for (let i = 0; i < 7; i++) {
            const date = new Date(monday);
            date.setDate(monday.getDate() + i);
            dates.push(date);
        }
        return dates;
    }
};

// Toast styles
const toastStyles = `
    .toast {
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 16px 20px;
        border-radius: 8px;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 0.9rem;
        font-weight: 500;
        z-index: 10000;
        opacity: 0;
        transform: translateX(400px);
        transition: all 0.3s ease;
    }
    .toast.show { opacity: 1; transform: translateX(0); }
    .toast-success { background: #d1fae5; color: #065f46; border-left: 4px solid #10b981; }
    .toast-error { background: #fee2e2; color: #991b1b; border-left: 4px solid #ef4444; }
    .toast-warning { background: #fef3c7; color: #92400e; border-left: 4px solid #f59e0b; }
    .toast-info { background: #dbeafe; color: #1e40af; border-left: 4px solid #3b82f6; }
    .toast i { font-size: 1.2rem; }
`;

if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.textContent = toastStyles;
    document.head.appendChild(style);
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = utils;
}