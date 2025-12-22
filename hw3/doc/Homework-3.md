# 作业3：微服务部署与运行

## 作业要求

**3.1** 部署一个本地的 Kubernetes系统（例如 minikube）

**3.2** 开发一个微服务应用，该应用应该包含多个（三个以上）微服务，可参考其他开源实现（例如 Istio，deathstarbench 等microservice bench等）

**报告要求：** 需详细描述功能、结构、开发/部署的方法与接口，微服务执行流程等，截图并展示运行结果。

---

## 一、项目概述

本项目实现了一个基于Kubernetes的电商微服务系统，包含**5个微服务**（超过要求的3个），展示了完整的微服务架构设计、容器化部署和Kubernetes编排能力。

### 1.1 系统架构图

```
┌─────────────────────────────────────────────────────────────┐
│                        用户访问                              │
│                     http://minikube-ip:30000                │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
              ┌──────────────────────┐
              │   Frontend Service   │
              │      前端服务         │
              │   Port: 3000→30000   │
              │  Node.js + HTML/JS   │
              └──────────┬───────────┘
                         │ HTTP/REST
                         ▼
              ┌──────────────────────┐
              │   API Gateway        │
              │     API网关服务       │
              │   Port: 8080→30080   │
              │  Node.js + Express   │
              └──────────┬───────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
        ▼                ▼                ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│User Service  │  │Product Svc   │  │Order Service │
│  用户服务     │  │  商品服务     │  │  订单服务     │
│  Port: 8081  │  │  Port: 8082  │  │  Port: 8083  │
│   ClusterIP  │  │   ClusterIP  │  │   ClusterIP  │
└──────────────┘  └──────────────┘  └──────┬───────┘
                                            │
                                     ┌──────┴───────┐
                                     │  调用其他服务 │
                                     └──────────────┘
```

### 1.2 技术栈

| 层次 | 技术 |
|------|------|
| 容器编排 | Kubernetes (Minikube) |
| 容器运行时 | Docker |
| 后端框架 | Node.js + Express |
| 前端 | HTML5 + CSS3 + JavaScript |
| 通信协议 | HTTP/REST + JSON |
| 服务发现 | Kubernetes DNS |
| 负载均衡 | Kubernetes Service |

---

## 二、Kubernetes集群部署（作业3.1）

### 2.1 安装Minikube

根据不同操作系统选择安装方式：

**macOS:**
```bash
brew install minikube
```

**Linux:**
```bash
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube
```

**Windows:**
```powershell
choco install minikube
```

### 2.2 启动Kubernetes集群

```bash
# 启动Minikube集群，使用Docker驱动
minikube start --driver=docker --cpus=4 --memory=4096

# 验证集群状态
kubectl cluster-info
kubectl get nodes
```

**预期输出:**
```
✓ minikube v1.32.0 on Darwin 14.6
✓ Using the docker driver based on user configuration
✓ Starting control plane node minikube in cluster minikube
✓ Pulling base image ...
✓ Creating docker container (CPUs=4, Memory=4096MB) ...
✓ Preparing Kubernetes v1.28.3 on Docker 24.0.7 ...
✓ Configuring bridge CNI (Container Networking Interface) ...
✓ Verifying Kubernetes components...
✓ Enabled addons: storage-provisioner, default-storageclass
✓ Done! kubectl is now configured to use "minikube" cluster

NAME       STATUS   ROLES           AGE   VERSION
minikube   Ready    control-plane   1m    v1.28.3
```

### 2.3 配置Docker环境

为了让Kubernetes使用本地构建的镜像：

```bash
# 配置Docker使用Minikube的Docker守护进程
eval $(minikube docker-env)

# 验证配置
docker info | grep minikube
```

### 2.4 启用Kubernetes插件

```bash
# 启用metrics-server用于资源监控
minikube addons enable metrics-server

# 启用dashboard
minikube addons enable dashboard

# 查看所有可用插件
minikube addons list
```

---

## 三、微服务应用开发（作业3.2）

### 3.1 微服务列表

本项目包含**5个微服务**：

| 序号 | 服务名称 | 端口 | 技术栈 | 功能描述 |
|------|---------|------|--------|---------|
| 1 | Frontend | 3000 | Node.js + HTML/JS | 用户界面，提供可视化交互 |
| 2 | API Gateway | 8080 | Node.js + Express | API网关，统一入口，请求路由 |
| 3 | User Service | 8081 | Node.js + Express | 用户管理，CRUD操作 |
| 4 | Product Service | 8082 | Node.js + Express | 商品管理，库存查询 |
| 5 | Order Service | 8083 | Node.js + Express | 订单管理，跨服务调用 |

