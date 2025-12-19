# 快速启动指南

本指南将帮助你在5分钟内启动并运行所有服务。

## 前置条件

确保已安装：
- Docker & Docker Compose
- JDK 17
- Maven 3.6+

## 步骤1：启动依赖服务 (1分钟)

```bash
# 克隆或进入项目目录
cd Distributed-Services-Homework

# 启动Zookeeper和Tomcat
docker-compose up -d

# 验证服务状态
docker-compose ps
```

预期输出：
```
NAME              IMAGE              STATUS          PORTS
tomcat-axis2      tomcat:9.0-jdk11   Up 10 seconds   0.0.0.0:8090->8080/tcp
zookeeper         zookeeper:3.8      Up 10 seconds   0.0.0.0:2181->2181/tcp
```

## 步骤2：测试Spring RESTful服务 (2分钟)

```bash
# 进入项目目录
cd hw1/spring-rest-demo

# 启动服务
mvn spring-boot:run
```

在新终端测试：
```bash
# 创建Person
curl -X POST http://localhost:8080/api/persons \
  -H "Content-Type: application/json" \
  -d '{"name":"张三","age":25,"gender":true}'

# 调用sayHello
curl http://localhost:8080/api/persons/张三/hello
```

## 步骤3：测试Dubbo RPC服务 (2分钟)

### 3.1 安装API模块
```bash
# 新终端，进入API目录
cd hw1/dubbo-demo/dubbo-api
mvn clean install
```

### 3.2 启动Provider
```bash
# 新终端
cd hw1/dubbo-demo/dubbo-provider
mvn spring-boot:run
```

等待看到 "Dubbo Provider 启动成功！"

### 3.3 启动Consumer
```bash
# 新终端
cd hw1/dubbo-demo/dubbo-consumer
mvn spring-boot:run
```

你将看到测试输出：
```
======= Dubbo RPC 调用测试 =======
创建Person成功: 张三
sayHello返回: Hello world! 张三
...
```

## 步骤4：部署Axis2服务（可选）

### 自动部署（推荐）
```bash
# 在项目根目录
./setup-axis2.sh
```

### 手动部署
```bash
# 1. 创建目录
mkdir -p axis2-webapps

# 2. 下载Axis2 (首次运行)
wget https://archive.apache.org/dist/axis2/java/core/1.8.2/axis2-1.8.2-war.zip
unzip axis2-1.8.2-war.zip
mv axis2.war axis2-webapps/
rm axis2-1.8.2-war.zip

# 3. 重启Tomcat
docker-compose restart tomcat

# 4. 访问Axis2
open http://localhost:8090/axis2
```

### 部署自定义服务
```bash
# 1. 编译服务
cd hw1/axis2-demo
mvn clean package

# 2. 部署AAR文件
cp target/axis2-demo-1.0.0.aar ../../axis2-webapps/axis2/WEB-INF/services/

# 3. 查看WSDL
open http://localhost:8090/axis2/services/PersonWebService?wsdl
```

## 验证所有服务

运行以下命令验证所有服务：

```bash
# Zookeeper
echo stat | nc localhost 2181

# Tomcat/Axis2
curl http://localhost:8090

# Spring RESTful
curl http://localhost:8080/api/persons

# 查看所有进程
ps aux | grep java
```

## 停止所有服务

```bash
# 停止Docker服务
docker-compose down

# 停止Java应用（在各自终端按 Ctrl+C）
```

## 常见启动问题

### 问题1: 端口已被占用

```bash
# 查找占用端口的进程
lsof -i :2181  # Zookeeper
lsof -i :8080  # Spring
lsof -i :8081  # Dubbo Provider
lsof -i :8082  # Dubbo Consumer
lsof -i :8090  # Tomcat

# 杀死进程
kill -9 <PID>
```

### 问题2: Maven依赖下载失败

```bash
# 清理并重新下载
mvn clean install -U

# 或配置国内镜像（阿里云）
# 编辑 ~/.m2/settings.xml
```

### 问题3: Docker服务启动失败

```bash
# 查看日志
docker-compose logs -f

# 重新启动
docker-compose down
docker-compose up -d
```

### 问题4: Dubbo连接Zookeeper失败

检查配置文件 `application.yml`：
```yaml
dubbo:
  registry:
    address: zookeeper://127.0.0.1:2181  # 确保地址正确
```

## 服务端口一览

| 服务 | 端口 | 访问地址 |
|------|------|----------|
| Zookeeper | 2181 | - |
| Spring RESTful | 8080 | http://localhost:8080/api/persons |
| Dubbo Provider | 8081 | - |
| Dubbo Consumer | 8082 | - |
| Dubbo Protocol | 20880 | - |
| Tomcat/Axis2 | 8090 | http://localhost:8090/axis2 |

## 下一步

- 阅读详细文档：[hw1/README.md](hw1/README.md)
- Docker使用指南：[DOCKER-SETUP.md](DOCKER-SETUP.md)
- 尝试修改代码并观察效果
- 使用Postman测试RESTful API
- 使用SoapUI测试SOAP服务

## 获取帮助

- 查看项目README：[README.md](README.md)
- 查看日志定位问题
- 提交Issue报告bug
