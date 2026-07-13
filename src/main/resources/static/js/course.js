/**
 * course.js - 课程展示与选课模块
 * 课程列表渲染、筛选搜索、课程详情、选课逻辑（容量/冲突检测）
 */

const Course = {
    // 当前筛选条件
    currentFilter: 'all',
    currentSearch: '',

    // 渲染课程列表（课程大厅）
    renderList() {
        const container = document.getElementById('course-list');
        let courses = DB.getCourses().filter(c => !c.rush); // 抢课课程不在大厅显示

        // 学院筛选
        if (this.currentFilter !== 'all') {
            courses = courses.filter(c => c.college === this.currentFilter);
        }

        // 搜索过滤
        if (this.currentSearch) {
            const kw = this.currentSearch.toLowerCase();
            courses = courses.filter(c =>
                c.name.toLowerCase().includes(kw) ||
                c.teacher.toLowerCase().includes(kw) ||
                c.college.toLowerCase().includes(kw)
            );
        }

        if (courses.length === 0) {
            container.innerHTML = '<div class="empty-state" style="grid-column:1/-1;padding:40px;"><div class="empty-icon">🔍</div><p>没有找到匹配的课程</p></div>';
            return;
        }

        const user = Auth.currentUser;
        container.innerHTML = courses.map(c => this.createCardHTML(c, user)).join('');
    },

    // 生成课程卡片 HTML
    createCardHTML(c, user) {
        const isEnrolled = user ? DB.isEnrolled(user.id, c.id) : false;
        const isFull = c.enrolled >= c.capacity;
        let statusClass = 'available';
        let statusText = '可选';
        if (isEnrolled) {
            statusClass = 'enrolled';
            statusText = '已选';
        } else if (isFull) {
            statusClass = 'full';
            statusText = '已满';
        }
        const progress = Math.min(100, Math.round((c.enrolled / c.capacity) * 100));

        return `
            <div class="course-card" onclick="Course.openModal('${c.id}')">
                <span class="status-badge ${statusClass}">${statusText}</span>
                <h3>${this.escapeHtml(c.name)}</h3>
                <div class="meta"><span class="meta-icon">👤</span>${this.escapeHtml(c.teacher)}</div>
                <div class="meta"><span class="meta-icon">🏫</span>${this.escapeHtml(c.college)}</div>
                <div class="meta"><span class="meta-icon">📅</span>${this.escapeHtml(c.time)}</div>
                <div class="meta"><span class="meta-icon">📍</span>${this.escapeHtml(c.location)}</div>
                <div class="meta"><span class="meta-icon">⭐</span>${c.credits} 学分</div>
                <div class="progress-bar">
                    <div class="progress-fill ${isFull ? 'full' : ''}" style="width:${progress}%"></div>
                </div>
                <div class="progress-text">${c.enrolled} / ${c.capacity} 人</div>
            </div>
        `;
    },

    // 筛选切换
    filter(college) {
        this.currentFilter = college;
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === college);
        });
        this.renderList();
    },

    // 搜索处理
    handleSearch() {
        this.currentSearch = document.getElementById('course-search').value.trim();
        this.renderList();
    },

    // 打开课程详情弹窗
    openModal(courseId) {
        const c = DB.getCourse(courseId);
        if (!c) return;
        const user = Auth.currentUser;
        const isEnrolled = user ? DB.isEnrolled(user.id, c.id) : false;
        const isFull = c.enrolled >= c.capacity;
        const hasConflict = user ? this.checkTimeConflict(user.id, c.id) : false;

        document.getElementById('modal-title').textContent = c.name;
        document.getElementById('modal-body').innerHTML = `
            <div class="detail-row">
                <div class="detail-label">课程编号</div>
                <div class="detail-value">${c.id}</div>
            </div>
            <div class="detail-row">
                <div class="detail-label">授课教师</div>
                <div class="detail-value">${this.escapeHtml(c.teacher)}</div>
            </div>
            <div class="detail-row">
                <div class="detail-label">所属学院</div>
                <div class="detail-value">${this.escapeHtml(c.college)}</div>
            </div>
            <div class="detail-row">
                <div class="detail-label">学分</div>
                <div class="detail-value">${c.credits}</div>
            </div>
            <div class="detail-row">
                <div class="detail-label">上课时间</div>
                <div class="detail-value">${this.escapeHtml(c.time)}</div>
            </div>
            <div class="detail-row">
                <div class="detail-label">上课地点</div>
                <div class="detail-value">${this.escapeHtml(c.location)}</div>
            </div>
            <div class="detail-row">
                <div class="detail-label">选课情况</div>
                <div class="detail-value">${c.enrolled} / ${c.capacity} 人 (${Math.round(c.enrolled/c.capacity*100)}%)</div>
            </div>
            <div class="desc-box">${this.escapeHtml(c.desc || '暂无简介')}</div>
            <div style="text-align:center;margin-top:20px;">
                ${isEnrolled
                    ? `<button class="btn btn-outline" onclick="Course.drop('${c.id}')">退课</button>`
                    : isFull
                        ? `<button class="btn" disabled>已满员</button>`
                        : hasConflict
                            ? `<button class="btn" disabled>时间冲突</button>`
                            : `<button class="btn btn-primary" onclick="Course.enroll('${c.id}')">立即选课</button>`
                }
            </div>
        `;
        document.getElementById('course-modal').classList.remove('hidden');
    },

    // 关闭弹窗
    closeModal() {
        document.getElementById('course-modal').classList.add('hidden');
    },

    // 选课
    async enroll(courseId) {
        const user = Auth.currentUser;
        if (!user) {
            App.toast('请先登录', 'error');
            return;
        }
        if (Auth.isAdmin()) {
            App.toast('管理员不能选课', 'error');
            return;
        }

        const c = DB.getCourse(courseId);
        if (!c) return;

        // 检查容量
        if (c.enrolled >= c.capacity) {
            App.toast('该课程已满员', 'error');
            this.closeModal();
            this.renderList();
            return;
        }

        // 检查是否已选
        if (DB.isEnrolled(user.id, courseId)) {
            App.toast('您已选择该课程', 'warning');
            return;
        }

        // 检查时间冲突
        if (this.checkTimeConflict(user.id, courseId)) {
            App.toast('与已选课程时间冲突', 'error');
            this.closeModal();
            return;
        }

        // 执行选课
        const ok = await DB.addEnrollment(user.id, courseId);
        if (ok) {
            App.toast(`成功选修《${c.name}》`, 'success');
            this.closeModal();
            this.renderList();
            // 如果在我的课表页面，刷新课表
            if (!document.getElementById('page-schedule').classList.contains('hidden')) {
                Enrollment.renderSchedule();
            }
        } else {
            App.toast('选课失败，可能已选或课程已满', 'error');
        }
    },

    // 退课
    async drop(courseId) {
        const user = Auth.currentUser;
        if (!user) return;

        const c = DB.getCourse(courseId);
        if (!c) return;

        if (confirm(`确定要退选《${c.name}》吗？`)) {
            const ok = await DB.removeEnrollment(user.id, courseId);
            if (ok) {
                App.toast(`已退选《${c.name}》`, 'info');
                this.closeModal();
                this.renderList();
                if (!document.getElementById('page-schedule').classList.contains('hidden')) {
                    Enrollment.renderSchedule();
                }
            }
        }
    },

    // 检查时间冲突
    checkTimeConflict(studentId, newCourseId) {
        const newCourse = DB.getCourse(newCourseId);
        if (!newCourse) return false;

        const enrollments = DB.getStudentEnrollments(studentId);
        for (const enr of enrollments) {
            if (enr.courseId === newCourseId) continue;
            const course = DB.getCourse(enr.courseId);
            if (!course) continue;
            if (this.isTimeOverlap(course.time, newCourse.time)) {
                return true;
            }
        }
        return false;
    },

    // 判断两个时间字符串是否冲突
    // 格式如 "周一 1-2节"
    isTimeOverlap(timeA, timeB) {
        const parse = (t) => {
            const m = t.match(/周([一二三四五六日])\s*(\d+)-(\d+)节/);
            if (!m) return null;
            const dayMap = {'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'日':7};
            return {
                day: dayMap[m[1]],
                start: parseInt(m[2]),
                end: parseInt(m[3])
            };
        };
        const a = parse(timeA);
        const b = parse(timeB);
        if (!a || !b) return false;
        if (a.day !== b.day) return false;
        // 区间重叠判断
        return Math.max(a.start, b.start) <= Math.min(a.end, b.end);
    },

    // HTML 转义防止 XSS
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};