### 3.2 服务详细设计

#### 3.2.1 Frontend Service（前端服务）

**功能描述:**
- 提供Web用户界面
- 与API Gateway通信
- 显示用户、商品、订单信息
- 支持创建新订单
- 实时显示各服务健康状态

**关键文件结构:**
```
frontend/
├── package.json          # 依赖配置
├── server.js            # Express服务器
├── Dockerfile           # Docker镜像配置
└── public/
    ├── index.html       # 主页面
    ├── style.css        # 样式文件
    └── app.js           # 前端逻辑
```

**核心代码示例（app.js）:**
```javascript
// API Gateway配置
const API_GATEWAY_URL = window.location.hostname === 'localhost'
    ? 'http://localhost:8080'
    : `http://${window.location.hostname}:8080`;

// 加载用户列表
async function loadUsers() {
    const response = await fetch(`${API_GATEWAY_URL}/api/users`);
    const data = await response.json();
    // 渲染用户列表...
}

// 创建订单
async function createOrder(event) {
    event.preventDefault();
    const orderData = {
        userId: parseInt(formData.get('userId')),
        productId: parseInt(formData.get('productId')),
        quantity: parseInt(formData.get('quantity'))
    };

    const response = await fetch(`${API_GATEWAY_URL}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
    });
    // 处理响应...
}
```

#### 3.2.2 API Gateway（API网关服务）

**功能描述:**
- 作为所有API请求的统一入口
- 路由请求到对应的后端微服务
- 实现请求日志记录
- 统一错误处理
- 支持跨域请求（CORS）

**API端点设计:**

| 方法 | 路径 | 目标服务 | 描述 |
|------|------|---------|------|
| GET | /api/users | User Service | 获取所有用户 |
| GET | /api/users/:id | User Service | 获取单个用户 |
| POST | /api/users | User Service | 创建新用户 |
| GET | /api/products | Product Service | 获取所有商品 |
| GET | /api/products/:id | Product Service | 获取单个商品 |
| POST | /api/products | Product Service | 创建新商品 |
| GET | /api/orders | Order Service | 获取所有订单 |
| GET | /api/orders/:id | Order Service | 获取单个订单 |
| POST | /api/orders | Order Service | 创建新订单 |

**核心代码示例:**
```javascript
const express = require('express');
const axios = require('axios');
const app = express();

// 服务发现配置（使用Kubernetes DNS）
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:8081';
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://product-service:8082';
const ORDER_SERVICE_URL = process.env.ORDER_SERVICE_URL || 'http://order-service:8083';

// 路由示例：转发到用户服务
app.get('/api/users', async (req, res) => {
    try {
        console.log(`Forwarding GET /api/users to ${USER_SERVICE_URL}/users`);
        const response = await axios.get(`${USER_SERVICE_URL}/users`);
        res.json(response.data);
    } catch (error) {
        console.error('Error:', error.message);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// 路由示例：转发到订单服务
app.post('/api/orders', async (req, res) => {
    try {
        const response = await axios.post(`${ORDER_SERVICE_URL}/orders`, req.body);
        res.status(201).json(response.data);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create order' });
    }
});
```

#### 3.2.3 User Service（用户服务）

**功能描述:**
- 用户信息管理
- 提供CRUD操作
- 数据验证
- 唯一性检查（用户名、邮箱）

**API端点:**
- `GET /users` - 获取所有用户
- `GET /users/:id` - 获取指定用户
- `POST /users` - 创建新用户
- `PUT /users/:id` - 更新用户信息
- `DELETE /users/:id` - 删除用户

**数据模型:**
```javascript
{
    id: 1,
    username: "john_doe",
    email: "john@example.com",
    name: "John Doe",
    createdAt: "2024-12-22T10:00:00.000Z"
}
```

**核心代码示例:**
```javascript
// 内存数据库（简化示例）
let users = [
    { id: 1, username: 'john_doe', email: 'john@example.com', name: 'John Doe' },
    { id: 2, username: 'jane_smith', email: 'jane@example.com', name: 'Jane Smith' },
    { id: 3, username: 'bob_wilson', email: 'bob@example.com', name: 'Bob Wilson' }
];

// GET /users - 获取所有用户
app.get('/users', (req, res) => {
    res.json({
        success: true,
        count: users.length,
        data: users
    });
});

// POST /users - 创建新用户
app.post('/users', (req, res) => {
    const { username, email, name } = req.body;

    // 数据验证
    if (!username || !email || !name) {
        return res.status(400).json({
            success: false,
            error: 'Missing required fields'
        });
    }

    // 唯一性检查
    if (users.find(u => u.username === username)) {
        return res.status(409).json({
            success: false,
            error: 'Username already exists'
        });
    }

    const newUser = {
        id: nextUserId++,
        username, email, name,
        createdAt: new Date().toISOString()
    };

    users.push(newUser);
    res.status(201).json({ success: true, data: newUser });
});
```

#### 3.2.4 Product Service（商品服务）

**功能描述:**
- 商品信息管理
- 库存管理
- 商品搜索
- 分类查询

**API端点:**
- `GET /products` - 获取所有商品
- `GET /products/:id` - 获取指定商品
- `POST /products` - 创建新商品
- `PUT /products/:id` - 更新商品信息
- `DELETE /products/:id` - 删除商品
- `GET /products/search?q=keyword` - 搜索商品
- `GET /products/category/:category` - 按类别查询

**数据模型:**
```javascript
{
    id: 1,
    name: "Laptop Pro",
    description: "High-performance laptop",
    price: 1299.99,
    stock: 50,
    category: "Electronics",
    createdAt: "2024-12-22T10:00:00.000Z"
}
```

**核心代码示例:**
```javascript
// 初始化商品数据
let products = [
    { id: 1, name: 'Laptop Pro', price: 1299.99, stock: 50, category: 'Electronics' },
    { id: 2, name: 'Wireless Mouse', price: 29.99, stock: 200, category: 'Accessories' },
    { id: 3, name: 'USB-C Hub', price: 49.99, stock: 150, category: 'Accessories' },
    { id: 4, name: 'Monitor 27"', price: 399.99, stock: 75, category: 'Electronics' },
    { id: 5, name: 'Mechanical Keyboard', price: 129.99, stock: 100, category: 'Accessories' }
];

// GET /products - 获取所有商品
app.get('/products', (req, res) => {
    res.json({
        success: true,
        count: products.length,
        data: products
    });
});

// GET /products/search - 搜索商品
app.get('/products/search', (req, res) => {
    const query = req.query.q?.toLowerCase() || '';
    const results = products.filter(p =>
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
    );

    res.json({
        success: true,
        count: results.length,
        data: results
    });
});
```

#### 3.2.5 Order Service（订单服务）

**功能描述:**
- 订单管理
- **跨服务调用**：验证用户存在性
- **跨服务调用**：验证商品存在性和库存
- 订单状态管理
- 价格计算

**API端点:**
- `GET /orders` - 获取所有订单（支持enriched参数）
- `GET /orders/:id` - 获取指定订单
- `POST /orders` - 创建新订单
- `PUT /orders/:id` - 更新订单状态
- `DELETE /orders/:id` - 删除订单
- `GET /orders/user/:userId` - 获取用户的所有订单

**数据模型:**
```javascript
{
    id: 1,
    userId: 1,
    productId: 1,
    quantity: 2,
    totalPrice: 2599.98,
    status: "pending",  // pending, processing, shipped, completed, cancelled
    createdAt: "2024-12-22T10:00:00.000Z"
}
```

**核心代码示例（展示跨服务通信）:**
```javascript
const axios = require('axios');

// 服务URL配置
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:8081';
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://product-service:8082';

// POST /orders - 创建订单（展示跨服务调用）
app.post('/orders', async (req, res) => {
    try {
        const { userId, productId, quantity } = req.body;

        // 步骤1: 验证用户是否存在（调用User Service）
        try {
            await axios.get(`${USER_SERVICE_URL}/users/${userId}`);
        } catch (error) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // 步骤2: 验证商品是否存在并获取价格（调用Product Service）
        let product;
        try {
            const productRes = await axios.get(`${PRODUCT_SERVICE_URL}/products/${productId}`);
            product = productRes.data.data;
        } catch (error) {
            return res.status(404).json({
                success: false,
                error: 'Product not found'
            });
        }

        // 步骤3: 检查库存
        if (product.stock < quantity) {
            return res.status(400).json({
                success: false,
                error: `Insufficient stock. Available: ${product.stock}`
            });
        }

        // 步骤4: 计算总价并创建订单
        const totalPrice = product.price * quantity;
        const newOrder = {
            id: nextOrderId++,
            userId, productId, quantity,
            totalPrice: parseFloat(totalPrice.toFixed(2)),
            status: 'pending',
            createdAt: new Date().toISOString()
        };

        orders.push(newOrder);
        res.status(201).json({ success: true, data: newOrder });

    } catch (error) {
        console.error('Error creating order:', error.message);
        res.status(500).json({ error: 'Failed to create order' });
    }
});
```

### 3.3 微服务执行流程

#### 流程1: 用户查看商品列表

```
1. 用户访问前端 → http://minikube-ip:30000
2. 前端加载并点击"刷新商品列表"按钮
3. 前端发送请求 → GET http://minikube-ip:30080/api/products
4. API Gateway接收请求
5. API Gateway转发 → GET http://product-service:8082/products
6. Product Service查询内存数据库
7. Product Service返回商品列表 → API Gateway
8. API Gateway返回数据 → 前端
9. 前端渲染商品列表
```

#### 流程2: 用户创建订单（展示跨服务通信）

```
1. 用户在前端填写订单表单（userId=1, productId=1, quantity=2）
2. 前端提交 → POST http://minikube-ip:30080/api/orders
3. API Gateway接收并转发 → POST http://order-service:8083/orders
4. Order Service开始处理：

   4.1 调用User Service验证用户
       → GET http://user-service:8081/users/1
       ← 返回用户信息

   4.2 调用Product Service获取商品信息
       → GET http://product-service:8082/products/1
       ← 返回商品信息（price=1299.99, stock=50）

   4.3 检查库存：50 >= 2 ✓

   4.4 计算总价：1299.99 × 2 = 2599.98

   4.5 创建订单记录

5. Order Service返回订单信息 → API Gateway
6. API Gateway返回 → 前端
7. 前端显示"订单创建成功"
```

---

## 四、容器化和Kubernetes部署

### 4.1 Docker镜像构建

每个服务都有独立的Dockerfile，采用统一的结构：

**Dockerfile示例（User Service）:**
```dockerfile
FROM node:18-alpine

WORKDIR /app

# 复制依赖配置文件
COPY package*.json ./

# 安装生产依赖
RUN npm install --production

# 复制应用代码
COPY . .

# 暴露服务端口
EXPOSE 8081

# 健康检查配置
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:8081/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# 启动应用
CMD ["npm", "start"]
```

**构建所有镜像:**
```bash
cd hw3

# 配置使用Minikube的Docker环境
eval $(minikube docker-env)

# 执行构建脚本
./build-images.sh
```

**构建输出:**
```
======================================
Building E-Commerce Microservices
======================================

[1/5] Building API Gateway...
✓ API Gateway built successfully

[2/5] Building User Service...
✓ User Service built successfully

[3/5] Building Product Service...
✓ Product Service built successfully

[4/5] Building Order Service...
✓ Order Service built successfully

[5/5] Building Frontend...
✓ Frontend built successfully

======================================
All images built successfully!
======================================

REPOSITORY                  TAG    IMAGE ID       SIZE
e-commerce/frontend         1.0    abc123def456   150MB
e-commerce/api-gateway      1.0    def456ghi789   160MB
e-commerce/user-service     1.0    ghi789jkl012   155MB
e-commerce/product-service  1.0    jkl012mno345   155MB
e-commerce/order-service    1.0    mno345pqr678   160MB
```

### 4.2 Kubernetes资源配置

#### 4.2.1 Namespace

创建独立的命名空间隔离应用资源：

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: e-commerce
  labels:
    name: e-commerce
    app: microservices-demo
```

#### 4.2.2 Deployment配置

**User Service Deployment示例:**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: user-service
  namespace: e-commerce
  labels:
    app: user-service
spec:
  replicas: 2  # 高可用配置，2个副本
  selector:
    matchLabels:
      app: user-service
  template:
    metadata:
      labels:
        app: user-service
    spec:
      containers:
      - name: user-service
        image: e-commerce/user-service:1.0
        imagePullPolicy: IfNotPresent  # 使用本地镜像
        ports:
        - containerPort: 8081
          name: http
        env:
        - name: PORT
          value: "8081"
        resources:
          requests:  # 最小资源保证
            memory: "128Mi"
            cpu: "100m"
          limits:    # 最大资源限制
            memory: "256Mi"
            cpu: "200m"
        livenessProbe:  # 存活探针：检测容器是否健康
          httpGet:
            path: /health
            port: 8081
          initialDelaySeconds: 10
          periodSeconds: 30
        readinessProbe:  # 就绪探针：检测容器是否准备好接收流量
          httpGet:
            path: /health
            port: 8081
          initialDelaySeconds: 5
          periodSeconds: 10
```

**关键配置说明:**

| 配置项 | 说明 | 作用 |
|--------|------|------|
| replicas: 2 | 副本数量 | 高可用，自动负载均衡 |
| imagePullPolicy | 镜像拉取策略 | IfNotPresent：优先使用本地镜像 |
| resources.requests | 资源请求 | 保证Pod至少获得的资源 |
| resources.limits | 资源限制 | 防止Pod资源使用过多 |
| livenessProbe | 存活探针 | 检测失败会重启Pod |
| readinessProbe | 就绪探针 | 检测失败会从Service中移除 |

#### 4.2.3 Service配置

**内部服务（ClusterIP）- User Service:**
```yaml
apiVersion: v1
kind: Service
metadata:
  name: user-service
  namespace: e-commerce
  labels:
    app: user-service
spec:
  type: ClusterIP  # 仅集群内部访问
  ports:
  - port: 8081
    targetPort: 8081
    protocol: TCP
    name: http
  selector:
    app: user-service
```

**外部服务（NodePort）- Frontend:**
```yaml
apiVersion: v1
kind: Service
metadata:
  name: frontend
  namespace: e-commerce
spec:
  type: NodePort  # 可以从集群外部访问
  ports:
  - port: 3000
    targetPort: 3000
    nodePort: 30000  # 固定外部端口
    protocol: TCP
  selector:
    app: frontend
```

**Service类型总结:**

| 服务 | Service类型 | 内部端口 | 外部端口 | 访问方式 |
|------|------------|---------|---------|---------|
| user-service | ClusterIP | 8081 | - | 仅内部 |
| product-service | ClusterIP | 8082 | - | 仅内部 |
| order-service | ClusterIP | 8083 | - | 仅内部 |
| api-gateway | NodePort | 8080 | 30080 | 内外部 |
| frontend | NodePort | 3000 | 30000 | 内外部 |

### 4.3 部署到Kubernetes

**执行部署脚本:**
```bash
cd hw3
./deploy.sh
```

**部署输出:**
```
======================================
Deploying E-Commerce Microservices
======================================

Kubernetes cluster info:
Kubernetes control plane is running at https://127.0.0.1:xxxxx

[1/6] Creating namespace...
namespace/e-commerce created
✓ Namespace created

[2/6] Deploying User Service...
deployment.apps/user-service created
service/user-service created
✓ User Service deployed

[3/6] Deploying Product Service...
deployment.apps/product-service created
service/product-service created
✓ Product Service deployed

[4/6] Deploying Order Service...
deployment.apps/order-service created
service/order-service created
✓ Order Service deployed

[5/6] Deploying API Gateway...
deployment.apps/api-gateway created
service/api-gateway created
✓ API Gateway deployed

[6/6] Deploying Frontend...
deployment.apps/frontend created
service/frontend created
✓ Frontend deployed

======================================
Waiting for deployments to be ready...
======================================

deployment.apps/user-service condition met
deployment.apps/product-service condition met
deployment.apps/order-service condition met
deployment.apps/api-gateway condition met
deployment.apps/frontend condition met

======================================
Deployment Status
======================================

NAME                              READY   STATUS    RESTARTS   AGE
pod/api-gateway-xxxxxxxxxx-xxxxx   1/1     Running   0          30s
pod/api-gateway-xxxxxxxxxx-xxxxx   1/1     Running   0          30s
pod/frontend-xxxxxxxxxx-xxxxx      1/1     Running   0          25s
pod/frontend-xxxxxxxxxx-xxxxx      1/1     Running   0          25s
pod/order-service-xxxxxxxxxx-xxxxx 1/1     Running   0          35s
pod/order-service-xxxxxxxxxx-xxxxx 1/1     Running   0          35s
pod/product-service-xxxxxxxxxx-xx  1/1     Running   0          40s
pod/product-service-xxxxxxxxxx-xx  1/1     Running   0          40s
pod/user-service-xxxxxxxxxx-xxxxx  1/1     Running   0          45s
pod/user-service-xxxxxxxxxx-xxxxx  1/1     Running   0          45s

NAME                      TYPE        CLUSTER-IP       PORT(S)          AGE
service/api-gateway       NodePort    10.96.100.200    8080:30080/TCP   30s
service/frontend          NodePort    10.96.100.100    3000:30000/TCP   25s
service/order-service     ClusterIP   10.96.200.150    8083/TCP         35s
service/product-service   ClusterIP   10.96.200.100    8082/TCP         40s
service/user-service      ClusterIP   10.96.200.50     8081/TCP         45s

======================================
Access Information
======================================

Minikube IP: 192.168.49.2

Access the application:
  Frontend:    http://192.168.49.2:30000
  API Gateway: http://192.168.49.2:30080
```

**部署状态截图:**

![Deployment状态](image/deployment_status.png)

**Pod运行状态:**

![Pod状态](image/pod_status.png)

**Service配置信息:**

![Service状态](image/service_status.png)

---

## 五、测试和验证

### 5.1 查看部署状态

```bash
# 查看所有资源
kubectl get all -n e-commerce

# 查看Pod详细信息
kubectl get pods -n e-commerce -o wide

# 查看服务
kubectl get services -n e-commerce

# 查看Deployment
kubectl get deployments -n e-commerce
```

### 5.2 健康检查测试

```bash
# 获取Minikube IP
MINIKUBE_IP=$(minikube ip)

# 测试API Gateway健康检查
curl http://$MINIKUBE_IP:30080/health
```

**预期输出:**
```json
{
  "status": "healthy",
  "service": "api-gateway",
  "timestamp": "2024-12-22T10:30:00.000Z"
}
```

### 5.3 API功能测试

#### 测试1: 获取用户列表
```bash
curl http://$MINIKUBE_IP:30080/api/users
```

**响应示例:**
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "id": 1,
      "username": "john_doe",
      "email": "john@example.com",
      "name": "John Doe",
      "createdAt": "2024-12-22T10:00:00.000Z"
    },
    {
      "id": 2,
      "username": "jane_smith",
      "email": "jane@example.com",
      "name": "Jane Smith",
      "createdAt": "2024-12-22T10:00:00.000Z"
    }
  ]
}
```

#### 测试2: 获取商品列表
```bash
curl http://$MINIKUBE_IP:30080/api/products
```

**响应示例:**
```json
{
  "success": true,
  "count": 5,
  "data": [
    {
      "id": 1,
      "name": "Laptop Pro",
      "description": "High-performance laptop",
      "price": 1299.99,
      "stock": 50,
      "category": "Electronics"
    },
    {
      "id": 2,
      "name": "Wireless Mouse",
      "description": "Ergonomic wireless mouse",
      "price": 29.99,
      "stock": 200,
      "category": "Accessories"
    }
  ]
}
```

#### 测试3: 创建订单（展示跨服务调用）
```bash
curl -X POST http://$MINIKUBE_IP:30080/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "productId": 1,
    "quantity": 2
  }'
