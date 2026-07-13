package com.example.course.service;

import com.example.course.entity.Course;
import com.example.course.mapper.CourseMapper;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CourseService {

    private final CourseMapper courseMapper;

    public CourseService(CourseMapper courseMapper) {
        this.courseMapper = courseMapper;
    }

    public List<Course> listAll() {
        return courseMapper.findAll();
    }

    public List<Course> listByCategory(String category) {
        return courseMapper.findByCategory(category);
    }

    public Course getById(Long id) {
        return courseMapper.findById(id);
    }

    public boolean addCourse(Course course) {
        return courseMapper.insert(course) > 0;
    }

    public boolean deleteCourse(Long id) {
        return courseMapper.deleteById(id) > 0;
    }
}
