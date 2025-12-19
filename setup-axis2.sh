#!/bin/bash

# Axis2自动部署脚本
# 此脚本将下载Axis2并部署到Docker容器中的Tomcat

set -e

AXIS2_VERSION="1.8.2"
AXIS2_ZIP="axis2-${AXIS2_VERSION}-war.zip"
# 使用多个镜像源
AXIS2_URLS=(
    "https://dlcdn.apache.org/axis/axis2/java/core/${AXIS2_VERSION}/${AXIS2_ZIP}"
    "https://archive.apache.org/dist/axis/axis2/java/core/${AXIS2_VERSION}/${AXIS2_ZIP}"
    "https://mirrors.tuna.tsinghua.edu.cn/apache/axis/axis2/java/core/${AXIS2_VERSION}/${AXIS2_ZIP}"
)
WEBAPPS_DIR="./axis2-webapps"

echo "========================================="
echo "Axis2自动部署脚本"
echo "========================================="

# 检查Docker是否在运行
if ! docker info > /dev/null 2>&1; then
    echo "错误: Docker未运行，请先启动Docker"
    exit 1
fi

# 创建webapps目录
echo "1. 创建webapps目录..."
mkdir -p ${WEBAPPS_DIR}

# 检查是否已经下载
if [ -f "${WEBAPPS_DIR}/axis2.war" ]; then
    echo "2. Axis2 WAR文件已存在，跳过下载"
else
    echo "2. 下载Axis2 ${AXIS2_VERSION}..."

    DOWNLOAD_SUCCESS=false

    # 尝试从多个镜像源下载
    for AXIS2_URL in "${AXIS2_URLS[@]}"; do
        echo "   尝试下载: ${AXIS2_URL}"

        # 清理之前失败的下载
        rm -f ${AXIS2_ZIP}

        if command -v curl > /dev/null; then
            if curl -L --fail --connect-timeout 10 "${AXIS2_URL}" -o ${AXIS2_ZIP} 2>/dev/null; then
                # 验证下载的文件是否是有效的zip文件
                if unzip -t ${AXIS2_ZIP} >/dev/null 2>&1; then
                    DOWNLOAD_SUCCESS=true
                    echo "   ✓ 下载成功"
                    break
                else
                    echo "   ✗ 下载的文件无效"
                    rm -f ${AXIS2_ZIP}
                fi
            else
                echo "   ✗ 下载失败"
            fi
        elif command -v wget > /dev/null; then
            if wget --timeout=10 "${AXIS2_URL}" -O ${AXIS2_ZIP} 2>/dev/null; then
                if unzip -t ${AXIS2_ZIP} >/dev/null 2>&1; then
                    DOWNLOAD_SUCCESS=true
                    echo "   ✓ 下载成功"
                    break
                else
                    echo "   ✗ 下载的文件无效"
                    rm -f ${AXIS2_ZIP}
                fi
            else
                echo "   ✗ 下载失败"
            fi
        fi
    done

    if [ "$DOWNLOAD_SUCCESS" = false ]; then
        echo ""
        echo "错误: 无法从任何镜像源下载Axis2"
        echo ""
        echo "请手动下载并部署："
        echo "1. 访问: https://axis.apache.org/axis2/java/core/download.html"
        echo "2. 下载 axis2-${AXIS2_VERSION}-war.zip"
        echo "3. 解压并将 axis2.war 放到 ${WEBAPPS_DIR}/ 目录"
        echo "4. 重新运行此脚本"
        echo ""
        exit 1
    fi

    echo "3. 解压Axis2..."
    unzip -q ${AXIS2_ZIP}
    mv axis2.war ${WEBAPPS_DIR}/
    rm ${AXIS2_ZIP}

    echo "✓ Axis2下载完成"
fi

# 启动Docker服务
echo "4. 启动Docker服务..."
docker-compose up -d

# 等待Tomcat启动
echo "5. 等待Tomcat启动..."
sleep 10

# 检查Tomcat是否启动
RETRIES=30
while [ $RETRIES -gt 0 ]; do
    if curl -s http://localhost:8090 > /dev/null; then
        echo "✓ Tomcat已启动"
        break
    fi
    echo "等待Tomcat启动... (剩余 ${RETRIES} 次尝试)"
    sleep 2
    RETRIES=$((RETRIES-1))
done

if [ $RETRIES -eq 0 ]; then
    echo "警告: Tomcat启动超时，请检查日志: docker-compose logs tomcat"
fi

# 等待Axis2部署
echo "6. 等待Axis2部署..."
sleep 5

echo ""
echo "========================================="
echo "部署完成！"
echo "========================================="
echo ""
echo "访问地址："
echo "  - Axis2主页: http://localhost:8090/axis2"
echo "  - 服务列表: http://localhost:8090/axis2/services/listServices"
echo "  - Zookeeper: localhost:2181"
echo ""
echo "部署自定义服务："
echo "  1. 编译服务: cd hw1/axis2-demo && mvn clean package"
echo "  2. 复制AAR文件:"
echo "     cp hw1/axis2-demo/target/axis2-demo-1.0.0.aar axis2-webapps/axis2/WEB-INF/services/"
echo ""
echo "查看日志："
echo "  docker-compose logs -f"
echo ""
echo "停止服务："
echo "  docker-compose down"
echo ""
