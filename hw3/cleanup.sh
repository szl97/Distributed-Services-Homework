#!/bin/bash

# Cleanup E-Commerce microservices deployment

set -e

echo "======================================"
echo "Cleaning up E-Commerce Microservices"
echo "======================================"
echo ""

read -p "This will delete all resources in the e-commerce namespace. Continue? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Cleanup cancelled"
    exit 1
fi

echo ""
echo "Deleting all resources in e-commerce namespace..."
kubectl delete namespace e-commerce --ignore-not-found=true

echo ""
echo "Waiting for namespace deletion..."
kubectl wait --for=delete namespace/e-commerce --timeout=60s || true

echo ""
echo "======================================"
echo "Cleanup completed!"
echo "======================================"
echo ""
echo "To redeploy:"
echo "  ./build-images.sh"
echo "  ./deploy.sh"
