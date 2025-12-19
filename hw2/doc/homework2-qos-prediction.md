# 作业2: 服务QoS预测

## 一、WS-DREAM 数据集介绍

WS-DREAM (Web Service Distributed REliability Assessment Mechanism) 是一个广泛使用的Web服务QoS预测基准数据集和代码库，由香港中文大学的Zibin Zheng等人创建。

### 1.1 数据集信息

**Dataset #1 (静态数据)**
- 339 个用户
- 5,825 个Web服务
- 1,974,675 条QoS调用记录
- QoS属性：响应时间(Response Time)、吞吐量(Throughput)

**Dataset #2 (时间感知数据)**
- 142 个用户
- 4,500 个Web服务
- 64 个时间片
- 包含时序QoS变化数据

### 1.2 WS-DREAM 包含的算法分类

| 类别 | 算法 |
|------|------|
| 基准方法 | UMEAN, IMEAN |
| 邻域方法 | UPCC, IPCC, UIPCC, ADF, NRCF |
| 模型方法 | PMF, NMF, BiasedMF, LN-LFM |
| 混合方法 | CloudPred, EMF, NIMF |
| 位置感知 | RegionKNN, LACF, LBR, HMF, LoRec |
| 时间感知 | TF, WSPred, CLUS, NTF |

---

## 二、五种QoS预测方法原理与实现

### 方法1：UMEAN（用户均值法）

#### 原理说明

UMEAN是最简单的基准方法之一。其核心思想是：**使用目标用户对其他所有服务的QoS平均值来预测该用户对未知服务的QoS值**。

假设用户-服务QoS矩阵为 $R$，其中 $r_{u,i}$ 表示用户 $u$ 调用服务 $i$ 的QoS值。对于用户 $u$ 调用未知服务 $j$ 的QoS预测值为：

$$\hat{r}_{u,j} = \bar{r}_u = \frac{1}{|I_u|} \sum_{i \in I_u} r_{u,i}$$

其中 $I_u$ 是用户 $u$ 已调用过的服务集合。

#### 算法特点
- **优点**：计算简单，速度快
- **缺点**：未考虑服务特性差异，精度较低

#### Python 实现

```python
import numpy as np

class UMEAN:
    """
    用户均值法 (User Mean)
    使用用户的历史QoS均值预测未知QoS
    """
    
    def __init__(self):
        self.user_means = None
        self.global_mean = None
    
    def fit(self, train_matrix):
        """
        训练模型
        Args:
            train_matrix: 用户-服务QoS矩阵 (numpy array)
                         缺失值用0或-1表示
        """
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
        
        return self
    
    def predict(self, user_id, service_id):
        """
        预测单个QoS值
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


# 使用示例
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
    print(f"UMEAN预测结果: {pred:.4f}")
    print(f"用户均值: {model.user_means}")
```

---

### 方法2：IPCC（基于服务的协同过滤）

#### 原理说明

IPCC (Item-based Pearson Correlation Coefficient) 是基于服务相似度的协同过滤方法。其核心思想是：**相似的服务对同一用户会有相似的QoS表现**。

**步骤1：计算服务相似度**

使用Pearson相关系数计算服务 $i$ 和服务 $j$ 的相似度：

$$sim(i, j) = \frac{\sum_{u \in U_{ij}} (r_{u,i} - \bar{r}_i)(r_{u,j} - \bar{r}_j)}{\sqrt{\sum_{u \in U_{ij}} (r_{u,i} - \bar{r}_i)^2} \sqrt{\sum_{u \in U_{ij}} (r_{u,j} - \bar{r}_j)^2}}$$

其中 $U_{ij}$ 是同时调用过服务 $i$ 和 $j$ 的用户集合。

**步骤2：预测QoS值**

$$\hat{r}_{u,i} = \bar{r}_i + \frac{\sum_{j \in N_i^k} sim(i, j) \cdot (r_{u,j} - \bar{r}_j)}{\sum_{j \in N_i^k} |sim(i, j)|}$$

