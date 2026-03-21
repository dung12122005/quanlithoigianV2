/**
 * widget-bridge.js — FIX v2.3
 * Vị trí: frontend/js/widget-bridge.js
 *
 * ✅ FIX v2.3: Thay Capacitor Preferences (bị undefined) bằng
 *    cách lưu token trực tiếp vào SharedPreferences qua
 *    Capacitor.convertFileSrc hoặc native call khác.
 *
 * Vấn đề v2.2: window.Capacitor.Plugins.Preferences = undefined
 * → Plugin Preferences không được expose tự động
 * → Cần dùng @capacitor/preferences package import đúng cách
 *
 * Fix v2.3: Dùng dynamic import của Capacitor plugin
 */

const WidgetBridge = {

    _preferencesPlugin: null,

    // Lấy Preferences plugin (thử nhiều cách)
    async getPreferences() {
        if (this._preferencesPlugin) return this._preferencesPlugin;

        // Cách 1: window.Capacitor.Plugins (Android SDK tự expose)
        if (window.Capacitor?.Plugins?.Preferences) {
            this._preferencesPlugin = window.Capacitor.Plugins.Preferences;
            console.log('[WidgetBridge] Preferences via Plugins ✅');
            return this._preferencesPlugin;
        }

        // Cách 2: CapacitorCustomPlatform
        if (window.Capacitor?.Plugins?.Storage) {
            this._preferencesPlugin = window.Capacitor.Plugins.Storage;
            console.log('[WidgetBridge] Preferences via Storage plugin ✅');
            return this._preferencesPlugin;
        }

        // Cách 3: Dynamic import từ Capacitor bridge
        try {
            const cap = window.Capacitor;
            if (cap && cap.nativeCallback) {
                // Tạo wrapper gọi native trực tiếp
                this._preferencesPlugin = {
                    set: ({ key, value }) => new Promise((resolve, reject) => {
                        cap.nativeCallback('Preferences', 'set', { key, value }, resolve);
                    }),
                    get: ({ key }) => new Promise((resolve, reject) => {
                        cap.nativeCallback('Preferences', 'get', { key }, resolve);
                    }),
                    remove: ({ key }) => new Promise((resolve, reject) => {
                        cap.nativeCallback('Preferences', 'remove', { key }, resolve);
                    }),
                };
                console.log('[WidgetBridge] Preferences via nativeCallback ✅');
                return this._preferencesPlugin;
            }
        } catch(e) {}

        // Cách 4: Capacitor.Plugins sau khi ready
        try {
            await new Promise(r => setTimeout(r, 500));
            if (window.Capacitor?.Plugins?.Preferences) {
                this._preferencesPlugin = window.Capacitor.Plugins.Preferences;
                console.log('[WidgetBridge] Preferences via delayed check ✅');
                return this._preferencesPlugin;
            }
        } catch(e) {}

        console.warn('[WidgetBridge] Preferences plugin NOT available, log all plugins:',
            Object.keys(window.Capacitor?.Plugins || {}));
        return null;
    },

    async saveAuthForWidget(token, apiUrl) {
        if (!window.Capacitor?.isNativePlatform?.()) return;

        const url = apiUrl
            || (typeof AppConfig !== 'undefined' ? AppConfig.apiURL : '')
            || 'https://timeskill-backend.onrender.com/api';

        // Luôn lưu vào localStorage (backup)
        try {
            localStorage.setItem('widget_token', token);
            localStorage.setItem('widget_apiUrl', url);
        } catch(e) {}

        // Thử lưu qua Preferences plugin
        try {
            const Preferences = await this.getPreferences();
            if (Preferences) {
                await Preferences.set({ key: 'token',      value: token });
                await Preferences.set({ key: 'apiBaseUrl', value: url });
                console.log('[WidgetBridge] ✅ Token saved via Preferences, url:', url);
                return;
            }
        } catch(e) {
            console.warn('[WidgetBridge] Preferences.set error:', e);
        }

        // Fallback: Ghi qua Capacitor native bridge trực tiếp
        try {
            if (window.Capacitor?.nativeBridge) {
                window.Capacitor.nativeBridge.postMessage({
                    type: 'js.to.native',
                    callbackId: 'widget-token-save',
                    pluginId: 'Preferences',
                    methodName: 'set',
                    options: { key: 'token', value: token }
                });
                window.Capacitor.nativeBridge.postMessage({
                    type: 'js.to.native',
                    callbackId: 'widget-apiurl-save',
                    pluginId: 'Preferences',
                    methodName: 'set',
                    options: { key: 'apiBaseUrl', value: url }
                });
                console.log('[WidgetBridge] ✅ Token saved via nativeBridge');
            }
        } catch(e) {
            console.warn('[WidgetBridge] nativeBridge error:', e);
        }
    },

    async clearAuthForWidget() {
        if (!window.Capacitor?.isNativePlatform?.()) return;
        try {
            localStorage.removeItem('widget_token');
            localStorage.removeItem('widget_apiUrl');
            const Preferences = await this.getPreferences();
            if (Preferences) {
                await Preferences.remove({ key: 'token' });
                await Preferences.remove({ key: 'apiBaseUrl' });
            }
            console.log('[WidgetBridge] ✅ Token cleared');
        } catch(e) {}
    },

    async triggerUpdate() {
        if (!window.Capacitor?.isNativePlatform?.()) return;
        try {
            const token = localStorage.getItem('token');
            if (token && token !== 'undefined' && token !== 'null') {
                await this.saveAuthForWidget(
                    token,
                    typeof AppConfig !== 'undefined' ? AppConfig.apiURL : null
                );
            }
            console.log('[WidgetBridge] Widget update triggered');
        } catch(e) {}
    },

    hookApiActions() {
        if (typeof api === 'undefined') return;
        const methodsToHook = ['toggleTodo', 'createTodo', 'dailyCheckin', 'toggleHabit'];
        methodsToHook.forEach(method => {
            const original = api[method]?.bind(api);
            if (!original) return;
            api[method] = async (...args) => {
                const result = await original(...args);
                if (result?.success) setTimeout(() => this.triggerUpdate(), 500);
                return result;
            };
        });
        console.log('[WidgetBridge] ✅ API hooks installed');
    },

    // Debug: log tất cả Capacitor plugins có sẵn
    debugPlugins() {
        console.log('[WidgetBridge] isNative:', window.Capacitor?.isNativePlatform?.());
        console.log('[WidgetBridge] Plugins:', Object.keys(window.Capacitor?.Plugins || {}));
        console.log('[WidgetBridge] nativeBridge:', !!window.Capacitor?.nativeBridge);
        console.log('[WidgetBridge] nativeCallback:', !!window.Capacitor?.nativeCallback);
    }
};

// Auto-init
document.addEventListener('DOMContentLoaded', async () => {
    if (!window.Capacitor?.isNativePlatform?.()) return;

    WidgetBridge.debugPlugins();

    const token = localStorage.getItem('token');
    if (token && token !== 'undefined' && token !== 'null') {
        await WidgetBridge.saveAuthForWidget(
            token,
            typeof AppConfig !== 'undefined' ? AppConfig.apiURL : null
        );
    }

    WidgetBridge.hookApiActions();
});

if (typeof module !== 'undefined') module.exports = { WidgetBridge };
