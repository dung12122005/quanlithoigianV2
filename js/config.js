/**
 * TimeSkill - Cấu hình URL Backend
 * ============================================
 * ✅ FIX v2.2: Sửa lỗi detect môi trường sai trên điện thoại thật
 *
 * ⚙️  CHỈ CẦN SỬA ĐÂY KHI DEPLOY:
 *   → Thay URL trong dòng "production" bằng URL Render.com của bạn
 *
 * 🛠️  KHI TEST LOCAL VỚI ANDROID STUDIO EMULATOR:
 *   → Đổi FORCE_ENV = 'emulator'
 *
 * 🛠️  KHI TEST VỚI ĐIỆN THOẠI THẬT (cùng WiFi):
 *   → Đổi FORCE_ENV = 'localDevice' và sửa IP trong localDevice
 *
 * 🚀  KHI DÙNG SERVER RENDER.COM (production):
 *   → Đổi FORCE_ENV = 'production'  ← ĐÂY LÀ FIX CHÍNH
 */

const AppConfig = (() => {
    // ── 0. [TUỲ CHỌN] Ép môi trường để debug nhanh ──────────────────────────
    // Bỏ comment 1 trong các dòng dưới khi cần test:
    // const FORCE_ENV = 'emulator';      // Android Studio Emulator
    // const FORCE_ENV = 'localDevice';   // Điện thoại thật cùng WiFi

    // ✅ FIX: Tự động detect môi trường – không ép cứng FORCE_ENV
    //   → Browser localhost: dùng local (http://localhost:5000)
    //   → Netlify/domain thật: dùng production (Render.com)
    //   → APK Android (điện thoại thật): dùng production
    //   → APK Android (emulator): dùng emulator
    // Nếu cần debug thủ công, bỏ comment 1 dòng bên dưới:
    // const FORCE_ENV = 'emulator';
    // const FORCE_ENV = 'localDevice';
    // const FORCE_ENV = 'production';
    const FORCE_ENV = null;   // null = tự detect

    // ── 1. URL backend theo môi trường ──────────────────────────────────────
    const BACKEND_URLS = {
        // 🔴 SỬA URL NÀY sau khi deploy lên Render:
        production: 'https://timeskill-backend.onrender.com/api',

        // Khi chạy local trên browser (giữ nguyên):
local: 'http://localhost:5000/api',
        // Android emulator kết nối về máy tính host (KHÔNG đổi):
        emulator: 'http://10.0.2.2:5000/api',

        // Android thật - SỬA IP này = IP máy tính của bạn (ipconfig / ifconfig):
        localDevice: 'http://192.168.1.3:5000/api',
    };

    // ── 2. Tự động detect môi trường ────────────────────────────────────────
    function detectEnvironment() {
        // Nếu có FORCE_ENV → dùng luôn (để debug)
        if (FORCE_ENV) {
            console.log(`[Config] ⚡ FORCE_ENV = ${FORCE_ENV}`);
            return FORCE_ENV;
        }

        const isCapacitor = !!(window.Capacitor?.isNativePlatform?.());
        const hostname = window.location.hostname;

        if (isCapacitor) {
            const ua = navigator.userAgent;
            const isEmulator = (
                /sdk_gphone/i.test(ua) ||
                /google_sdk/i.test(ua) ||
                /emulator/i.test(ua) ||
                /generic/i.test(ua) ||
                /Android SDK/i.test(ua) ||
                hostname === '10.0.2.2' ||
                hostname === '10.0.3.2'
            );

            if (isEmulator) {
                console.log('[Config] Detected: Android Emulator');
                return 'emulator';
            }

            // ✅ FIX: Điện thoại thật chạy Capacitor → hostname = "localhost"
            // KHÔNG thể kết nối IP máy tính → phải dùng production (Render.com)
            // Nếu muốn test local WiFi: đặt FORCE_ENV = 'localDevice' ở trên
            console.log('[Config] Detected: Physical Device → using production');
            return 'production';
        }

        // Browser
        const isProduction =
            hostname.includes('netlify.app') ||
            hostname.includes('render.com') ||
            hostname.includes('vercel.app') ||
            hostname.includes('github.io') ||
            hostname.includes('timeskill') ||
            (!hostname.includes('localhost') &&
             !hostname.includes('127.0.0.1') &&
             !hostname.includes('192.168'));

        if (isProduction) {
            console.log('[Config] Detected: Production (browser)');
            return 'production';
        }

        console.log('[Config] Detected: Local (browser)');
        return 'local';
    }

    // ── 3. Lấy API URL ───────────────────────────────────────────────────────
    const env = detectEnvironment();
    const apiURL = BACKEND_URLS[env] || BACKEND_URLS.production;

    console.log(`[Config] Environment : ${env}`);
    console.log(`[Config] API URL     : ${apiURL}`);
    console.log(`[Config] Capacitor   : ${!!(window.Capacitor?.isNativePlatform?.())}`);

    return {
        apiURL,
        env,
        isProduction: env === 'production',
        isNative: !!(window.Capacitor?.isNativePlatform?.()),
        appVersion: '2.2.0',
    };
})();

// Gán vào global để api.js dùng
const API_BASE_URL = AppConfig.apiURL;