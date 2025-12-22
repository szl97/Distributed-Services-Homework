# 分布式服务开发作业

本仓库包含分布式服务相关的作业实现。

## 作业列表

### [作业1：服务开发和调用](hw1/README.md)

实现了三种不同的服务架构：

1. **Apache Dubbo RPC服务** - 高性能RPC框架
2. **Spring RESTful服务** - HTTP/JSON风格的Web API
3. **Apache Axis2 Web服务** - SOAP/WSDL企业级Web服务

### [作业2：服务QoS预测](hw2/README.md)

基于WS-DREAM数据集实现了5种Web服务质量预测方法：

1. **UMEAN** - 用户均值法（基准方法）
2. **IPCC** - 基于服务的协同过滤
3. **PMF** - 概率矩阵分解
4. **NMF** - 非负矩阵分解
5. **UIPCC** - 混合协同过滤

**实验结果**（100用户 × 500服务）：
- 🥇 UIPCC: MAE 0.6649（精度最高）
- 🥈 PMF: MAE 0.6853（精度与效率平衡最佳）
- 🥉 IPCC: MAE 0.6965（稳定可靠）

### [作业3：微服务部署与运行](hw3/README.md)

实现了基于Kubernetes的电商微服务系统，包含5个微服务：

1. **Frontend Service** - 前端用户界面
2. **API Gateway** - API网关，统一入口
3. **User Service** - 用户管理服务
4. **Product Service** - 商品管理服务
5. **Order Service** - 订单管理服务（跨服务调用）

**技术特性**：
- ✅ Minikube本地Kubernetes集群
- ✅ Docker容器化部署
- ✅ 服务发现与负载均衡
- ✅ 健康检查与自动恢复
- ✅ 微服务间通信与协作

### [作业4：微服务的可观测性](hw4/README.md)

在作业3的基础上，增加了完整的可观测性功能：

1. **Prometheus监控** - 收集所有微服务的性能指标
2. **Grafana可视化** - 实时展示系统运行状态
3. **Jaeger追踪** - 分布式请求链路追踪
4. **OpenTelemetry集成** - 标准化的可观测性框架

**监控指标**：
- 📊 HTTP请求速率、延迟、错误率
- 💻 CPU、内存、事件循环延迟
- 📈 业务指标（订单数、用户数、商品数）
- 🔍 完整的服务调用链路追踪

## 快速开始

### 作业1：服务开发和调用

```bash
# 克隆项目
cd Distributed-Services-Homework

# 启动Zookeeper和Tomcat
docker-compose up -d

# 可选：自动下载并部署Axis2
./setup-axis2.sh
```

详细步骤请查看：[作业1 - hw1/README.md](hw1/README.md)

### 作业2：QoS预测实验

```bash
# 进入作业2目录
cd hw2

# 安装Python依赖
pip install -r requirements.txt

# 运行快速实验（推荐，使用数据子集）
cd src
python3 experiment_quick.py

# 查看结果
cat ../results/quick_experiment_results_100x500.txt
```

详细步骤请查看：[作业2 - hw2/README.md](hw2/README.md)

### 作业3：微服务部署与运行

```bash
# 安装Minikube（macOS）
brew install minikube

# 启动Kubernetes集群
minikube start --driver=docker --cpus=4 --memory=4096

# 进入作业3目录
cd hw3

# 配置Docker环境
eval $(minikube docker-env)

# 构建所有镜像
./build-images.sh

# 部署到Kubernetes
./deploy.sh

# 访问应用
minikube service frontend -n e-commerce
```

详细步骤请查看：[作业3 - hw3/README.md](hw3/README.md)

### 作业4：微服务的可观测性

```bash
# 启动Kubernetes集群（如果尚未启动）
minikube start --driver=docker --cpus=4 --memory=4096

# 进入作业4目录
cd hw4

# 配置Docker环境
eval $(minikube docker-env)

# 构建带有可观测性的服务镜像
./build-images.sh

# 部署所有服务和监控组件
./deploy.sh

# 访问监控界面
# Prometheus: kubectl port-forward -n e-commerce service/prometheus 9090:9090
# Grafana: kubectl port-forward -n e-commerce service/grafana 3001:3000
# Jaeger: kubectl port-forward -n e-commerce service/jaeger-query 16686:16686
```

详细步骤请查看：[作业4 - hw4/README.md](hw4/README.md)

## 项目结构

