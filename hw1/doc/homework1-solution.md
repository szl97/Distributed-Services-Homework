# 作业1: 服务开发和调用 - 完整解答

## 公共部分：Person 类定义

```java
package com.example.model;

import java.io.Serializable;

public class Person implements Serializable {
    private static final long serialVersionUID = 1L;
    
    private String name;
    private int age;
    private boolean gender;
    
    // 无参构造函数
    public Person() {}
    
    // 全参构造函数
    public Person(String name, int age, boolean gender) {
        this.name = name;
        this.age = age;
        this.gender = gender;
    }
    
    // Getter 和 Setter 方法
    public String getName() {
        return name;
    }
    
    public void setName(String name) {
        this.name = name;
    }
    
    public int getAge() {
        return age;
    }
    
    public void setAge(int age) {
        this.age = age;
    }
    
    public boolean isGender() {
        return gender;
    }
    
    public void setGender(boolean gender) {
        this.gender = gender;
    }
    
    // sayHello 方法
    public String sayHello() {
        return "Hello world! " + name;
    }
}
```

---

## 一、基于 Apache Dubbo 的 RPC 服务

### 1.1 项目结构

```
dubbo-demo/
├── dubbo-api/                 # 接口模块
│   ├── pom.xml
│   └── src/main/java/
│       └── com/example/
│           ├── model/Person.java
│           └── service/PersonService.java
├── dubbo-provider/            # 服务提供者
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/example/
│       │   ├── service/PersonServiceImpl.java
│       │   └── ProviderApplication.java
│       └── resources/
│           └── application.yml
└── dubbo-consumer/            # 服务消费者
    ├── pom.xml
    └── src/main/
        ├── java/com/example/
        │   └── ConsumerApplication.java
        └── resources/
            └── application.yml
```

### 1.2 API 模块

**pom.xml (dubbo-api)**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 
         http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    
    <groupId>com.example</groupId>
    <artifactId>dubbo-api</artifactId>
    <version>1.0.0</version>
    <packaging>jar</packaging>
    
    <properties>
        <maven.compiler.source>17</maven.compiler.source>
        <maven.compiler.target>17</maven.compiler.target>
    </properties>
</project>
```

**PersonService.java (服务接口)**
```java
package com.example.service;

import com.example.model.Person;

public interface PersonService {
    
    // 创建Person
    Person createPerson(String name, int age, boolean gender);
    
    // 获取Person信息
    Person getPerson(String name);
    
    // 调用sayHello方法
    String sayHello(String name);
    
    // 设置属性
    void setName(String oldName, String newName);
    void setAge(String name, int age);
    void setGender(String name, boolean gender);
}
```

### 1.3 服务提供者 (Provider)

**pom.xml (dubbo-provider)**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 
         http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    
    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.2.0</version>
    </parent>
    
    <groupId>com.example</groupId>
    <artifactId>dubbo-provider</artifactId>
    <version>1.0.0</version>
    
    <properties>
        <java.version>17</java.version>
        <dubbo.version>3.2.0</dubbo.version>
    </properties>
    
    <dependencies>
        <!-- API模块 -->
        <dependency>
            <groupId>com.example</groupId>
            <artifactId>dubbo-api</artifactId>
            <version>1.0.0</version>
        </dependency>
        
        <!-- Spring Boot -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter</artifactId>
        </dependency>
        
        <!-- Dubbo Spring Boot Starter -->
        <dependency>
            <groupId>org.apache.dubbo</groupId>
            <artifactId>dubbo-spring-boot-starter</artifactId>
            <version>${dubbo.version}</version>
        </dependency>
        
        <!-- Zookeeper 注册中心 -->
        <dependency>
            <groupId>org.apache.dubbo</groupId>
            <artifactId>dubbo-dependencies-zookeeper-curator5</artifactId>
            <version>${dubbo.version}</version>
            <type>pom</type>
        </dependency>
    </dependencies>
</project>
```

**PersonServiceImpl.java (服务实现)**
```java
package com.example.service;

import com.example.model.Person;
import org.apache.dubbo.config.annotation.DubboService;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@DubboService(version = "1.0.0")
public class PersonServiceImpl implements PersonService {
    
    // 模拟数据存储
    private Map<String, Person> personMap = new ConcurrentHashMap<>();
    
    @Override
    public Person createPerson(String name, int age, boolean gender) {
        Person person = new Person(name, age, gender);
        personMap.put(name, person);
        System.out.println("创建Person: " + name);
        return person;
    }
    
    @Override
    public Person getPerson(String name) {
        return personMap.get(name);
    }
    
    @Override
    public String sayHello(String name) {
        Person person = personMap.get(name);
        if (person != null) {
            return person.sayHello();
        }
        return "Hello world! " + name;
    }
    
    @Override
    public void setName(String oldName, String newName) {
        Person person = personMap.remove(oldName);
        if (person != null) {
            person.setName(newName);
            personMap.put(newName, person);
        }
    }
    
    @Override
    public void setAge(String name, int age) {
        Person person = personMap.get(name);
        if (person != null) {
            person.setAge(age);
        }
    }
    
    @Override
    public void setGender(String name, boolean gender) {
        Person person = personMap.get(name);
        if (person != null) {
            person.setGender(gender);
        }
    }
}
```