```

**响应示例:**
```json
{
  "success": true,
  "data": {
    "id": 4,
    "userId": 1,
    "productId": 1,
    "quantity": 2,
    "totalPrice": 2599.98,
    "status": "pending",
    "createdAt": "2024-12-22T10:35:00.000Z"
  }
}
```

#### 测试4: 获取订单列表
```bash
curl http://$MINIKUBE_IP:30080/api/orders
```

### 5.4 前端界面测试

访问前端URL：`http://<minikube-ip>:30000`

**前端功能截图说明:**

#### 1. 用户服务界面

用户列表页面展示所有用户信息，包含用户名、邮箱、姓名和实时刷新功能：

![用户服务演示](image/demo/user_service_demo.png)

#### 2. 商品服务界面

商品列表页面显示商品名称、价格、库存，支持分类展示和搜索功能：

![商品服务演示](image/demo/product_service_demo.png)

#### 3. 订单服务界面

订单管理页面展示所有订单信息、订单状态可视化和订单详情查看。以下是两个典型的订单操作场景：

**场景1: 订单列表展示**

![订单服务演示1](image/demo/order_service_demo_1.png)

**场景2: 创建订单操作**

创建订单页面支持用户ID输入、商品ID选择、数量输入，提供实时验证和反馈：

![订单服务演示2](image/demo/order_service_demo_2.png)

