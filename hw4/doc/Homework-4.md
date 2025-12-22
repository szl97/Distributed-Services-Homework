# 作业4：微服务的可观测性
---

## 目录

1. [项目概述](#项目概述)
2. [架构设计](#架构设计)
3. [4.1 Prometheus与Grafana监控](#41-prometheus与grafana监控)
4. [4.2 分布式追踪](#42-分布式追踪)
5. [部署步骤](#部署步骤)
6. [功能验证](#功能验证)
7. [技术实现细节](#技术实现细节)
8. [遇到的问题与解决方案](#遇到的问题与解决方案)
9. [总结与收获](#总结与收获)

---

## 项目概述

本项目在作业3的基础上，为微服务系统增加了完整的可观测性支持，包括：

### 主要功能

1. **Prometheus监控**：收集和存储所有微服务的性能指标
2. **Grafana可视化**：通过仪表板实时展示系统运行状态
3. **Jaeger分布式追踪**：追踪请求在微服务间的完整调用链路
4. **OpenTelemetry集成**：使用标准化的可观测性框架

### 技术栈

- **监控**: Prometheus + Grafana
- **追踪**: Jaeger + OpenTelemetry
- **指标库**: prom-client (Node.js)
- **编排**: Kubernetes + Minikube
- **容器**: Docker

---

## 架构设计

### 整体架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                     Observability Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │  Prometheus  │  │   Grafana    │  │    Jaeger    │         │
│  │   :9090      │  │   :3001      │  │   :16686     │         │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘         │
│         │                  │                  │                  │
│         └──────────────────┴──────────────────┘                 │
│                  (Metrics & Traces Collection)                   │
└─────────────────────────────┬───────────────────────────────────┘
                              │
┌─────────────────────────────┴───────────────────────────────────┐
│                     Application Layer                            │
│  ┌──────────────┐                        ┌──────────────┐       │
│  │   Frontend   │────────────────────────│ API Gateway  │       │
│  │   :3000      │                        │   :8080      │       │
│  └──────────────┘                        └──────┬───────┘       │
│                                                  │               │
│         ┌────────────────────────────────────────┼──────────┐   │
│         │                │                       │          │   │
│  ┌──────▼─────┐  ┌──────▼─────┐         ┌──────▼─────┐    │   │
│  │User Service│  │Product Svc │         │Order Service│    │   │
│  │  :8081     │  │  :8082     │         │  :8083      │    │   │
│  └────────────┘  └────────────┘         └─────────────┘    │   │
└─────────────────────────────────────────────────────────────────┘
```

### 数据流

1. **Metrics流**: Services → Prometheus → Grafana
2. **Traces流**: Services → Jaeger Collector → Jaeger Storage → Jaeger UI
3. **Application流**: Frontend → API Gateway → Backend Services

---

## 4.1 Prometheus与Grafana监控

### 监控指标暴露接口详解

#### `/metrics` 端点实现

每个微服务通过 `/metrics` 端点以 Prometheus 文本格式暴露监控指标。

##### 1. 技术实现

使用 `prom-client` 库实现指标收集和暴露：

```javascript
// metrics.js
const client = require('prom-client');

// 创建 Registry 注册指标
const register = new client.Registry();

// 收集默认指标 (CPU, 内存, GC等)
client.collectDefaultMetrics({ register });

// 在 Express 中暴露 /metrics 端点
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});
```

##### 2. 访问方式

**直接访问** (需要 port-forward):

```bash
# User Service 指标
kubectl port-forward -n e-commerce service/user-service 8081:8081
curl http://localhost:8081/metrics

# Product Service 指标
kubectl port-forward -n e-commerce service/product-service 8082:8082
curl http://localhost:8082/metrics

# Order Service 指标
kubectl port-forward -n e-commerce service/order-service 8083:8083
curl http://localhost:8083/metrics

# API Gateway 指标
kubectl port-forward -n e-commerce service/api-gateway 8080:8080
curl http://localhost:8080/metrics
```

**Prometheus 自动抓取**:

Prometheus 通过 Kubernetes 服务发现自动从所有服务的 `/metrics` 端点抓取指标，无需手动配置每个实例。

##### 3. 指标格式示例

```prometheus
# HELP http_requests_total Total number of HTTP requests
# TYPE http_requests_total counter
http_requests_total{method="GET",route="/users",status_code="200"} 1523

# HELP http_request_duration_seconds Duration of HTTP requests in seconds
# TYPE http_request_duration_seconds histogram
http_request_duration_seconds_bucket{method="GET",route="/users",status_code="200",le="0.005"} 1234
http_request_duration_seconds_bucket{method="GET",route="/users",status_code="200",le="0.01"} 1450
http_request_duration_seconds_bucket{method="GET",route="/users",status_code="200",le="0.05"} 1520
http_request_duration_seconds_bucket{method="GET",route="/users",status_code="200",le="+Inf"} 1523
http_request_duration_seconds_sum{method="GET",route="/users",status_code="200"} 12.345
http_request_duration_seconds_count{method="GET",route="/users",status_code="200"} 1523

# HELP process_resident_memory_bytes Resident memory size in bytes
# TYPE process_resident_memory_bytes gauge
process_resident_memory_bytes 45678912

# HELP user_service_users_total Total number of users
# TYPE user_service_users_total gauge
user_service_users_total 103
```

##### 4. 指标收集原理

**中间件实现** (以 user-service 为例):

```javascript
// metrics.js - 核心代码
const metricsMiddleware = (req, res, next) => {
  const start = Date.now();  // 记录请求开始时间

  res.on('finish', () => {   // 响应完成时触发
    const duration = (Date.now() - start) / 1000;  // 计算耗时
    const route = req.route ? req.route.path : req.path;

    // 增加请求计数
    httpRequestsTotal.labels(req.method, route, res.statusCode).inc();

    // 记录请求耗时
    httpRequestDuration.labels(req.method, route, res.statusCode).observe(duration);
  });

  next();
};

// index.js - 应用中间件
app.use(metricsMiddleware);  // 在所有路由前注册
```

**工作流程**:

1. **请求到达**: 中间件记录开始时间
2. **请求处理**: Express 路由处理业务逻辑
3. **响应完成**: `finish` 事件触发，计算耗时
4. **更新指标**: 更新 Counter 和 Histogram
5. **指标暴露**: `/metrics` 端点返回累积的指标数据

### Prometheus配置

#### 服务发现机制

使用 Kubernetes 服务发现自动发现所有微服务实例，无需手动配置每个 Pod 地址：

```yaml
scrape_configs:
  - job_name: 'user-service'
    kubernetes_sd_configs:
      - role: endpoints  # 基于 Kubernetes Endpoints 发现
        namespaces:
          names:
            - e-commerce  # 仅扫描 e-commerce 命名空间
    relabel_configs:
      # 仅保留 user-service 的 endpoints
      - source_labels: [__meta_kubernetes_service_name]
        action: keep
        regex: user-service
      # 仅保留名为 "http" 的端口
      - source_labels: [__meta_kubernetes_endpoint_port_name]
        action: keep
        regex: http
      # 添加 Kubernetes 元数据标签
      - source_labels: [__meta_kubernetes_namespace]
        target_label: kubernetes_namespace
      - source_labels: [__meta_kubernetes_service_name]
        target_label: kubernetes_service
      - source_labels: [__meta_kubernetes_pod_name]
        target_label: kubernetes_pod
    metrics_path: '/metrics'  # 指标端点路径
    scrape_interval: 15s      # 抓取间隔
```

#### 服务发现工作原理

1. **Kubernetes API 查询**: Prometheus 通过 RBAC 权限查询 Kubernetes API，获取 e-commerce 命名空间中的所有 Endpoints
2. **过滤匹配**: 使用 `relabel_configs` 过滤出符合条件的服务 (如 user-service)
3. **动态更新**: 当 Pod 扩缩容或重启时，Prometheus 自动更新抓取目标列表
4. **HTTP 抓取**: Prometheus 定期 (15秒) 向每个 Pod 的 `/metrics` 端点发起 HTTP GET 请求
5. **数据存储**: 将抓取的时间序列数据存储到本地 TSDB (Time Series Database)

#### 指标类型

每个微服务提供以下Prometheus指标：

**1. HTTP请求指标**

- `http_requests_total`: Counter - HTTP请求总数
  - Labels: method, route, status_code
- `http_request_duration_seconds`: Histogram - 请求处理时间
  - Buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 5]

**2. 系统指标**

- `process_cpu_seconds_total`: Counter - CPU使用时间
- `process_resident_memory_bytes`: Gauge - 内存使用量
- `nodejs_heap_size_total_bytes`: Gauge - Node.js堆内存总量
- `nodejs_heap_size_used_bytes`: Gauge - Node.js已用堆内存
- `nodejs_eventloop_lag_seconds`: Gauge - 事件循环延迟

**3. 业务指标**

- `user_service_users_total`: Gauge - 用户总数
- `product_service_products_total`: Gauge - 商品总数
- `order_service_orders_total`: Counter - 订单总数
- `order_service_order_value_total`: Counter - 订单总金额

#### 告警规则

配置了以下告警规则：

```yaml
groups:
  - name: service_alerts
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status_code=~"5.."}[5m]) > 0.05

      - alert: HighLatency
        expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 1

      - alert: ServiceDown
        expr: up == 0
```

### Grafana仪表板

#### 预配置仪表板

创建了"Microservices Overview"仪表板，包含以下面板：

1. **Request Rate by Service** - 各服务请求速率趋势
2. **Response Time P95** - 95分位响应时间
3. **Error Rate** - 错误率统计
4. **Memory Usage** - 内存使用情况
5. **Total Orders** - 订单总数
6. **Total Order Value** - 订单总金额
7. **Active Users** - 用户总数
8. **Product Count** - 商品总数

#### Grafana数据源配置

```yaml
datasources:
  - name: Prometheus
    type: prometheus
    access: proxy
    url: http://prometheus:9090
    isDefault: true
```

### 实现代码示例

**metrics.js** (以user-service为例)

```javascript
const client = require('prom-client');

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 5],
  registers: [register],
});

const metricsMiddleware = (req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const route = req.route ? req.route.path : req.path;

    httpRequestsTotal.labels(req.method, route, res.statusCode).inc();
    httpRequestDuration.labels(req.method, route, res.statusCode).observe(duration);
  });

  next();
};
```

---

## 4.2 分布式追踪

### 分布式追踪原理

#### 核心概念

分布式追踪用于监控和分析请求在微服务架构中的完整调用链路。核心概念包括:

##### 1. Trace (追踪)

一个 **Trace** 代表一个完整的请求流程，从用户发起请求到返回响应的整个生命周期。

- **Trace ID**: 全局唯一标识符 (128位)，标识整个调用链
- 例如: `4bf92f3577b34da6a3ce929d0e0e4736`

##### 2. Span (跨度)

一个 **Span** 代表请求链路中的一个操作单元，如 HTTP 请求、数据库查询等。

**Span 结构**:
```json
{
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
  "spanId": "00f067aa0ba902b7",
  "parentSpanId": "b3ce929d0e0e4736",
  "name": "GET /users/:id",
  "timestamp": 1703251200000000,
  "duration": 15000,
  "attributes": {
    "http.method": "GET",
    "http.url": "http://user-service:8081/users/1",
    "http.status_code": 200
  }
}
```

**Span 属性**:
- **Span ID**: 当前操作的唯一标识
- **Parent Span ID**: 父操作的 Span ID (建立父子关系)
- **Name**: 操作名称
- **Timestamp**: 开始时间
- **Duration**: 持续时间 (微秒)
- **Attributes**: 元数据标签 (HTTP方法、URL、状态码等)

##### 3. Context Propagation (上下文传播)

通过 HTTP Headers 在服务间传递追踪上下文:

```http
GET /users/1 HTTP/1.1
Host: user-service:8081
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
```

**traceparent 格式** (W3C Trace Context 标准):
```
version-trace_id-parent_span_id-trace_flags
```

- **version**: `00` (协议版本)
- **trace_id**: 128位追踪ID
- **parent_span_id**: 64位父Span ID
- **trace_flags**: `01` 表示采样，`00` 表示不采样

#### 追踪工作流程

##### 完整追踪示例: 创建订单

```
User Request
    ↓