**ProviderApplication.java (启动类)**
```java
package com.example;

import org.apache.dubbo.config.spring.context.annotation.EnableDubbo;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@EnableDubbo
public class ProviderApplication {
    public static void main(String[] args) {
        SpringApplication.run(ProviderApplication.class, args);
        System.out.println("Dubbo Provider 启动成功！");
    }
}
```

**application.yml (Provider配置)**
```yaml
server:
  port: 8081

spring:
  application:
    name: dubbo-provider

dubbo:
  application:
    name: dubbo-provider
  protocol:
    name: dubbo
    port: 20880
  registry:
    address: zookeeper://127.0.0.1:2181
    # 如果没有Zookeeper，可以使用直连模式
    # address: N/A
```

### 1.4 服务消费者 (Consumer)

**pom.xml (dubbo-consumer)**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 
         http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    
    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.2.0</version>
    </parent>
    
    <groupId>com.example</groupId>
    <artifactId>dubbo-consumer</artifactId>
    <version>1.0.0</version>
    
    <properties>
        <java.version>17</java.version>
        <dubbo.version>3.2.0</dubbo.version>
    </properties>
    
    <dependencies>
        <!-- API模块 -->
        <dependency>
            <groupId>com.example</groupId>
            <artifactId>dubbo-api</artifactId>
            <version>1.0.0</version>
        </dependency>
        
        <!-- Spring Boot -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter</artifactId>
        </dependency>
        
        <!-- Dubbo Spring Boot Starter -->
        <dependency>
            <groupId>org.apache.dubbo</groupId>
            <artifactId>dubbo-spring-boot-starter</artifactId>
            <version>${dubbo.version}</version>
        </dependency>
        
        <!-- Zookeeper 注册中心 -->
        <dependency>
            <groupId>org.apache.dubbo</groupId>
            <artifactId>dubbo-dependencies-zookeeper-curator5</artifactId>
            <version>${dubbo.version}</version>
            <type>pom</type>
        </dependency>
    </dependencies>
</project>
```

**ConsumerApplication.java (消费者启动类)**
```java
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
        
        // 1. 创建Person
        Person person = personService.createPerson("张三", 25, true);
        System.out.println("创建Person成功: " + person.getName());
        
        // 2. 调用sayHello
        String hello = personService.sayHello("张三");
        System.out.println("sayHello返回: " + hello);
        
        // 3. 获取Person信息
        Person retrieved = personService.getPerson("张三");
        System.out.println("获取Person: name=" + retrieved.getName() 
            + ", age=" + retrieved.getAge() 
            + ", gender=" + retrieved.isGender());
        
        // 4. 修改属性
        personService.setAge("张三", 26);
        Person updated = personService.getPerson("张三");
        System.out.println("修改后的年龄: " + updated.getAge());
        
        System.out.println("======= 测试完成 =======");
    }
}
```

**application.yml (Consumer配置)**
```yaml
server:
  port: 8082

spring:
  application:
    name: dubbo-consumer

dubbo:
  application:
    name: dubbo-consumer
  registry:
    address: zookeeper://127.0.0.1:2181
```

### 1.5 运行步骤

1. 启动 Zookeeper (端口2181)
2. 启动 Provider: `mvn spring-boot:run`
3. 启动 Consumer: `mvn spring-boot:run`

---

## 二、基于 Java Spring 的 RESTful 服务

### 2.1 项目结构

```
spring-rest-demo/
├── pom.xml
└── src/main/
    ├── java/com/example/
    │   ├── model/Person.java
    │   ├── controller/PersonController.java
    │   ├── service/PersonService.java
    │   ├── service/PersonServiceImpl.java
    │   └── RestApplication.java
    └── resources/
        └── application.yml
```

### 2.2 Maven 配置

**pom.xml**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 
         http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    
    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.2.0</version>
    </parent>
    
    <groupId>com.example</groupId>
    <artifactId>spring-rest-demo</artifactId>
    <version>1.0.0</version>
    
    <properties>
        <java.version>17</java.version>
    </properties>
    
    <dependencies>
        <!-- Spring Boot Web -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        
        <!-- 参数校验 -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-validation</artifactId>
        </dependency>
    </dependencies>
    
    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>
```