其中 $N_i^k$ 是与服务 $i$ 最相似的 $k$ 个服务。

#### 算法特点
- **优点**：利用服务间相似性，预测精度较高
- **缺点**：计算复杂度高，需要预先计算相似度矩阵

#### Python 实现

```python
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
    
    def fit(self, train_matrix):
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
        self.similarity_matrix = self._compute_similarity(train_matrix)
        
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


# 使用示例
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
```

---

### 方法3：PMF（概率矩阵分解）

#### 原理说明

PMF (Probabilistic Matrix Factorization) 是一种基于概率模型的矩阵分解方法，由Salakhutdinov和Mnih于2007年提出。其核心思想是：**将用户-服务QoS矩阵分解为用户潜在因子矩阵和服务潜在因子矩阵的乘积**。

假设：
- $U \in \mathbb{R}^{K \times M}$：用户潜在因子矩阵
- $V \in \mathbb{R}^{K \times N}$：服务潜在因子矩阵
- $K$：潜在因子维度

**概率模型**：

$$P(R|U, V, \sigma^2) = \prod_{(u,i) \in \Omega} \mathcal{N}(r_{u,i} | U_u^T V_i, \sigma^2)$$

**优化目标**（加入正则化）：

$$\min_{U,V} \sum_{(u,i) \in \Omega} (r_{u,i} - U_u^T V_i)^2 + \lambda_U \|U\|_F^2 + \lambda_V \|V\|_F^2$$

**梯度下降更新**：

$$U_u \leftarrow U_u - \eta \left( -e_{u,i} V_i + \lambda_U U_u \right)$$
$$V_i \leftarrow V_i - \eta \left( -e_{u,i} U_u + \lambda_V V_i \right)$$

其中 $e_{u,i} = r_{u,i} - U_u^T V_i$

#### 算法特点
- **优点**：能够捕获潜在因子，预测精度高，可扩展性好
- **缺点**：需要调参，可能陷入局部最优

#### Python 实现

```python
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


# 使用示例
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
```

---

### 方法4：NMF（非负矩阵分解）

#### 原理说明

NMF (Non-negative Matrix Factorization) 是一种矩阵分解方法，要求分解得到的因子矩阵所有元素都非负。这对于QoS预测特别适用，因为响应时间和吞吐量等QoS属性天然是非负的。

**目标函数**：

$$\min_{W,H} \|R - WH\|_F^2 \quad s.t. \quad W \geq 0, H \geq 0$$

其中：
- $R \in \mathbb{R}^{M \times N}$：用户-服务QoS矩阵
- $W \in \mathbb{R}^{M \times K}$：用户因子矩阵
- $H \in \mathbb{R}^{K \times N}$：服务因子矩阵

**乘法更新规则**（Lee & Seung, 2001）：

$$W_{ik} \leftarrow W_{ik} \frac{(RH^T)_{ik}}{(WHH^T)_{ik}}$$

$$H_{kj} \leftarrow H_{kj} \frac{(W^TR)_{kj}}{(W^TWH)_{kj}}$$

#### 算法特点
- **优点**：结果可解释性强，天然保证非负预测
- **缺点**：可能收敛到局部最优，对初始化敏感

#### Python 实现

```python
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


# 使用示例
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
```

---

### 方法5：UIPCC（混合协同过滤）

#### 原理说明

UIPCC 结合了基于用户的协同过滤(UPCC)和基于服务的协同过滤(IPCC)，通过加权融合两种方法的预测结果来提高预测精度。

**UPCC预测**：

$$\hat{r}_{u,i}^{user} = \bar{r}_u + \frac{\sum_{v \in N_u^k} sim(u, v) \cdot (r_{v,i} - \bar{r}_v)}{\sum_{v \in N_u^k} |sim(u, v)|}$$

**IPCC预测**：

