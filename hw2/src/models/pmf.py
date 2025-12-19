"""
PMF (Probabilistic Matrix Factorization) - 概率矩阵分解
基于概率模型的矩阵分解方法
"""

import numpy as np


class PMF:
    """
    概率矩阵分解 (Probabilistic Matrix Factorization)
    """

    def __init__(self, n_factors=10, learning_rate=0.001,
                 reg_u=0.01, reg_v=0.01, n_epochs=100):
        """
        Args:
            n_factors: 潜在因子数量
            learning_rate: 学习率
            reg_u: 用户正则化系数
            reg_v: 服务正则化系数
            n_epochs: 迭代次数
        """
        self.n_factors = n_factors
        self.lr = learning_rate
        self.reg_u = reg_u
        self.reg_v = reg_v
        self.n_epochs = n_epochs

        self.U = None  # 用户因子矩阵
        self.V = None  # 服务因子矩阵
        self.global_mean = None

    def fit(self, train_matrix, verbose=True):
        """
        训练模型
        """
        n_users, n_services = train_matrix.shape

        # 获取已观测的位置
        mask = train_matrix > 0
        self.global_mean = np.mean(train_matrix[mask])

        # 初始化因子矩阵
        np.random.seed(42)
        self.U = np.random.normal(0, 0.1, (n_users, self.n_factors))
        self.V = np.random.normal(0, 0.1, (n_services, self.n_factors))

        # 获取训练样本
        train_indices = np.where(mask)

        # 随机梯度下降
        for epoch in range(self.n_epochs):
            # 打乱顺序
            perm = np.random.permutation(len(train_indices[0]))

            total_loss = 0.0
            for idx in perm:
                u = train_indices[0][idx]
                i = train_indices[1][idx]

                # 预测值
                pred = np.dot(self.U[u], self.V[i])
                error = train_matrix[u, i] - pred

                # 更新因子
                u_old = self.U[u].copy()
                self.U[u] += self.lr * (error * self.V[i] - self.reg_u * self.U[u])
                self.V[i] += self.lr * (error * u_old - self.reg_v * self.V[i])

                total_loss += error ** 2

            # 添加正则化损失
            total_loss += self.reg_u * np.sum(self.U ** 2)
            total_loss += self.reg_v * np.sum(self.V ** 2)

            if verbose and (epoch + 1) % 20 == 0:
                rmse = np.sqrt(total_loss / len(train_indices[0]))
                print(f"Epoch {epoch + 1}/{self.n_epochs}, RMSE: {rmse:.4f}")

        if verbose:
            print(f"PMF训练完成")

        return self

    def predict(self, user_id, service_id):
        """
        预测单个QoS值
        """
        pred = np.dot(self.U[user_id], self.V[service_id])
        return max(0, pred)

    def predict_matrix(self):
        """
        预测完整矩阵
        """
        return np.dot(self.U, self.V.T)


if __name__ == "__main__":
    # 模拟QoS矩阵
    np.random.seed(42)
    n_users, n_services = 100, 200

    # 真实的潜在因子
    true_U = np.random.rand(n_users, 5)
    true_V = np.random.rand(n_services, 5)
    true_matrix = np.dot(true_U, true_V.T) + np.random.randn(n_users, n_services) * 0.1

    # 设置80%数据为缺失
    mask = np.random.rand(n_users, n_services) > 0.8
    train_matrix = true_matrix.copy()
    train_matrix[~mask] = 0

    # 训练
    model = PMF(n_factors=10, learning_rate=0.01, n_epochs=50)
    model.fit(train_matrix, verbose=True)

    # 预测并评估
    predictions = model.predict_matrix()
    test_mask = (~mask) & (true_matrix > 0)

    if np.sum(test_mask) > 0:
        mae = np.mean(np.abs(predictions[test_mask] - true_matrix[test_mask]))
        print(f"\n测试集 MAE: {mae:.4f}")
