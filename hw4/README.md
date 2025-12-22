# 作业4：微服务的可观测性

本项目在作业3的基础上，增加了完整的可观测性功能，包括Prometheus监控、Grafana可视化和Jaeger分布式追踪。

## 项目架构

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Prometheus    │     │     Grafana     │     │     Jaeger      │
│  :9090          │     │    :3001        │     │    :16686       │
└─────────────────┘     └─────────────────┘     └─────────────────┘
         │                       │                       │
         └───────────────────────┴───────────────────────┘
                                 │
                        (监控和追踪)
                                 │
         ┌───────────────────────┴───────────────────────┐
         │                                               │
┌─────────────┐                                  ┌─────────────┐
│   Frontend  │                                  │ API Gateway │
│   :3000     │──────────────────────────────────│   :8080     │
└─────────────┘                                  └──────┬──────┘
                                                        │
                        ┌───────────────────────────────┼───────────────┐
                        │                               │               │
                  ┌───────────┐                  ┌───────────┐  ┌───────────┐
                  │User Svc   │                  │Product Svc│  │Order Svc  │
                  │  :8081    │                  │  :8082    │  │  :8083    │
                  └───────────┘                  └───────────┘  └───────────┘
```

## 4.1 Prometheus与Grafana监控

### Prometheus特性
- **指标收集**: 从所有微服务实例自动收集metrics
- **服务发现**: 通过Kubernetes服务发现自动发现新服务
- **数据存储**: 时序数据库存储历史监控数据
- **告警规则**: 配置CPU、内存、响应时间等告警

### Grafana特性
- **数据可视化**: 实时展示各项指标
- **预配置仪表板**:
  - 服务概览仪表板
  - 请求速率和延迟
  - 错误率统计
  - 资源使用情况（CPU、内存）
- **告警通知**: 集成告警通知

### 监控指标

每个微服务提供以下Prometheus指标:

1. **HTTP请求指标**
   - `http_requests_total`: 请求总数（按方法、路径、状态码）
   - `http_request_duration_seconds`: 请求延迟直方图
   - `http_request_size_bytes`: 请求大小
   - `http_response_size_bytes`: 响应大小

2. **Node.js进程指标**
   - `process_cpu_seconds_total`: CPU使用时间
   - `process_resident_memory_bytes`: 内存使用
   - `nodejs_heap_size_total_bytes`: 堆内存大小
   - `nodejs_heap_size_used_bytes`: 已使用堆内存
   - `nodejs_eventloop_lag_seconds`: 事件循环延迟

3. **业务指标**
   - `user_service_users_total`: 用户总数
   - `product_service_products_total`: 商品总数
   - `order_service_orders_total`: 订单总数
   - `order_service_order_value_total`: 订单总金额

## 4.2 OpenTelemetry与Jaeger追踪

### OpenTelemetry特性
- **自动追踪**: 自动追踪HTTP请求
- **跨服务追踪**: 追踪请求在微服务间的完整链路
- **上下文传播**: 通过HTTP headers传播trace context
- **采样策略**: 支持配置采样率

### Jaeger特性
- **分布式追踪**: 可视化请求调用链
- **性能分析**: 识别性能瓶颈
- **依赖分析**: 分析服务依赖关系
- **错误追踪**: 快速定位错误发生的位置

### Trace信息

每个trace包含:
- **Trace ID**: 唯一标识一次请求
- **Span ID**: 标识请求中的每个操作
- **时间戳**: 操作开始和结束时间
- **标签**: 服务名、HTTP方法、状态码等
- **日志**: 关键事件和错误信息

## 快速开始

### 前置条件

1. 完成作业3的部署
2. Kubernetes集群运行正常
3. 至少4GB可用内存

### 1. 构建增强的服务镜像

```bash
cd hw4

# 构建所有服务的镜像（包含observability）
./build-images.sh
```

### 2. 部署监控和追踪组件

```bash
# 部署Prometheus
kubectl apply -f k8s/monitoring/prometheus-config.yaml
kubectl apply -f k8s/monitoring/prometheus-deployment.yaml

