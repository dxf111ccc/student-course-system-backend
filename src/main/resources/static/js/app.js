/**
 * app.js - 主应用模块
 * 路由切换、抢课专区、管理员后台、个人中心、Toast 提示、工具函数
 */

const App = {
    // 当前页面
    currentPage: '',

    // 抢课定时器
    rushTimers: {},

    // 初始化应用
    init() {
        // 监听 ESC 关闭弹窗
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                Course.closeModal();
                this.closeEditModal();
            }
        });

        // 抢课开关联动
        const rushCheck = document.getElementById('edit-rush');
        if (rushCheck) {
            rushCheck.addEventListener('change', (e) => {
                document.getElementById('edit-rush-time-group').classList.toggle('hidden', !e.target.checked);
            });
        }
    },

    // 页面导航
    async navigate(page) {
        // 隐藏所有内容页
        document.querySelectorAll('.content-page').forEach(el => el.classList.add('hidden'));
        // 更新导航高亮
        document.querySelectorAll('.nav-menu a').forEach(a => a.classList.remove('active'));

        const pageEl = document.getElementById('page-' + page);
        if (pageEl) {
            pageEl.classList.remove('hidden');
            this.currentPage = page;
        }

        const navLink = document.querySelector(`.nav-menu a[data-page="${page}"]`);
        if (navLink) navLink.classList.add('active');

        // 关闭移动端菜单
        document.querySelector('.nav-menu').classList.remove('open');

        // 页面特定初始化
        switch (page) {
            case 'courses':
                await DB.syncCourses();
                Course.renderList();
                break;
            case 'schedule':
                await DB.syncEnrollments();
                Enrollment.renderSchedule();
                break;
            case 'rush':
                await DB.syncCourses();
                this.renderRush();
                break;
            case 'admin':
                if (!Auth.isAdmin()) {
                    App.toast('无权访问', 'error');
                    await this.navigate('courses');
                    return;
                }
                await DB.syncCourses();
                this.renderAdminCourses();
                break;
            case 'profile':
                this.loadProfile();
                break;
        }
    },

    // 移动端导航切换
    toggleNav() {
        document.querySelector('.nav-menu').classList.toggle('open');
    },

    // ==================== Toast 提示 ====================
    toast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const el = document.createElement('div');
        el.className = `toast ${type}`;
        el.textContent = message;
        container.appendChild(el);
        // 动画结束后移除
        setTimeout(() => {
            if (el.parentNode) el.parentNode.removeChild(el);
        }, 3000);
    },

    // ==================== 抢课专区 ====================
    renderRush() {
        const container = document.getElementById('rush-list');
        const courses = DB.getCourses().filter(c => c.rush);

        if (courses.length === 0) {
            container.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">📭</div><p>暂无抢课活动</p></div>';
            return;
        }

        container.innerHTML = courses.map(c => this.createRushCardHTML(c)).join('');

        // 启动倒计时
        this.clearRushTimers();
        courses.forEach(c => {
            this.startRushCountdown(c);
        });
    },

    createRushCardHTML(c) {
        const now = new Date().getTime();
        const rushTime = c.rushTime ? new Date(c.rushTime).getTime() : 0;
        const isStarted = now >= rushTime;
        const isFull = c.enrolled >= c.capacity;
        const user = Auth.currentUser;
        const isEnrolled = user ? DB.isEnrolled(user.id, c.id) : false;

        let badgeClass = isStarted ? (isFull ? 'success' : '') : 'waiting';
        let badgeText = isStarted ? (isFull ? '已抢完' : '正在抢课') : '即将开始';
        let countdownClass = isStarted ? '' : 'waiting';

        return `
            <div class="rush-card ${isStarted && !isFull ? 'active' : ''}" id="rush-card-${c.id}">
                <div class="rush-badge ${badgeClass}">${badgeText}</div>
                <h3>${Course.escapeHtml(c.name)}</h3>
                <div class="rush-teacher">${Course.escapeHtml(c.teacher)} · ${Course.escapeHtml(c.college)}</div>
                <div class="rush-countdown ${countdownClass}" id="rush-countdown-${c.id}">
                    ${isStarted ? '00:00:00' : this.formatCountdown(rushTime - now)}
                </div>
                <div class="rush-seats">
                    剩余名额：<strong id="rush-seats-${c.id}">${Math.max(0, c.capacity - c.enrolled)}</strong> / ${c.capacity}
                </div>
                <button class="btn btn-primary" id="rush-btn-${c.id}"
                    ${!isStarted || isFull || isEnrolled || Auth.isAdmin() ? 'disabled' : ''}
                    onclick="App.rushEnroll('${c.id}')">
                    ${isEnrolled ? '已抢到' : (isFull ? '已抢完' : (isStarted ? '立即抢课' : '等待开抢'))}
                </button>
            </div>
        `;
    },

    startRushCountdown(c) {
        const update = () => {
            const now = new Date().getTime();
            const rushTime = c.rushTime ? new Date(c.rushTime).getTime() : 0;
            const diff = rushTime - now;
            const card = document.getElementById(`rush-card-${c.id}`);
            if (!card) return;

            const countdownEl = document.getElementById(`rush-countdown-${c.id}`);
            const btnEl = document.getElementById(`rush-btn-${c.id}`);
            const seatsEl = document.getElementById(`rush-seats-${c.id}`);

            if (diff > 0) {
                // 未开始
                countdownEl.textContent = this.formatCountdown(diff);
            } else {
                // 已开始
                countdownEl.textContent = '00:00:00';
                countdownEl.classList.remove('waiting');
                const course = DB.getCourse(c.id);
                const isFull = course.enrolled >= course.capacity;
                const user = Auth.currentUser;
                const isEnrolled = user ? DB.isEnrolled(user.id, c.id) : false;

                // 更新徽章
                const badge = card.querySelector('.rush-badge');
                if (isFull) {
                    badge.className = 'rush-badge success';
                    badge.textContent = '已抢完';
                } else {
                    badge.className = 'rush-badge';
                    badge.textContent = '正在抢课';
                    card.classList.add('active');
                }

                // 更新按钮
                if (!isEnrolled && !isFull && !Auth.isAdmin()) {
                    btnEl.disabled = false;
                    btnEl.textContent = '立即抢课';
                } else if (isEnrolled) {
                    btnEl.disabled = true;
                    btnEl.textContent = '已抢到';
                } else if (isFull) {
                    btnEl.disabled = true;
                    btnEl.textContent = '已抢完';
                }

                // 模拟实时名额变化
                if (!isFull && Math.random() > 0.7) {
                    const remaining = Math.max(0, course.capacity - course.enrolled);
                    seatsEl.textContent = remaining;
                }
            }
        };
        update();
        this.rushTimers[c.id] = setInterval(update, 1000);
    },

    clearRushTimers() {
        Object.values(this.rushTimers).forEach(t => clearInterval(t));
        this.rushTimers = {};
    },

    formatCountdown(ms) {
        if (ms <= 0) return '00:00:00';
        const totalSec = Math.floor(ms / 1000);
        const h = Math.floor(totalSec / 3600);
        const m = Math.floor((totalSec % 3600) / 60);
        const s = totalSec % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    },

    // 抢课操作（带动画效果）
    async rushEnroll(courseId) {
        const user = Auth.currentUser;
        if (!user || Auth.isAdmin()) return;

        const c = DB.getCourse(courseId);
        if (!c) return;

        const btn = document.getElementById(`rush-btn-${courseId}`);
        btn.disabled = true;
        btn.textContent = '抢课中...';
        btn.classList.add('rush-anim');

        // 模拟网络延迟
        await new Promise(r => setTimeout(r, 600 + Math.random() * 800));
        btn.classList.remove('rush-anim');

        if (c.enrolled >= c.capacity) {
            App.toast('手慢了，名额已被抢完！', 'error');
            btn.textContent = '已抢完';
            this.renderRush();
            return;
        }

        if (Course.checkTimeConflict(user.id, courseId)) {
            App.toast('与已选课程时间冲突', 'error');
            btn.disabled = false;
            btn.textContent = '立即抢课';
            return;
        }

        const ok = await DB.addEnrollment(user.id, courseId);
        if (ok) {
            App.toast(`🎉 抢课成功！《${c.name}》`, 'success');
            btn.textContent = '已抢到';
            // 播放成功效果
            const card = document.getElementById(`rush-card-${courseId}`);
            card.style.borderColor = 'var(--success)';
            setTimeout(() => {
                this.renderRush();
            }, 800);
        } else {
            App.toast('抢课失败', 'error');
            btn.disabled = false;
            btn.textContent = '立即抢课';
        }
    },

    // ==================== 管理员后台 ====================
    switchAdminTab(tab) {
        document.querySelectorAll('.admin-tabs .tab-btn').forEach(b => b.classList.remove('active'));
        event.target.classList.add('active');

        document.querySelectorAll('.admin-panel').forEach(p => p.classList.add('hidden'));
        document.getElementById('admin-tab-' + tab).classList.remove('hidden');

        if (tab === 'courses') this.renderAdminCourses();
        else if (tab === 'records') this.renderAdminRecords();
        else if (tab === 'stats') this.renderAdminStats();
    },

    renderAdminCourses() {
        const container = document.getElementById('admin-course-list');
        const courses = DB.getCourses();
        container.innerHTML = `
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>编号</th>
                        <th>课程名</th>
                        <th>教师</th>
                        <th>学院</th>
                        <th>学分</th>
                        <th>容量</th>
                        <th>已选</th>
                        <th>时间</th>
                        <th>操作</th>
                    </tr>
                </thead>
                <tbody>
                    ${courses.map(c => `
                        <tr>
                            <td>${c.id}</td>
                            <td>${Course.escapeHtml(c.name)}</td>
                            <td>${Course.escapeHtml(c.teacher)}</td>
                            <td>${Course.escapeHtml(c.college)}</td>
                            <td>${c.credits}</td>
                            <td>${c.capacity}</td>
                            <td>${c.enrolled}</td>
                            <td>${Course.escapeHtml(c.time)}</td>
                            <td class="actions">
                                <button class="btn btn-small btn-outline" onclick="App.editCourse('${c.id}')">编辑</button>
                                <button class="btn btn-small btn-danger" onclick="App.deleteCourse('${c.id}')">删除</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    renderAdminRecords() {
        const container = document.getElementById('admin-records-list');
        const enrollments = DB.getEnrollments();
        const students = DB.getStudents();
        const courses = DB.getCourses();

        container.innerHTML = `
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>序号</th>
                        <th>学号</th>
                        <th>姓名</th>
                        <th>课程编号</th>
                        <th>课程名</th>
                        <th>选课时间</th>
                    </tr>
                </thead>
                <tbody>
                    ${enrollments.map((e, i) => {
                        const s = students.find(st => st.id === e.studentId) || {};
                        const c = courses.find(co => co.id === e.courseId) || {};
                        return `
                            <tr>
                                <td>${i + 1}</td>
                                <td>${e.studentId}</td>
                                <td>${Course.escapeHtml(s.name || '-')}</td>
                                <td>${e.courseId}</td>
                                <td>${Course.escapeHtml(c.name || '-')}</td>
                                <td>${new Date(e.time).toLocaleString()}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;
    },

    renderAdminStats() {
        const container = document.getElementById('admin-stats');
        const courses = DB.getCourses();
        const maxEnrolled = Math.max(...courses.map(c => c.enrolled), 1);

        container.innerHTML = `
            <h3 style="margin-bottom:16px;">各课程选课人数统计</h3>
            <div class="stats-chart">
                ${courses.map(c => {
                    const height = Math.max(4, Math.round((c.enrolled / maxEnrolled) * 200));
                    return `
                        <div class="chart-bar-wrapper">
                            <div class="chart-bar" style="height:${height}px;" data-value="${c.enrolled}"></div>
                            <div class="chart-label">${Course.escapeHtml(c.name).replace('🔥 ','').substring(0,6)}</div>
                        </div>
                    `;
                }).join('')}
            </div>
            <p style="font-size:13px;color:var(--text-secondary);">
                总计 ${courses.length} 门课程，${DB.getEnrollments().length} 条选课记录
            </p>
        `;
    },

    // 显示课程编辑弹窗
    showCourseEdit() {
        document.getElementById('edit-modal-title').textContent = '添加课程';
        document.getElementById('edit-course-id').value = '';
        document.getElementById('edit-name').value = '';
        document.getElementById('edit-teacher').value = '';
        document.getElementById('edit-credits').value = '2';
        document.getElementById('edit-capacity').value = '50';
        document.getElementById('edit-college').value = '计算机学院';
        document.getElementById('edit-time').value = '';
        document.getElementById('edit-location').value = '';
        document.getElementById('edit-desc').value = '';
        document.getElementById('edit-rush').checked = false;
        document.getElementById('edit-rush-time-group').classList.add('hidden');
        document.getElementById('edit-rush-time').value = '';
        document.getElementById('edit-modal').classList.remove('hidden');
    },

    editCourse(id) {
        const c = DB.getCourse(id);
        if (!c) return;
        document.getElementById('edit-modal-title').textContent = '编辑课程';
        document.getElementById('edit-course-id').value = c.id;
        document.getElementById('edit-name').value = c.name;
        document.getElementById('edit-teacher').value = c.teacher;
        document.getElementById('edit-credits').value = c.credits;
        document.getElementById('edit-capacity').value = c.capacity;
        document.getElementById('edit-college').value = c.college;
        document.getElementById('edit-time').value = c.time;
        document.getElementById('edit-location').value = c.location;
        document.getElementById('edit-desc').value = c.desc || '';
        document.getElementById('edit-rush').checked = !!c.rush;
        document.getElementById('edit-rush-time-group').classList.toggle('hidden', !c.rush);
        if (c.rushTime) {
            const d = new Date(c.rushTime);
            // 格式化为 datetime-local: YYYY-MM-DDTHH:mm
            const pad = n => String(n).padStart(2, '0');
            document.getElementById('edit-rush-time').value =
                `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        } else {
            document.getElementById('edit-rush-time').value = '';
        }
        document.getElementById('edit-modal').classList.remove('hidden');
    },

    saveCourse() {
        const id = document.getElementById('edit-course-id').value;
        const name = document.getElementById('edit-name').value.trim();
        const teacher = document.getElementById('edit-teacher').value.trim();
        const credits = parseFloat(document.getElementById('edit-credits').value);
        const capacity = parseInt(document.getElementById('edit-capacity').value);
        const college = document.getElementById('edit-college').value;
        const time = document.getElementById('edit-time').value.trim();
        const location = document.getElementById('edit-location').value.trim();
        const desc = document.getElementById('edit-desc').value.trim();
        const isRush = document.getElementById('edit-rush').checked;
        const rushTimeVal = document.getElementById('edit-rush-time').value;

        if (!name || !teacher || isNaN(credits) || isNaN(capacity) || !college || !time || !location) {
            App.toast('请填写所有必填项', 'error');
            return;
        }

        const course = {
            id: id || DB.generateId('C'),
            name, teacher, credits, capacity, college, time, location, desc,
            rush: isRush,
            rushTime: isRush && rushTimeVal ? new Date(rushTimeVal).toISOString() : null,
            enrolled: id ? (DB.getCourse(id)?.enrolled || 0) : 0
        };

        DB.saveCourse(course);
        App.toast(id ? '课程已更新' : '课程已添加', 'success');
        this.closeEditModal();
        this.renderAdminCourses();
    },

    deleteCourse(id) {
        const c = DB.getCourse(id);
        if (!c) return;
        if (confirm(`确定删除课程《${c.name}》吗？相关选课记录也会被清除。`)) {
            DB.deleteCourse(id);
            App.toast('课程已删除', 'info');
            this.renderAdminCourses();
        }
    },

    closeEditModal() {
        document.getElementById('edit-modal').classList.add('hidden');
    },

    resetData() {
        if (confirm('确定要重置所有数据吗？这将恢复到初始状态，且无法撤销！')) {
            DB.resetAll();
            App.toast('数据已重置', 'success');
            this.renderAdminCourses();
        }
    },

    // ==================== 个人中心 ====================
    loadProfile() {
        const user = Auth.currentUser;
        if (!user) return;
        const student = DB.getStudent(user.id);
        if (!student) return;

        document.getElementById('profile-avatar').textContent = student.name.charAt(0);
        document.getElementById('profile-name').textContent = student.name;
        document.getElementById('profile-id').textContent = '学号：' + student.id;
        document.getElementById('profile-college').textContent = '学院：' + student.college;

        document.getElementById('profile-edit-name').value = student.name;
        document.getElementById('profile-edit-college').value = student.college;

        // 清空密码框
        document.getElementById('profile-old-pwd').value = '';
        document.getElementById('profile-new-pwd').value = '';
        document.getElementById('profile-new-pwd2').value = '';
    },

    saveProfile() {
        const user = Auth.currentUser;
        if (!user) return;

        const name = document.getElementById('profile-edit-name').value.trim();
        const college = document.getElementById('profile-edit-college').value;

        if (!name) {
            App.toast('姓名不能为空', 'error');
            return;
        }

        const students = DB.getStudents();
        const idx = students.findIndex(s => s.id === user.id);
        if (idx >= 0) {
            students[idx].name = name;
            students[idx].college = college;
            DB.saveStudents(students);

            // 更新当前用户缓存
            user.name = name;
            user.college = college;
            DB.setCurrentUser(user);
            Auth.currentUser = user;
            document.getElementById('nav-username').textContent = name;

            this.loadProfile();
            App.toast('资料已保存', 'success');
        }
    },

    changePassword() {
        const user = Auth.currentUser;
        if (!user) return;

        const oldPwd = document.getElementById('profile-old-pwd').value;
        const newPwd = document.getElementById('profile-new-pwd').value;
        const newPwd2 = document.getElementById('profile-new-pwd2').value;

        if (!oldPwd || !newPwd || !newPwd2) {
            App.toast('请填写所有密码项', 'error');
            return;
        }
        if (newPwd.length < 6 || newPwd.length > 20) {
            App.toast('新密码长度应为6-20位', 'error');
            return;
        }
        if (newPwd !== newPwd2) {
            App.toast('两次输入的新密码不一致', 'error');
            return;
        }

        const students = DB.getStudents();
        const idx = students.findIndex(s => s.id === user.id);
        if (idx >= 0) {
            if (students[idx].password !== oldPwd) {
                App.toast('原密码错误', 'error');
                return;
            }
            students[idx].password = newPwd;
            DB.saveStudents(students);

            document.getElementById('profile-old-pwd').value = '';
            document.getElementById('profile-new-pwd').value = '';
            document.getElementById('profile-new-pwd2').value = '';
            App.toast('密码修改成功', 'success');
        }
    }
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
