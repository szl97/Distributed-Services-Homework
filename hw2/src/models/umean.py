"""
UMEAN (User Mean) - 用户均值法
使用用户的历史QoS均值预测未知QoS
"""

import numpy as np


class UMEAN:
    """
    用户均值法 (User Mean)
    使用用户的历史QoS均值预测未知QoS
    """

    def __init__(self):
        self.user_means = None
        self.global_mean = None
        self.n_users = None
        self.n_services = None

    def fit(self, train_matrix, verbose=True):
        """
        训练模型
        Args:
            train_matrix: 用户-服务QoS矩阵 (numpy array)
                         缺失值用0或-1表示
            verbose: 是否打印训练信息
        """
        self.n_users, self.n_services = train_matrix.shape

        # 创建掩码，标记有效值
        mask = train_matrix > 0

        # 计算每个用户的均值
        user_sums = np.sum(train_matrix * mask, axis=1)
        user_counts = np.sum(mask, axis=1)

        # 避免除零
        user_counts[user_counts == 0] = 1
        self.user_means = user_sums / user_counts

        # 计算全局均值（用于处理冷启动用户）
        self.global_mean = np.mean(train_matrix[mask])

        if verbose:
            print(f"UMEAN训练完成")
            print(f"全局均值: {self.global_mean:.4f}")

        return self

    def predict(self, user_id, service_id):
        """
        预测单个QoS值
        Args:
            user_id: 用户ID
            service_id: 服务ID
        Returns:
            预测的QoS值
        """
        if self.user_means[user_id] > 0:
            return self.user_means[user_id]
        else:
            return self.global_mean

    def predict_all(self, test_matrix):
        """
        预测所有缺失值
        Args:
            test_matrix: 测试矩阵，需要预测的位置标记为-1
        Returns:
            预测结果矩阵
        """
        predictions = np.zeros_like(test_matrix, dtype=float)

        for u in range(test_matrix.shape[0]):
            for s in range(test_matrix.shape[1]):
                if test_matrix[u, s] < 0:  # 需要预测
                    predictions[u, s] = self.predict(u, s)
                else:
                    predictions[u, s] = test_matrix[u, s]

        return predictions

    def predict_matrix(self):
        """
        预测完整矩阵
        Returns:
            预测结果矩阵
        """
        predictions = np.zeros((self.n_users, self.n_services))

        for u in range(self.n_users):
            user_pred = self.user_means[u] if self.user_means[u] > 0 else self.global_mean
            predictions[u, :] = user_pred

        return predictions


if __name__ == "__main__":
    # 模拟QoS矩阵 (5用户 x 8服务)
    # 0 表示缺失值
    qos_matrix = np.array([
        [1.2, 0.8, 0, 1.5, 0.9, 0, 1.1, 0],
        [0, 2.1, 1.8, 0, 2.0, 1.9, 0, 2.2],
        [0.5, 0, 0.6, 0.4, 0, 0.7, 0.5, 0],
        [1.8, 1.5, 0, 1.9, 1.6, 0, 1.7, 1.4],
        [0, 0.9, 1.0, 0, 0.8, 1.1, 0, 0.9]
    ])

    model = UMEAN()
    model.fit(qos_matrix)

    # 预测用户0对服务2的QoS
    pred = model.predict(0, 2)
    print(f"\nUMEAN预测结果: {pred:.4f}")
    print(f"用户均值: {model.user_means}")
