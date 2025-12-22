// Configuration
const API_GATEWAY_URL = window.location.hostname === 'localhost'
    ? 'http://localhost:8080'
    : `http://${window.location.hostname}:8080`;

console.log('API Gateway URL:', API_GATEWAY_URL);

// Tab switching
function showTab(tabName) {
    // Hide all tabs
    const tabs = document.querySelectorAll('.tab-content');
    tabs.forEach(tab => tab.classList.remove('active'));

    // Remove active class from all buttons
    const buttons = document.querySelectorAll('.tab-button');
    buttons.forEach(btn => btn.classList.remove('active'));

    // Show selected tab
    document.getElementById(`${tabName}-tab`).classList.add('active');

    // Add active class to clicked button
    event.target.classList.add('active');
}

// Load users
async function loadUsers() {
    const container = document.getElementById('users-list');
    container.innerHTML = '<p class="loading">加载中...</p>';

    try {
        const response = await fetch(`${API_GATEWAY_URL}/api/users`);
        const data = await response.json();

        if (data.success && data.data.length > 0) {
            container.innerHTML = data.data.map(user => `
                <div class="item-card">
                    <h3>${user.name}</h3>
                    <p><strong>用户名:</strong> ${user.username}</p>
                    <p><strong>邮箱:</strong> ${user.email}</p>
                    <p><strong>创建时间:</strong> ${new Date(user.createdAt).toLocaleString('zh-CN')}</p>
                </div>
            `).join('');
            updateServiceStatus('user', 'healthy');
        } else {
            container.innerHTML = '<p class="loading">暂无用户数据</p>';
        }
    } catch (error) {
        console.error('Error loading users:', error);
        container.innerHTML = `<div class="error">加载用户失败: ${error.message}</div>`;
        updateServiceStatus('user', 'unhealthy');
    }
}

// Load products
async function loadProducts() {
    const container = document.getElementById('products-list');
    container.innerHTML = '<p class="loading">加载中...</p>';

    try {
        const response = await fetch(`${API_GATEWAY_URL}/api/products`);
        const data = await response.json();

        if (data.success && data.data.length > 0) {
            container.innerHTML = data.data.map(product => `
                <div class="item-card">
                    <h3>${product.name}</h3>
                    <p><strong>描述:</strong> ${product.description}</p>
                    <p><strong>价格:</strong> ¥${product.price.toFixed(2)}</p>
                    <p><strong>库存:</strong> ${product.stock}</p>
                    <p><strong>类别:</strong> ${product.category}</p>
                </div>
            `).join('');
            updateServiceStatus('product', 'healthy');
        } else {
            container.innerHTML = '<p class="loading">暂无商品数据</p>';
        }
    } catch (error) {
        console.error('Error loading products:', error);
        container.innerHTML = `<div class="error">加载商品失败: ${error.message}</div>`;
        updateServiceStatus('product', 'unhealthy');
    }
}

// Load orders
async function loadOrders() {
    const container = document.getElementById('orders-list');
    container.innerHTML = '<p class="loading">加载中...</p>';

    try {
        const response = await fetch(`${API_GATEWAY_URL}/api/orders`);
        const data = await response.json();

        if (data.success && data.data.length > 0) {
            container.innerHTML = data.data.map(order => `
                <div class="item-card">
                    <h3>订单 #${order.id}</h3>
                    <p><strong>用户ID:</strong> ${order.userId}</p>
                    <p><strong>商品ID:</strong> ${order.productId}</p>
                    <p><strong>数量:</strong> ${order.quantity}</p>
                    <p><strong>总价:</strong> ¥${order.totalPrice.toFixed(2)}</p>
                    <p><strong>状态:</strong> <span style="color: ${getStatusColor(order.status)}">${getStatusText(order.status)}</span></p>
                    <p><strong>创建时间:</strong> ${new Date(order.createdAt).toLocaleString('zh-CN')}</p>
                </div>
            `).join('');
            updateServiceStatus('order', 'healthy');
        } else {
            container.innerHTML = '<p class="loading">暂无订单数据</p>';
        }
    } catch (error) {
        console.error('Error loading orders:', error);
        container.innerHTML = `<div class="error">加载订单失败: ${error.message}</div>`;
        updateServiceStatus('order', 'unhealthy');
    }
}

// Create order
async function createOrder(event) {
    event.preventDefault();

    const form = event.target;
    const resultContainer = document.getElementById('order-result');
    const formData = new FormData(form);

    const orderData = {
        userId: parseInt(formData.get('userId')),
        productId: parseInt(formData.get('productId')),
        quantity: parseInt(formData.get('quantity'))
    };

    resultContainer.innerHTML = '<p class="loading">创建订单中...</p>';

    try {
        const response = await fetch(`${API_GATEWAY_URL}/api/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderData)
        });

        const data = await response.json();

        if (data.success) {
            resultContainer.innerHTML = `
                <div class="success">
                    <h3>订单创建成功!</h3>
                    <p><strong>订单ID:</strong> ${data.data.id}</p>
                    <p><strong>总价:</strong> ¥${data.data.totalPrice.toFixed(2)}</p>
                    <p><strong>状态:</strong> ${getStatusText(data.data.status)}</p>
                </div>
            `;
            form.reset();
        } else {
            resultContainer.innerHTML = `<div class="error">创建订单失败: ${data.error || data.message}</div>`;
        }
    } catch (error) {
        console.error('Error creating order:', error);
        resultContainer.innerHTML = `<div class="error">创建订单失败: ${error.message}</div>`;
    }
}

// Helper functions
function getStatusColor(status) {
    const colors = {
        'pending': '#d69e2e',
        'processing': '#3182ce',
        'shipped': '#805ad5',
        'completed': '#38a169',
        'cancelled': '#e53e3e'
    };
    return colors[status] || '#666';
}

function getStatusText(status) {
    const texts = {
        'pending': '待处理',
        'processing': '处理中',
        'shipped': '已发货',
        'completed': '已完成',
        'cancelled': '已取消'
    };
    return texts[status] || status;
}

function updateServiceStatus(service, status) {
    const element = document.getElementById(`${service}-status`);
    if (element) {
        element.textContent = status === 'healthy' ? '正常' : '异常';
        element.className = `status-indicator ${status}`;
    }
}

// Check API Gateway health on load
async function checkApiGatewayHealth() {
    const element = document.getElementById('gateway-status');
    try {
        const response = await fetch(`${API_GATEWAY_URL}/health`);
        if (response.ok) {
            element.textContent = '正常';
            element.className = 'status-indicator healthy';
        } else {
            element.textContent = '异常';
            element.className = 'status-indicator unhealthy';
        }
    } catch (error) {
        console.error('Error checking gateway health:', error);
        element.textContent = '异常';
        element.className = 'status-indicator unhealthy';
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    console.log('Application initialized');
    checkApiGatewayHealth();
});