# 部署Grafana
kubectl apply -f k8s/monitoring/grafana-config.yaml
kubectl apply -f k8s/monitoring/grafana-deployment.yaml

# 部署Jaeger
kubectl apply -f k8s/monitoring/jaeger-deployment.yaml

# 或者一键部署所有
./deploy.sh
```

### 3. 部署应用服务

```bash
# 部署所有微服务
kubectl apply -f k8s/
```

### 4. 访问监控界面

```bash
# Prometheus
kubectl port-forward -n e-commerce service/prometheus 9090:9090
# 访问: http://localhost:9090

# Grafana
kubectl port-forward -n e-commerce service/grafana 3001:3000
# 访问: http://localhost:3001
# 默认用户名/密码: admin/admin

# Jaeger
kubectl port-forward -n e-commerce service/jaeger-query 16686:16686
# 访问: http://localhost:16686

# 应用前端
kubectl port-forward -n e-commerce service/frontend 3000:80
# 访问: http://localhost:3000
```

## 使用指南

### Prometheus使用

1. **查询指标**
   ```promql
   # HTTP请求速率
   rate(http_requests_total[5m])

   # 平均响应时间
   rate(http_request_duration_seconds_sum[5m]) / rate(http_request_duration_seconds_count[5m])

   # 错误率
   rate(http_requests_total{status=~"5.."}[5m]) / rate(http_requests_total[5m])
   ```

2. **查看目标状态**
   - 访问 Status -> Targets 查看所有监控目标

3. **查看服务发现**
   - 访问 Status -> Service Discovery

### Grafana使用

1. **首次登录**
   - 用户名: admin
   - 密码: admin
   - 首次登录后会要求修改密码

2. **添加数据源**
   - 已预配置Prometheus数据源
   - URL: http://prometheus:9090

3. **导入仪表板**
   - 已预配置微服务监控仪表板
   - 可在 Dashboards 菜单查看

4. **创建告警**
   - 配置告警规则
   - 设置通知渠道

### Jaeger使用

1. **查看追踪**
   - 选择服务: api-gateway, user-service等
   - 设置时间范围
   - 点击 Find Traces

2. **分析调用链**
   - 点击具体trace查看完整调用链
   - 查看每个span的耗时
   - 查看请求参数和响应

3. **依赖分析**
   - 访问 Dependencies 查看服务依赖图
   - 识别服务间调用关系

4. **性能分析**
   - 查看延迟分布
   - 识别慢请求
   - 定位性能瓶颈

## 测试可观测性

### 1. 生成测试流量

```bash
# 获取API Gateway地址
API_URL=$(kubectl port-forward -n e-commerce service/api-gateway 8080:8080 &)

# 创建用户
for i in {1..10}; do
  curl -X POST http://localhost:8080/api/users \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"user$i\",\"email\":\"user$i@example.com\",\"name\":\"User $i\"}"
done

# 查询商品
for i in {1..20}; do
  curl http://localhost:8080/api/products
done

# 创建订单
for i in {1..15}; do
  curl -X POST http://localhost:8080/api/orders \
    -H "Content-Type: application/json" \
    -d "{\"userId\":$((i%3+1)),\"productId\":$((i%5+1)),\"quantity\":$((i%3+1))}"
done
```

### 2. 在Prometheus查看指标

访问 http://localhost:9090，执行查询:

```promql
# 总请求数
sum(rate(http_requests_total[1m])) by (service)

# 响应时间P99
histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m]))

