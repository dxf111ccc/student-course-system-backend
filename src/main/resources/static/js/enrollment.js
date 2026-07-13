/**
 * enrollment.js - 我的课表与退课模块
 * 已选课程展示、退课、时间冲突检测、总学分统计
 */

const Enrollment = {
    // 渲染我的课表
    renderSchedule() {
        const user = Auth.currentUser;
        if (!user) return;

        const enrollments = DB.getStudentEnrollments(user.id);
        const container = document.getElementById('schedule-list');
        const emptyEl = document.getElementById('schedule-empty');

        if (enrollments.length === 0) {
            container.innerHTML = '';
            container.classList.add('hidden');
            emptyEl.classList.remove('hidden');
            this.updateStats(0, 0);
            return;
        }

        container.classList.remove('hidden');
        emptyEl.classList.add('hidden');

        // 获取课程详情并检查冲突
        const courses = enrollments.map(enr => {
            const c = DB.getCourse(enr.courseId);
            return c ? { ...c, enrollTime: enr.time } : null;
        }).filter(Boolean);

        // 标记冲突课程
        const conflictIds = new Set();
        for (let i = 0; i < courses.length; i++) {
            for (let j = i + 1; j < courses.length; j++) {
                if (Course.isTimeOverlap(courses[i].time, courses[j].time)) {
                    conflictIds.add(courses[i].id);
                    conflictIds.add(courses[j].id);
                }
            }
        }

        let totalCredits = 0;
        container.innerHTML = courses.map(c => {
            totalCredits += c.credits;
            const hasConflict = conflictIds.has(c.id);
            return `
                <div class="schedule-item">
                    <div class="course-info">
                        <h4>${Course.escapeHtml(c.name)}</h4>
                        <p>
                            ${hasConflict ? '<span class="conflict-badge">⚠ 时间冲突</span>' : ''}
                            ${Course.escapeHtml(c.teacher)} · ${Course.escapeHtml(c.time)} · ${Course.escapeHtml(c.location)}
                        </p>
                    </div>
                    <div class="course-credits">${c.credits} 学分</div>
                    <div class="actions">
                        <button class="btn btn-small btn-danger" onclick="Enrollment.drop('${c.id}')">退课</button>
                    </div>
                </div>
            `;
        }).join('');

        this.updateStats(courses.length, totalCredits);
    },

    // 更新统计信息
    updateStats(count, credits) {
        document.getElementById('schedule-count').textContent = count;
        document.getElementById('schedule-credits').textContent = credits;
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
                this.renderSchedule();
                if (!document.getElementById('page-courses').classList.contains('hidden')) {
                    Course.renderList();
                }
            }
        }
    }
};
