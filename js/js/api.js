/**
 * TimeSkill — API Client (frontend/js/api.js)
 * ✅ FIX v2.2: Thêm timeout 15s để tránh loading vô tận khi mất mạng
 *
 * Load order trong HTML:
 *   <script src="js/config.js"></script>   ← cung cấp API_BASE_URL
 *   <script src="js/api.js"></script>
 */

class APIService {
    constructor() {
        this.baseURL = (typeof API_BASE_URL !== 'undefined')
            ? API_BASE_URL
            : 'https://timeskill-backend.onrender.com/api';

        // ✅ FIX: Timeout 45 giây — Render.com free tier cold start mất 30-60s
        this.timeout = 45000;
        this._serverAwake = false;
    }

    // ─── Core ─────────────────────────────────────────────────────────────
    /**
     * ✅ FIX: Render.com free tier ngủ sau 15 phút không dùng.
     * Gọi hàm này khi app khởi động để đánh thức server trước.
     * Cold start mất 30-60 giây → timeout phải >= 60s trong lúc wake.
     */
    async wakeServer() {
        if (this._serverAwake) return true;
        try {
            const controller = new AbortController();
            const wakeTimeout = setTimeout(() => controller.abort(), 60000); // 60s cho cold start
            const res = await fetch(this.baseURL.replace('/api', '') + '/api/health', {
                signal: controller.signal
            });
            clearTimeout(wakeTimeout);
            this._serverAwake = res.ok;
            return res.ok;
        } catch (e) {
            return false;
        }
    }