┌────────────────────────────────────────────────────────────┐
│ Trace ID: 4bf92f3577b34da6a3ce929d0e0e4736                 │
│                                                             │
│  Span 1: POST /api/orders                                  │
│  Service: api-gateway                                       │
│  Duration: 250ms                                            │
│      ↓                                                      │
│  Span 2: POST /orders                                       │
│  Service: order-service                                     │
│  Parent: Span 1                                             │
│  Duration: 240ms                                            │
│      ↓─────────┬─────────────────┐                         │
│      ↓         ↓                 ↓                          │
│  Span 3:   Span 4:           Span 5:                       │
│  GET       GET               Calculate                      │
│  /users/1  /products/1       Order Total                   │
│  user-     product-          order-                         │
│  service   service           service                        │
│  50ms      80ms              10ms                           │
└────────────────────────────────────────────────────────────┘
```

**执行步骤**:

1. **请求进入 API Gateway**
   - 创建根 Span (Span 1)
   - 生成 Trace ID: `4bf92f3577b34da6a3ce929d0e0e4736`
   - 生成 Span ID: `span-001`

2. **API Gateway 转发到 Order Service**
   - 在 HTTP Header 中注入 `traceparent`
   - Order Service 创建子 Span (Span 2)
   - Parent Span ID: `span-001`

3. **Order Service 调用 User Service**
   - 创建子 Span (Span 3)
   - 继承 Trace ID
   - Parent Span ID: `span-002`

4. **Order Service 调用 Product Service**
   - 创建子 Span (Span 4)
   - Parent Span ID: `span-002`

5. **Order Service 计算订单金额**
   - 创建本地 Span (Span 5)
   - Parent Span ID: `span-002`

6. **所有 Span 完成后发送到 Jaeger**
   - 通过 OTLP 协议发送
   - Jaeger Collector 接收并存储
   - Jaeger UI 重建调用链关系

### OpenTelemetry配置

#### Tracing初始化实现

每个微服务在启动时初始化 OpenTelemetry SDK:

```javascript
// tracing.js
const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { Resource } = require('@opentelemetry/resources');
const { SemanticResourceAttributes } = require('@opentelemetry/semantic-conventions');