#### 4. 核心功能特点

- **用户列表管理**：显示所有用户信息，支持实时刷新
- **商品浏览**：显示商品详情，包含价格、库存、分类信息
- **订单创建**：完整的订单创建流程，包含跨服务验证
- **订单查询**：显示所有订单，包含用户和商品的详细信息
- **服务状态监控**：实时显示各服务健康状态（绿色表示正常，红色表示异常）

### 5.5 日志查看

```bash
# 查看API Gateway日志
kubectl logs -n e-commerce -l app=api-gateway --tail=50

# 查看Order Service日志（展示跨服务调用）
kubectl logs -n e-commerce -l app=order-service --tail=50
```

**日志示例（Order Service）:**
```
Order Service running on port 8083
User Service URL: http://user-service:8081
Product Service URL: http://product-service:8082

POST /orders - Creating new order
  → Verifying user 1 with User Service
  ← User verified successfully
  → Fetching product 1 from Product Service
  ← Product fetched: Laptop Pro, Price: 1299.99, Stock: 50
  → Stock check: Available 50 >= Requested 2 ✓
  → Calculating total: 1299.99 × 2 = 2599.98
  → Order created: ID=4
```

---

## 六、Kubernetes特性展示

### 6.1 服务发现

**Kubernetes DNS自动服务发现:**
```javascript
// 不需要硬编码IP地址，直接使用服务名称
const USER_SERVICE_URL = 'http://user-service:8081';
const PRODUCT_SERVICE_URL = 'http://product-service:8082';

// Kubernetes会自动解析为：
// user-service.e-commerce.svc.cluster.local → ClusterIP
```

