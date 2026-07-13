package com.example.course.mapper;

import com.example.course.entity.Enrollment;
import org.apache.ibatis.annotations.*;

import java.util.List;

@Mapper
public interface EnrollmentMapper {

    @Select("SELECT e.*, c.course_name, c.course_code, c.credit, c.teacher " +
            "FROM enrollments e JOIN courses c ON e.course_id = c.id " +
            "WHERE e.student_id = #{studentId} AND e.status = 'ENROLLED'")
    List<Enrollment> findByStudentId(Long studentId);

    @Select("SELECT * FROM enrollments WHERE student_id = #{studentId} AND course_id = #{courseId} AND status = 'ENROLLED'")
    Enrollment findExisting(@Param("studentId") Long studentId, @Param("courseId") Long courseId);

    @Insert("INSERT INTO enrollments(student_id, course_id, status, enroll_time) " +
            "VALUES(#{studentId}, #{courseId}, 'ENROLLED', NOW())")
    @Options(useGeneratedKeys = true, keyProperty = "id")
    int insert(Enrollment enrollment);

    @Update("UPDATE enrollments SET status = 'DROPPED' WHERE id = #{id}")
    int dropById(Long id);

    @Select("SELECT COALESCE(SUM(c.credit), 0) FROM enrollments e JOIN courses c ON e.course_id = c.id " +
            "WHERE e.student_id = #{studentId} AND e.status = 'ENROLLED'")
    Integer sumCreditsByStudent(Long studentId);

    @Select("SELECT COUNT(*) FROM enrollments WHERE student_id = #{studentId} AND status = 'ENROLLED'")
    Integer countByStudent(Long studentId);

    @Update("UPDATE enrollments SET score = #{score}, status = 'COMPLETED' WHERE id = #{id}")
    int updateScore(@Param("id") Long id, @Param("score") Integer score);
}