### 2.3 服务层

**PersonService.java (接口)**
```java
package com.example.service;

import com.example.model.Person;
import java.util.List;

public interface PersonService {
    Person createPerson(Person person);
    Person getPerson(String name);
    List<Person> getAllPersons();
    Person updatePerson(String name, Person person);
    void deletePerson(String name);
    String sayHello(String name);
}
```

**PersonServiceImpl.java (实现)**
```java
package com.example.service;

import com.example.model.Person;
import org.springframework.stereotype.Service;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class PersonServiceImpl implements PersonService {
    
    private Map<String, Person> personMap = new ConcurrentHashMap<>();
    
    @Override
    public Person createPerson(Person person) {
        personMap.put(person.getName(), person);
        return person;
    }
    
    @Override
    public Person getPerson(String name) {
        return personMap.get(name);
    }
    
    @Override
    public List<Person> getAllPersons() {
        return new ArrayList<>(personMap.values());
    }
    
    @Override
    public Person updatePerson(String name, Person person) {
        if (personMap.containsKey(name)) {
            personMap.remove(name);
            personMap.put(person.getName(), person);
            return person;
        }
        return null;
    }
    
    @Override
    public void deletePerson(String name) {
        personMap.remove(name);
    }
    
    @Override
    public String sayHello(String name) {
        Person person = personMap.get(name);
        if (person != null) {
            return person.sayHello();
        }
        return "Hello world! " + name;
    }
}
```

### 2.4 RESTful 控制器

**PersonController.java**
```java
package com.example.controller;

import com.example.model.Person;
import com.example.service.PersonService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/persons")
public class PersonController {
    
    @Autowired
    private PersonService personService;
    
    /**
     * 创建Person
     * POST /api/persons
     */
    @PostMapping
    public ResponseEntity<Person> createPerson(@RequestBody Person person) {
        Person created = personService.createPerson(person);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }
    
    /**
     * 获取所有Person
     * GET /api/persons
     */
    @GetMapping
    public ResponseEntity<List<Person>> getAllPersons() {
        List<Person> persons = personService.getAllPersons();
        return ResponseEntity.ok(persons);
    }
    
    /**
     * 根据名字获取Person
     * GET /api/persons/{name}
     */
    @GetMapping("/{name}")
    public ResponseEntity<Person> getPerson(@PathVariable String name) {
        Person person = personService.getPerson(name);
        if (person != null) {
            return ResponseEntity.ok(person);
        }
        return ResponseEntity.notFound().build();
    }
    
    /**
     * 更新Person
     * PUT /api/persons/{name}
     */
    @PutMapping("/{name}")
    public ResponseEntity<Person> updatePerson(
            @PathVariable String name, 
            @RequestBody Person person) {
        Person updated = personService.updatePerson(name, person);
        if (updated != null) {
            return ResponseEntity.ok(updated);
        }
        return ResponseEntity.notFound().build();
    }
    
    /**
     * 删除Person
     * DELETE /api/persons/{name}
     */
    @DeleteMapping("/{name}")
    public ResponseEntity<Void> deletePerson(@PathVariable String name) {
        personService.deletePerson(name);
        return ResponseEntity.noContent().build();
    }
    
    /**
     * 调用sayHello方法
     * GET /api/persons/{name}/hello
     */
    @GetMapping("/{name}/hello")
    public ResponseEntity<String> sayHello(@PathVariable String name) {
        String message = personService.sayHello(name);
        return ResponseEntity.ok(message);
    }
    
    /**
     * 设置名字
     * PATCH /api/persons/{name}/name
     */
    @PatchMapping("/{oldName}/name")
    public ResponseEntity<Person> setName(
            @PathVariable String oldName,
            @RequestParam String newName) {
        Person person = personService.getPerson(oldName);
        if (person != null) {
            person.setName(newName);
            personService.deletePerson(oldName);
            personService.createPerson(person);
            return ResponseEntity.ok(person);
        }
        return ResponseEntity.notFound().build();
    }
    
    /**
     * 设置年龄
     * PATCH /api/persons/{name}/age
     */
    @PatchMapping("/{name}/age")
    public ResponseEntity<Person> setAge(
            @PathVariable String name,
            @RequestParam int age) {
        Person person = personService.getPerson(name);
        if (person != null) {
            person.setAge(age);
            return ResponseEntity.ok(person);
        }
        return ResponseEntity.notFound().build();
    }
    
    /**
     * 设置性别
     * PATCH /api/persons/{name}/gender
     */
    @PatchMapping("/{name}/gender")
    public ResponseEntity<Person> setGender(
            @PathVariable String name,
            @RequestParam boolean gender) {
        Person person = personService.getPerson(name);
        if (person != null) {
            person.setGender(gender);
            return ResponseEntity.ok(person);
        }
        return ResponseEntity.notFound().build();
    }
}
```

