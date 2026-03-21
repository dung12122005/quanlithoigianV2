/**
 * Shared Sidebar Component for TimeSkill
 * Sử dụng component này trên tất cả các trang để đảm bảo navigation nhất quán
 */

const SidebarComponent = {
    /**
     * Render sidebar HTML
     * @param {string} activePage - Page hiện tại để highlight (dashboard, todo, planner, routine, tracker, study, gamification, social, rooms, challenges, buddy)
     * @param {object} user - User object với thông tin: fullName, username, email, level, xp, gems, streak
     * @returns {string} HTML string
     */
    render(activePage = 'dashboard', user = null) {
        const menuItems = [
            {
                group: 'CORE FEATURES',
                items: [
                    { id: 'dashboard', icon: 'fa-home', text: 'Dashboard', href: 'dashboard.html' },
                    { id: 'todo', icon: 'fa-tasks', text: 'Todo List', href: 'todolist.html' },
                    { id: 'planner', icon: 'fa-calendar-week', text: 'Weekly Planner', href: 'planner.html' },
                    { id: 'routine', icon: 'fa-clock', text: 'Daily Routine', href: 'routine.html' },
                    { id: 'tracker', icon: 'fa-graduation-cap', text: 'Study Tracker', href: 'tracker.html' },
                    { id: 'study', icon: 'fa-brain', text: 'Study Focus ⚡', href: 'study.html' }
                ]
            },
            {
                group: 'SOCIAL & GAMING',
                items: [
                    { id: 'gamification',  icon: 'fa-trophy',        text: 'Gamification',  href: 'gamification.html' },
                    { id: 'achievements',  icon: 'fa-medal',          text: 'Achievements',  href: 'achievements.html' },
                    { id: 'social',        icon: 'fa-users',          text: 'Friends',       href: 'social.html' },
                    { id: 'rooms',         icon: 'fa-door-open',      text: 'Study Rooms',   href: 'rooms.html' },
                    { id: 'challenges',    icon: 'fa-flag-checkered', text: 'Challenges',    href: 'challenges.html' }
                ]
            },
            {
                group: 'TÀI KHOẢN',
                items: [
                    { id: 'profile',  icon: 'fa-user-circle', text: 'Hồ Sơ',   href: 'profile.html' },
                    { id: 'settings', icon: 'fa-cog',         text: 'Cài Đặt', href: 'settings.html' }
                ]
            }
        ];

        let sidebarHTML = `
        <aside class="sidebar">
            <div class="sidebar-logo">
                <i class="fas fa-clock"></i>
                <span>TimeSkill</span>
            </div>
            
            <nav class="sidebar-nav">
        `;

        // Render menu groups
        menuItems.forEach((group, groupIndex) => {
            if (group.group) {
                sidebarHTML += `<div class="menu-group-label">${group.group}</div>`;
            }

            sidebarHTML += `<ul class="sidebar-menu">`;
            
            group.items.forEach(item => {
                const isActive = activePage === item.id ? 'active' : '';
                sidebarHTML += `
                    <li>
                        <a href="${item.href}" class="${isActive}">
                            <i class="fas ${item.icon}"></i>
                            <span>${item.text}</span>
                        </a>
                    </li>
                `;
            });

            sidebarHTML += `</ul>`;
        });

        sidebarHTML += `</nav>`;

        // User section
        if (user) {
            const initial = (user.fullName || user.username || 'U').charAt(0).toUpperCase();
            const displayName = user.fullName || user.username || 'User';
            const email = user.email || '';
            const level  = user.level || 1;
            const xp     = user.xp || 0;
            const nextXP = user.nextLevelXP || 1000;
            const gems   = user.gems !== undefined ? user.gems : '';
            const streak = user.streak?.current || user.streak || 0;
            const xpPct  = nextXP > 0 ? Math.min(100, Math.round(xp / nextXP * 100)) : 0;

            sidebarHTML += `
            <div class="sidebar-user">
                <div class="user-info">
                    <div class="user-avatar" id="userAvatar">${initial}</div>
                    <div class="user-details">
                        <div class="user-name" id="userName">${displayName}</div>
                        <div class="user-email" id="userEmail">${email}</div>
                    </div>
                </div>

                <div class="user-stats">
                    <div class="stat-item" title="Level hiện tại">
                        <i class="fas fa-trophy"></i>
                        <span id="sidebarLevel">Lv.${level}</span>
                    </div>
                    ${gems !== '' ? `
                    <div class="stat-item" title="Gems">
                        <i class="fas fa-gem" style="color:#f59e0b"></i>
                        <span id="sidebarGems">${gems}</span>
                    </div>` : ''}
                    ${streak > 0 ? `
                    <div class="stat-item" title="Streak ngày liên tiếp">
                        <i class="fas fa-fire" style="color:#ef4444"></i>
                        <span id="sidebarStreak">${streak}</span>
                    </div>` : ''}
                </div>

                <!-- XP Progress bar -->
                <div style="padding:0 4px;margin:8px 0">
                    <div style="display:flex;justify-content:space-between;font-size:.68rem;color:rgba(255,255,255,.55);margin-bottom:4px">
                        <span id="sidebarXP">${xp} XP</span>
                        <span>Lv.${level + 1}: ${nextXP} XP</span>
                    </div>
                    <div style="background:rgba(255,255,255,.15);border-radius:99px;height:5px;overflow:hidden">
                        <div id="sidebarXPBar" style="background:linear-gradient(90deg,#f59e0b,#fbbf24);width:${xpPct}%;height:100%;border-radius:99px;transition:width .5s"></div>
                    </div>
                </div>

                <button class="logout-btn" onclick="SidebarComponent.logout()">
                    <i class="fas fa-sign-out-alt"></i> Đăng xuất
                </button>
            </div>
            `;
        }

        sidebarHTML += `</aside>`;

        return sidebarHTML;
    },

    /**
     * Inject sidebar vào page
     * @param {string} activePage - Page ID hiện tại
     * @param {object} user - User object
     */
    inject(activePage, user = null) {
        const sidebarHTML = this.render(activePage, user);
        document.body.insertAdjacentHTML('afterbegin', sidebarHTML);
        // Tự động load gamification stats thực từ API sau 500ms
        setTimeout(() => this.refreshStats(), 500);
    },

    /**
     * Load gamification stats thực từ API và cập nhật sidebar
     */
    async refreshStats() {
        try {
            if (typeof api === 'undefined' || !api.isAuthenticated()) return;
            const res = await api.getGamificationStats();
            if (!res.success) return;
            const s = res.data;
            const el = (id) => document.getElementById(id);
            if (el('sidebarLevel'))  el('sidebarLevel').textContent  = 'Lv.' + (s.level || 1);
            if (el('sidebarGems'))   el('sidebarGems').textContent   = s.gems || 0;
            if (el('sidebarStreak')) el('sidebarStreak').textContent = s.streak?.current || 0;
            if (el('sidebarXP'))     el('sidebarXP').textContent     = (s.xp || 0) + ' XP';
            if (el('sidebarXPBar')) {
                const pct = s.nextLevelXP > 0
                    ? Math.min(100, Math.round((s.xp || 0) / s.nextLevelXP * 100))
                    : 0;
                el('sidebarXPBar').style.width = pct + '%';
            }
        } catch(e) { /* silent fail */ }
    },

    /**
     * Logout handler
     */
    logout() {
        if (confirm('Bạn có chắc muốn đăng xuất?')) {
            if (typeof api !== 'undefined') {
                api.logout();
            } else {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = 'login.html';
            }
        }
    },

    /**
     * Update user info trong sidebar (nếu đã render)
     * @param {object} user - Updated user object
     */
    updateUser(user) {
        const userNameEl = document.getElementById('userName');
        const userEmailEl = document.getElementById('userEmail');
        const userAvatarEl = document.getElementById('userAvatar');

        if (userNameEl) userNameEl.textContent = user.fullName || user.username;
        if (userEmailEl) userEmailEl.textContent = user.email;
        if (userAvatarEl) {
            const initial = (user.fullName || user.username).charAt(0).toUpperCase();
            userAvatarEl.textContent = initial;
        }
    }
};

// Mobile menu toggle
function toggleMobileSidebar() {
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
        sidebar.classList.toggle('open');
    }
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SidebarComponent;
}