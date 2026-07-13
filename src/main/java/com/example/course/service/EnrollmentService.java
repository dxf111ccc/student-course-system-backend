package com.example.course.service;

import com.example.course.entity.Enrollment;
import com.example.course.mapper.CourseMapper;
import com.example.course.mapper.EnrollmentMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class EnrollmentService {

    private final EnrollmentMapper enrollmentMapper;
    private final CourseMapper courseMapper;

    public EnrollmentService(EnrollmentMapper enrollmentMapper, CourseMapper courseMapper) {
        this.enrollmentMapper = enrollmentMapper;
        this.courseMapper = courseMapper;
    }

    public List<Enrollment> listByStudent(Long studentId) {
        return enrollmentMapper.findByStudentId(studentId);
    }

    @Transactional
    public boolean enroll(Long studentId, Long courseId) {
        // 检查是否已选
        Enrollment existing = enrollmentMapper.findExisting(studentId, courseId);
        if (existing != null) {
            return false;
        }
        // 增加课程人数
        int rows = courseMapper.incrementEnrolled(courseId);
        if (rows == 0) {
            return false;
        }
        // 插入选课记录
        Enrollment e = new Enrollment();
        e.setStudentId(studentId);
        e.setCourseId(courseId);
        enrollmentMapper.insert(e);
        // 更新课程状态
        courseMapper.updateStatus(courseId);
        return true;
    }

    @Transactional
    public boolean drop(Long enrollmentId, Long courseId) {
        enrollmentMapper.dropById(enrollmentId);
        courseMapper.decrementEnrolled(courseId);
        courseMapper.updateStatus(courseId);
        return true;
    }

    public Integer getTotalCredits(Long studentId) {
        return enrollmentMapper.sumCreditsByStudent(studentId);
    }

    public Integer getEnrolledCount(Long studentId) {
        return enrollmentMapper.countByStudent(studentId);
    }
}