$$\hat{r}_{u,i}^{item} = \bar{r}_i + \frac{\sum_{j \in N_i^k} sim(i, j) \cdot (r_{u,j} - \bar{r}_j)}{\sum_{j \in N_i^k} |sim(i, j)|}$$

**融合公式**：

$$\hat{r}_{u,i} = \lambda \cdot \hat{r}_{u,i}^{user} + (1 - \lambda) \cdot \hat{r}_{u,i}^{item}$$

其中 $\lambda$ 是融合权重，通常根据用户和服务的邻居数量动态调整。

#### 算法特点
- **优点**：综合用户和服务两方面信息，预测更稳定
- **缺点**：计算复杂度较高，需要计算两个相似度矩阵

#### Python 实现

```python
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
            print("训练完成！")
        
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


# 使用示例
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
```

---

## 三、完整实验代码

### 3.1 实验主程序

```python
"""
WS-DREAM QoS预测实验
实现5种预测方法并进行对比评估
"""

import numpy as np
import time
from sklearn.metrics import mean_absolute_error, mean_squared_error

# 导入上述定义的模型类
# from models import UMEAN, IPCC, PMF, NMF, UIPCC

class QoSExperiment:
    """QoS预测实验框架"""
    
    def __init__(self, density=0.2, random_seed=42):
        """
        Args:
            density: 训练数据密度
            random_seed: 随机种子
        """
        self.density = density
        self.random_seed = random_seed
    
    def load_data(self, filepath=None):
        """
        加载WS-DREAM数据集
        如果没有真实数据，生成模拟数据
        """
        np.random.seed(self.random_seed)
        
        if filepath is None:
            # 生成模拟的QoS数据
            print("生成模拟QoS数据...")
            n_users, n_services = 100, 200
            
            # 模拟潜在因子结构
            user_factors = np.abs(np.random.randn(n_users, 5))
            service_factors = np.abs(np.random.randn(5, n_services))
            
            # 生成QoS矩阵（响应时间，单位秒）
            self.qos_matrix = np.dot(user_factors, service_factors)
            self.qos_matrix += np.abs(np.random.randn(n_users, n_services) * 0.2)
            
            print(f"数据集大小: {n_users} users x {n_services} services")
        else:
            # 加载真实数据
            # 这里需要根据实际数据格式修改
            self.qos_matrix = np.loadtxt(filepath)
        
        return self
    
    def split_data(self):
        """划分训练集和测试集"""
        np.random.seed(self.random_seed)
        
        n_users, n_services = self.qos_matrix.shape
        
        # 创建随机掩码
        mask = np.random.rand(n_users, n_services) < self.density
        
        self.train_matrix = self.qos_matrix.copy()
        self.train_matrix[~mask] = 0
        
        self.test_matrix = self.qos_matrix.copy()
        self.test_matrix[mask] = 0
        
        # 获取测试位置
        self.test_positions = np.where(~mask)
        self.test_values = self.qos_matrix[~mask]
        
        n_train = np.sum(mask)
        n_test = np.sum(~mask)
        
        print(f"训练集大小: {n_train} ({self.density*100:.1f}%)")
        print(f"测试集大小: {n_test} ({(1-self.density)*100:.1f}%)")
        
        return self
    
    def evaluate(self, predictions, ground_truth):
        """评估预测结果"""
        mae = mean_absolute_error(ground_truth, predictions)
        rmse = np.sqrt(mean_squared_error(ground_truth, predictions))
        
        return {
            'MAE': mae,
            'RMSE': rmse
        }
    
    def run_experiment(self):
        """运行完整实验"""
        print("=" * 60)
        print("WS-DREAM QoS预测实验")
        print("=" * 60)
        
        # 加载和划分数据
        self.load_data()
        self.split_data()
        
        # 定义模型
        models = {
            'UMEAN': UMEAN(),
            'IPCC': IPCC(k=10),
            'PMF': PMF(n_factors=10, n_epochs=50, learning_rate=0.01),
            'NMF': NMF(n_factors=10, n_epochs=50),
            'UIPCC': UIPCC(k=10, lambda_weight=0.5)
        }
        
        results = {}
        
        for name, model in models.items():
            print(f"\n{'='*40}")
            print(f"训练模型: {name}")
            print('='*40)
            
            # 训练
            start_time = time.time()
            model.fit(self.train_matrix, verbose=False)
            train_time = time.time() - start_time
            
            # 预测
            start_time = time.time()
            
            if hasattr(model, 'predict_matrix'):
                pred_matrix = model.predict_matrix()
                predictions = pred_matrix[self.test_positions]
            else:
                predictions = []
                for u, s in zip(self.test_positions[0], self.test_positions[1]):
                    predictions.append(model.predict(u, s))
                predictions = np.array(predictions)
            
            pred_time = time.time() - start_time
            
            # 评估
            metrics = self.evaluate(predictions, self.test_values)
            metrics['Train Time'] = train_time
            metrics['Predict Time'] = pred_time
            
            results[name] = metrics
            
            print(f"MAE: {metrics['MAE']:.4f}")
            print(f"RMSE: {metrics['RMSE']:.4f}")
            print(f"训练时间: {train_time:.2f}s, 预测时间: {pred_time:.2f}s")
        
        # 打印汇总结果
        print("\n" + "=" * 60)
        print("实验结果汇总")
        print("=" * 60)
        print(f"{'Method':<10} {'MAE':<10} {'RMSE':<10} {'Time(s)':<10}")
        print("-" * 40)
        
        for name, metrics in results.items():
            total_time = metrics['Train Time'] + metrics['Predict Time']
            print(f"{name:<10} {metrics['MAE']:<10.4f} {metrics['RMSE']:<10.4f} {total_time:<10.2f}")
        
        return results


if __name__ == "__main__":
    # 运行实验
    experiment = QoSExperiment(density=0.2, random_seed=42)
    results = experiment.run_experiment()
```

