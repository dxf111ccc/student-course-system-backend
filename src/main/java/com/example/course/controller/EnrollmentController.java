package com.example.course.controller;

import com.example.course.entity.Enrollment;
import com.example.course.entity.Result;
import com.example.course.service.EnrollmentService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/enrollment")
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @GetMapping("/my")
    public Result<List<Enrollment>> myEnrollments(HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        if (userId == null) {
            return Result.error(401, "未登录");
        }
        List<Enrollment> list = enrollmentService.listByStudent(userId);
        return Result.success(list);
    }

    @PostMapping("/enroll")
    public Result<String> enroll(@RequestParam Long courseId, HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        if (userId == null) {
            return Result.error(401, "未登录");
        }
        boolean ok = enrollmentService.enroll(userId, courseId);
        return ok ? Result.success("选课成功") : Result.error("选课失败，可能已选或已满");
    }

    @PostMapping("/drop")
    public Result<String> drop(@RequestParam Long enrollmentId, @RequestParam Long courseId, HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        if (userId == null) {
            return Result.error(401, "未登录");
        }
        enrollmentService.drop(enrollmentId, courseId);
        return Result.success("退课成功");
    }

    @GetMapping("/stats")
    public Result<Map<String, Integer>> stats(HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        if (userId == null) {
            return Result.error(401, "未登录");
        }
        Map<String, Integer> data = new HashMap<>();
        data.put("totalCredits", enrollmentService.getTotalCredits(userId));
        data.put("courseCount", enrollmentService.getEnrolledCount(userId));
        return Result.success(data);
    }
}
