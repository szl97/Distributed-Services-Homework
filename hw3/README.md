# 作业3：微服务部署与运行

本项目实现了一个完整的微服务电商应用，包含5个微服务，并使用Kubernetes进行容器编排和部署。

## 项目架构

```
┌─────────────┐
│   Frontend  │ (React SPA)
│   :3000     │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ API Gateway │ (Node.js + Express)
│   :8080     │
└──────┬──────┘
       │
       ├─────────────┬─────────────┬─────────────┐
       ▼             ▼             ▼             ▼
┌───────────┐ ┌───────────┐ ┌───────────┐ ┌───────────┐
│User Svc   │ │Product Svc│ │Order Svc  │ │Database   │
│  :8081    │ │  :8082    │ │  :8083    │ │PostgreSQL │
└───────────┘ └───────────┘ └───────────┘ └───────────┘
```

## 微服务说明

### 1. Frontend Service (前端服务)
- **技术栈**: React + Axios
- **端口**: 3000
- **功能**: 提供用户界面，展示商品列表、用户信息、订单管理

### 2. API Gateway (API网关)
- **技术栈**: Node.js + Express
- **端口**: 8080
- **功能**:
  - 统一入口，路由请求到各个微服务
  - 负载均衡
  - 认证授权
  - 请求日志记录

### 3. User Service (用户服务)
- **技术栈**: Node.js + Express + PostgreSQL
- **端口**: 8081
- **功能**:
  - 用户注册、登录
  - 用户信息管理
  - 用户列表查询

### 4. Product Service (商品服务)
- **技术栈**: Node.js + Express + In-Memory DB
- **端口**: 8082
- **功能**:
  - 商品信息管理
  - 商品列表查询
  - 商品详情查询

### 5. Order Service (订单服务)
- **技术栈**: Node.js + Express + In-Memory DB
- **端口**: 8083
- **功能**:
  - 创建订单
  - 查询订单
  - 订单状态管理

## 技术特性

- **服务发现**: 通过Kubernetes Service实现
- **负载均衡**: Kubernetes内置负载均衡
- **健康检查**: 每个服务提供健康检查端点
- **配置管理**: 使用ConfigMap和Secrets
- **持久化存储**: 使用PersistentVolume
- **水平扩展**: 支持通过Deployment进行副本扩展

## 快速开始

### 前置条件

1. 安装Docker
2. 安装kubectl
3. 安装minikube

### 1. 安装Minikube (如果未安装)

```bash
# macOS
brew install minikube

# Linux
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube

# Windows (使用Chocolatey)
choco install minikube
```

### 2. 启动Minikube

```bash
# 启动Minikube集群
minikube start --driver=docker --cpus=4 --memory=4096

# 启用minikube的docker环境
eval $(minikube docker-env)

# 验证集群状态
kubectl cluster-info
kubectl get nodes
```

### 3. 构建Docker镜像

```bash
cd hw3

# 构建所有服务的镜像
./build-images.sh

# 或者手动构建每个服务
cd services/api-gateway && docker build -t e-commerce/api-gateway:1.0 .
cd ../user-service && docker build -t e-commerce/user-service:1.0 .
cd ../product-service && docker build -t e-commerce/product-service:1.0 .
cd ../order-service && docker build -t e-commerce/order-service:1.0 .
cd ../frontend && docker build -t e-commerce/frontend:1.0 .
```

### 4. 部署到Kubernetes

```bash
# 部署所有服务
./deploy.sh
#或
kubectl apply -f k8s/

# 或者按顺序部署
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/postgres-deployment.yaml
kubectl apply -f k8s/user-service-deployment.yaml
kubectl apply -f k8s/product-service-deployment.yaml
kubectl apply -f k8s/order-service-deployment.yaml
kubectl apply -f k8s/api-gateway-deployment.yaml
kubectl apply -f k8s/frontend-deployment.yaml

# 查看部署状态
kubectl get all -n e-commerce
```

### 5. 访问应用

```bash
# 获取服务URL
minikube service frontend -n e-commerce --url
minikube service api-gateway -n e-commerce --url

# 或者使用端口转发
kubectl port-forward -n e-commerce service/frontend 3000:80
kubectl port-forward -n e-commerce service/api-gateway 8080:8080
```

然后在浏览器访问:
- Frontend: http://localhost:3000
- API Gateway: http://localhost:8080

### 6. 测试API

```bash
# 测试健康检查
curl http://localhost:8080/health

# 获取用户列表
curl http://localhost:8080/api/users

# 获取商品列表
curl http://localhost:8080/api/products

# 创建订单
curl -X POST http://localhost:8080/api/orders \
  -H "Content-Type: application/json" \
  -d '{"userId": 1, "productId": 1, "quantity": 2}'

# 获取订单列表
curl http://localhost:8080/api/orders
```

