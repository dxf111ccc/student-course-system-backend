/**
 * data.js - API 数据层
 * 调用 Spring Boot 后端接口，维护内存缓存
 */

const API_BASE = '';

const DB = {
    _courses: [],
    _enrollments: [],
    _user: null,

    async init() {
        await this.syncCourses();
        await this.syncEnrollments();
    },

    async syncCourses() {
        try {
            const res = await fetch(`${API_BASE}/api/course/list`);
            const result = await res.json();
            if (result.code === 200) {
                this._courses = (result.data || []).map(c => ({
                    id: String(c.id),
                    name: c.courseName,
                    teacher: c.teacher,
                    credits: c.credit,
                    capacity: c.capacity,
                    enrolled: c.enrolled,
                    college: c.category,
                    time: c.schedule,
                    location: '教学楼',
                    desc: c.description,
                    rush: false,
                    rushTime: null
                }));
            }
        } catch (e) {
            console.error('sync courses failed', e);
        }
    },

    async syncEnrollments() {
        try {
            const res = await fetch(`${API_BASE}/api/enrollment/my`, { credentials: 'include' });
            const result = await res.json();
            if (result.code === 200) {
                this._enrollments = (result.data || []).map(e => ({
                    studentId: String(e.studentId),
                    courseId: String(e.courseId),
                    time: e.enrollTime,
                    enrollmentId: String(e.id)
                }));
            } else {
                this._enrollments = [];
            }
        } catch (e) {
            this._enrollments = [];
        }
    },

    getCourses() {
        return this._courses;
    },

    getCourse(id) {
        return this._courses.find(c => c.id === String(id));
    },

    getEnrollments() {
        return this._enrollments;
    },

    getStudentEnrollments(studentId) {
        return this._enrollments.filter(e => e.studentId === String(studentId));
    },

    isEnrolled(studentId, courseId) {
        return this._enrollments.some(e => e.studentId === String(studentId) && e.courseId === String(courseId));
    },

    async addEnrollment(studentId, courseId) {
        try {
            const res = await fetch(`${API_BASE}/api/enrollment/enroll?courseId=${courseId}`, {
                method: 'POST',
                credentials: 'include'
            });
            const result = await res.json();
            if (result.code === 200) {
                await this.syncCourses();
                await this.syncEnrollments();
                return true;
            }
            return false;
        } catch (e) {
            return false;
        }
    },

    async removeEnrollment(studentId, courseId) {
        try {
            const enr = this._enrollments.find(e => e.studentId === String(studentId) && e.courseId === String(courseId));
            if (!enr) return false;
            const res = await fetch(`${API_BASE}/api/enrollment/drop?enrollmentId=${enr.enrollmentId}&courseId=${courseId}`, {
                method: 'POST',
                credentials: 'include'
            });
            const result = await res.json();
            if (result.code === 200) {
                await this.syncCourses();
                await this.syncEnrollments();
                return true;
            }
            return false;
        } catch (e) {
            return false;
        }
    },

    getCurrentUser() {
        return this._user;
    },

    setCurrentUser(user) {
        this._user = user;
    },

    clearCurrentUser() {
        this._user = null;
        this._enrollments = [];
    },

    getStudent(id) {
        if (this._user && this._user.id === id) return this._user;
        return null;
    },

    async addStudent(student) {
        try {
            const res = await fetch(`${API_BASE}/api/user/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: student.id,
                    password: student.password,
                    realName: student.name,
                    major: student.college
                })
            });
            const result = await res.json();
            return result.code === 200;
        } catch (e) {
            return false;
        }
    },

    resetAll() {
        this._courses = [];
        this._enrollments = [];
        this._user = null;
    },

    generateId(prefix = 'ID') {
        return prefix + Date.now().toString(36) + Math.random().toString(36).substr(2, 4).toUpperCase();
    }
};