### 2.5 启动类

**RestApplication.java**
```java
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
```

**application.yml**
```yaml
server:
  port: 8080

spring:
  application:
    name: spring-rest-demo
```

### 2.6 客户端调用示例

**RestClient.java (使用 RestTemplate)**
```java
package com.example.client;

import com.example.model.Person;
import org.springframework.http.*;
import org.springframework.web.client.RestTemplate;

public class RestClient {
    
    private static final String BASE_URL = "http://localhost:8080/api/persons";
    private RestTemplate restTemplate = new RestTemplate();
    
    public static void main(String[] args) {
        RestClient client = new RestClient();
        client.testRestfulAPI();
    }
    
    public void testRestfulAPI() {
        System.out.println("======= RESTful API 调用测试 =======");
        
        // 1. 创建Person (POST)
        Person newPerson = new Person("李四", 30, false);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Person> request = new HttpEntity<>(newPerson, headers);
        
        ResponseEntity<Person> createResponse = restTemplate.postForEntity(
            BASE_URL, request, Person.class);
        System.out.println("POST 创建: " + createResponse.getStatusCode());
        System.out.println("响应: " + createResponse.getBody().getName());
        
        // 2. 获取Person (GET)
        ResponseEntity<Person> getResponse = restTemplate.getForEntity(
            BASE_URL + "/李四", Person.class);
        System.out.println("GET 获取: " + getResponse.getBody().getName());
        
        // 3. 调用sayHello (GET)
        ResponseEntity<String> helloResponse = restTemplate.getForEntity(
            BASE_URL + "/李四/hello", String.class);
        System.out.println("sayHello: " + helloResponse.getBody());
        
        // 4. 更新Person (PUT)
        Person updatedPerson = new Person("李四", 31, false);
        restTemplate.put(BASE_URL + "/李四", updatedPerson);
        System.out.println("PUT 更新成功");
        
        // 5. 删除Person (DELETE)
        restTemplate.delete(BASE_URL + "/李四");
        System.out.println("DELETE 删除成功");
        
        System.out.println("======= 测试完成 =======");
    }
}
```

### 2.7 使用 cURL 调用

```bash
# 创建 Person
curl -X POST http://localhost:8080/api/persons \
  -H "Content-Type: application/json" \
  -d '{"name":"王五","age":28,"gender":true}'

# 获取所有 Person
curl http://localhost:8080/api/persons

# 获取单个 Person
curl http://localhost:8080/api/persons/王五

# 调用 sayHello
curl http://localhost:8080/api/persons/王五/hello

# 更新 Person
curl -X PUT http://localhost:8080/api/persons/王五 \
  -H "Content-Type: application/json" \
  -d '{"name":"王五","age":29,"gender":true}'

# 修改年龄
curl -X PATCH "http://localhost:8080/api/persons/王五/age?age=30"

# 删除 Person
curl -X DELETE http://localhost:8080/api/persons/王五
```

---

## 三、基于 Apache Axis2 的 Web 服务

### 3.1 项目结构

```
axis2-demo/
├── pom.xml
└── src/main/
    ├── java/com/example/
    │   ├── model/Person.java
    │   └── service/PersonWebService.java
    └── resources/
        └── services.xml
```

### 3.2 Maven 配置