### 3.2 评估指标说明

| 指标 | 公式 | 说明 |
|------|------|------|
| MAE | $\frac{1}{n}\sum_{i=1}^{n}\|y_i - \hat{y}_i\|$ | 平均绝对误差，对异常值不敏感 |
| RMSE | $\sqrt{\frac{1}{n}\sum_{i=1}^{n}(y_i - \hat{y}_i)^2}$ | 均方根误差，对大误差敏感 |

---

## 四、方法对比总结

| 方法 | 类别 | 原理 | 优点 | 缺点 | 时间复杂度 |
|------|------|------|------|------|------------|
| UMEAN | 基准 | 用户历史均值 | 简单快速 | 精度低 | O(n) |
| IPCC | 邻域 | 服务相似度 | 利用服务特性 | 冷启动问题 | O(n²) |
| PMF | 模型 | 概率矩阵分解 | 精度高、可扩展 | 需调参 | O(knm) |
| NMF | 模型 | 非负矩阵分解 | 结果可解释 | 局部最优 | O(knm) |
| UIPCC | 混合 | 双向协同过滤 | 综合两方面信息 | 计算量大 | O(n²+m²) |

其中 n=用户数, m=服务数, k=潜在因子数/迭代次数

---

## 五、参考文献

1. Zheng, Z., Ma, H., Lyu, M. R., & King, I. (2009). WSRec: A collaborative filtering based web service recommender system. *IEEE ICWS*.

2. Zheng, Z., & Lyu, M. R. (2010). Collaborative reliability prediction of service-oriented systems. *ACM/IEEE ICSE*.

3. Salakhutdinov, R., & Mnih, A. (2007). Probabilistic matrix factorization. *NeurIPS*.

4. Lee, D. D., & Seung, H. S. (2001). Algorithms for non-negative matrix factorization. *NeurIPS*.

5. Zhang, Y., Zheng, Z., & Lyu, M. R. (2011). WSPred: A time-aware personalized QoS prediction framework for web services. *IEEE ISSRE*.

6. WS-DREAM官方网站: https://wsdream.github.io/