```
Distributed-Services-Homework/
├── docker-compose.yml          # Docker服务编排配置
├── setup-axis2.sh              # Axis2自动部署脚本
├── DOCKER-SETUP.md             # Docker详细使用说明
├── QUICKSTART.md               # 5分钟快速启动指南
├── hw1/                        # 作业1：服务开发和调用
│   ├── dubbo-demo/             # Dubbo RPC服务
│   ├── spring-rest-demo/       # Spring RESTful服务
│   ├── axis2-demo/             # Axis2 SOAP服务
│   └── README.md               # 作业1详细说明
├── hw2/                        # 作业2：服务QoS预测
│   ├── src/
│   │   ├── models/             # 5种预测算法实现
│   │   ├── experiment.py       # 完整数据集实验
│   │   └── experiment_quick.py # 快速实验（推荐）
│   ├── data/                   # WS-DREAM数据集
│   ├── results/                # 实验结果
│   ├── doc/                    # 详细文档
│   ├── README.md               # 作业2说明
│   ├── EXPERIMENT_REPORT.md    # 实验报告
│   └── USAGE.md               # 使用指南
├── hw3/                        # 作业3：微服务部署与运行
│   ├── services/
│   │   ├── frontend/           # 前端服务
│   │   ├── api-gateway/        # API网关
│   │   ├── user-service/       # 用户服务
│   │   ├── product-service/    # 商品服务
│   │   └── order-service/      # 订单服务
│   ├── k8s/                    # Kubernetes配置文件
│   ├── doc/                    # 详细文档
│   ├── build-images.sh         # 镜像构建脚本
│   ├── deploy.sh               # 部署脚本
│   ├── cleanup.sh              # 清理脚本
│   └── README.md               # 作业3说明
├── hw4/                        # 作业4：微服务的可观测性
│   ├── services/
│   │   ├── frontend/           # 前端服务
│   │   ├── api-gateway/        # API网关（增强）
│   │   ├── user-service/       # 用户服务（增强）
│   │   ├── product-service/    # 商品服务（增强）
│   │   └── order-service/      # 订单服务（增强）
│   │       └── src/
│   │           ├── index.js    # 主程序
│   │           ├── metrics.js  # Prometheus指标
│   │           └── tracing.js  # OpenTelemetry追踪
│   ├── k8s/
│   │   ├── monitoring/         # 监控组件配置
│   │   │   ├── prometheus-config.yaml
│   │   │   ├── prometheus-deployment.yaml
│   │   │   ├── grafana-config.yaml
│   │   │   ├── grafana-deployment.yaml
│   │   │   └── jaeger-deployment.yaml
│   │   └── *-deployment.yaml   # 服务部署配置
│   ├── doc/
│   │   └── Homework-4.md       # 作业4详细报告
│   ├── build-images.sh         # 镜像构建脚本
│   ├── deploy.sh               # 部署脚本
│   ├── cleanup.sh              # 清理脚本
│   └── README.md               # 作业4说明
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

### 作业1：服务开发

- **语言**: Java 17 / 11
- **构建工具**: Maven 3.6+
- **框架**:
  - Apache Dubbo 3.2.0
  - Spring Boot 3.2.0
  - Apache Axis2 1.8.2
- **中间件**:
  - Zookeeper 3.8
  - Apache Tomcat 9.0

### 作业2：QoS预测

- **语言**: Python 3.10+
- **依赖库**:
  - NumPy - 数值计算
  - SciPy - 科学计算
  - scikit-learn - 机器学习工具
- **数据集**: WS-DREAM Dataset#1 (339用户 × 5,825服务)

### 作业3：微服务部署

- **容器编排**: Kubernetes (Minikube)
- **容器运行时**: Docker
- **后端框架**: Node.js + Express
- **前端**: HTML5 + CSS3 + JavaScript
- **通信协议**: HTTP/REST + JSON
- **服务发现**: Kubernetes DNS
- **负载均衡**: Kubernetes Service

### 作业4：微服务可观测性

- **监控系统**: Prometheus 2.48 + Grafana 10.2
- **追踪系统**: Jaeger 1.51 + OpenTelemetry
- **指标库**: prom-client 15.1 (Node.js)
- **追踪SDK**: @opentelemetry/sdk-node 0.45
- **数据格式**: OTLP (OpenTelemetry Protocol)
- **存储**: 内存/PVC (可扩展)

## 开发环境

### 作业1
- JDK 17 (推荐使用OpenJDK或Oracle JDK)
- Maven 3.6+
- Docker & Docker Compose
- IDE: IntelliJ IDEA / Eclipse / VS Code

### 作业2
- Python 3.10+
- pip (Python包管理器)
- IDE: PyCharm / VS Code / Jupyter Notebook

### 作业3 & 作业4
- Docker & Docker Compose
- Minikube
- kubectl
- Node.js 18+ (用于本地开发)
- 推荐：4核CPU，4GB以上内存（作业4建议8GB）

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

### 作业1：服务开发和调用
- **[快速启动指南](QUICKSTART.md)** - 5分钟快速上手（推荐首次使用）
- [Docker环境配置](DOCKER-SETUP.md) - Docker详细使用说明
- [作业1说明](hw1/README.md) - 服务开发和调用完整指南
- [作业1解答](hw1/doc/homework1-solution.md) - 完整代码和实现细节

### 作业2：服务QoS预测
- **[作业2说明](hw2/README.md)** - QoS预测项目概览（推荐首次阅读）
- [实验报告](hw2/EXPERIMENT_REPORT.md) - 详细实验结果和分析
- [使用指南](hw2/USAGE.md) - 如何运行实验和使用代码
- [项目总结](hw2/PROJECT_SUMMARY.md) - 项目完成情况总结
- [方法详解](hw2/doc/homework2-qos-prediction.md) - 5种算法原理详细说明

### 作业3：微服务部署与运行
- **[作业3说明](hw3/README.md)** - 微服务部署完整指南（推荐首次阅读）
- [作业3报告](hw3/doc/Homework-3.md) - 详细实现说明和测试结果

### 作业4：微服务的可观测性
- **[作业4说明](hw4/README.md)** - 可观测性实现完整指南（推荐首次阅读）
- [作业4报告](hw4/doc/Homework-4.md) - 详细实现说明、架构设计和测试验证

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