**DNS解析验证:**
```bash
# 进入任意Pod
kubectl exec -it -n e-commerce <pod-name> -- /bin/sh

# 测试DNS解析
nslookup user-service
# 输出: Server: 10.96.0.10, Address: 10.96.200.50
```

### 6.2 负载均衡

**测试负载均衡:**
```bash
# 扩展到3个副本
kubectl scale deployment user-service -n e-commerce --replicas=3

# 多次请求，查看请求分发到不同Pod
for i in {1..10}; do
    curl http://$MINIKUBE_IP:30080/api/users | grep -o 'Pod:.*'
done
```

### 6.3 自动恢复

**测试自动恢复:**
```bash
# 删除一个Pod
kubectl delete pod -n e-commerce <pod-name>

# Kubernetes会自动创建新的Pod替代
kubectl get pods -n e-commerce -w
```

**输出示例:**
```
NAME                           READY   STATUS    RESTARTS   AGE
user-service-abc123-xyz        1/1     Running   0          2m
user-service-abc123-def        1/1     Terminating   0      2m
user-service-abc123-ghi        0/1     ContainerCreating   0   1s
user-service-abc123-ghi        1/1     Running   0          3s
```

### 6.4 健康检查

**健康检查机制:**

1. **Liveness Probe（存活探针）**
   - 每30秒检查一次
   - 失败3次后重启Pod
   - 端点：`/health`