**pom.xml**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 
         http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    
    <groupId>com.example</groupId>
    <artifactId>axis2-demo</artifactId>
    <version>1.0.0</version>
    <packaging>war</packaging>
    
    <properties>
        <maven.compiler.source>11</maven.compiler.source>
        <maven.compiler.target>11</maven.compiler.target>
        <axis2.version>1.8.2</axis2.version>
    </properties>
    
    <dependencies>
        <!-- Axis2 核心 -->
        <dependency>
            <groupId>org.apache.axis2</groupId>
            <artifactId>axis2-kernel</artifactId>
            <version>${axis2.version}</version>
        </dependency>
        
        <!-- Axis2 ADB 数据绑定 -->
        <dependency>
            <groupId>org.apache.axis2</groupId>
            <artifactId>axis2-adb</artifactId>
            <version>${axis2.version}</version>
        </dependency>
        
        <!-- Axis2 Transport HTTP -->
        <dependency>
            <groupId>org.apache.axis2</groupId>
            <artifactId>axis2-transport-http</artifactId>
            <version>${axis2.version}</version>
        </dependency>
        
        <!-- Axis2 Transport Local -->
        <dependency>
            <groupId>org.apache.axis2</groupId>
            <artifactId>axis2-transport-local</artifactId>
            <version>${axis2.version}</version>
        </dependency>
        
        <!-- Servlet API -->
        <dependency>
            <groupId>javax.servlet</groupId>
            <artifactId>javax.servlet-api</artifactId>
            <version>4.0.1</version>
            <scope>provided</scope>
        </dependency>
    </dependencies>
    
    <build>
        <plugins>
            <!-- 生成AAR包 -->
            <plugin>
                <groupId>org.apache.axis2</groupId>
                <artifactId>axis2-aar-maven-plugin</artifactId>
                <version>${axis2.version}</version>
                <executions>
                    <execution>
                        <goals>
                            <goal>aar</goal>
                        </goals>
                    </execution>
                </executions>
            </plugin>
        </plugins>
    </build>
</project>
```

### 3.3 Web 服务实现

**PersonWebService.java**
```java
package com.example.service;

import com.example.model.Person;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Axis2 Web Service 实现类
 */
public class PersonWebService {
    
    // 模拟数据存储
    private static Map<String, Person> personMap = new ConcurrentHashMap<>();
    
    /**
     * 创建Person
     */
    public Person createPerson(String name, int age, boolean gender) {
        Person person = new Person(name, age, gender);
        personMap.put(name, person);
        return person;
    }
    
    /**
     * 获取Person
     */
    public Person getPerson(String name) {
        return personMap.get(name);
    }
    
    /**
     * 获取名字
     */
    public String getName(String personName) {
        Person person = personMap.get(personName);
        return person != null ? person.getName() : null;
    }
    
    /**
     * 设置名字
     */
    public void setName(String oldName, String newName) {
        Person person = personMap.remove(oldName);
        if (person != null) {
            person.setName(newName);
            personMap.put(newName, person);
        }
    }
    
    /**
     * 获取年龄
     */
    public int getAge(String name) {
        Person person = personMap.get(name);
        return person != null ? person.getAge() : -1;
    }
    
    /**
     * 设置年龄
     */
    public void setAge(String name, int age) {
        Person person = personMap.get(name);
        if (person != null) {
            person.setAge(age);
        }
    }
    
    /**
     * 获取性别
     */
    public boolean getGender(String name) {
        Person person = personMap.get(name);
        return person != null && person.isGender();
    }
    
    /**
     * 设置性别
     */
    public void setGender(String name, boolean gender) {
        Person person = personMap.get(name);
        if (person != null) {
            person.setGender(gender);
        }
    }
    
    /**
     * sayHello方法
     */
    public String sayHello(String name) {
        Person person = personMap.get(name);
        if (person != null) {
            return person.sayHello();
        }
        return "Hello world! " + name;
    }
}
```

### 3.4 服务配置

**services.xml** (放在 META-INF 目录下)
```xml
<?xml version="1.0" encoding="UTF-8"?>
<service name="PersonWebService" 
         targetNamespace="http://service.example.com">
    
    <description>Person Web Service based on Apache Axis2</description>
    
    <parameter name="ServiceClass">
        com.example.service.PersonWebService
    </parameter>
    
    <messageReceivers>
        <messageReceiver mep="http://www.w3.org/ns/wsdl/in-only"
            class="org.apache.axis2.rpc.receivers.RPCInOnlyMessageReceiver"/>
        <messageReceiver mep="http://www.w3.org/ns/wsdl/in-out"
            class="org.apache.axis2.rpc.receivers.RPCMessageReceiver"/>
    </messageReceivers>
    
    <!-- 暴露的操作 -->
    <operation name="createPerson">
        <messageReceiver 
            class="org.apache.axis2.rpc.receivers.RPCMessageReceiver"/>
    </operation>
    
    <operation name="getPerson">
        <messageReceiver 
            class="org.apache.axis2.rpc.receivers.RPCMessageReceiver"/>
    </operation>
    
    <operation name="getName">
        <messageReceiver 
            class="org.apache.axis2.rpc.receivers.RPCMessageReceiver"/>
    </operation>
    
    <operation name="setName">
        <messageReceiver 
            class="org.apache.axis2.rpc.receivers.RPCInOnlyMessageReceiver"/>
    </operation>
    
    <operation name="getAge">
        <messageReceiver 
            class="org.apache.axis2.rpc.receivers.RPCMessageReceiver"/>
    </operation>
    
    <operation name="setAge">
        <messageReceiver 
            class="org.apache.axis2.rpc.receivers.RPCInOnlyMessageReceiver"/>
    </operation>
    
    <operation name="getGender">
        <messageReceiver 
            class="org.apache.axis2.rpc.receivers.RPCMessageReceiver"/>
    </operation>
    
    <operation name="setGender">
        <messageReceiver 
            class="org.apache.axis2.rpc.receivers.RPCInOnlyMessageReceiver"/>
    </operation>
    
    <operation name="sayHello">
        <messageReceiver 
            class="org.apache.axis2.rpc.receivers.RPCMessageReceiver"/>
    </operation>
