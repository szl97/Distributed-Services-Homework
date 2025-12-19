package com.example;

import com.example.model.Person;
import com.example.service.PersonService;
import org.apache.dubbo.config.annotation.DubboReference;
import org.apache.dubbo.config.spring.context.annotation.EnableDubbo;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.stereotype.Component;

@SpringBootApplication
@EnableDubbo
public class ConsumerApplication {
    public static void main(String[] args) {
        SpringApplication.run(ConsumerApplication.class, args);
    }
}

@Component
class ConsumerRunner implements CommandLineRunner {

    @DubboReference(version = "1.0.0")
    private PersonService personService;

    @Override
    public void run(String... args) throws Exception {
        System.out.println("======= Dubbo RPC 调用测试 =======");

        Person person = personService.createPerson("张三", 25, true);
        System.out.println("创建Person成功: " + person.getName());

        String hello = personService.sayHello("张三");
        System.out.println("sayHello返回: " + hello);

        Person retrieved = personService.getPerson("张三");
        System.out.println("获取Person: name=" + retrieved.getName()
            + ", age=" + retrieved.getAge()
            + ", gender=" + retrieved.isGender());

        personService.setAge("张三", 26);
        Person updated = personService.getPerson("张三");
        System.out.println("修改后的年龄: " + updated.getAge());

        System.out.println("======= 测试完成 =======");
    }
}
