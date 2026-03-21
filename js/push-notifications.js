/**
 * push-notifications.js
 * Xử lý Firebase push notification trong Capacitor app
 *
 * Thêm vào tất cả HTML pages:
 *   <script src="js/push-notifications.js"></script>
 *
 * Cài đặt Capacitor:
 *   npm install @capacitor/push-notifications
 *   npx cap sync android
 */

// ── Deep link map: type → trang HTML ─────────────────────────────────────────
const DEEPLINK_MAP = {
    todo:    'todolist.html',
    planner: 'planner.html',
    tracker: 'tracker.html',
    routine: 'routine.html',
    system:  'dashboard.html'
};

// ── Badge counter (lưu in-memory) ────────────────────────────────────────────
let _badgeCount = 0;

const PushNotifications = {

    // ── Khởi tạo (gọi sau khi user đăng nhập thành công) ─────────────────────
    async init() {
        // Chỉ chạy trên native app (Android/iOS)
        if (!window.Capacitor?.isNativePlatform?.()) {
            console.log('[Push] Không phải native app, bỏ qua');
            return;
        }

        try {
            const { PushNotifications: CapPush } = await import('@capacitor/push-notifications');
            const { Badge }                       = await import('@capawesome/capacitor-badge').catch(() => ({ Badge: null }));

            // 1. Xin quyền
            const permission = await CapPush.requestPermissions();
            if (permission.receive !== 'granted') {
                console.warn('[Push] User từ chối quyền notification');
                return;
            }

            // 2. Đăng ký FCM
            await CapPush.register();

            // 3. Nhận FCM token → gửi lên backend
            CapPush.addListener('registration', async (data) => {
                console.log('[Push] FCM Token nhận được:', data.value?.slice(0, 20) + '...');
                await this._sendTokenToBackend(data.value);
            });

            // 4. Lỗi đăng ký
            CapPush.addListener('registrationError', (err) => {
                console.error('[Push] Registration error:', err);
            });

            // 5. Nhận notification khi app đang MỞ (foreground)
            CapPush.addListener('pushNotificationReceived', (notification) => {
                console.log('[Push] Foreground notification:', notification.title);
                this._handleForeground(notification);
            });

            // 6. User TAP vào notification (app đang nền hoặc đóng)
            CapPush.addListener('pushNotificationActionPerformed', (action) => {
                console.log('[Push] Notification tapped:', action.notification.title);
                this._handleTap(action.notification);
            });

            // Lưu badge plugin nếu có
            this._badge = Badge;

            console.log('[Push] Đã khởi tạo xong ✅');
        } catch (err) {
            console.error('[Push] Init error:', err.message);
        }
    },

    // ── Gửi FCM token lên backend ─────────────────────────────────────────────
    async _sendTokenToBackend(fcmToken) {
        try {
            const token = localStorage.getItem('token');
            if (!token) return;

            const device = this._getDeviceType();
            const baseURL = (typeof api !== 'undefined' && api.baseURL) || 'http://localhost:5000/api';

            const res = await fetch(`${baseURL}/fcm/register`, {
                method:  'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ token: fcmToken, device })
            });

            const data = await res.json();
            if (data.success) {
                console.log('[Push] Token đã đăng ký với backend ✅');
                localStorage.setItem('fcmToken', fcmToken);
            }
        } catch (err) {
            console.warn('[Push] Không gửi được token lên backend:', err.message);
        }
    },

    // ── Xử lý notification khi app đang MỞ ───────────────────────────────────
    // Hiển thị toast in-app thay vì system notification
    _handleForeground(notification) {
        const { title, body, data } = notification;

        // Tạo toast in-app
        const toast = document.createElement('div');
        toast.style.cssText = `
            position:fixed; top:70px; left:50%; transform:translateX(-50%);
            background:#1f2937; color:#fff; border-radius:12px;
            padding:14px 20px; max-width:340px; width:90%;
            box-shadow:0 8px 24px rgba(0,0,0,.25);
            display:flex; align-items:flex-start; gap:12px;
            z-index:99999; animation:slideDown .3s ease;
            cursor:pointer;
        `;

        const iconMap = { todo:'📋', planner:'📅', tracker:'🎓', routine:'🗓', system:'🔔' };
        const icon    = iconMap[data?.type] || '🔔';

        toast.innerHTML = `
            <span style="font-size:1.5rem;flex-shrink:0">${icon}</span>
            <div style="flex:1;min-width:0">
                <div style="font-weight:700;font-size:.9rem;margin-bottom:3px">${title}</div>
                <div style="font-size:.8rem;opacity:.85;line-height:1.4">${body}</div>
            </div>
            <button onclick="this.closest('div[style]').remove()"
                    style="background:none;border:none;color:#9ca3af;font-size:1.1rem;cursor:pointer;padding:0;flex-shrink:0">×</button>
        `;

        // Inject animation
        if (!document.getElementById('pushToastStyle')) {
            const s = document.createElement('style');
            s.id = 'pushToastStyle';
            s.textContent = `@keyframes slideDown{from{opacity:0;transform:translateX(-50%) translateY(-20px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}`;
            document.head.appendChild(s);
        }

        document.body.appendChild(toast);

        // Tap toast → navigate
        toast.addEventListener('click', (e) => {
            if (e.target.tagName !== 'BUTTON') {
                this._navigate(data?.type);
                toast.remove();
            }
        });

        // Tự xóa sau 5 giây
        setTimeout(() => toast.remove?.(), 5000);

        // Tăng badge counter
        this._incrementBadge();
    },

    // ── Xử lý khi user TAP vào notification (background/closed) ──────────────
    _handleTap(notification) {
        const type = notification.data?.type || 'system';
        this._navigate(type);
        this._clearBadge();
    },

    // ── Deep link navigation ─────────────────────────────────────────────────
    _navigate(type) {
        const path = DEEPLINK_MAP[type] || 'dashboard.html';
        const currentPage = window.location.pathname.split('/').pop();

        if (currentPage !== path) {
            console.log('[Push] Navigate to:', path);
            window.location.href = path;
        }
    },

    // ── Badge management ─────────────────────────────────────────────────────
    async _incrementBadge() {
        _badgeCount++;
        if (this._badge) {
            try { await this._badge.set({ count: _badgeCount }); } catch {}
        }
    },

    async _clearBadge() {
        _badgeCount = 0;
        if (this._badge) {
            try { await this._badge.clear(); } catch {}
        }
    },

    // ── Detect device type ────────────────────────────────────────────────────
    _getDeviceType() {
        const ua = navigator.userAgent.toLowerCase();
        if (/iphone|ipad/.test(ua)) return 'ios';
        return 'android';
    },

    // ── Xóa FCM token khi logout ─────────────────────────────────────────────
    async unregister() {
        const fcmToken = localStorage.getItem('fcmToken');
        if (!fcmToken) return;

        try {
            const token   = localStorage.getItem('token');
            const baseURL = (typeof api !== 'undefined' && api.baseURL) || 'http://localhost:5000/api';

            await fetch(`${baseURL}/fcm/token`, {
                method:  'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ token: fcmToken })
            });

            localStorage.removeItem('fcmToken');
            console.log('[Push] Token đã xóa khi logout');
        } catch (err) {
            console.warn('[Push] Không xóa được token:', err.message);
        }
    }
};

// ── Auto-init khi DOM ready ───────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
    // Chỉ init nếu user đã đăng nhập
    if (localStorage.getItem('token')) {
        await PushNotifications.init();
    }
});

// ── Hook vào logout để unregister token ──────────────────────────────────────
// Ghi đè hàm logout của SidebarComponent nếu có
if (typeof SidebarComponent !== 'undefined') {
    const _origLogout = SidebarComponent.logout.bind(SidebarComponent);
    SidebarComponent.logout = async function () {
        await PushNotifications.unregister();
        _origLogout();
    };
}

// Export
window.PushNotifications = PushNotifications;