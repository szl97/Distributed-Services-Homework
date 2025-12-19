package com.example;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class RestApplication {
    public static void main(String[] args) {
        SpringApplication.run(RestApplication.class, args);
        System.out.println("Spring RESTful 服务启动成功！");
        System.out.println("访问地址: http://localhost:8080/api/persons");
    }
}
