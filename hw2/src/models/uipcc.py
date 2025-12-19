"""
UIPCC (User and Item based PCC) - 混合协同过滤
结合UPCC和IPCC的预测结果
"""

import numpy as np
from scipy.stats import pearsonr


class UIPCC:
    """
    混合协同过滤 (User and Item based PCC)
    结合UPCC和IPCC的预测结果
    """

    def __init__(self, k=10, lambda_weight=0.5):
        """
        Args:
            k: Top-K相似邻居数量
            lambda_weight: UPCC的权重，IPCC权重为1-lambda_weight
        """
        self.k = k
        self.lambda_weight = lambda_weight

        self.user_similarity = None
        self.item_similarity = None
        self.user_means = None
        self.item_means = None
        self.train_matrix = None
        self.global_mean = None

    def _compute_user_similarity(self, matrix):
        """计算用户相似度矩阵"""
        n_users = matrix.shape[0]
        similarity = np.zeros((n_users, n_users))

        for u in range(n_users):
            for v in range(u, n_users):
                if u == v:
                    similarity[u, v] = 1.0
                else:
                    # 找到两个用户共同调用的服务
                    mask_u = matrix[u] > 0
                    mask_v = matrix[v] > 0
                    common = mask_u & mask_v

                    if np.sum(common) >= 2:
                        vec_u = matrix[u, common]
                        vec_v = matrix[v, common]

                        corr, _ = pearsonr(vec_u, vec_v)
                        if not np.isnan(corr):
                            similarity[u, v] = corr
                            similarity[v, u] = corr

        return similarity

    def _compute_item_similarity(self, matrix):
        """计算服务相似度矩阵"""
        n_items = matrix.shape[1]
        similarity = np.zeros((n_items, n_items))

        for i in range(n_items):
            for j in range(i, n_items):
                if i == j:
                    similarity[i, j] = 1.0
                else:
                    mask_i = matrix[:, i] > 0
                    mask_j = matrix[:, j] > 0
                    common = mask_i & mask_j

                    if np.sum(common) >= 2:
                        vec_i = matrix[common, i]
                        vec_j = matrix[common, j]

                        corr, _ = pearsonr(vec_i, vec_j)
                        if not np.isnan(corr):
                            similarity[i, j] = corr
                            similarity[j, i] = corr

        return similarity

    def fit(self, train_matrix, verbose=True):
        """训练模型"""
        self.train_matrix = train_matrix.copy()
        mask = train_matrix > 0

        # 计算均值
        self.global_mean = np.mean(train_matrix[mask])

        user_sums = np.sum(train_matrix * mask, axis=1)
        user_counts = np.sum(mask, axis=1)
        user_counts[user_counts == 0] = 1
        self.user_means = user_sums / user_counts

        item_sums = np.sum(train_matrix * mask, axis=0)
        item_counts = np.sum(mask, axis=0)
        item_counts[item_counts == 0] = 1
        self.item_means = item_sums / item_counts

        if verbose:
            print("计算用户相似度矩阵...")
        self.user_similarity = self._compute_user_similarity(train_matrix)

        if verbose:
            print("计算服务相似度矩阵...")
        self.item_similarity = self._compute_item_similarity(train_matrix)

        if verbose:
            print(f"UIPCC训练完成，K={self.k}, lambda={self.lambda_weight}")

        return self

    def _predict_upcc(self, user_id, service_id):
        """UPCC预测"""
        # 找到调用过该服务的用户
        users_with_service = np.where(self.train_matrix[:, service_id] > 0)[0]

        if len(users_with_service) == 0:
            return self.user_means[user_id], 0

        similarities = self.user_similarity[user_id, users_with_service]

        # 选择Top-K
        if len(users_with_service) > self.k:
            top_k_idx = np.argsort(similarities)[-self.k:]
            neighbors = users_with_service[top_k_idx]
            neighbor_sims = similarities[top_k_idx]
        else:
            neighbors = users_with_service
            neighbor_sims = similarities

        numerator = 0.0
        denominator = 0.0

        for idx, neighbor in enumerate(neighbors):
            sim = neighbor_sims[idx]
            if sim > 0:
                deviation = self.train_matrix[neighbor, service_id] - self.user_means[neighbor]
                numerator += sim * deviation
                denominator += abs(sim)

        if denominator > 0:
            prediction = self.user_means[user_id] + numerator / denominator
            confidence = denominator
        else:
            prediction = self.user_means[user_id]
            confidence = 0

        return prediction, confidence

    def _predict_ipcc(self, user_id, service_id):
        """IPCC预测"""
        user_services = np.where(self.train_matrix[user_id] > 0)[0]

        if len(user_services) == 0:
            return self.item_means[service_id], 0

        similarities = self.item_similarity[service_id, user_services]

        # 选择Top-K
        if len(user_services) > self.k:
            top_k_idx = np.argsort(similarities)[-self.k:]
            neighbors = user_services[top_k_idx]
            neighbor_sims = similarities[top_k_idx]
        else:
            neighbors = user_services
            neighbor_sims = similarities

        numerator = 0.0
        denominator = 0.0

        for idx, neighbor in enumerate(neighbors):
            sim = neighbor_sims[idx]
            if sim > 0:
                deviation = self.train_matrix[user_id, neighbor] - self.item_means[neighbor]
                numerator += sim * deviation
                denominator += abs(sim)

        if denominator > 0:
            prediction = self.item_means[service_id] + numerator / denominator
            confidence = denominator
        else:
            prediction = self.item_means[service_id]
            confidence = 0

        return prediction, confidence

    def predict(self, user_id, service_id):
        """融合预测"""
        pred_upcc, conf_upcc = self._predict_upcc(user_id, service_id)
        pred_ipcc, conf_ipcc = self._predict_ipcc(user_id, service_id)

        # 基于置信度的自适应权重
        if conf_upcc + conf_ipcc > 0:
            adaptive_lambda = conf_upcc / (conf_upcc + conf_ipcc)
        else:
            adaptive_lambda = self.lambda_weight

        prediction = adaptive_lambda * pred_upcc + (1 - adaptive_lambda) * pred_ipcc

        return max(0, prediction)

    def predict_all(self, test_positions):
        """预测多个位置"""
        predictions = []
        for user_id, service_id in test_positions:
            pred = self.predict(user_id, service_id)
            predictions.append(pred)
        return np.array(predictions)

    def predict_matrix(self):
        """预测完整矩阵"""
        n_users, n_services = self.train_matrix.shape
        predictions = np.zeros((n_users, n_services))

        for u in range(n_users):
            for s in range(n_services):
                predictions[u, s] = self.predict(u, s)

        return predictions


if __name__ == "__main__":
    np.random.seed(42)
    n_users, n_services = 50, 100

    # 生成模拟数据
    qos_matrix = np.random.rand(n_users, n_services) * 2
    mask = np.random.rand(n_users, n_services) > 0.7
    qos_matrix[~mask] = 0

    # 训练
    model = UIPCC(k=5, lambda_weight=0.5)
    model.fit(qos_matrix)

    # 预测
    pred = model.predict(0, 5)
    print(f"UIPCC预测结果: {pred:.4f}")