// 配置 OTLP Exporter
const traceExporter = new OTLPTraceExporter({
  url: 'http://jaeger-collector:4318/v1/traces',  // Jaeger Collector 地址
});

// 初始化 OpenTelemetry SDK
const sdk = new NodeSDK({
  resource: new Resource({
    [SemanticResourceAttributes.SERVICE_NAME]: 'user-service',  // 服务名称
    [SemanticResourceAttributes.SERVICE_VERSION]: '1.0.0',      // 服务版本
  }),
  traceExporter,                                  // 使用 OTLP HTTP Exporter
  instrumentations: [
    getNodeAutoInstrumentations({                 // 自动注入各类库
      '@opentelemetry/instrumentation-fs': {
        enabled: false,                           // 禁用文件系统追踪
      },
    }),
  ],
});

// 启动 SDK
sdk.start();
console.log('OpenTelemetry tracing initialized');

// 优雅关闭
process.on('SIGTERM', () => {
  sdk.shutdown()
    .then(() => console.log('Tracing terminated'))
    .finally(() => process.exit(0));
});
```

**关键配置**:

1. **Service Name**: 唯一标识服务，在 Jaeger UI 中按服务筛选
2. **OTLP Exporter**: 使用 HTTP 协议发送 trace 到 Jaeger (端口 4318)
3. **Auto Instrumentation**: 自动注入 Express、HTTP、Axios 等库的追踪逻辑

#### 自动追踪机制

OpenTelemetry 通过 **Monkey Patching** 技术自动追踪各类操作:

##### 1. HTTP 入站请求追踪

```javascript
// 自动注入的伪代码
app.use((req, res, next) => {
  // 从 HTTP Header 提取 trace context
  const traceContext = extract(req.headers['traceparent']);

  // 创建新 Span
  const span = tracer.startSpan('GET /users', {
    parent: traceContext,
    attributes: {
      'http.method': req.method,
      'http.url': req.url,
      'http.target': req.path,
    }
  });

  // 响应完成时结束 Span
  res.on('finish', () => {
    span.setAttribute('http.status_code', res.statusCode);
    span.end();
  });

  next();
});
```

##### 2. HTTP 出站请求追踪

```javascript
// 当调用其他服务时
const axios = require('axios');