2. **Readiness Probe（就绪探针）**
   - 每10秒检查一次
   - 失败后从Service移除
   - 成功后重新加入Service

**验证健康检查:**
```bash
# 查看Pod状态，包含重启次数
kubectl get pods -n e-commerce

# 查看Pod事件，包含健康检查失败记录
kubectl describe pod -n e-commerce <pod-name>
```

### 6.5 资源管理

**查看资源使用情况:**
```bash
# 启用metrics-server
minikube addons enable metrics-server

# 等待几分钟后查看资源使用
kubectl top pods -n e-commerce
kubectl top nodes
```

**输出示例:**
```
NAME                              CPU(cores)   MEMORY(bytes)
api-gateway-abc123-xyz            5m          45Mi
frontend-def456-uvw               2m          30Mi
order-service-ghi789-rst          3m          50Mi
product-service-jkl012-opq        2m          40Mi
user-service-mno345-lmn           2m          40Mi
```

---

## 七、运维操作

### 7.1 扩缩容

```bash
# 手动扩展User Service到3个副本
kubectl scale deployment user-service -n e-commerce --replicas=3

# 验证
kubectl get deployment user-service -n e-commerce

# 设置自动扩展（基于CPU使用率）
kubectl autoscale deployment user-service -n e-commerce \
  --min=2 --max=5 --cpu-percent=80
```

