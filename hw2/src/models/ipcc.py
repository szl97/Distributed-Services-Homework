"""
IPCC (Item-based Pearson Correlation Coefficient) - 基于服务的协同过滤
使用Pearson相关系数计算服务相似度
"""

import numpy as np
from scipy.stats import pearsonr


class IPCC:
    """
    基于服务的协同过滤 (Item-based PCC)
    使用Pearson相关系数计算服务相似度
    """

    def __init__(self, k=10):
        """
        Args:
            k: Top-K相似服务数量
        """
        self.k = k
        self.similarity_matrix = None
        self.service_means = None
        self.train_matrix = None

    def _compute_similarity(self, train_matrix):
        """
        计算服务相似度矩阵
        """
        n_services = train_matrix.shape[1]
        similarity = np.zeros((n_services, n_services))

        for i in range(n_services):
            for j in range(i, n_services):
                if i == j:
                    similarity[i, j] = 1.0
                else:
                    # 找到同时调用过两个服务的用户
                    mask_i = train_matrix[:, i] > 0
                    mask_j = train_matrix[:, j] > 0
                    common_users = mask_i & mask_j

                    if np.sum(common_users) >= 2:
                        vec_i = train_matrix[common_users, i]
                        vec_j = train_matrix[common_users, j]

                        # 计算Pearson相关系数
                        corr, _ = pearsonr(vec_i, vec_j)
                        if not np.isnan(corr):
                            similarity[i, j] = corr
                            similarity[j, i] = corr

        return similarity

    def fit(self, train_matrix, verbose=True):
        """
        训练模型
        """
        self.train_matrix = train_matrix.copy()

        # 计算服务均值
        mask = train_matrix > 0
        service_sums = np.sum(train_matrix * mask, axis=0)
        service_counts = np.sum(mask, axis=0)
        service_counts[service_counts == 0] = 1
        self.service_means = service_sums / service_counts

        # 计算相似度矩阵
        if verbose:
            print("计算服务相似度矩阵...")
        self.similarity_matrix = self._compute_similarity(train_matrix)

        if verbose:
            print(f"IPCC训练完成，K={self.k}")

        return self

    def predict(self, user_id, service_id):
        """
        预测单个QoS值
        """
        # 获取用户已调用的服务
        user_services = np.where(self.train_matrix[user_id] > 0)[0]

        if len(user_services) == 0:
            return self.service_means[service_id]

        # 获取与目标服务最相似的K个服务
        similarities = self.similarity_matrix[service_id, user_services]

        # 选择Top-K
        if len(user_services) > self.k:
            top_k_idx = np.argsort(similarities)[-self.k:]
            neighbors = user_services[top_k_idx]
            neighbor_sims = similarities[top_k_idx]
        else:
            neighbors = user_services
            neighbor_sims = similarities

        # 计算加权预测值
        numerator = 0.0
        denominator = 0.0

        for idx, neighbor in enumerate(neighbors):
            sim = neighbor_sims[idx]
            if sim > 0:
                deviation = self.train_matrix[user_id, neighbor] - self.service_means[neighbor]
                numerator += sim * deviation
                denominator += abs(sim)

        if denominator > 0:
            prediction = self.service_means[service_id] + numerator / denominator
        else:
            prediction = self.service_means[service_id]

        return max(0, prediction)  # QoS不能为负

    def predict_all(self, test_positions):
        """
        预测多个位置
        Args:
            test_positions: [(user_id, service_id), ...]
        Returns:
            预测值列表
        """
        predictions = []
        for user_id, service_id in test_positions:
            pred = self.predict(user_id, service_id)
            predictions.append(pred)
        return np.array(predictions)

    def predict_matrix(self):
        """
        预测完整矩阵
        """
        n_users, n_services = self.train_matrix.shape
        predictions = np.zeros((n_users, n_services))

        for u in range(n_users):
            for s in range(n_services):
                predictions[u, s] = self.predict(u, s)

        return predictions


if __name__ == "__main__":
    # 模拟QoS矩阵
    np.random.seed(42)
    qos_matrix = np.random.rand(50, 100) * 2
    # 设置60%的数据为缺失
    mask = np.random.rand(50, 100) > 0.4
    qos_matrix[~mask] = 0

    model = IPCC(k=5)
    model.fit(qos_matrix)

    # 预测
    pred = model.predict(0, 5)
    print(f"IPCC预测结果: {pred:.4f}")