// OpenTelemetry 自动注入 traceparent header
axios.get('http://user-service:8081/users/1')
// 实际发送的请求包含:
// Headers: { traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-...' }
```

##### 3. 自动追踪的操作

- **HTTP 请求/响应**: Express, Axios, node-fetch
- **数据库查询**: MySQL, PostgreSQL, MongoDB
- **消息队列**: RabbitMQ, Kafka
- **异步操作**: Promise, async/await

#### 手动创建 Span (可选)

对于自定义业务逻辑，可以手动创建 Span:

```javascript
const { trace } = require('@opentelemetry/api');

// 创建订单业务逻辑
async function createOrder(userId, productId) {
  const tracer = trace.getTracer('order-service');

  // 手动创建 Span
  const span = tracer.startSpan('calculate_order_total');

  try {
    // 业务逻辑
    const user = await fetchUser(userId);
    const product = await fetchProduct(productId);
    const total = product.price * quantity;

    // 添加自定义属性
    span.setAttributes({
      'order.user_id': userId,
      'order.product_id': productId,
      'order.total': total,
    });

    return total;
  } catch (error) {
    // 记录错误
    span.recordException(error);
    span.setStatus({ code: SpanStatusCode.ERROR });
    throw error;
  } finally {
    // 结束 Span
    span.end();
  }
}
```

### Jaeger配置与架构

#### Jaeger 组件说明

**使用 all-in-one 镜像** (`jaegertracing/all-in-one:1.51`):

1. **Jaeger Collector** (接收器)
   - **端口 4318**: OTLP HTTP 接收 (推荐)
   - **端口 4317**: OTLP gRPC 接收
   - **端口 14268**: Jaeger Thrift HTTP
   - 接收来自微服务的 trace 数据
   - 验证和处理 trace
   - 写入存储后端

2. **Jaeger Query** (查询服务)
   - **端口 16686**: Web UI
   - 从存储读取 trace 数据
   - 提供 REST API 查询接口
   - 可视化 trace 调用链

3. **Storage** (存储)
   - **内存存储**: 开发/演示环境 (本项目使用)
   - **持久化选项**: Elasticsearch, Cassandra, Kafka (生产环境)
   - 配置: `SPAN_STORAGE_TYPE=memory`
   - 限制: `MEMORY_MAX_TRACES=10000`

#### Trace 上下文传播

##### W3C Trace Context 标准

```http
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
             │  │                                │                  │
             │  └─ Trace ID (128 bit)           │                  │
             │                                   │                  │
             └─ Version                          │                  │
                                                 │                  │
                                                 └─ Parent Span ID  │
                                                                    │
                                                                    └─ Flags (采样)
```

##### 传播机制

1. **Inject (注入)**: 发送请求时将 trace context 注入 HTTP Headers
2. **Extract (提取)**: 接收请求时从 Headers 提取 trace context
3. **Propagate (传播)**: 在整个调用链中保持 Trace ID 不变

### 追踪场景示例

#### 场景1: 创建订单的完整链路

**请求流程**:
```
Frontend → API Gateway → Order Service → User Service
                                      → Product Service
```

**Trace 数据结构**:
- **Trace ID**: `4bf92f3577b34da6a3ce929d0e0e4736`
- **Spans**:
  1. `api-gateway: POST /api/orders` (250ms)
     - Parent: null (根 Span)
  2. `order-service: POST /orders` (240ms)
     - Parent: Span 1
  3. `order-service → user-service: GET /users/1` (50ms)
     - Parent: Span 2
  4. `order-service → product-service: GET /products/1` (80ms)
     - Parent: Span 2
  5. `order-service: validate_and_save` (10ms)
     - Parent: Span 2

**Jaeger UI 显示**:
- **Trace Timeline**: 横向时间轴展示各 Span 的执行时间
- **Service Graph**: 服务依赖关系图
- **Span Details**: 每个 Span 的详细属性和日志

#### 场景2: 查询商品列表

**请求流程**:
```
Frontend → API Gateway → Product Service
```

**Trace 数据结构**:
- **Trace ID**: `5cg03g4688c57eb7b4df030e0f0f5847`
- **Spans**:
  1. `api-gateway: GET /api/products` (30ms)
  2. `product-service: GET /products` (25ms)

**特点**: 简单的链式调用，仅 2 个 Span

### 实现要点

1. **服务命名**: 每个服务有唯一的 `SERVICE_NAME`，便于在 Jaeger UI 中过滤
2. **Span 属性**: 包含 HTTP 方法、路径、状态码、用户ID等业务元数据
3. **错误追踪**: 自动记录异常堆栈和错误信息，设置 Span 状态为 ERROR
4. **采样策略**:
   - 开发环境: 100% 采样 (默认)
   - 生产环境: 可配置为 1-10% 采样以降低性能开销
5. **性能开销**: OpenTelemetry 注入的追踪逻辑对性能影响 < 1%

---

## 部署步骤

### 前置条件

#### 1. 环境要求

- **Docker Desktop**: 版本 20.10+
- **Minikube**: 版本 1.30+
- **kubectl**: 版本 1.28+
- **系统资源**: 至少 4GB 内存和 4 个 CPU 核心

#### 2. 启动 Kubernetes 集群

```bash
# 启动Minikube (分配足够的资源)
minikube start --driver=docker --cpus=4 --memory=4096

