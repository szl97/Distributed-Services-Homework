# 作业1：服务开发和调用

本项目实现了三种不同的服务架构：
1. Apache Dubbo RPC服务
2. Spring RESTful服务
3. Apache Axis2 Web服务

## 项目结构

```
hw1/
├── dubbo-demo/              # Dubbo RPC 服务
│   ├── dubbo-api/           # API 接口模块
│   ├── dubbo-provider/      # 服务提供者
│   └── dubbo-consumer/      # 服务消费者
├── spring-rest-demo/        # Spring RESTful 服务
└── axis2-demo/              # Axis2 Web 服务
```

## 环境要求

- JDK 17 (Dubbo和Spring项目) / JDK 11 (Axis2项目)
- Maven 3.6+
- Docker & Docker Compose (推荐，用于快速启动依赖服务)
- Zookeeper 3.x (用于Dubbo服务注册，可选)
- Apache Tomcat 9.x (用于Axis2部署)

## 快速开始 - 使用Docker

### 启动依赖服务

在项目根目录（`Distributed-Services-Homework/`）下，使用Docker Compose启动所有依赖服务：

```bash
# 返回项目根目录
cd ..

# 启动Zookeeper和Tomcat
docker-compose up -d

# 查看服务状态
docker-compose ps
```

这将启动：
- **Zookeeper** (端口 2181) - 用于Dubbo服务注册
- **Tomcat** (端口 8090) - 用于Axis2部署

详细说明请参考：[DOCKER-SETUP.md](../DOCKER-SETUP.md)

## 一、Apache Dubbo RPC 服务

### 运行步骤

#### 1. 安装API模块
```bash
cd dubbo-demo/dubbo-api
mvn clean install
```

#### 2. 启动服务提供者
```bash
cd ../dubbo-provider
mvn spring-boot:run
```

服务将在端口 `8081` 启动，Dubbo协议端口为 `20880`。

#### 3. 启动服务消费者
在新的终端窗口中：
```bash
cd dubbo-demo/dubbo-consumer
mvn spring-boot:run
```

消费者将自动调用服务并输出测试结果。

### 注意事项

- 如果没有安装Zookeeper，需要修改配置文件使用直连模式
- 在 `application.yml` 中将 `dubbo.registry.address` 改为 `N/A`
- 并在消费者配置中添加：
  ```yaml
  dubbo:
    registry:
      address: N/A
    reference:
      PersonService:
        url: dubbo://localhost:20880
  ```

## 二、Spring RESTful 服务

### 运行步骤

#### 1. 启动服务
```bash
cd spring-rest-demo
mvn spring-boot:run
```

服务将在端口 `8080` 启动。

#### 2. 测试API

使用 cURL 测试：

```bash
# 创建 Person
curl -X POST http://localhost:8080/api/persons \
  -H "Content-Type: application/json" \
  -d '{"name":"张三","age":25,"gender":true}'

# 获取所有 Person
curl http://localhost:8080/api/persons

# 获取单个 Person
curl http://localhost:8080/api/persons/张三

# 调用 sayHello
curl http://localhost:8080/api/persons/张三/hello

# 更新 Person
curl -X PUT http://localhost:8080/api/persons/张三 \
  -H "Content-Type: application/json" \
  -d '{"name":"张三","age":26,"gender":true}'

# 修改年龄
curl -X PATCH "http://localhost:8080/api/persons/张三/age?age=27"

# 修改名字
curl -X PATCH "http://localhost:8080/api/persons/张三/name?newName=zsf"

# 修改性别
curl -X PATCH "http://localhost:8080/api/persons/zsf/gender?gender=false"

# 删除 Person
curl -X DELETE http://localhost:8080/api/persons/zsf
```

### API 端点

| 方法 | 路径 | 描述 |
|------|------|------|
| POST | /api/persons | 创建Person |
| GET | /api/persons | 获取所有Person |
| GET | /api/persons/{name} | 获取指定Person |
| PUT | /api/persons/{name} | 更新Person |
| DELETE | /api/persons/{name} | 删除Person |
| GET | /api/persons/{name}/hello | 调用sayHello方法 |
| PATCH | /api/persons/{oldName}/name?newName=xxx | 修改名字 |
| PATCH | /api/persons/{name}/age?age=xxx | 修改年龄 |
| PATCH | /api/persons/{name}/gender?gender=xxx | 修改性别 |

