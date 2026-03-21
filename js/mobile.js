/**
 * TimeSkill Mobile — mobile.js
 * ✅ FIX: Bỏ IP hardcode 192.168.1.3, dùng AppConfig.apiURL từ config.js
 *         App sẽ tự chọn đúng URL (local / production / emulator)
 */

// ── Hamburger menu ─────────────────────────────────────────────────────────
function initMobileMenu() {
    const topHeader = document.querySelector('.top-header') || document.querySelector('.topnav');
    if (!topHeader || document.querySelector('.hamburger-btn')) return;

    const btn = document.createElement('button');
    btn.className = 'hamburger-btn';
    btn.innerHTML = '<i class="fas fa-bars"></i>';
    btn.setAttribute('aria-label', 'Mở menu');
    btn.onclick = toggleMobileMenu;
    topHeader.prepend(btn);

    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    overlay.onclick = closeMobileMenu;
    document.body.appendChild(overlay);
}

function toggleMobileMenu() {
    document.querySelector('.sidebar')?.classList.toggle('open');
    document.querySelector('.sidebar-overlay')?.classList.toggle('active');
}

function closeMobileMenu() {
    document.querySelector('.sidebar')?.classList.remove('open');
    document.querySelector('.sidebar-overlay')?.classList.remove('active');
}

document.addEventListener('click', (e) => {
    if (e.target.closest('.sidebar-menu a')) setTimeout(closeMobileMenu, 150);
});

// ── Fix API URL ────────────────────────────────────────────────────────────
// ✅ FIX: Không hardcode IP nữa. AppConfig (config.js) đã tự detect đúng môi trường.
//         Hàm này chỉ cần đồng bộ api.baseURL với AppConfig.apiURL.
function fixApiUrl() {
    if (typeof api === 'undefined') return;
    if (typeof AppConfig === 'undefined') return;

    // AppConfig.apiURL đã xử lý đủ: production / local / emulator / localDevice
    if (api.baseURL !== AppConfig.apiURL) {
        api.baseURL = AppConfig.apiURL;
        console.log('[Mobile] API URL synced:', api.baseURL);
    }
}

// ── Back button (Android) ──────────────────────────────────────────────────
async function initBackButton() {
    if (!window.Capacitor?.isNativePlatform?.()) return;
    try {
        const { App } = await import('@capacitor/app');
        App.addListener('backButton', ({ canGoBack }) => {
            if (canGoBack) {
                window.history.back();
            } else {
                if (confirm('Thoát TimeSkill?')) App.exitApp();
            }
        });
    } catch (e) {}
}

// ── Splash Screen ──────────────────────────────────────────────────────────
async function hideSplash() {
    if (!window.Capacitor?.isNativePlatform?.()) return;
    try {
        const { SplashScreen } = await import('@capacitor/splash-screen');
        await SplashScreen.hide();
    } catch (e) {}
}

// ── Status Bar ─────────────────────────────────────────────────────────────
async function initStatusBar() {
    if (!window.Capacitor?.isNativePlatform?.()) return;
    try {
        const { StatusBar, Style } = await import('@capacitor/status-bar');
        await StatusBar.setStyle({ style: Style.Dark });
        await StatusBar.setBackgroundColor({ color: '#667eea' });
    } catch (e) {}
}

// ── Keyboard ───────────────────────────────────────────────────────────────
async function initKeyboard() {
    if (!window.Capacitor?.isNativePlatform?.()) return;
    try {
        const { Keyboard } = await import('@capacitor/keyboard');
        Keyboard.addListener('keyboardWillShow', (info) => {
            document.body.style.paddingBottom = info.keyboardHeight + 'px';
        });
        Keyboard.addListener('keyboardWillHide', () => {
            document.body.style.paddingBottom = '';
        });
    } catch (e) {}
}

// ── Khởi chạy ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    fixApiUrl();       // ← đồng bộ URL sau khi AppConfig + api đã load
    initBackButton();
    hideSplash();
    initStatusBar();
    initKeyboard();
});