# 验证集群状态
minikube status
kubectl cluster-info
kubectl get nodes
```

#### 3. 配置 Docker 环境

**重要**: 必须使用 Minikube 的 Docker 环境，否则构建的镜像无法被 Kubernetes 访问。

```bash
# 切换到Minikube的Docker环境
eval $(minikube docker-env)

# 验证Docker环境
docker ps
echo $DOCKER_HOST
```

### 步骤1: 构建镜像

#### 自动构建脚本

```bash
cd hw4
./build-images.sh
```

#### 构建过程说明

`build-images.sh` 脚本自动构建所有 5 个微服务的 Docker 镜像：

1. **user-service**: 用户管理服务
2. **product-service**: 商品管理服务
3. **order-service**: 订单管理服务
4. **api-gateway**: API 网关
5. **frontend**: 前端界面

每个服务的镜像标签为 `e-commerce/<service-name>:1.0`，使用本地构建，不需要推送到远程仓库。

#### 验证镜像构建

```bash
# 查看构建的镜像
docker images | grep e-commerce

# 输出示例:
# e-commerce/user-service      1.0       abc123...   5 minutes ago   150MB
# e-commerce/product-service   1.0       def456...   4 minutes ago   148MB
# e-commerce/order-service     1.0       ghi789...   3 minutes ago   152MB
# e-commerce/api-gateway       1.0       jkl012...   2 minutes ago   145MB
# e-commerce/frontend          1.0       mno345...   1 minute ago    25MB
```

### 步骤2: 部署到Kubernetes

#### 自动部署脚本

```bash
./deploy.sh
```

#### 部署流程详解

`deploy.sh` 脚本按以下顺序部署所有组件：

##### 1. 创建命名空间

```bash
kubectl apply -f k8s/namespace.yaml
```

创建 `e-commerce` 命名空间，隔离项目资源。

##### 2. 部署监控栈

按顺序部署监控组件：

```bash
# 部署 Prometheus
kubectl apply -f k8s/monitoring/prometheus-config.yaml
kubectl apply -f k8s/monitoring/prometheus-deployment.yaml

# 部署 Grafana
kubectl apply -f k8s/monitoring/grafana-config.yaml
kubectl apply -f k8s/monitoring/grafana-deployment.yaml

# 部署 Jaeger
kubectl apply -f k8s/monitoring/jaeger-deployment.yaml
```

**等待监控组件就绪** (约 60-120 秒):

```bash
kubectl wait --for=condition=ready pod -l app=prometheus -n e-commerce --timeout=120s
kubectl wait --for=condition=ready pod -l app=grafana -n e-commerce --timeout=120s
kubectl wait --for=condition=ready pod -l app=jaeger -n e-commerce --timeout=120s
```

##### 3. 部署微服务

```bash
kubectl apply -f k8s/user-service-deployment.yaml
kubectl apply -f k8s/product-service-deployment.yaml
kubectl apply -f k8s/order-service-deployment.yaml
kubectl apply -f k8s/api-gateway-deployment.yaml
kubectl apply -f k8s/frontend-deployment.yaml
```

**等待所有服务就绪** (约 30-60 秒):

```bash
kubectl wait --for=condition=ready pod -l app=user-service -n e-commerce --timeout=120s
kubectl wait --for=condition=ready pod -l app=product-service -n e-commerce --timeout=120s
kubectl wait --for=condition=ready pod -l app=order-service -n e-commerce --timeout=120s
kubectl wait --for=condition=ready pod -l app=api-gateway -n e-commerce --timeout=120s
kubectl wait --for=condition=ready pod -l app=frontend -n e-commerce --timeout=120s
```

##### 4. 验证部署状态

```bash
# 查看所有资源
kubectl get all -n e-commerce

# 输出示例:
# NAME                              READY   STATUS    RESTARTS   AGE
# pod/api-gateway-xxx               1/1     Running   0          2m
# pod/frontend-xxx                  1/1     Running   0          2m
# pod/grafana-xxx                   1/1     Running   0          3m
# pod/jaeger-xxx                    1/1     Running   0          3m
# pod/order-service-xxx             1/1     Running   0          2m
# pod/product-service-xxx           1/1     Running   0          2m
# pod/prometheus-xxx                1/1     Running   0          3m
# pod/user-service-xxx              1/1     Running   0          2m
```

### 步骤3: 访问服务

使用 `kubectl port-forward` 将服务端口转发到本地：

#### 监控服务

```bash
# Prometheus (监控指标查询)
kubectl port-forward -n e-commerce service/prometheus 9090:9090
# 访问: http://localhost:9090

# Grafana (可视化仪表板)
kubectl port-forward -n e-commerce service/grafana 3001:3000
# 访问: http://localhost:3001
# 默认登录: admin/admin

# Jaeger (分布式追踪)
kubectl port-forward -n e-commerce service/jaeger-query 16686:16686
# 访问: http://localhost:16686
```

#### 应用服务

```bash
# Frontend (用户界面)
kubectl port-forward -n e-commerce service/frontend 3000:80
# 访问: http://localhost:3000

# API Gateway (统一入口)
kubectl port-forward -n e-commerce service/api-gateway 8080:8080
# 访问: http://localhost:8080
```

### 步骤4: 部署验证

#### 验证 Pod 状态

```bash
# 查看 Pod 运行状态
kubectl get pods -n e-commerce

# 查看 Pod 详细信息
kubectl describe pod -n e-commerce <pod-name>

# 查看 Pod 日志
kubectl logs -n e-commerce -l app=user-service -f
```

#### 验证服务发现

```bash
# 查看所有服务
kubectl get svc -n e-commerce

