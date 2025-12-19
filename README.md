# 分布式服务开发作业

本仓库包含分布式服务相关的作业实现。

## 作业列表

### [作业1：服务开发和调用](hw1/README.md)

实现了三种不同的服务架构：

1. **Apache Dubbo RPC服务** - 高性能RPC框架
2. **Spring RESTful服务** - HTTP/JSON风格的Web API
3. **Apache Axis2 Web服务** - SOAP/WSDL企业级Web服务

## 快速开始

### 方式1：一键启动（推荐新手）

按照5分钟快速启动指南操作：

**👉 [QUICKSTART.md](QUICKSTART.md) - 5分钟快速启动指南**

### 方式2：手动启动

#### 1. 启动依赖服务（使用Docker）

```bash
# 克隆项目
git clone <repository-url>
cd Distributed-Services-Homework

# 启动Zookeeper和Tomcat
docker-compose up -d

# 可选：自动下载并部署Axis2
./setup-axis2.sh
```

#### 2. 运行各个服务

详细步骤请查看各作业的README文档：

- [作业1 - hw1/README.md](hw1/README.md)

## 项目结构

```
Distributed-Services-Homework/
├── docker-compose.yml          # Docker服务编排配置
├── setup-axis2.sh              # Axis2自动部署脚本
├── DOCKER-SETUP.md             # Docker详细使用说明
├── hw1/                        # 作业1
│   ├── dubbo-demo/             # Dubbo RPC服务
│   ├── spring-rest-demo/       # Spring RESTful服务
│   ├── axis2-demo/             # Axis2 SOAP服务
│   └── README.md               # 作业1详细说明
└── README.md                   # 本文件
```

## 依赖服务

本项目使用Docker Compose管理以下依赖服务：

| 服务 | 端口 | 用途 |
|------|------|------|
| Zookeeper | 2181 | Dubbo服务注册与发现 |
| Tomcat | 8090 | Axis2 Web服务容器 |

### 服务管理命令

```bash
# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看服务日志
docker-compose logs -f

# 停止服务
docker-compose stop

# 停止并删除服务
docker-compose down
```

详细说明请参考：[DOCKER-SETUP.md](DOCKER-SETUP.md)

## 技术栈

### 作业1

- **语言**: Java 17 / 11
- **构建工具**: Maven 3.6+
- **框架**:
  - Apache Dubbo 3.2.0
  - Spring Boot 3.2.0
  - Apache Axis2 1.8.2
- **中间件**:
  - Zookeeper 3.8
  - Apache Tomcat 9.0

## 开发环境

- JDK 17 (推荐使用OpenJDK或Oracle JDK)
- Maven 3.6+
- Docker & Docker Compose
- IDE: IntelliJ IDEA / Eclipse / VS Code

## 常见问题

### Q: Docker服务启动失败？

A: 检查端口是否被占用：
```bash
lsof -i :2181  # Zookeeper
lsof -i :8090  # Tomcat
```

### Q: 如何重置所有服务？

A: 停止并删除所有容器和数据卷：
```bash
docker-compose down -v
docker-compose up -d
```

### Q: Dubbo服务连接不上Zookeeper？

A: 确保：
1. Docker容器正常运行：`docker-compose ps`
2. 配置文件中的地址正确：`zookeeper://127.0.0.1:2181`
3. 网络可达：`telnet localhost 2181`

### Q: 如何调试服务？

A: 查看各服务的日志：
```bash
# Docker服务日志
docker-compose logs -f zookeeper
docker-compose logs -f tomcat

# Java应用日志
cd hw1/dubbo-demo/dubbo-provider
mvn spring-boot:run
```

## 文档索引

- **[快速启动指南](QUICKSTART.md)** - 5分钟快速上手（推荐首次使用）
- [Docker环境配置](DOCKER-SETUP.md) - Docker详细使用说明
- [作业1说明](hw1/README.md) - 服务开发和调用完整指南
- [作业1解答](hw1/doc/homework1-solution.md) - 完整代码和实现细节

## 贡献指南

1. Fork本仓库
2. 创建特性分支：`git checkout -b feature/new-feature`
3. 提交更改：`git commit -am 'Add new feature'`
4. 推送到分支：`git push origin feature/new-feature`
5. 提交Pull Request

## 许可证

本项目仅用于教学目的。

## 联系方式

如有问题，请提交Issue或联系项目维护者。
