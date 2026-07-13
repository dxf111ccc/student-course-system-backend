package com.example.course.mapper;

import com.example.course.entity.User;
import org.apache.ibatis.annotations.*;

import java.util.List;

@Mapper
public interface UserMapper {

    @Select("SELECT * FROM users WHERE username = #{username}")
    User findByUsername(String username);

    @Select("SELECT * FROM users WHERE id = #{id}")
    User findById(Long id);

    @Insert("INSERT INTO users(username, password, real_name, role, major, create_time) " +
            "VALUES(#{username}, #{password}, #{realName}, #{role}, #{major}, NOW())")
    @Options(useGeneratedKeys = true, keyProperty = "id")
    int insert(User user);

    @Select("SELECT * FROM users WHERE role = 'STUDENT'")
    List<User> findAllStudents();
}