# 输出示例:
# NAME              TYPE        CLUSTER-IP       EXTERNAL-IP   PORT(S)
# api-gateway       ClusterIP   10.96.10.10      <none>        8080/TCP
# frontend          ClusterIP   10.96.10.11      <none>        80/TCP
# grafana           ClusterIP   10.96.10.12      <none>        3000/TCP
# jaeger-collector  ClusterIP   10.96.10.13      <none>        4318/TCP,4317/TCP
# jaeger-query      ClusterIP   10.96.10.14      <none>        16686/TCP
# order-service     ClusterIP   10.96.10.15      <none>        8083/TCP
# product-service   ClusterIP   10.96.10.16      <none>        8082/TCP
# prometheus        ClusterIP   10.96.10.17      <none>        9090/TCP
# user-service      ClusterIP   10.96.10.18      <none>        8081/TCP
```

#### 健康检查

```bash
# 检查所有服务的健康端点
kubectl port-forward -n e-commerce service/api-gateway 8080:8080
curl http://localhost:8080/health

kubectl port-forward -n e-commerce service/user-service 8081:8081
curl http://localhost:8081/health

kubectl port-forward -n e-commerce service/product-service 8082:8082
curl http://localhost:8082/health

kubectl port-forward -n e-commerce service/order-service 8083:8083
curl http://localhost:8083/health
```

### 常见部署问题与解决方案

#### 问题 1: ImagePullBackOff

**原因**: 未使用 Minikube 的 Docker 环境

**解决**:
```bash
eval $(minikube docker-env)
./build-images.sh
kubectl delete pod -n e-commerce --all  # 重启 pods
```

#### 问题 2: Pod CrashLoopBackOff

**原因**: 服务依赖未就绪或配置错误

**解决**:
```bash
# 查看 Pod 日志
kubectl logs -n e-commerce <pod-name>

# 查看 Pod 事件
kubectl describe pod -n e-commerce <pod-name>
```

#### 问题 3: 服务无法通信

**原因**: Service 配置错误或网络策略问题

**解决**:
```bash
# 测试服务间连通性
kubectl exec -it -n e-commerce <pod-name> -- curl http://user-service:8081/health

# 检查 Service 和 Endpoints
kubectl get svc,ep -n e-commerce
```

#### 问题 4: 资源不足

**原因**: Minikube 内存或 CPU 不足

**解决**:
```bash
# 停止 Minikube
minikube stop

# 删除并重建，分配更多资源
minikube delete
minikube start --driver=docker --cpus=6 --memory=8192
```

---

## 功能验证与运行结果

### 验证Prometheus

#### 访问步骤

1. **启动端口转发**
   ```bash
   kubectl port-forward -n e-commerce service/prometheus 9090:9090
   ```

2. **访问 Web UI**: http://localhost:9090

3. **检查监控目标**
   - 导航至: `Status → Targets`
   - 确保所有服务都是 `UP` 状态
   - 验证服务发现是否正常工作

4. **执行 PromQL 查询**

   **查询1: 各服务请求总数**
   ```promql
   sum(http_requests_total) by (kubernetes_service)
   ```

   **查询2: P99 响应时间**
   ```promql
   histogram_quantile(0.99, sum(rate(http_request_duration_seconds_bucket[5m])) by (le, kubernetes_service))
   ```

   **查询3: 内存使用 (MB)**
   ```promql
   process_resident_memory_bytes / 1024 / 1024
   ```

#### 运行结果截图

##### 1. Prometheus 请求总数监控

![Prometheus 请求总数](./image/prometheus/prometheus_sum_demo.png)

**说明**:
- 展示了所有微服务的 HTTP 请求总数
- 可以看到 `api-gateway` 作为统一入口接收了大量请求
- `order-service`, `user-service`, `product-service` 各自处理业务请求
- 时间序列图清晰展示请求量的变化趋势

##### 2. Prometheus P99 响应时间监控

![Prometheus P99 延迟](./image/prometheus/prometheus_p99_demo.png)

**说明**:
- P99 响应时间表示 99% 的请求在该时间内完成
- 图中显示各服务的 P99 延迟保持在较低水平 (< 100ms)
- 可用于识别性能瓶颈和异常请求
- 帮助制定 SLA (服务级别协议)

##### 3. Prometheus 内存使用监控

![Prometheus 内存使用](./image/prometheus/prometheus_memory_usage_demo.png)

**说明**:
- 展示各微服务的内存使用情况 (MB)
- 所有服务内存使用稳定，无内存泄漏
- Node.js 服务内存占用约 40-60 MB
- 可用于容量规划和资源优化

### 验证Grafana

#### 访问步骤

1. **启动端口转发**
   ```bash
   kubectl port-forward -n e-commerce service/grafana 3001:3000
   ```

2. **访问 Web UI**: http://localhost:3001

3. **登录**:
   - 用户名: `admin`
   - 密码: `admin`
   - 首次登录会提示修改密码

4. **查看仪表板**
   - 导航至: `Dashboards → Microservices Overview`
   - 实时查看各项指标
   - 调整时间范围和刷新间隔

#### 运行结果截图

![Grafana 仪表板](./image/grafana/garafana_demo.png)

**仪表板包含的面板**:

1. **Request Rate by Service** (左上)
   - 展示各服务的请求速率 (requests/second)
   - 实时监控流量变化

2. **Response Time P95** (右上)
   - 95分位响应时间
   - 性能基准监控

3. **Error Rate** (左中)
   - HTTP 5xx 错误率
   - 及时发现服务异常

4. **Memory Usage** (右中)
   - 各服务内存使用趋势
   - 资源监控

5. **Business Metrics** (下方)
   - Total Orders: 订单总数
   - Order Value: 订单总金额
   - Active Users: 用户总数
   - Products: 商品总数

### 验证Jaeger

#### 访问步骤

1. **启动端口转发**
   ```bash
   kubectl port-forward -n e-commerce service/jaeger-query 16686:16686
   ```

2. **访问 Web UI**: http://localhost:16686

3. **搜索 Traces**
   - **Service**: 选择 `api-gateway` (入口服务)
   - **Operation**: 选择 `POST /api/orders` 或 `GET /api/products`
   - **Lookback**: 选择时间范围 (如 Last Hour)
   - 点击 **Find Traces** 搜索

4. **查看 Trace 详情**
   - 点击任意 Trace 查看完整调用链
   - 分析各 Span 的执行时间
   - 查看 HTTP 属性和日志

#### 运行结果截图

##### 1. Jaeger Trace 列表

![Jaeger Trace 列表](./image/jaeger/Jaeger_demo_1.png)

**说明**:
- 展示了 `api-gateway` 服务的所有 Traces
- 每个 Trace 显示:
  - **Trace ID**: 唯一标识符
  - **Duration**: 总耗时
  - **Spans**: Span 数量
  - **Services**: 涉及的服务数量
  - **Timestamp**: 请求时间
- 可按服务、操作、标签等筛选
- 支持按耗时、错误等排序

##### 2. Jaeger Trace 详细视图

![Jaeger Trace 详细调用链](./image/jaeger/Jaeger_demo_2.png)

**说明**:

**Timeline 视图**:
- 横向时间轴展示各 Span 的执行顺序和耗时
- 嵌套结构表示父子关系
- 颜色区分不同服务

**Span 详情**:
- **Service Name**: 所属服务
- **Operation Name**: 操作名称 (如 `GET /users/1`)
- **Duration**: 持续时间
- **Tags**: HTTP 方法、URL、状态码等属性
- **Logs**: 事件日志 (如异常堆栈)

**调用链示例**:
```
api-gateway: POST /api/orders (250ms)
  └─ order-service: POST /orders (240ms)
       ├─ user-service: GET /users/1 (50ms)
       ├─ product-service: GET /products/1 (80ms)
       └─ order-service: validate_and_save (10ms)
