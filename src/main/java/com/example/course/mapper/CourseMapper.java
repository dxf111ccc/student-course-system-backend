package com.example.course.mapper;

import com.example.course.entity.Course;
import org.apache.ibatis.annotations.*;

import java.util.List;

@Mapper
public interface CourseMapper {

    @Select("SELECT * FROM courses WHERE status != 'CLOSED'")
    List<Course> findAll();

    @Select("SELECT * FROM courses WHERE id = #{id}")
    Course findById(Long id);

    @Select("SELECT * FROM courses WHERE category = #{category} AND status != 'CLOSED'")
    List<Course> findByCategory(String category);

    @Insert("INSERT INTO courses(course_code, course_name, teacher, credit, capacity, enrolled, category, description, schedule, status) " +
            "VALUES(#{courseCode}, #{courseName}, #{teacher}, #{credit}, #{capacity}, 0, #{category}, #{description}, #{schedule}, 'OPEN')")
    @Options(useGeneratedKeys = true, keyProperty = "id")
    int insert(Course course);

    @Update("UPDATE courses SET enrolled = enrolled + 1 WHERE id = #{id} AND enrolled < capacity")
    int incrementEnrolled(Long id);

    @Update("UPDATE courses SET enrolled = enrolled - 1 WHERE id = #{id} AND enrolled > 0")
    int decrementEnrolled(Long id);

    @Update("UPDATE courses SET status = CASE WHEN enrolled >= capacity THEN 'FULL' ELSE 'OPEN' END WHERE id = #{id}")
    int updateStatus(Long id);

    @Delete("DELETE FROM courses WHERE id = #{id}")
    int deleteById(Long id);
}
