#!/bin/bash

# Build Docker images for all microservices
# Make sure you're in the hw4 directory and using minikube's docker environment

echo "================================================"
echo "Building Docker images for all microservices..."
echo "================================================"

# Check if minikube is running
if ! minikube status &> /dev/null; then
    echo "Error: Minikube is not running. Please start minikube first."
    echo "Run: minikube start"
    exit 1
fi

# Set docker environment to minikube
echo "Setting Docker environment to Minikube..."
eval $(minikube docker-env)

# Build each service
SERVICES=("user-service" "product-service" "order-service" "api-gateway" "frontend")

for service in "${SERVICES[@]}"; do
    echo ""
    echo "Building $service..."
    echo "-----------------------------------"
    cd services/$service
    docker build -t e-commerce/$service:1.0 . || {
        echo "Error building $service"
        exit 1
    }
    cd ../..
    echo "$service built successfully!"
done

echo ""
echo "================================================"
echo "All images built successfully!"
echo "================================================"
echo ""
echo "List of built images:"
docker images | grep e-commerce

echo ""
echo "Next steps:"
echo "1. Deploy to Kubernetes: ./deploy.sh"
echo "2. Or deploy manually: kubectl apply -f k8s/"
