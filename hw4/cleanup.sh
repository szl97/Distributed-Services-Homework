#!/bin/bash

# Cleanup script to remove all deployed resources

echo "================================================"
echo "Cleaning up E-Commerce Microservices"
echo "================================================"

echo ""
echo "This will delete the entire e-commerce namespace and all resources."
read -p "Are you sure you want to continue? (y/N): " confirm

if [[ $confirm != [yY] ]]; then
    echo "Cleanup cancelled."
    exit 0
fi

echo ""
echo "Deleting namespace and all resources..."
kubectl delete namespace e-commerce

echo ""
echo "Waiting for namespace deletion to complete..."
kubectl wait --for=delete namespace/e-commerce --timeout=120s 2>/dev/null || true

echo ""
echo "================================================"
echo "Cleanup completed!"
echo "================================================"
echo ""
echo "All resources have been removed."
echo ""
echo "To redeploy:"
echo "  1. Build images: ./build-images.sh"
echo "  2. Deploy: ./deploy.sh"