## 三、Apache Axis2 Web 服务

### 部署步骤

***自动部署（推荐）***
```bash
# 进入项目根目录
cd ..
./setup-axis2.sh
cd hw1/axis2-demo && mvn clean package
cp hw1/axis2-demo/target/axis2-demo-1.0.0.aar axis2-webapps/axis2/WEB-INF/services/
```

#### 1. 下载并安装 Axis2
1. 下载 Axis2 WAR 包：https://axis2.apache.org/
2. 将 `axis2.war` 部署到 Tomcat 的 webapps 目录
3. 启动 Tomcat

#### 2. 构建服务
```bash
cd axis2-demo
mvn clean package
```

这将生成 `target/PersonWebService.aar` 文件。

#### 3. 部署服务
1. 将生成的 `.aar` 文件复制到 Tomcat 的 `axis2/WEB-INF/services/` 目录
2. 重启 Tomcat

#### 4. 访问 WSDL
访问：`http://localhost:8090/axis2/services/PersonWebService?wsdl` (使用本项目的docker-compose启动的tomcat端口为8090)

### 服务操作

PersonWebService 提供以下操作：

- `createPerson(String name, int age, boolean gender)` - 创建Person
- `getPerson(String name)` - 获取Person对象
- `getName(String name)` - 获取名字
- `setName(String oldName, String newName)` - 设置名字
- `getAge(String name)` - 获取年龄
- `setAge(String name, int age)` - 设置年龄
- `getGender(String name)` - 获取性别
- `setGender(String name, boolean gender)` - 设置性别
- `sayHello(String name)` - 调用sayHello方法

### 使用SOAP客户端调用

可以使用 SoapUI、Postman 或编写 Java 客户端来调用服务。

SOAP 请求示例（sayHello）：
```xml
<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:ser="http://service.example.com">
    <soapenv:Header/>
    <soapenv:Body>
        <ser:sayHello>
            <ser:name>张三</ser:name>
        </ser:sayHello>
    </soapenv:Body>
</soapenv:Envelope>
```
#### 测试
* 在axis2-demo目录下
##### Java客户端example：
```bash
 mvn exec:java -Dexec.mainClass="com.example.client.Axis2Client"         
```

#####  curl测试脚本：
``` bash
./soap-requests.sh
```

## 三种服务方式对比

| 特性 | Apache Dubbo | Spring RESTful | Apache Axis2 |
|------|--------------|----------------|--------------|
| 协议 | 自定义RPC协议 | HTTP/HTTPS | SOAP/HTTP |
| 数据格式 | 二进制序列化 | JSON/XML | XML (SOAP) |
| 性能 | 高 | 中 | 低 |
| 跨语言 | 有限支持 | 优秀 | 优秀 |
| 服务发现 | 内置(Zookeeper等) | 需额外组件 | 需额外配置 |
| 复杂度 | 中 | 低 | 高 |
| 适用场景 | 微服务内部调用 | Web API、移动端 | 企业级集成 |

## 常见问题

### Dubbo服务

**Q: 启动Provider时报连接Zookeeper失败？**

A: 可以使用直连模式，修改配置文件将注册中心地址改为 `N/A`。

**Q: Consumer调用Provider失败？**

A: 确保Provider已经启动，并且两者的dubbo版本号一致。

### Spring RESTful服务

**Q: 端口冲突？**

A: 在 `application.yml` 中修改 `server.port` 配置。

**Q: 返回404错误？**

A: 检查请求路径是否正确，确保以 `/api/persons` 开头。

### Axis2 Web服务

**Q: WSDL无法访问？**

A: 确保Tomcat已启动，aar文件已正确部署到services目录。

**Q: 如何重新部署服务？**

A: 删除旧的aar文件，复制新的aar文件，重启Tomcat。

## 项目特点

1. **完整实现**：三种服务架构都完整实现了Person类的所有方法
2. **标准规范**：遵循各自架构的最佳实践和标准规范
3. **易于测试**：提供了详细的测试说明和示例
4. **生产就绪**：使用Spring Boot简化配置，便于部署和运维

## 参考文档

- [Apache Dubbo 官方文档](https://dubbo.apache.org/)
- [Spring Boot 官方文档](https://spring.io/projects/spring-boot)
- [Apache Axis2 官方文档](https://axis2.apache.org/)
