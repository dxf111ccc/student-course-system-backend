/**
 * auth.js - 登录注册模块
 * 调用 Spring Boot 后端认证接口
 */

const Auth = {
    currentUser: null,

    async init() {
        try {
            const res = await fetch('/api/user/info', { credentials: 'include' });
            const result = await res.json();
            if (result.code === 200 && result.data) {
                this.currentUser = {
                    id: result.data.id,
                    name: result.data.realName || result.data.username,
                    role: result.data.role === 'ADMIN' ? 'admin' : 'student',
                    college: result.data.major || ''
                };
                DB.setCurrentUser(this.currentUser);
                await DB.syncEnrollments();
                await this.enterApp();
            }
        } catch (e) {
            // 未登录
        }
    },

    showLogin() {
        document.getElementById('login-form').classList.remove('hidden');
        document.getElementById('register-form').classList.add('hidden');
    },

    showRegister() {
        document.getElementById('login-form').classList.add('hidden');
        document.getElementById('register-form').classList.remove('hidden');
    },

    async login() {
        const id = document.getElementById('login-id').value.trim();
        const password = document.getElementById('login-password').value;

        if (!id) {
            App.toast('请输入学号', 'error');
            return;
        }
        if (!password) {
            App.toast('请输入密码', 'error');
            return;
        }

        try {
            const res = await fetch('/api/user/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ username: id, password })
            });
            const result = await res.json();

            if (result.code !== 200) {
                App.toast(result.msg || '登录失败', 'error');
                return;
            }

            this.currentUser = {
                id: result.data.id,
                name: result.data.realName || result.data.username,
                role: result.data.role === 'ADMIN' ? 'admin' : 'student',
                college: result.data.major || ''
            };
            DB.setCurrentUser(this.currentUser);
            await DB.syncEnrollments();
            App.toast(`欢迎回来，${this.currentUser.name}！`, 'success');
            await this.enterApp();
        } catch (e) {
            App.toast('网络错误，请重试', 'error');
        }
    },

    async register() {
        const id = document.getElementById('reg-id').value.trim();
        const name = document.getElementById('reg-name').value.trim();
        const password = document.getElementById('reg-password').value;
        const password2 = document.getElementById('reg-password2').value;
        const college = document.getElementById('reg-college').value;

        if (!id) {
            App.toast('请输入学号', 'error');
            return;
        }
        if (!/^\w{3,20}$/.test(id)) {
            App.toast('学号应为3-20位字母/数字/下划线', 'error');
            return;
        }
        if (!name) {
            App.toast('请输入姓名', 'error');
            return;
        }
        if (!password || password.length < 6 || password.length > 20) {
            App.toast('密码长度应为6-20位', 'error');
            return;
        }
        if (password !== password2) {
            App.toast('两次输入的密码不一致', 'error');
            return;
        }
        if (!college) {
            App.toast('请选择学院', 'error');
            return;
        }

        const ok = await DB.addStudent({ id, name, password, college, role: 'student' });
        if (ok) {
            App.toast('注册成功，请登录', 'success');
            document.getElementById('reg-id').value = '';
            document.getElementById('reg-name').value = '';
            document.getElementById('reg-password').value = '';
            document.getElementById('reg-password2').value = '';
            document.getElementById('reg-college').value = '';
            this.showLogin();
        } else {
            App.toast('注册失败，用户名可能已存在', 'error');
        }
    },

    async logout() {
        try {
            await fetch('/api/user/logout', { method: 'POST', credentials: 'include' });
        } catch (e) {}
        this.currentUser = null;
        DB.clearCurrentUser();
        document.getElementById('auth-page').classList.remove('hidden');
        document.getElementById('app-page').classList.add('hidden');
        document.getElementById('login-password').value = '';
        App.toast('已安全登出', 'info');
    },

    async enterApp() {
        document.getElementById('auth-page').classList.add('hidden');
        document.getElementById('app-page').classList.remove('hidden');
        document.getElementById('nav-username').textContent = this.currentUser.name;
        const adminNav = document.getElementById('nav-admin');
        if (this.currentUser.role === 'admin') {
            adminNav.classList.remove('hidden');
        } else {
            adminNav.classList.add('hidden');
        }
        await App.navigate('courses');
    },

    isAdmin() {
        return this.currentUser && this.currentUser.role === 'admin';
    }
};

document.addEventListener('DOMContentLoaded', () => {
    Auth.init();
});
