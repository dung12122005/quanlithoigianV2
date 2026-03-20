/**
 * deeplink.js — Xử lý deep link cho Android (Capacitor)
 *
 * Deep link format:  timeskill://open?page=dashboard
 * App Links format:  https://timeskill.app/go?page=dashboard
 *
 * Load trong tất cả HTML pages:
 *   <script src="js/deeplink.js"></script>
 *
 * Setup Android (AndroidManifest.xml) cần có intent-filter — xem hướng dẫn cuối file.
 */

const PAGE_MAP = {
    dashboard:    'dashboard.html',
    todo:         'todolist.html',
    planner:      'planner.html',
    routine:      'routine.html',
    tracker:      'tracker.html',
    study:        'study.html',
    gamification: 'gamification.html',
    achievements: 'achievements.html',
    social:       'social.html',
    rooms:        'rooms.html',
    challenges:   'challenges.html',
    profile:      'profile.html',
    settings:     'settings.html',
};

const DeepLink = {

    async init() {
        // Chỉ chạy trên native Capacitor app
        if (!window.Capacitor?.isNativePlatform?.()) return;

        try {
            const { App } = await import('@capacitor/app');

            // Bắt deep link khi app đang MỞ
            App.addListener('appUrlOpen', (data) => {
                console.log('[DeepLink] URL received:', data.url);
                this._handle(data.url);
            });

            // Bắt deep link khi app vừa được MỞ TỪ ĐẦU bởi link
            const launchUrl = await App.getLaunchUrl();
            if (launchUrl?.url) {
                console.log('[DeepLink] Launch URL:', launchUrl.url);
                this._handle(launchUrl.url);
            }

            console.log('[DeepLink] Initialized ✅');
        } catch (e) {
            console.warn('[DeepLink] Init failed:', e.message);
        }
    },

    _handle(url) {
        if (!url) return;

        let page = null;

        try {
            const parsed = new URL(url);

            // Format 1: timeskill://open?page=dashboard
            if (parsed.protocol === 'timeskill:') {
                page = parsed.searchParams.get('page');
            }

            // Format 2: https://timeskill.app/go?page=dashboard
            if (parsed.hostname === 'timeskill.app' || parsed.pathname.startsWith('/go')) {
                page = parsed.searchParams.get('page');
            }

            // Format 3: https://timeskill.netlify.app/go?page=dashboard
            if (parsed.pathname.startsWith('/go')) {
                page = parsed.searchParams.get('page');
            }
        } catch (e) {
            // URL parse failed — thử extract thủ công
            const match = url.match(/[?&]page=([^&]+)/);
            if (match) page = match[1];
        }

        if (!page) {
            console.warn('[DeepLink] No page param found in:', url);
            return;
        }

        const target = PAGE_MAP[page.toLowerCase()];
        if (!target) {
            console.warn('[DeepLink] Unknown page:', page);
            return;
        }

        const current = window.location.pathname.split('/').pop();
        if (current === target) {
            console.log('[DeepLink] Already on target page');
            return;
        }

        // Cần login trước không?
        const token = localStorage.getItem('token');
        if (!token && target !== 'login.html') {
            sessionStorage.setItem('returnUrl', target);
            window.location.href = 'login.html';
            return;
        }

        console.log('[DeepLink] Navigating to:', target);
        window.location.href = target;
    },

    /**
     * Tạo deep link để share
     * @param {string} page - Tên page (dashboard, todo, ...)
     * @param {string} baseUrl - Web URL gốc (mặc định dùng origin hiện tại)
     * @returns {{ web: string, android: string }}
     */
    createLink(page, baseUrl = null) {
        const base = baseUrl || window.location.origin;
        return {
            web:     `${base}/go.html?page=${page}`,
            android: `timeskill://open?page=${page}`,
        };
    },

    /**
     * Copy deep link vào clipboard và hiện toast
     */
    async copyLink(page) {
        const links = this.createLink(page);
        const url = window.Capacitor?.isNativePlatform?.() ? links.android : links.web;
        try {
            await navigator.clipboard.writeText(url);
            this._toast('🔗 Đã sao chép link!');
        } catch {
            prompt('Copy link này:', url);
        }
    },

    _toast(msg) {
        const t = document.createElement('div');
        t.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#1f2937;color:#fff;padding:12px 20px;border-radius:12px;font-size:.85rem;z-index:99999;box-shadow:0 4px 20px rgba(0,0,0,.3)';
        t.textContent = msg;
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 2500);
    }
};

// Auto-init khi DOM sẵn sàng
document.addEventListener('DOMContentLoaded', () => DeepLink.init());

window.DeepLink = DeepLink;

/*
 * ══════════════════════════════════════════════════════════════════
 *  HƯỚNG DẪN CẤU HÌNH ANDROID
 * ══════════════════════════════════════════════════════════════════
 *
 *  1. Mở file:
 *     android/app/src/main/AndroidManifest.xml
 *
 *  2. Thêm intent-filter vào <activity> (cùng chỗ với intent-filter hiện tại):
 *
 *     <!-- Custom URL scheme: timeskill://open?page=xxx -->
 *     <intent-filter>
 *         <action android:name="android.intent.action.VIEW" />
 *         <category android:name="android.intent.category.DEFAULT" />
 *         <category android:name="android.intent.category.BROWSABLE" />
 *         <data android:scheme="timeskill" android:host="open" />
 *     </intent-filter>
 *
 *     <!-- App Links (HTTPS): https://timeskill.netlify.app/go?page=xxx -->
 *     <intent-filter android:autoVerify="true">
 *         <action android:name="android.intent.action.VIEW" />
 *         <category android:name="android.intent.category.DEFAULT" />
 *         <category android:name="android.intent.category.BROWSABLE" />
 *         <data android:scheme="https"
 *               android:host="timeskill.netlify.app"
 *               android:pathPrefix="/go" />
 *     </intent-filter>
 *
 *  3. Sync lại: npx cap sync android
 *
 *  4. Test deep link trên emulator/thiết bị:
 *     adb shell am start -W -a android.intent.action.VIEW \
 *       -d "timeskill://open?page=dashboard" com.timeskill.app
 *
 * ══════════════════════════════════════════════════════════════════
 */