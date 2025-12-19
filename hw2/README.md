# 作业2: 服务QoS预测

基于WS-DREAM数据集的Web服务质量(QoS)预测实验，实现并对比了5种不同的QoS预测方法。

## 项目结构

```
hw2/
├── src/
│   ├── models/              # 预测模型实现
│   │   ├── __init__.py
│   │   ├── umean.py         # 用户均值法
│   │   ├── ipcc.py          # 基于服务的协同过滤
│   │   ├── pmf.py           # 概率矩阵分解
│   │   ├── nmf.py           # 非负矩阵分解
│   │   └── uipcc.py         # 混合协同过滤
│   ├── utils/               # 工具函数
│   └── experiment.py        # 实验主程序
├── data/                    # 数据目录
├── results/                 # 实验结果
├── doc/                     # 文档
│   ├── Homework-2.md
│   └── homework2-qos-prediction.md  # 详细方法说明
├── requirements.txt         # Python依赖
└── README.md
```

## 实现的5种QoS预测方法

### 1. UMEAN (用户均值法)

**原理**：使用目标用户对其他所有服务的QoS平均值来预测该用户对未知服务的QoS值。

**公式**：
```
ŷ(u,s) = mean(R_u)
```

**特点**：
- 优点：计算简单，速度快
- 缺点：未考虑服务特性差异，精度较低

**实现**：`src/models/umean.py`

### 2. IPCC (基于服务的协同过滤)

**原理**：相似的服务对同一用户会有相似的QoS表现。使用Pearson相关系数计算服务相似度，基于相似服务的QoS值进行预测。

**公式**：
```
sim(i,j) = Pearson_Correlation(R_i, R_j)
ŷ(u,s) = mean(R_s) + Σ(sim(s,t) × (R_ut - mean(R_t))) / Σ|sim(s,t)|
```

**特点**：
- 优点：利用服务间相似性，预测精度较高
- 缺点：计算复杂度高，需要预先计算相似度矩阵

**实现**：`src/models/ipcc.py`

### 3. PMF (概率矩阵分解)

**原理**：将用户-服务QoS矩阵分解为用户潜在因子矩阵和服务潜在因子矩阵的乘积，通过随机梯度下降优化。

**公式**：
```
R ≈ U^T × V
min(U,V) Σ(R_ui - U_u^T V_i)^2 + λ_U||U||^2 + λ_V||V||^2
```

**特点**：
- 优点：能够捕获潜在因子，预测精度高，可扩展性好
- 缺点：需要调参，可能陷入局部最优

**实现**：`src/models/pmf.py`

### 4. NMF (非负矩阵分解)

**原理**：类似PMF，但要求分解得到的因子矩阵所有元素都非负。使用乘法更新规则进行优化。

**公式**：
```
min(W,H) ||R - WH||_F^2  s.t. W≥0, H≥0
```

**特点**：
- 优点：结果可解释性强，天然保证非负预测
- 缺点：可能收敛到局部最优，对初始化敏感

**实现**：`src/models/nmf.py`

### 5. UIPCC (混合协同过滤)

**原理**：结合基于用户的协同过滤(UPCC)和基于服务的协同过滤(IPCC)，通过加权融合两种方法的预测结果。

**公式**：
```
ŷ(u,s) = λ × ŷ_UPCC(u,s) + (1-λ) × ŷ_IPCC(u,s)
```

其中λ根据用户和服务的邻居数量动态调整。

**特点**：
- 优点：综合用户和服务两方面信息，预测更稳定
- 缺点：计算复杂度较高，需要计算两个相似度矩阵

**实现**：`src/models/uipcc.py`

## 环境配置

### 1. 安装依赖

```bash
pip install -r requirements.txt
```

或手动安装：

```bash
pip install numpy scipy scikit-learn
```

### 2. Python版本

推荐使用 Python 3.7+

## 运行实验

### 快速开始（推荐）

运行快速实验（使用WS-DREAM真实数据子集）：

```bash
cd src
python3 experiment_quick.py
```

这个版本使用前100个用户和前500个服务的数据，能在几分钟内完成实验。

