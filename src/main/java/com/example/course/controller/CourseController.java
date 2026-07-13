package com.example.course.controller;

import com.example.course.entity.Course;
import com.example.course.entity.Result;
import com.example.course.service.CourseService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/course")
public class CourseController {

    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    @GetMapping("/list")
    public Result<List<Course>> list(@RequestParam(required = false) String category) {
        List<Course> list;
        if (category != null && !category.isEmpty()) {
            list = courseService.listByCategory(category);
        } else {
            list = courseService.listAll();
        }
        return Result.success(list);
    }

    @GetMapping("/{id}")
    public Result<Course> detail(@PathVariable Long id) {
        Course course = courseService.getById(id);
        if (course == null) {
            return Result.error("课程不存在");
        }
        return Result.success(course);
    }

    @PostMapping("/add")
    public Result<String> add(@RequestBody Course course) {
        boolean ok = courseService.addCourse(course);
        return ok ? Result.success("添加成功") : Result.error("添加失败");
    }

    @DeleteMapping("/{id}")
    public Result<String> delete(@PathVariable Long id) {
        boolean ok = courseService.deleteCourse(id);
        return ok ? Result.success("删除成功") : Result.error("删除失败");
    }
}
