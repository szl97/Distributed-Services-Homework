# 使用指南

## 快速开始

### 1. 安装依赖

```bash
pip install -r requirements.txt
```

### 2. 运行快速实验（推荐）

```bash
cd src
python3 experiment_quick.py
```

这将使用WS-DREAM真实数据的子集（100用户 × 500服务），在几分钟内完成实验。

### 3. 运行完整数据集实验

```bash
cd src
python3 experiment.py
```

**注意**: 完整数据集（339用户 × 5825服务）可能需要较长时间。

实验结果将保存在 `results/` 目录下。

### 3. 测试单个模型

#### UMEAN - 用户均值法
```bash
cd src/models
python3 umean.py
```

#### IPCC - 基于服务的协同过滤
```bash
cd src/models
python3 ipcc.py
```

#### PMF - 概率矩阵分解
```bash
cd src/models
python3 pmf.py
```

#### NMF - 非负矩阵分解
```bash
cd src/models
python3 nmf.py
```

#### UIPCC - 混合协同过滤
```bash
cd src/models
python3 uipcc.py
```

## 使用自定义数据

### 数据格式

QoS矩阵应该是一个numpy数组，格式为：
- 行：用户
- 列：服务
- 值：QoS度量（如响应时间）
- 缺失值：用0表示

### 示例代码

```python
import numpy as np
from models import PMF

# 加载您的数据
qos_matrix = np.loadtxt('your_data.txt')

# 划分训练集和测试集
mask = np.random.rand(*qos_matrix.shape) < 0.2
train_matrix = qos_matrix.copy()
train_matrix[~mask] = 0

# 训练模型
model = PMF(n_factors=10, n_epochs=50)
model.fit(train_matrix)

# 预测
predictions = model.predict_matrix()

# 评估
test_mask = ~mask
mae = np.mean(np.abs(predictions[test_mask] - qos_matrix[test_mask]))
print(f"MAE: {mae:.4f}")
```

## 自定义实验参数

编辑 `src/experiment.py` 中的参数：

```python
# 修改数据密度
experiment = QoSExperiment(density=0.2, random_seed=42)

# 修改模型参数
models = {
    'PMF': PMF(n_factors=20, n_epochs=100, learning_rate=0.005),
    'IPCC': IPCC(k=15),
    # ...
}
```

## 导出结果

实验结果自动保存在 `results/experiment_results_density{density}.txt`

可以使用Python读取结果：

```python
with open('../results/experiment_results_density0.2.txt', 'r') as f:
    print(f.read())
```

## 常见问题

### Q1: 如何使用真实的WS-DREAM数据？

A: 从 https://github.com/wsdream/wsdream-dataset 下载数据，然后：

```python
# 修改 experiment.py
experiment.load_data(filepath='../data/rtMatrix.txt')
```

### Q2: 如何调整训练/测试比例？

A: 修改 `density` 参数（训练集比例）：

```python
experiment = QoSExperiment(density=0.3, random_seed=42)  # 30% 训练集
```

### Q3: 模型训练时间太长怎么办？

A: 减少迭代次数或潜在因子数：

```python
PMF(n_factors=5, n_epochs=20)  # 减少计算量
```

### Q4: 如何只运行特定的模型？

A: 在 `experiment.py` 中注释掉不需要的模型：

```python
models = {
    'PMF': PMF(n_factors=10, n_epochs=50),
    # 'IPCC': IPCC(k=10),  # 注释掉不运行的模型
    # 'NMF': NMF(n_factors=10),
}
```

## 项目结构说明

```
hw2/
├── src/
│   ├── models/              # 模型实现
│   │   ├── umean.py        # 可单独运行
│   │   ├── ipcc.py         # 可单独运行
│   │   ├── pmf.py          # 可单独运行
│   │   ├── nmf.py          # 可单独运行
│   │   └── uipcc.py        # 可单独运行
│   └── experiment.py        # 主实验程序
├── results/                 # 自动生成的结果
├── data/                    # 数据目录（可选）
└── requirements.txt         # 依赖包
```

## 扩展实验

### 实验1: 不同密度对比

```python
for density in [0.1, 0.2, 0.3, 0.4]:
    experiment = QoSExperiment(density=density)
    experiment.run_experiment()
```

### 实验2: 参数敏感性分析

```python
# 测试不同的K值
for k in [5, 10, 20, 50]:
    model = IPCC(k=k)
    # ... 评估性能
```

### 实验3: 交叉验证

```python
from sklearn.model_selection import KFold

# 实现K折交叉验证
kf = KFold(n_splits=5)
# ... 评估性能
```

## 获取帮助

- 查看详细文档: `README.md`
- 查看实验报告: `EXPERIMENT_REPORT.md`
- 查看方法说明: `doc/homework2-qos-prediction.md`
