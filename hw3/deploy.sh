#!/bin/bash

# Deploy E-Commerce microservices to Kubernetes
# Requires: kubectl, minikube running

set -e

echo "======================================"
echo "Deploying E-Commerce Microservices"
echo "======================================"
echo ""

# Check if kubectl is available
if ! command -v kubectl &> /dev/null; then
    echo "Error: kubectl is not installed"
    exit 1
fi

# Check if minikube is running
if ! minikube status &> /dev/null; then
    echo "Error: minikube is not running"
    echo "Start minikube with: minikube start"
    exit 1
fi

echo "Kubernetes cluster info:"
kubectl cluster-info
echo ""

# Create namespace
echo "[1/6] Creating namespace..."
kubectl apply -f k8s/namespace.yaml
echo "✓ Namespace created"
echo ""

# Deploy User Service
echo "[2/6] Deploying User Service..."
kubectl apply -f k8s/user-service-deployment.yaml
echo "✓ User Service deployed"
echo ""

# Deploy Product Service
echo "[3/6] Deploying Product Service..."
kubectl apply -f k8s/product-service-deployment.yaml
echo "✓ Product Service deployed"
echo ""

# Deploy Order Service
echo "[4/6] Deploying Order Service..."
kubectl apply -f k8s/order-service-deployment.yaml
echo "✓ Order Service deployed"
echo ""

# Deploy API Gateway
echo "[5/6] Deploying API Gateway..."
kubectl apply -f k8s/api-gateway-deployment.yaml
echo "✓ API Gateway deployed"
echo ""

# Deploy Frontend
echo "[6/6] Deploying Frontend..."
kubectl apply -f k8s/frontend-deployment.yaml
echo "✓ Frontend deployed"
echo ""

echo "======================================"
echo "Waiting for deployments to be ready..."
echo "======================================"
echo ""

kubectl wait --for=condition=available --timeout=300s deployment --all -n e-commerce

echo ""
echo "======================================"
echo "Deployment Status"
echo "======================================"
echo ""

kubectl get all -n e-commerce

echo ""
echo "======================================"
echo "Access Information"
echo "======================================"
echo ""

# Get Minikube IP
MINIKUBE_IP=$(minikube ip)

echo "Minikube IP: $MINIKUBE_IP"
echo ""
echo "Access the application:"
echo "  Frontend:    http://$MINIKUBE_IP:30000"
echo "  API Gateway: http://$MINIKUBE_IP:30080"
echo ""
echo "Alternative access methods:"
echo "  minikube service frontend -n e-commerce"
echo "  minikube service api-gateway -n e-commerce"
echo ""
echo "Or use port forwarding:"
echo "  kubectl port-forward -n e-commerce service/frontend 3000:3000"
echo "  kubectl port-forward -n e-commerce service/api-gateway 8080:8080"
echo ""
echo "View logs:"
echo "  kubectl logs -n e-commerce -l app=api-gateway"
echo "  kubectl logs -n e-commerce -l app=user-service"
echo ""
echo "Monitor pods:"
echo "  watch kubectl get pods -n e-commerce"
