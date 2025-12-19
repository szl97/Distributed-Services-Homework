# Docker环境配置说明

本文档说明如何使用Docker Compose快速启动项目所需的所有依赖服务。

## 服务列表

- **Zookeeper**: 用于Dubbo服务注册与发现，端口 2181
- **Tomcat**: 用于部署Axis2 Web服务，端口 8090

## 快速启动

### 1. 启动所有服务

在项目根目录下运行：

```bash
docker-compose up -d
```

参数说明：
- `-d`: 后台运行服务

### 2. 查看服务状态

```bash
docker-compose ps
```

### 3. 查看服务日志

```bash
# 查看所有服务日志
docker-compose logs

# 查看指定服务日志
docker-compose logs zookeeper
docker-compose logs tomcat

# 实时查看日志
docker-compose logs -f
```

### 4. 停止服务

```bash
docker-compose stop
```

### 5. 停止并删除服务

```bash
docker-compose down
```

如需同时删除数据卷：

```bash
docker-compose down -v
```

## 服务详情

### Zookeeper

- **端口**: 2181
- **容器名**: zookeeper
- **数据持久化**: 使用Docker卷存储数据
- **健康检查**: 自动检测服务状态

#### 验证Zookeeper连接

```bash
# 进入容器
docker exec -it zookeeper bash

# 使用zkCli连接
zkCli.sh -server localhost:2181

# 测试命令
ls /
quit
```

### Tomcat

- **端口**: 8090 (映射到容器的8080)
- **容器名**: tomcat-axis2
- **管理界面**: http://localhost:8090
- **Webapps目录**: `./axis2-webapps`（映射到容器内）

#### 部署Axis2到Tomcat

1. 下载Axis2 WAR包：
```bash
# 创建目录
mkdir -p axis2-webapps

# 下载Axis2
wget https://archive.apache.org/dist/axis2/java/core/1.8.2/axis2-1.8.2-war.zip
unzip axis2-1.8.2-war.zip
mv axis2.war axis2-webapps/
```

2. 重启Tomcat容器：
```bash
docker-compose restart tomcat
```

3. 访问Axis2：
   - 主页: http://localhost:8090/axis2
   - 服务列表: http://localhost:8090/axis2/services/listServices

4. 部署自定义服务：
   - 将编译好的 `.aar` 文件放到 `axis2-webapps/axis2/WEB-INF/services/` 目录
   - 服务会自动热部署

## 配置Dubbo应用连接Zookeeper

确保Dubbo应用的配置文件中Zookeeper地址设置正确：

```yaml
dubbo:
  registry:
    address: zookeeper://127.0.0.1:2181
```

或者在配置文件中：

```yaml
dubbo:
  registry:
    address: zookeeper://localhost:2181
```

## 网络配置

所有服务都在同一个Docker网络（app-network）中，可以相互访问。

如果需要从容器内访问宿主机服务，使用：
- MacOS/Windows: `host.docker.internal`
- Linux: `172.17.0.1` (Docker bridge默认网关)

## 常见问题

### Q: Zookeeper启动失败？

A: 检查端口2181是否被占用：
```bash
lsof -i :2181
```

如果被占用，可以修改docker-compose.yml中的端口映射。

### Q: Tomcat启动后无法访问？

A:
1. 检查容器状态：`docker-compose ps`
2. 查看日志：`docker-compose logs tomcat`
3. 确认端口8090未被占用

### Q: 如何重置所有数据？

A: 停止服务并删除卷：
```bash
docker-compose down -v
docker-compose up -d
```

### Q: 容器内存不足？

A: 可以修改docker-compose.yml中的JVM参数：
```yaml
environment:
  - CATALINA_OPTS=-Xms512M -Xmx2048M
```

## 数据持久化

Zookeeper的数据存储在Docker卷中：
- `zookeeper-data`: Zookeeper数据目录
- `zookeeper-datalog`: Zookeeper事务日志

这些卷会在容器删除后保留，除非使用 `docker-compose down -v` 显式删除。

## 资源限制

如需限制容器资源使用，可在docker-compose.yml中添加：

```yaml
services:
  zookeeper:
    # ...其他配置
    deploy:
      resources:
        limits:
          cpus: '1.0'
          memory: 512M
        reservations:
          cpus: '0.5'
          memory: 256M
```

## 生产环境建议

1. **使用专用网络**: 不要暴露不必要的端口
2. **配置认证**: 为Zookeeper配置ACL认证
3. **备份数据**: 定期备份Zookeeper数据卷
4. **监控**: 使用Prometheus等工具监控服务状态
5. **日志管理**: 配置日志轮转和集中收集

## 相关命令

```bash
# 查看容器资源使用情况
docker stats

# 进入容器shell
docker exec -it zookeeper bash
docker exec -it tomcat-axis2 bash

# 清理无用的镜像和容器
docker system prune -a

# 查看网络配置
docker network inspect distributed-services-homework_app-network
```