</service>
```

### 3.5 生成的 WSDL 文件

部署后，可通过以下URL访问WSDL：
`http://localhost:8080/axis2/services/PersonWebService?wsdl`

**PersonWebService.wsdl** (自动生成的WSDL示例)
```xml
<?xml version="1.0" encoding="UTF-8"?>
<wsdl:definitions xmlns:wsdl="http://schemas.xmlsoap.org/wsdl/"
    xmlns:ns="http://service.example.com"
    xmlns:xs="http://www.w3.org/2001/XMLSchema"
    xmlns:soap="http://schemas.xmlsoap.org/wsdl/soap/"
    xmlns:soap12="http://schemas.xmlsoap.org/wsdl/soap12/"
    xmlns:http="http://schemas.xmlsoap.org/wsdl/http/"
    xmlns:wsaw="http://www.w3.org/2006/05/addressing/wsdl"
    targetNamespace="http://service.example.com">
    
    <!-- 类型定义 -->
    <wsdl:types>
        <xs:schema targetNamespace="http://service.example.com"
                   elementFormDefault="qualified">
            
            <!-- Person 复杂类型 -->
            <xs:complexType name="Person">
                <xs:sequence>
                    <xs:element name="name" type="xs:string" nillable="true"/>
                    <xs:element name="age" type="xs:int"/>
                    <xs:element name="gender" type="xs:boolean"/>
                </xs:sequence>
            </xs:complexType>
            
            <!-- createPerson 请求 -->
            <xs:element name="createPerson">
                <xs:complexType>
                    <xs:sequence>
                        <xs:element name="name" type="xs:string"/>
                        <xs:element name="age" type="xs:int"/>
                        <xs:element name="gender" type="xs:boolean"/>
                    </xs:sequence>
                </xs:complexType>
            </xs:element>
            
            <!-- createPerson 响应 -->
            <xs:element name="createPersonResponse">
                <xs:complexType>
                    <xs:sequence>
                        <xs:element name="return" type="ns:Person" nillable="true"/>
                    </xs:sequence>
                </xs:complexType>
            </xs:element>
            
            <!-- getPerson 请求 -->
            <xs:element name="getPerson">
                <xs:complexType>
                    <xs:sequence>
                        <xs:element name="name" type="xs:string"/>
                    </xs:sequence>
                </xs:complexType>
            </xs:element>
            
            <!-- getPerson 响应 -->
            <xs:element name="getPersonResponse">
                <xs:complexType>
                    <xs:sequence>
                        <xs:element name="return" type="ns:Person" nillable="true"/>
                    </xs:sequence>
                </xs:complexType>
            </xs:element>
            
            <!-- sayHello 请求 -->
            <xs:element name="sayHello">
                <xs:complexType>
                    <xs:sequence>
                        <xs:element name="name" type="xs:string"/>
                    </xs:sequence>
                </xs:complexType>
            </xs:element>
            
            <!-- sayHello 响应 -->
            <xs:element name="sayHelloResponse">
                <xs:complexType>
                    <xs:sequence>
                        <xs:element name="return" type="xs:string" nillable="true"/>
                    </xs:sequence>
                </xs:complexType>
            </xs:element>
            
            <!-- setName 请求 -->
            <xs:element name="setName">
                <xs:complexType>
                    <xs:sequence>
                        <xs:element name="oldName" type="xs:string"/>
                        <xs:element name="newName" type="xs:string"/>
                    </xs:sequence>
                </xs:complexType>
            </xs:element>
            
            <!-- setAge 请求 -->
            <xs:element name="setAge">
                <xs:complexType>
                    <xs:sequence>
                        <xs:element name="name" type="xs:string"/>
                        <xs:element name="age" type="xs:int"/>
                    </xs:sequence>
                </xs:complexType>
            </xs:element>
            
            <!-- setGender 请求 -->
            <xs:element name="setGender">
                <xs:complexType>
                    <xs:sequence>
                        <xs:element name="name" type="xs:string"/>
                        <xs:element name="gender" type="xs:boolean"/>
                    </xs:sequence>
                </xs:complexType>
            </xs:element>
            
        </xs:schema>
    </wsdl:types>
    
    <!-- 消息定义 -->
    <wsdl:message name="createPersonRequest">
        <wsdl:part name="parameters" element="ns:createPerson"/>
    </wsdl:message>
    <wsdl:message name="createPersonResponse">
        <wsdl:part name="parameters" element="ns:createPersonResponse"/>
    </wsdl:message>
    
    <wsdl:message name="getPersonRequest">
        <wsdl:part name="parameters" element="ns:getPerson"/>
    </wsdl:message>
    <wsdl:message name="getPersonResponse">
        <wsdl:part name="parameters" element="ns:getPersonResponse"/>
    </wsdl:message>
    
    <wsdl:message name="sayHelloRequest">
        <wsdl:part name="parameters" element="ns:sayHello"/>
    </wsdl:message>
    <wsdl:message name="sayHelloResponse">
        <wsdl:part name="parameters" element="ns:sayHelloResponse"/>
    </wsdl:message>
    
    <wsdl:message name="setNameRequest">
        <wsdl:part name="parameters" element="ns:setName"/>
    </wsdl:message>
    
    <wsdl:message name="setAgeRequest">
        <wsdl:part name="parameters" element="ns:setAge"/>
    </wsdl:message>
    
    <wsdl:message name="setGenderRequest">
        <wsdl:part name="parameters" element="ns:setGender"/>
    </wsdl:message>
    
    <!-- 端口类型 -->
    <wsdl:portType name="PersonWebServicePortType">
        <wsdl:operation name="createPerson">
            <wsdl:input message="ns:createPersonRequest"/>
            <wsdl:output message="ns:createPersonResponse"/>
        </wsdl:operation>
        <wsdl:operation name="getPerson">
            <wsdl:input message="ns:getPersonRequest"/>
            <wsdl:output message="ns:getPersonResponse"/>
        </wsdl:operation>
        <wsdl:operation name="sayHello">
            <wsdl:input message="ns:sayHelloRequest"/>
            <wsdl:output message="ns:sayHelloResponse"/>
        </wsdl:operation>
        <wsdl:operation name="setName">
            <wsdl:input message="ns:setNameRequest"/>
        </wsdl:operation>
        <wsdl:operation name="setAge">
            <wsdl:input message="ns:setAgeRequest"/>
        </wsdl:operation>
        <wsdl:operation name="setGender">
            <wsdl:input message="ns:setGenderRequest"/>
        </wsdl:operation>
    </wsdl:portType>
    
    <!-- SOAP 绑定 -->
    <wsdl:binding name="PersonWebServiceSoap11Binding" 
                  type="ns:PersonWebServicePortType">
        <soap:binding style="document" 
                      transport="http://schemas.xmlsoap.org/soap/http"/>
        
        <wsdl:operation name="createPerson">
            <soap:operation soapAction="urn:createPerson"/>
            <wsdl:input>
                <soap:body use="literal"/>
            </wsdl:input>
            <wsdl:output>
                <soap:body use="literal"/>
            </wsdl:output>
        </wsdl:operation>
        
        <wsdl:operation name="getPerson">
            <soap:operation soapAction="urn:getPerson"/>
            <wsdl:input>
                <soap:body use="literal"/>
            </wsdl:input>
            <wsdl:output>
                <soap:body use="literal"/>
            </wsdl:output>
        </wsdl:operation>
        
        <wsdl:operation name="sayHello">
            <soap:operation soapAction="urn:sayHello"/>
            <wsdl:input>
                <soap:body use="literal"/>
            </wsdl:input>
            <wsdl:output>
                <soap:body use="literal"/>
            </wsdl:output>
        </wsdl:operation>
    </wsdl:binding>
    
    <!-- 服务定义 -->
    <wsdl:service name="PersonWebService">
        <wsdl:port name="PersonWebServiceHttpSoap11Endpoint" 
                   binding="ns:PersonWebServiceSoap11Binding">
            <soap:address 
                location="http://localhost:8080/axis2/services/PersonWebService"/>
        </wsdl:port>
    </wsdl:service>
    
</wsdl:definitions>
```

