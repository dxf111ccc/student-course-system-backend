package com.example.course.controller;

import com.example.course.entity.Result;
import com.example.course.entity.User;
import com.example.course.service.UserService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/user")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/login")
    public Result<Map<String, Object>> login(@RequestBody User user, HttpSession session) {
        User u = userService.login(user.getUsername(), user.getPassword());
        if (u == null) {
            return Result.error("用户名或密码错误");
        }
        session.setAttribute("userId", u.getId());
        session.setAttribute("role", u.getRole());

        Map<String, Object> data = new HashMap<>();
        data.put("id", u.getId());
        data.put("username", u.getUsername());
        data.put("realName", u.getRealName());
        data.put("role", u.getRole());
        data.put("major", u.getMajor());
        return Result.success(data);
    }

    @PostMapping("/register")
    public Result<String> register(@RequestBody User user) {
        if (user.getUsername() == null || user.getPassword() == null) {
            return Result.error("用户名和密码不能为空");
        }
        boolean ok = userService.register(user);
        if (!ok) {
            return Result.error("用户名已存在");
        }
        return Result.success("注册成功");
    }

    @GetMapping("/info")
    public Result<User> info(HttpSession session) {
        Long userId = (Long) session.getAttribute("userId");
        if (userId == null) {
            return Result.error(401, "未登录");
        }
        User user = userService.getById(userId);
        if (user != null) {
            user.setPassword(null);
        }
        return Result.success(user);
    }

    @PostMapping("/logout")
    public Result<String> logout(HttpSession session) {
        session.invalidate();
        return Result.success("退出成功");
    }
}
