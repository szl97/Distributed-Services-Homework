#!/bin/bash

# Build Docker images for all microservices
# This script should be run after starting minikube and evaluating docker-env

set -e

echo "======================================"
echo "Building E-Commerce Microservices"
echo "======================================"
echo ""

# Check if we're using minikube docker environment
if ! docker info 2>/dev/null | grep -q "minikube"; then
    echo "Warning: You may not be using minikube's docker environment"
    echo "Run: eval \$(minikube docker-env)"
    read -p "Continue anyway? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Build API Gateway
echo "[1/5] Building API Gateway..."
cd services/api-gateway
docker build -t e-commerce/api-gateway:1.0 .
echo "✓ API Gateway built successfully"
echo ""

# Build User Service
echo "[2/5] Building User Service..."
cd ../user-service
docker build -t e-commerce/user-service:1.0 .
echo "✓ User Service built successfully"
echo ""

# Build Product Service
echo "[3/5] Building Product Service..."
cd ../product-service
docker build -t e-commerce/product-service:1.0 .
echo "✓ Product Service built successfully"
echo ""

# Build Order Service
echo "[4/5] Building Order Service..."
cd ../order-service
docker build -t e-commerce/order-service:1.0 .
echo "✓ Order Service built successfully"
echo ""

# Build Frontend
echo "[5/5] Building Frontend..."
cd ../frontend
docker build -t e-commerce/frontend:1.0 .
echo "✓ Frontend built successfully"
echo ""

cd ../..

echo "======================================"
echo "All images built successfully!"
echo "======================================"
echo ""
echo "Built images:"
docker images | grep e-commerce
echo ""
echo "Next steps:"
echo "  1. Deploy to Kubernetes: ./deploy.sh"
echo "  2. Or deploy manually: kubectl apply -f k8s/"