```

**优势**:
- 快速定位性能瓶颈 (耗时最长的 Span)
- 识别异常请求 (错误 Span 标红)
- 理解服务依赖关系
- 优化微服务调用链

### 生成测试流量

```bash
# 创建用户
for i in {1..10}; do
  curl -X POST http://localhost:8080/api/users \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"user$i\",\"email\":\"user$i@test.com\",\"name\":\"User $i\"}"
done

# 查询商品
for i in {1..20}; do
  curl http://localhost:8080/api/products
done

# 创建订单
for i in {1..15}; do
  curl -X POST http://localhost:8080/api/orders \
    -H "Content-Type: application/json" \
    -d "{\"userId\":$((i%3+1)),\"productId\":$((i%5+1)),\"quantity\":2}"
done
```

### 验证指标收集

在Prometheus中查询：

```promql
# 订单总数
order_service_orders_total

# 用户总数
user_service_users_total

# 商品总数
product_service_products_total
```

---

## 技术实现细节

### 1. Prometheus Metrics收集

#### 实现步骤

1. **安装依赖**
```json
{
  "dependencies": {
    "prom-client": "^15.1.0"
  }
}
```

2. **创建metrics.js模块**
- 定义Registry
- 配置默认指标
- 创建自定义指标
- 实现middleware

3. **集成到Express**
```javascript
app.use(metricsMiddleware);
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});
```

### 2. OpenTelemetry追踪

#### 实现步骤

1. **安装依赖**
```json
{
  "dependencies": {
    "@opentelemetry/sdk-node": "^0.45.1",
    "@opentelemetry/auto-instrumentations-node": "^0.40.3",
    "@opentelemetry/exporter-trace-otlp-http": "^0.45.1"
  }
}
```

2. **创建tracing.js模块**
- 配置SDK
- 设置exporter
- 启用自动instrumentation

3. **在应用启动前初始化**
```javascript
require('./tracing');  // 必须在其他require之前
const express = require('express');
```

### 3. Kubernetes配置

#### RBAC配置

Prometheus需要访问Kubernetes API：

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: prometheus
rules:
  - apiGroups: [""]
    resources: [nodes, services, endpoints, pods]
    verbs: ["get", "list", "watch"]
```

#### 持久化存储

使用PVC存储监控数据：

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: prometheus-pvc
spec:
  accessModes: [ReadWriteOnce]
  resources:
    requests:
      storage: 10Gi
```

### 4. 服务间通信追踪

#### Context传播

OpenTelemetry自动在HTTP headers中注入trace context：

```
GET /users/1 HTTP/1.1
Host: user-service:8081
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
```

#### Span关系

- Parent-Child关系: 同步调用
- Follows-From关系: 异步操作

---

## 遇到的问题与解决方案

### 问题1: Prometheus无法抓取metrics

**症状**: Targets页面显示服务DOWN

**原因**:
- Service的port name与Prometheus配置不匹配
- /metrics端点未正确实现

**解决方案**:
1. 确保Service定义中port name为"http"
2. 验证每个服务的/metrics端点可访问
3. 检查Prometheus的relabel_configs

### 问题2: Jaeger收不到traces

**症状**: Jaeger UI中没有traces数据

**原因**:
- JAEGER_ENDPOINT环境变量配置错误
- Jaeger Collector服务未启动

**解决方案**:
1. 确认环境变量: `http://jaeger-collector:4318/v1/traces`
2. 检查Jaeger pod状态: `kubectl get pods -l app=jaeger`
3. 查看服务日志确认traces发送成功