## 项目结构

```
hw3/
├── services/
│   ├── frontend/              # 前端服务
│   │   ├── public/
│   │   ├── src/
│   │   ├── package.json
│   │   └── Dockerfile
│   ├── api-gateway/           # API网关
│   │   ├── src/
│   │   ├── package.json
│   │   └── Dockerfile
│   ├── user-service/          # 用户服务
│   │   ├── src/
│   │   ├── package.json
│   │   └── Dockerfile
│   ├── product-service/       # 商品服务
│   │   ├── src/
│   │   ├── package.json
│   │   └── Dockerfile
│   └── order-service/         # 订单服务
│       ├── src/
│       ├── package.json
│       └── Dockerfile
├── k8s/                       # Kubernetes配置文件
│   ├── namespace.yaml
│   ├── configmap.yaml
│   ├── postgres-deployment.yaml
│   ├── user-service-deployment.yaml
│   ├── product-service-deployment.yaml
│   ├── order-service-deployment.yaml
│   ├── api-gateway-deployment.yaml
│   └── frontend-deployment.yaml
├── doc/                       # 文档
│   ├── Homework-3.md
│   └── architecture.md
├── build-images.sh            # 批量构建镜像脚本
├── deploy.sh                  # 一键部署脚本
└── README.md                  # 本文件
```

## Kubernetes资源

### Deployments
- `frontend`: 2副本
- `api-gateway`: 2副本
- `user-service`: 2副本
- `product-service`: 2副本
- `order-service`: 2副本
- `postgres`: 1副本

### Services
- `frontend`: LoadBalancer (端口80)
- `api-gateway`: LoadBalancer (端口8080)
- `user-service`: ClusterIP (端口8081)
- `product-service`: ClusterIP (端口8082)
- `order-service`: ClusterIP (端口8083)
- `postgres`: ClusterIP (端口5432)

## 运维命令

### 查看资源状态

```bash
# 查看所有资源
kubectl get all -n e-commerce

# 查看Pod状态
kubectl get pods -n e-commerce

# 查看服务
kubectl get services -n e-commerce

# 查看部署
kubectl get deployments -n e-commerce
```

### 查看日志

```bash
# 查看特定Pod日志
kubectl logs -n e-commerce <pod-name>

# 实时跟踪日志
kubectl logs -n e-commerce <pod-name> -f

# 查看之前的日志
kubectl logs -n e-commerce <pod-name> --previous
```

### 扩展服务

```bash
# 扩展到3个副本
kubectl scale deployment user-service -n e-commerce --replicas=3

# 自动扩展
kubectl autoscale deployment user-service -n e-commerce --min=2 --max=5 --cpu-percent=80
```

### 更新服务

```bash
# 更新镜像
kubectl set image deployment/user-service -n e-commerce user-service=e-commerce/user-service:2.0

# 查看更新状态
kubectl rollout status deployment/user-service -n e-commerce

# 回滚
kubectl rollout undo deployment/user-service -n e-commerce
```

### 调试

```bash
# 进入容器
kubectl exec -it -n e-commerce <pod-name> -- /bin/sh

# 查看资源使用情况
kubectl top pods -n e-commerce
kubectl top nodes

# 描述资源
kubectl describe pod -n e-commerce <pod-name>
kubectl describe service -n e-commerce <service-name>
```

## 清理资源

```bash
# 删除所有资源
kubectl delete namespace e-commerce

# 或者删除特定资源
kubectl delete -f k8s/

# 停止Minikube
minikube stop

# 删除Minikube集群
minikube delete
```

## 监控和可观测性

### 启用Minikube插件

```bash
# 启用metrics-server
minikube addons enable metrics-server

# 启用dashboard
minikube addons enable dashboard

# 访问dashboard
minikube dashboard
```

### 健康检查端点

所有服务都提供以下端点:

- `GET /health` - 健康检查
- `GET /metrics` - 性能指标 (可选)

## 参考资料

- [Kubernetes官方文档](https://kubernetes.io/docs/)
- [Minikube文档](https://minikube.sigs.k8s.io/docs/)
- [Docker文档](https://docs.docker.com/)
- [Node.js最佳实践](https://github.com/goldbergyoni/nodebestpractices)

## 常见问题

### Q: 镜像拉取失败?
A: 确保使用了minikube的docker环境: `eval $(minikube docker-env)`

### Q: 服务无法访问?
A: 检查服务状态和端口转发是否正确设置

### Q: Pod一直在Pending状态?
A: 检查资源限制，可能需要增加minikube的CPU和内存配置

### Q: 如何查看详细错误信息?
A: 使用 `kubectl describe pod <pod-name> -n e-commerce` 和 `kubectl logs <pod-name> -n e-commerce`

## 许可证

本项目仅用于教学目的。