### 完整数据集实验

如果需要使用完整的WS-DREAM数据集（339用户 × 5825服务）：

```bash
cd src
python3 experiment.py
```

**注意**: 完整数据集实验可能需要较长时间（特别是IPCC和UIPCC方法）。

### 自定义数据文件

```bash
cd src
python3 experiment_quick.py ../data/dataset#1/rtMatrix.txt
# 或使用吞吐量数据
python3 experiment_quick.py ../data/dataset#1/tpMatrix.txt
```

### 测试单个模型

```bash
cd src/models
python umean.py   # 测试UMEAN
python ipcc.py    # 测试IPCC
python pmf.py     # 测试PMF
python nmf.py     # 测试NMF
python uipcc.py   # 测试UIPCC
```

## 评估指标

| 指标 | 说明 | 公式 |
|------|------|------|
| MAE | 平均绝对误差 | MAE = (1/n)Σ\|y_i - ŷ_i\| |
| RMSE | 均方根误差 | RMSE = √((1/n)Σ(y_i - ŷ_i)²) |

## 实验结果

实验结果会自动保存在 `results/` 目录下，包含：
- MAE (平均绝对误差)
- RMSE (均方根误差)
- 训练时间
- 预测时间

### 真实数据实验结果

使用WS-DREAM Dataset#1响应时间数据（100用户 × 500服务子集）：

```
======================================================================
实验结果汇总
======================================================================
Method       MAE          RMSE         Train(s)     Predict(s)
----------------------------------------------------------------------
UMEAN        2.2904       3.6254       0.00         0.00
IPCC         0.6965       1.7135       6.22         0.35
PMF          0.6853       1.8258       1.03         0.00
NMF          1.9656       3.1840       0.01         0.00
UIPCC        0.6649       1.6834       6.07         0.61
```

**关键发现**：
- 🥇 UIPCC表现最优 (MAE: 0.6649)
- 🥈 PMF紧随其后 (MAE: 0.6853)
- 🥉 IPCC也取得不错效果 (MAE: 0.6965)
- UMEAN作为基准方法精度最低但速度最快

## 方法对比总结

| 方法 | 类别 | 时间复杂度 | 预测精度 | 可扩展性 |
|------|------|------------|----------|----------|
| UMEAN | 基准方法 | O(n) | 低 | 优 |
| IPCC | 邻域方法 | O(n²) | 中 | 中 |
| PMF | 模型方法 | O(knm) | 高 | 优 |
| NMF | 模型方法 | O(knm) | 高 | 优 |
| UIPCC | 混合方法 | O(n²+m²) | 高 | 中 |

其中：n=用户数, m=服务数, k=潜在因子数/迭代次数

## 参考文献

1. Zheng, Z., Ma, H., Lyu, M. R., & King, I. (2009). WSRec: A collaborative filtering based web service recommender system. IEEE ICWS.

2. Zheng, Z., & Lyu, M. R. (2010). Collaborative reliability prediction of service-oriented systems. ACM/IEEE ICSE.

3. Salakhutdinov, R., & Mnih, A. (2007). Probabilistic matrix factorization. NeurIPS.

4. Lee, D. D., & Seung, H. S. (2001). Algorithms for non-negative matrix factorization. NeurIPS.

5. Zhang, Y., Zheng, Z., & Lyu, M. R. (2011). WSPred: A time-aware personalized QoS prediction framework for web services. IEEE ISSRE.

6. WS-DREAM官方网站: https://wsdream.github.io/

## WS-DREAM数据集

### Dataset #1 (静态数据)
- 339 个用户
- 5,825 个Web服务
- 1,974,675 条QoS调用记录
- QoS属性：响应时间(Response Time)、吞吐量(Throughput)

### Dataset #2 (时间感知数据)
- 142 个用户
- 4,500 个Web服务
- 64 个时间片
- 包含时序QoS变化数据

数据集下载：https://github.com/wsdream/wsdream-dataset

## 作者

作业2 - 分布式服务课程

## 许可

本项目仅用于学习和研究目的。