    async request(method, endpoint, data = null) {
        const token = this.getToken();
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        // ✅ FIX: AbortController để tự động hủy sau timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
            const res = await fetch(this.baseURL + endpoint, {
                method,
                headers,
                body: data ? JSON.stringify(data) : undefined,
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (res.status === 401) {
                this.logout();
                return { success: false, message: 'Phiên đăng nhập hết hạn' };
            }

            return await res.json();

        } catch (err) {
            clearTimeout(timeoutId);

            // ✅ FIX: Phân biệt lỗi timeout vs lỗi mạng khác
            if (err.name === 'AbortError') {
                console.error(`[API] TIMEOUT ${method} ${endpoint}`);
                return { success: false, message: 'Kết nối quá chậm, vui lòng thử lại' };
            }

            console.error(`[API] ${method} ${endpoint}:`, err.message);
            return { success: false, message: 'Lỗi kết nối server' };
        }
    }

    get(url)           { return this.request('GET',    url); }
    post(url, d)       { return this.request('POST',   url, d); }
    put(url, d)        { return this.request('PUT',    url, d); }
    patch(url, d)      { return this.request('PATCH',  url, d); }
    del(url, d)        { return this.request('DELETE', url, d); }

    // ─── Auth helpers ──────────────────────────────────────────────────────
    getToken()         { return localStorage.getItem('token'); }
    getUser()          { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } }
    isAuthenticated()  { return !!this.getToken(); }
    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    }

    // ─── AUTH ──────────────────────────────────────────────────────────────
    login(email, password)               { return this.post('/auth/login', { email, password }); }
    register(usernameOrObj, email, password, fullName) {
        const data = (typeof usernameOrObj === 'object') ? usernameOrObj : { username: usernameOrObj, email, password, fullName };
        return this.post('/auth/register', data);
    }
    getMe()                              { return this.get('/auth/me'); }
    updateProfile(data)                  { return this.put('/auth/update-profile', data); }
    changePassword(currentPassword, newPassword) { return this.put('/auth/change-password', { currentPassword, newPassword }); }

    // ─── TODO ──────────────────────────────────────────────────────────────
    getTodos(filters = {}) {
        const q = new URLSearchParams(filters).toString();
        return this.get('/todo' + (q ? '?' + q : ''));
    }
    getTodo(id)                          { return this.get(`/todo/${id}`); }
    createTodo(data)                     { return this.post('/todo', data); }
    updateTodo(id, data)                 { return this.put(`/todo/${id}`, data); }
    deleteTodo(id)                       { return this.del(`/todo/${id}`); }
    toggleTodo(id)                       { return this.patch(`/todo/${id}/toggle`); }
    getTodoStats()                       { return this.get('/todo/stats'); }
    getTodosByCalendar(start, end)       { return this.get(`/todo/calendar?startDate=${start}&endDate=${end}`); }
    addSubtask(todoId, data)             { return this.post(`/todo/${todoId}/subtask`, data); }
    updateSubtask(todoId, stId, data)    { return this.put(`/todo/${todoId}/subtask/${stId}`, data); }
    deleteSubtask(todoId, stId)          { return this.del(`/todo/${todoId}/subtask/${stId}`); }

    // ─── PLANNER ──────────────────────────────────────────────────────────
    getPlans()                           { return this.get('/planner'); }
    getCurrentPlan()                     { return this.get('/planner/current'); }
    createPlan(data)                     { return this.post('/planner', data); }
    updatePlan(id, data)                 { return this.put(`/planner/${id}`, data); }
    deletePlan(id)                       { return this.del(`/planner/${id}`); }
    submitSelfReview(id, data)           { return this.put(`/planner/${id}/self-review`, data); }

    // ─── TRACKER ──────────────────────────────────────────────────────────
    getStudyTracker()                    { return this.get('/tracker'); }
    getTrackerStats()                    { return this.get('/tracker/stats'); }
    calculateGPA()                       { return this.get('/tracker/gpa'); }
    addSubject(data)                     { return this.post('/tracker/subject', data); }
    updateSubject(id, data)              { return this.put(`/tracker/subject/${id}`, data); }
    deleteSubject(id)                    { return this.del(`/tracker/subject/${id}`); }
    addGrade(subjectId, data)            { return this.post(`/tracker/subject/${subjectId}/grade`, data); }
    addAssignment(data)                  { return this.post('/tracker/assignment', data); }
    updateAssignment(id, data)           { return this.put(`/tracker/assignment/${id}`, data); }
    deleteAssignment(id)                 { return this.del(`/tracker/assignment/${id}`); }

    // ─── ROUTINE ──────────────────────────────────────────────────────────
    getRoutines()                        { return this.get('/routine'); }
    getRoutineByDate(date)               { return this.get(`/routine/date/${date}`); }
    getRoutineStats()                    { return this.get('/routine/stats'); }
    createRoutine(data)                  { return this.post('/routine', data); }
    updateRoutine(id, data)              { return this.put(`/routine/${id}`, data); }
    deleteRoutine(id)                    { return this.del(`/routine/${id}`); }
    addRoutineActivity(rid, data)        { return this.post(`/routine/${rid}/activity`, data); }
    updateRoutineActivity(rid, aid, d)   { return this.put(`/routine/${rid}/activity/${aid}`, d); }
    deleteRoutineActivity(rid, aid)      { return this.del(`/routine/${rid}/activity/${aid}`); }
    updateMood(rid, data)                { return this.put(`/routine/${rid}/mood`, data); }
    toggleHabit(rid, hid)               { return this.patch(`/routine/${rid}/habit/${hid}/toggle`); }

    // ─── ACTIVITY ─────────────────────────────────────────────────────────
    getActivities(limit = 20)            { return this.get(`/activity?limit=${limit}`); }
    getActivityStats(days = 7)           { return this.get(`/activity/stats?days=${days}`); }

    // ─── GAMIFICATION ─────────────────────────────────────────────────────
    getGamificationStats()               { return this.get('/gamification/stats'); }
    addXP(amount, reason)                { return this.post('/gamification/xp', { amount, reason }); }
    addGems(amount)                      { return this.post('/gamification/gems', { amount }); }
    dailyCheckin()                       { return this.post('/gamification/checkin'); }
    checkIn()                            { return this.dailyCheckin(); }
    getLeaderboard(type='level', limit=50) { return this.get(`/gamification/leaderboard?type=${type}&limit=${limit}`); }
    usePowerUp(type)                     { return this.post('/gamification/powerup/use', { type }); }
    buyShopItem(itemType, itemId)        { return this.post('/gamification/shop/buy', { itemType, itemId }); }
    getAchievements(category)            { return this.get('/gamification/achievements' + (category ? `?category=${category}` : '')); }
    getUnlockedAchievements()            { return this.get('/gamification/achievements/unlocked'); }
    setFeaturedBadges(badgeIds)          { return this.put('/gamification/badges/featured', { badgeIds }); }

    // ─── SOCIAL ───────────────────────────────────────────────────────────
    getFriends()                         { return this.get('/social/friends'); }
    getPendingRequests()                 { return this.get('/social/friends/pending'); }
    sendFriendRequest(friendId)          { return this.post('/social/friends/request', { friendId }); }
    acceptFriendRequest(requestId)       { return this.put(`/social/friends/accept/${requestId}`); }
    rejectFriendRequest(requestId)       { return this.del(`/social/friends/reject/${requestId}`); }
    removeFriend(friendId)               { return this.del(`/social/friends/${friendId}`); }
    searchUsers(q, limit = 10)           { return this.get(`/social/search?query=${encodeURIComponent(q)}&limit=${limit}`); }
    getUserProfile(userId)               { return this.get(`/social/profile/${userId}`); }

    // ─── CHALLENGES ───────────────────────────────────────────────────────
    getChallenges(filters = {}) {
        const q = new URLSearchParams(filters).toString();
        return this.get('/challenges' + (q ? '?' + q : ''));
    }
    getChallenge(id)                     { return this.get(`/challenges/${id}`); }
    createChallenge(data)                { return this.post('/challenges', data); }
    updateChallenge(id, data)            { return this.put(`/challenges/${id}`, data); }
    deleteChallenge(id)                  { return this.del(`/challenges/${id}`); }
    joinChallenge(id)                    { return this.post(`/challenges/${id}/join`); }
    leaveChallenge(id)                   { return this.post(`/challenges/${id}/leave`); }
    updateChallengeProgress(id, p, s)    { return this.put(`/challenges/${id}/progress`, { progress: p, score: s }); }
    getChallengeLeaderboard(id)          { return this.get(`/challenges/${id}/leaderboard`); }

    // ─── STUDY ROOMS ──────────────────────────────────────────────────────
    getStudyRooms(filters = {}) {
        const q = new URLSearchParams(filters).toString();
        return this.get('/rooms' + (q ? '?' + q : ''));
    }
    getStudyRoom(id)                     { return this.get(`/rooms/${id}`); }
    createStudyRoom(data)                { return this.post('/rooms', data); }
    joinStudyRoom(id, task)              { return this.post(`/rooms/${id}/join`, { currentTask: task }); }
    leaveStudyRoom(id)                   { return this.post(`/rooms/${id}/leave`); }
    updateRoomStatus(id, status, task)   { return this.put(`/rooms/${id}/status`, { status, currentTask: task }); }
    endStudyRoom(id)                     { return this.post(`/rooms/${id}/end`); }
    deleteStudyRoom(id)                  { return this.del(`/rooms/${id}`); }

    // ─── NOTIFICATIONS ────────────────────────────────────────────────────
    getNotifications(limit = 20, skip = 0) { return this.get(`/notifications?limit=${limit}&skip=${skip}`); }
    getNotificationCount()               { return this.get('/notifications/count'); }
    markNotificationAsRead(id)           { return this.put(`/notifications/${id}/read`); }
    markAllNotificationsAsRead()         { return this.put('/notifications/read-all'); }
    deleteNotification(id)               { return this.del(`/notifications/${id}`); }
    getNotificationSettings()            { return this.get('/notifications/settings'); }
    updateNotificationSettings(data)     { return this.put('/notifications/settings', data); }

    // ─── FCM ──────────────────────────────────────────────────────────────
    registerFCMToken(token, device='android') { return this.post('/fcm/register', { token, device }); }
    removeFCMToken(token)                { return this.del('/fcm/token', { token }); }
    removeAllFCMTokens()                 { return this.del('/fcm/all-tokens'); }
    getRegisteredDevices()               { return this.get('/fcm/devices'); }

    // ─── AI ───────────────────────────────────────────────────────────────
    askAI(question, systemPrompt)        { return this.post('/ai/ask', { question, systemPrompt }); }

    // ─── WIDGET DATA ──────────────────────────────────────────────────────
    async getWidgetData() {
        const today = new Date().toISOString().split('T')[0];
        const [todosRes, routineRes, statsRes] = await Promise.allSettled([
            this.getTodos({ limit: 20 }),
            this.getRoutineByDate(today),
            this.getGamificationStats()
        ]);

        const todos   = todosRes.status  === 'fulfilled' ? (todosRes.value.data  || []) : [];
        const routine = routineRes.status === 'fulfilled' ? (routineRes.value.data || null) : null;
        const stats   = statsRes.status  === 'fulfilled' ? (statsRes.value.data  || {}) : {};

        const now = Date.now();
        const urgentDeadline = todos
            .filter(t => t.dueDate && t.status !== 'completed')
            .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
            .map(t => ({ ...t, msLeft: new Date(t.dueDate) - now }))
            .find(t => t.msLeft < 48 * 3600000) || null;

        const habits = (routine?.habits || [])
            .filter(h => !h.completed)
            .slice(0, 2);

        const nowTime = new Date().toTimeString().slice(0, 5);
        const nextActivity = (routine?.routines || [])
            .filter(r => !r.completed && r.time > nowTime)
            .sort((a, b) => a.time.localeCompare(b.time))[0] || null;

        return {
            success: true,
            data: {
                urgentDeadline,
                habits,
                nextActivity,
                streak: stats.streak?.current || 0,
                level:  stats.level || 1,
                updatedAt: new Date().toISOString()
            }
        };
    }
}

// Global instance
const api = new APIService();

if (typeof module !== 'undefined') module.exports = { APIService };
