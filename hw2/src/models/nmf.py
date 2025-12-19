"""
NMF (Non-negative Matrix Factorization) - 非负矩阵分解
要求分解得到的因子矩阵所有元素都非负
"""

import numpy as np


class NMF:
    """
    非负矩阵分解 (Non-negative Matrix Factorization)
    """

    def __init__(self, n_factors=10, n_epochs=100, tol=1e-4):
        """
        Args:
            n_factors: 潜在因子数量
            n_epochs: 最大迭代次数
            tol: 收敛阈值
        """
        self.n_factors = n_factors
        self.n_epochs = n_epochs
        self.tol = tol

        self.W = None  # 用户因子矩阵
        self.H = None  # 服务因子矩阵

    def fit(self, train_matrix, verbose=True):
        """
        训练模型
        """
        n_users, n_services = train_matrix.shape

        # 处理缺失值：用均值填充
        mask = train_matrix > 0
        mean_val = np.mean(train_matrix[mask])

        R = train_matrix.copy()
        R[~mask] = mean_val

        # 确保非负
        R = np.maximum(R, 0)

        # 初始化因子矩阵
        np.random.seed(42)
        self.W = np.random.rand(n_users, self.n_factors) + 0.01
        self.H = np.random.rand(self.n_factors, n_services) + 0.01

        prev_loss = float('inf')

        for epoch in range(self.n_epochs):
            # 更新H
            WtR = np.dot(self.W.T, R)
            WtWH = np.dot(np.dot(self.W.T, self.W), self.H) + 1e-10
            self.H *= WtR / WtWH

            # 更新W
            RHt = np.dot(R, self.H.T)
            WHHt = np.dot(np.dot(self.W, self.H), self.H.T) + 1e-10
            self.W *= RHt / WHHt

            # 计算重构误差（仅在观测值上）
            reconstruction = np.dot(self.W, self.H)
            loss = np.sum((R[mask] - reconstruction[mask]) ** 2)

            if verbose and (epoch + 1) % 20 == 0:
                print(f"Epoch {epoch + 1}/{self.n_epochs}, Loss: {loss:.4f}")

            # 检查收敛
            if abs(prev_loss - loss) < self.tol:
                if verbose:
                    print(f"Converged at epoch {epoch + 1}")
                break

            prev_loss = loss

        if verbose:
            print(f"NMF训练完成")

        return self

    def predict(self, user_id, service_id):
        """
        预测单个QoS值
        """
        return np.dot(self.W[user_id], self.H[:, service_id])

    def predict_matrix(self):
        """
        预测完整矩阵
        """
        return np.dot(self.W, self.H)


if __name__ == "__main__":
    # 模拟QoS矩阵
    np.random.seed(42)
    n_users, n_services = 100, 200

    # 生成非负数据
    true_W = np.abs(np.random.randn(n_users, 5))
    true_H = np.abs(np.random.randn(5, n_services))
    true_matrix = np.dot(true_W, true_H) + np.abs(np.random.randn(n_users, n_services) * 0.1)

    # 设置80%数据为缺失
    mask = np.random.rand(n_users, n_services) > 0.8
    train_matrix = true_matrix.copy()
    train_matrix[~mask] = 0

    # 训练
    model = NMF(n_factors=10, n_epochs=100)
    model.fit(train_matrix, verbose=True)

    # 预测
    predictions = model.predict_matrix()
    test_mask = (~mask) & (true_matrix > 0)

    if np.sum(test_mask) > 0:
        mae = np.mean(np.abs(predictions[test_mask] - true_matrix[test_mask]))
        print(f"\n测试集 MAE: {mae:.4f}")