# 内存使用
process_resident_memory_bytes / 1024 / 1024
```

### 3. 在Grafana查看仪表板

访问 http://localhost:3001，查看:
- 服务健康状态
- 请求速率趋势
- 响应时间分布
- 错误率统计

### 4. 在Jaeger查看追踪

访问 http://localhost:16686:
1. 选择 api-gateway 服务
2. 点击 Find Traces
3. 选择一个trace查看完整调用链
4. 分析每个服务的处理时间

## 项目结构

```
hw4/
├── services/
│   ├── api-gateway/
│   │   ├── src/
│   │   │   ├── index.js          # 包含OpenTelemetry和Prometheus
│   │   │   ├── tracing.js        # OpenTelemetry配置
│   │   │   └── metrics.js        # Prometheus metrics配置
│   │   ├── package.json
│   │   └── Dockerfile
│   ├── user-service/
│   ├── product-service/
│   ├── order-service/
│   └── frontend/
├── k8s/
│   ├── monitoring/
│   │   ├── prometheus-config.yaml      # Prometheus配置
│   │   ├── prometheus-deployment.yaml  # Prometheus部署
│   │   ├── grafana-config.yaml         # Grafana配置
│   │   ├── grafana-deployment.yaml     # Grafana部署
│   │   └── jaeger-deployment.yaml      # Jaeger部署
│   ├── namespace.yaml
│   ├── api-gateway-deployment.yaml
│   ├── user-service-deployment.yaml
│   ├── product-service-deployment.yaml
│   ├── order-service-deployment.yaml
│   └── frontend-deployment.yaml
├── doc/
│   ├── Homework-4.md
│   └── image/
├── build-images.sh
├── deploy.sh
├── cleanup.sh
└── README.md
```

## 监控指标说明

### 应用层指标

| 指标名称 | 类型 | 说明 |
|---------|------|------|
| http_requests_total | Counter | HTTP请求总数 |
| http_request_duration_seconds | Histogram | 请求处理时间 |
| http_request_size_bytes | Summary | 请求大小 |
| http_response_size_bytes | Summary | 响应大小 |

### 系统层指标

| 指标名称 | 类型 | 说明 |
|---------|------|------|
| process_cpu_seconds_total | Counter | CPU使用时间 |
| process_resident_memory_bytes | Gauge | 物理内存使用 |
| nodejs_heap_size_total_bytes | Gauge | 总堆内存 |
| nodejs_heap_size_used_bytes | Gauge | 已用堆内存 |

### 业务指标

| 指标名称 | 类型 | 说明 |
|---------|------|------|
| users_total | Gauge | 用户总数 |
| products_total | Gauge | 商品总数 |
| orders_total | Counter | 订单总数 |
| order_value_total | Counter | 订单总金额 |

## 故障排查

### Prometheus无法抓取指标

1. 检查服务是否正常运行
   ```bash
   kubectl get pods -n e-commerce
   ```

2. 检查服务的/metrics端点
   ```bash
   kubectl port-forward -n e-commerce <pod-name> 8081:8081
   curl http://localhost:8081/metrics
   ```

3. 检查Prometheus配置
   ```bash
   kubectl logs -n e-commerce -l app=prometheus
   ```

### Jaeger无trace数据

1. 检查Jaeger Agent是否运行
   ```bash
   kubectl get pods -n e-commerce -l app=jaeger
   ```

2. 检查应用日志
   ```bash
   kubectl logs -n e-commerce <service-pod>
   ```

3. 验证环境变量配置
   ```bash
   kubectl describe pod -n e-commerce <service-pod>
   ```

### Grafana无法连接Prometheus

1. 检查Prometheus服务
   ```bash
   kubectl get svc -n e-commerce prometheus
   ```

2. 测试连接
   ```bash
   kubectl exec -n e-commerce <grafana-pod> -- curl http://prometheus:9090/api/v1/status/config
   ```

## 性能优化建议

1. **Prometheus**
   - 调整抓取间隔（默认15s）
   - 配置数据保留时间
   - 启用远程存储

2. **Jaeger**
   - 调整采样率（生产环境建议1-10%）
   - 配置数据保留策略
   - 使用生产级存储后端

3. **应用服务**
   - 减少不必要的指标
   - 优化trace span数量
   - 批量发送数据

## 参考资料

- [Prometheus文档](https://prometheus.io/docs/)
- [Grafana文档](https://grafana.com/docs/)
- [OpenTelemetry文档](https://opentelemetry.io/docs/)
- [Jaeger文档](https://www.jaegertracing.io/docs/)

## 许可证

本项目仅用于教学目的。