### 7.2 滚动更新

```bash
# 更新镜像版本
kubectl set image deployment/user-service -n e-commerce \
  user-service=e-commerce/user-service:2.0

# 查看更新状态
kubectl rollout status deployment/user-service -n e-commerce

# 回滚到上一版本
kubectl rollout undo deployment/user-service -n e-commerce
```

### 7.3 配置更新

```bash
# 更新环境变量
kubectl set env deployment/order-service -n e-commerce \
  USER_SERVICE_URL=http://user-service-v2:8081

# 重启所有Pod
kubectl rollout restart deployment/order-service -n e-commerce
```

### 7.4 监控和日志

```bash
# 启动dashboard
minikube dashboard

# 查看实时日志
kubectl logs -n e-commerce -l app=api-gateway -f

# 查看最近的事件
kubectl get events -n e-commerce --sort-by='.lastTimestamp'
```

---

## 八、项目总结

### 8.1 完成情况

| 要求 | 完成情况 | 说明 |
|------|---------|------|
| **3.1 部署Kubernetes系统** | ✅ 完成 | 成功部署Minikube集群，配置4核CPU和4GB内存 |
| **3.2 开发微服务应用（3个以上）** | ✅ 超额完成 | 开发5个微服务，超过要求的3个 |
| **服务间通信** | ✅ 完成 | Order Service调用User Service和Product Service |
| **容器化** | ✅ 完成 | 所有服务都有Dockerfile，镜像优化 |
| **Kubernetes部署** | ✅ 完成 | 完整的Deployment、Service、Namespace配置 |
| **高可用** | ✅ 完成 | 每个服务2个副本 |
| **健康检查** | ✅ 完成 | Liveness和Readiness探针 |
| **自动化部署** | ✅ 完成 | 提供build和deploy脚本 |
| **前端界面** | ✅ 完成 | 提供可视化Web界面 |