### 3.6 客户端调用

**Axis2Client.java**
```java
package com.example.client;

import org.apache.axis2.addressing.EndpointReference;
import org.apache.axis2.client.Options;
import org.apache.axis2.rpc.client.RPCServiceClient;
import javax.xml.namespace.QName;

public class Axis2Client {
    
    private static final String SERVICE_URL = 
        "http://localhost:8080/axis2/services/PersonWebService";
    private static final String NAMESPACE = "http://service.example.com";
    
    public static void main(String[] args) {
        try {
            System.out.println("======= Axis2 Web Service 调用测试 =======");
            
            // 创建RPC客户端
            RPCServiceClient serviceClient = new RPCServiceClient();
            Options options = serviceClient.getOptions();
            options.setTo(new EndpointReference(SERVICE_URL));
            
            // 1. 调用 createPerson
            QName createOp = new QName(NAMESPACE, "createPerson");
            Object[] createArgs = new Object[]{"赵六", 35, true};
            Class<?>[] createReturnTypes = new Class[]{Object.class};
            
            Object[] createResult = serviceClient.invokeBlocking(
                createOp, createArgs, createReturnTypes);
            System.out.println("创建Person成功");
            
            // 2. 调用 sayHello
            QName sayHelloOp = new QName(NAMESPACE, "sayHello");
            Object[] helloArgs = new Object[]{"赵六"};
            Class<?>[] helloReturnTypes = new Class[]{String.class};
            
            Object[] helloResult = serviceClient.invokeBlocking(
                sayHelloOp, helloArgs, helloReturnTypes);
            System.out.println("sayHello返回: " + helloResult[0]);
            
            // 3. 调用 getAge
            QName getAgeOp = new QName(NAMESPACE, "getAge");
            Object[] getAgeArgs = new Object[]{"赵六"};
            Class<?>[] getAgeReturnTypes = new Class[]{Integer.class};
            
            Object[] ageResult = serviceClient.invokeBlocking(
                getAgeOp, getAgeArgs, getAgeReturnTypes);
            System.out.println("获取年龄: " + ageResult[0]);
            
            // 4. 调用 setAge
            QName setAgeOp = new QName(NAMESPACE, "setAge");
            Object[] setAgeArgs = new Object[]{"赵六", 36};
            serviceClient.invokeRobust(setAgeOp, setAgeArgs);
            System.out.println("设置年龄成功");
            
            // 5. 再次获取年龄验证
            Object[] newAgeResult = serviceClient.invokeBlocking(
                getAgeOp, getAgeArgs, getAgeReturnTypes);
            System.out.println("更新后的年龄: " + newAgeResult[0]);
            
            System.out.println("======= 测试完成 =======");
            
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
```