### 问题3: Grafana无法连接Prometheus

**症状**: Datasource测试失败

**原因**: Prometheus Service名称或端口错误

**解决方案**:
1. 使用Kubernetes DNS名称: `http://prometheus:9090`
2. 确认Prometheus Service存在并Running
3. 测试网络连通性: `kubectl exec <grafana-pod> -- curl http://prometheus:9090`

### 问题4: 内存不足导致Pod被驱逐

**症状**: Pods频繁重启，状态为OOMKilled

**原因**: Minikube内存分配不足

**解决方案**:
1. 增加Minikube内存: `minikube start --memory=4096`
2. 调整Pod资源限制
3. 减少服务副本数

### 问题5: 镜像拉取失败

**症状**: ImagePullBackOff

**原因**: 未使用Minikube的Docker环境

**解决方案**:
```bash
eval $(minikube docker-env)
./build-images.sh
```

---

## 总结与收获

### 技术收获

1. **可观测性理解**
   - 深入理解了监控、日志、追踪三大支柱
   - 掌握了Prometheus的指标类型和查询语言
   - 学会了使用Jaeger进行分布式追踪

2. **工具使用**
   - Prometheus的服务发现和告警规则配置
   - Grafana仪表板设计和数据可视化
   - OpenTelemetry标准化instrumentation
   - Jaeger的trace分析技巧

3. **Kubernetes实践**
   - RBAC权限配置
   - ConfigMap和Secret管理
   - 服务发现机制
   - PVC持久化存储

### 最佳实践

1. **指标设计**
   - 使用合适的指标类型（Counter, Gauge, Histogram）
   - 合理设置Histogram的buckets
   - 避免高基数标签

2. **追踪优化**
   - 生产环境使用采样策略
   - 添加有意义的span attributes
   - 记录关键业务操作

3. **性能考虑**
   - 控制metrics数量
   - 合理设置抓取间隔
   - 配置数据保留策略

### 改进方向

1. **监控增强**
   - 添加更多业务指标
   - 配置告警通知（邮件、Slack）
   - 实现自定义Grafana仪表板

2. **追踪增强**
   - 添加数据库追踪
   - 追踪消息队列（如使用）
   - 实现采样策略

3. **存储优化**
   - 使用外部存储（如S3）
   - 配置数据压缩
   - 实现数据归档

4. **安全加固**
   - Grafana OAuth认证
   - Prometheus访问控制
   - TLS加密通信

### 项目亮点

1. 完整的可观测性栈实现
2. 自动化的服务发现配置
3. 标准化的OpenTelemetry集成
4. 详细的文档和部署脚本
5. 生产级别的Kubernetes配置

---

## 附录

### A. 项目文件结构

```
hw4/
├── services/
│   ├── api-gateway/
│   │   ├── src/
│   │   │   ├── index.js
│   │   │   ├── tracing.js
│   │   │   └── metrics.js
│   │   ├── package.json
│   │   └── Dockerfile
│   ├── user-service/
│   ├── product-service/
│   ├── order-service/
│   └── frontend/
├── k8s/
│   ├── monitoring/
│   │   ├── prometheus-config.yaml
│   │   ├── prometheus-deployment.yaml
│   │   ├── grafana-config.yaml
│   │   ├── grafana-deployment.yaml
│   │   └── jaeger-deployment.yaml
│   ├── namespace.yaml
│   ├── user-service-deployment.yaml
│   ├── product-service-deployment.yaml
│   ├── order-service-deployment.yaml
│   ├── api-gateway-deployment.yaml
│   └── frontend-deployment.yaml
├── doc/
│   ├── Homework-4.md
│   └── image/
├── build-images.sh
├── deploy.sh
├── cleanup.sh
└── README.md
```

### B. 常用命令

```bash
# 查看所有资源
kubectl get all -n e-commerce

# 查看日志
kubectl logs -n e-commerce -l app=user-service -f

# 进入容器
kubectl exec -it -n e-commerce <pod-name> -- sh

# 查看资源使用
kubectl top pods -n e-commerce

# 扩展服务
kubectl scale deployment user-service -n e-commerce --replicas=3

# 删除所有
kubectl delete namespace e-commerce
```

### C. PromQL查询示例

```promql
# 服务QPS
sum(rate(http_requests_total[5m])) by (kubernetes_service)

# P95延迟
histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le, kubernetes_service))

# 错误率
sum(rate(http_requests_total{status_code=~"5.."}[5m])) by (kubernetes_service) /
sum(rate(http_requests_total[5m])) by (kubernetes_service)

# 内存使用趋势
rate(process_resident_memory_bytes[5m])

# CPU使用率
rate(process_cpu_seconds_total[5m])
```

### D. 参考资料

- [Prometheus官方文档](https://prometheus.io/docs/)
- [Grafana文档](https://grafana.com/docs/)
- [OpenTelemetry规范](https://opentelemetry.io/docs/)
- [Jaeger文档](https://www.jaegertracing.io/docs/)
- [Kubernetes监控最佳实践](https://kubernetes.io/docs/tasks/debug-application-cluster/)

---

**声明**: 本项目仅用于教学目的，部分配置需要根据生产环境进行调整。