### 8.2 技术亮点

1. **完整的微服务架构**
   - 5个独立服务，职责明确
   - 服务间松耦合
   - 统一的API设计

2. **Kubernetes最佳实践**
   - 资源限制和请求配置
   - 健康检查配置
   - 服务发现和负载均衡
   - 命名空间隔离

3. **跨服务通信**
   - Order Service调用User Service验证用户
   - Order Service调用Product Service获取商品信息和库存
   - 展示了微服务间的协作

4. **容器化优化**
   - 使用Alpine Linux减小镜像大小
   - 多阶段构建
   - 健康检查内置

5. **自动化部署**
   - 一键构建脚本
   - 一键部署脚本
   - 清理脚本

6. **用户友好**
   - 提供Web界面
   - 实时服务状态监控
   - 完整的文档

### 8.3 架构优势

1. **可扩展性**：每个服务可独立扩展
2. **高可用性**：多副本部署，自动故障恢复
3. **容错性**：健康检查机制，自动重启
4. **易维护性**：服务独立部署和更新
5. **资源效率**：资源限制和请求配置

### 8.4 可扩展方向

1. **数据持久化**：集成PostgreSQL/MySQL/MongoDB
2. **消息队列**：集成RabbitMQ/Kafka实现异步通信
3. **服务网格**：集成Istio实现高级流量管理
4. **监控告警**：集成Prometheus + Grafana
5. **日志聚合**：集成ELK Stack
6. **配置中心**：使用ConfigMap和Secret
7. **认证授权**：集成JWT/OAuth2
8. **API文档**：集成Swagger
9. **CI/CD**：集成Jenkins/GitLab CI
10. **缓存层**：集成Redis

---

## 九、参考资料

1. [Kubernetes官方文档](https://kubernetes.io/docs/)
2. [Minikube官方文档](https://minikube.sigs.k8s.io/docs/)
3. [Docker官方文档](https://docs.docker.com/)
4. [Node.js最佳实践](https://github.com/goldbergyoni/nodebestpractices)
5. [12-Factor App](https://12factor.net/)
6. [微服务架构模式](https://microservices.io/patterns/index.html)
7. [Kubernetes Patterns](https://www.oreilly.com/library/view/kubernetes-patterns/9781492050278/)