### 3.7 SOAP 请求示例

**sayHello SOAP 请求**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:ser="http://service.example.com">
    <soapenv:Header/>
    <soapenv:Body>
        <ser:sayHello>
            <ser:name>赵六</ser:name>
        </ser:sayHello>
    </soapenv:Body>
</soapenv:Envelope>
```

**sayHello SOAP 响应**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
    <soapenv:Body>
        <ns:sayHelloResponse xmlns:ns="http://service.example.com">
            <ns:return>Hello world! 赵六</ns:return>
        </ns:sayHelloResponse>
    </soapenv:Body>
</soapenv:Envelope>
```

### 3.8 部署步骤

1. 下载并安装 Apache Axis2 (https://axis2.apache.org/)
2. 将 Axis2 WAR 包部署到 Tomcat
3. 构建项目生成 AAR 文件：`mvn clean package`
4. 将生成的 `PersonWebService.aar` 复制到 `axis2/WEB-INF/services/` 目录
5. 重启 Tomcat
6. 访问 `http://localhost:8080/axis2/services/PersonWebService?wsdl` 查看 WSDL

---

## 四、三种服务方式对比

| 特性 | Apache Dubbo | Spring RESTful | Apache Axis2 |
|------|--------------|----------------|--------------|
| 协议 | 自定义RPC协议 | HTTP/HTTPS | SOAP/HTTP |
| 数据格式 | 二进制序列化 | JSON/XML | XML (SOAP) |
| 性能 | 高 | 中 | 低 |
| 跨语言 | 有限支持 | 优秀 | 优秀 |
| 服务发现 | 内置(Zookeeper等) | 需额外组件 | 需额外配置 |
| 复杂度 | 中 | 低 | 高 |
| 适用场景 | 微服务内部调用 | Web API、移动端 | 企业级集成 |

---

## 五、总结

本作业实现了三种不同的服务架构：

1. **Dubbo RPC**：适合高性能的内部微服务调用，使用二进制协议传输效率高
2. **Spring RESTful**：适合对外提供API，使用HTTP协议和JSON格式，易于集成
3. **Axis2 SOAP**：适合企业级系统集成，提供标准的WSDL描述，支持WS-*规范

每种方式都完整实现了Person类的所有方法，包括属性的getter/setter和sayHello方法。
