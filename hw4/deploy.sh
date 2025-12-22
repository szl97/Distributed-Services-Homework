#!/bin/bash

# Deploy all services to Kubernetes

echo "================================================"
echo "Deploying E-Commerce Microservices with Observability"
echo "================================================"

# Check if minikube is running
if ! minikube status &> /dev/null; then
    echo "Error: Minikube is not running. Please start minikube first."
    echo "Run: minikube start"
    exit 1
fi

echo ""
echo "Step 1: Creating namespace..."
kubectl apply -f k8s/namespace.yaml

echo ""
echo "Step 2: Deploying monitoring stack..."
echo "  - Deploying Prometheus..."
kubectl apply -f k8s/monitoring/prometheus-config.yaml
kubectl apply -f k8s/monitoring/prometheus-deployment.yaml

echo "  - Deploying Grafana..."
kubectl apply -f k8s/monitoring/grafana-config.yaml
kubectl apply -f k8s/monitoring/grafana-deployment.yaml

echo "  - Deploying Jaeger..."
kubectl apply -f k8s/monitoring/jaeger-deployment.yaml

echo ""
echo "Step 3: Waiting for monitoring stack to be ready..."
kubectl wait --for=condition=ready pod -l app=prometheus -n e-commerce --timeout=120s
kubectl wait --for=condition=ready pod -l app=grafana -n e-commerce --timeout=120s
kubectl wait --for=condition=ready pod -l app=jaeger -n e-commerce --timeout=120s

echo ""
echo "Step 4: Deploying microservices..."
kubectl apply -f k8s/user-service-deployment.yaml
kubectl apply -f k8s/product-service-deployment.yaml
kubectl apply -f k8s/order-service-deployment.yaml
kubectl apply -f k8s/api-gateway-deployment.yaml
kubectl apply -f k8s/frontend-deployment.yaml

echo ""
echo "Step 5: Waiting for all services to be ready..."
kubectl wait --for=condition=ready pod -l app=user-service -n e-commerce --timeout=120s
kubectl wait --for=condition=ready pod -l app=product-service -n e-commerce --timeout=120s
kubectl wait --for=condition=ready pod -l app=order-service -n e-commerce --timeout=120s
kubectl wait --for=condition=ready pod -l app=api-gateway -n e-commerce --timeout=120s
kubectl wait --for=condition=ready pod -l app=frontend -n e-commerce --timeout=120s

echo ""
echo "================================================"
echo "Deployment completed successfully!"
echo "================================================"
echo ""
echo "Resource status:"
kubectl get all -n e-commerce

echo ""
echo "================================================"
echo "Access the services:"
echo "================================================"
echo ""
echo "Application:"
echo "  Frontend:     kubectl port-forward -n e-commerce service/frontend 3000:80"
echo "                Then visit: http://localhost:3000"
echo ""
echo "  API Gateway:  kubectl port-forward -n e-commerce service/api-gateway 8080:8080"
echo "                Then visit: http://localhost:8080"
echo ""
echo "Monitoring:"
echo "  Prometheus:   kubectl port-forward -n e-commerce service/prometheus 9090:9090"
echo "                Then visit: http://localhost:9090"
echo ""
echo "  Grafana:      kubectl port-forward -n e-commerce service/grafana 3001:3000"
echo "                Then visit: http://localhost:3001"
echo "                Login: admin/admin"
echo ""
echo "  Jaeger:       kubectl port-forward -n e-commerce service/jaeger-query 16686:16686"
echo "                Then visit: http://localhost:16686"
echo ""
echo "================================================"
echo "Useful commands:"
echo "================================================"
echo "  View logs:         kubectl logs -n e-commerce -l app=<service-name>"
echo "  View pods:         kubectl get pods -n e-commerce"
echo "  View services:     kubectl get svc -n e-commerce"
echo "  Describe pod:      kubectl describe pod -n e-commerce <pod-name>"
echo "  Delete all:        kubectl delete namespace e-commerce"
echo "================================================"
