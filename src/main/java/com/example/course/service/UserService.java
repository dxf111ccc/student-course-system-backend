package com.example.course.service;

import com.example.course.entity.User;
import com.example.course.mapper.UserMapper;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    private final UserMapper userMapper;

    public UserService(UserMapper userMapper) {
        this.userMapper = userMapper;
    }

    public User login(String username, String password) {
        User user = userMapper.findByUsername(username);
        if (user != null && user.getPassword().equals(password)) {
            return user;
        }
        return null;
    }

    public boolean register(User user) {
        if (userMapper.findByUsername(user.getUsername()) != null) {
            return false;
        }
        user.setRole("STUDENT");
        return userMapper.insert(user) > 0;
    }

    public User getById(Long id) {
        return userMapper.findById(id);
    }
}
