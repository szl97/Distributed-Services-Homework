"""
WS-DREAM QoS预测实验 - 快速版本
使用数据子集进行快速测试
"""

import numpy as np
import time
import sys
from pathlib import Path
from sklearn.metrics import mean_absolute_error, mean_squared_error

# 添加模型路径
sys.path.append(str(Path(__file__).parent))

from models import UMEAN, IPCC, PMF, NMF, UIPCC


class QoSExperimentQuick:
    """QoS预测实验框架 - 快速版本"""

    def __init__(self, density=0.2, random_seed=42, max_users=100, max_services=500):
        """
        Args:
            density: 训练数据密度
            random_seed: 随机种子
            max_users: 最大用户数（用于快速测试）
            max_services: 最大服务数（用于快速测试）
        """
        self.density = density
        self.random_seed = random_seed
        self.max_users = max_users
        self.max_services = max_services
        self.qos_matrix = None
        self.train_matrix = None
        self.test_matrix = None
        self.test_positions = None
        self.test_values = None

    def load_data(self, filepath):
        """
        加载WS-DREAM数据集（子集）
        """
        np.random.seed(self.random_seed)

        print(f"加载数据文件: {filepath}")

        # 加载真实数据
        full_matrix = np.loadtxt(filepath)

        # 取子集
        n_users = min(self.max_users, full_matrix.shape[0])
        n_services = min(self.max_services, full_matrix.shape[1])

        self.qos_matrix = full_matrix[:n_users, :n_services]

        # 将-1和过小的值标记为0（缺失值）
        self.qos_matrix[self.qos_matrix < 0] = 0

        print(f"数据集大小: {self.qos_matrix.shape[0]} users x {self.qos_matrix.shape[1]} services")

        # 统计数据密度
        total_entries = self.qos_matrix.shape[0] * self.qos_matrix.shape[1]
        observed_entries = np.sum(self.qos_matrix > 0)
        data_density = observed_entries / total_entries
        print(f"原始数据密度: {data_density*100:.2f}%")

        return self

    def split_data(self):
        """划分训练集和测试集"""
        np.random.seed(self.random_seed)

        n_users, n_services = self.qos_matrix.shape

        # 只在有观测值的位置进行划分
        observed_mask = self.qos_matrix > 0
        observed_indices = np.where(observed_mask)

        # 随机选择训练集
        n_observed = len(observed_indices[0])
        n_train = int(n_observed * self.density)

        # 打乱索引
        perm = np.random.permutation(n_observed)
        train_idx = perm[:n_train]
        test_idx = perm[n_train:]

        # 创建训练矩阵
        self.train_matrix = np.zeros_like(self.qos_matrix)
        self.train_matrix[observed_indices[0][train_idx], observed_indices[1][train_idx]] = \
            self.qos_matrix[observed_indices[0][train_idx], observed_indices[1][train_idx]]

        # 测试集
        self.test_positions = (observed_indices[0][test_idx], observed_indices[1][test_idx])
        self.test_values = self.qos_matrix[observed_indices[0][test_idx], observed_indices[1][test_idx]]

        print(f"训练集大小: {n_train} ({self.density*100:.1f}%)")
        print(f"测试集大小: {len(test_idx)} ({(1-self.density)*100:.1f}%)")

        return self

    def evaluate(self, predictions, ground_truth):
        """评估预测结果"""
        mae = mean_absolute_error(ground_truth, predictions)
        rmse = np.sqrt(mean_squared_error(ground_truth, predictions))

        return {
            'MAE': mae,
            'RMSE': rmse
        }

    def run_experiment(self, save_results=True):
        """运行完整实验"""
        print("=" * 70)
        print("WS-DREAM QoS预测实验 (快速版本)")
        print("=" * 70)

        # 划分数据
        if self.qos_matrix is None:
            raise ValueError("数据未加载！请先调用 load_data() 方法")

        self.split_data()

        # 定义模型（减少迭代次数以加快速度）
        models = {
            'UMEAN': UMEAN(),
            'IPCC': IPCC(k=10),
            'PMF': PMF(n_factors=10, n_epochs=30, learning_rate=0.01),
            'NMF': NMF(n_factors=10, n_epochs=30),
            'UIPCC': UIPCC(k=10, lambda_weight=0.5)
        }

        results = {}

        for name, model in models.items():
            print(f"\n{'='*70}")
            print(f"训练模型: {name}")
            print('='*70)

            # 训练
            start_time = time.time()
            model.fit(self.train_matrix, verbose=True)
            train_time = time.time() - start_time

            # 预测
            print("开始预测...")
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

            print(f"\n结果:")
            print(f"  MAE:  {metrics['MAE']:.4f}")
            print(f"  RMSE: {metrics['RMSE']:.4f}")
            print(f"  训练时间: {train_time:.2f}s")
            print(f"  预测时间: {pred_time:.2f}s")

        # 打印汇总结果
        print("\n" + "=" * 70)
        print("实验结果汇总")
        print("=" * 70)
        print(f"{'Method':<12} {'MAE':<12} {'RMSE':<12} {'Train(s)':<12} {'Predict(s)':<12}")
        print("-" * 70)

        for name, metrics in results.items():
            print(f"{name:<12} {metrics['MAE']:<12.4f} {metrics['RMSE']:<12.4f} "
                  f"{metrics['Train Time']:<12.2f} {metrics['Predict Time']:<12.2f}")

        # 保存结果
        if save_results:
            self._save_results(results)

        return results

    def _save_results(self, results):
        """保存实验结果到文件"""
        results_dir = Path(__file__).parent.parent / "results"
        results_dir.mkdir(exist_ok=True)

        output_file = results_dir / f"quick_experiment_results_{self.max_users}x{self.max_services}.txt"

        with open(output_file, 'w', encoding='utf-8') as f:
            f.write("=" * 70 + "\n")
            f.write("WS-DREAM QoS预测实验结果 (快速版本)\n")
            f.write("=" * 70 + "\n")
            f.write(f"训练数据密度: {self.density*100:.1f}%\n")
            f.write(f"随机种子: {self.random_seed}\n")
            f.write(f"数据集大小: {self.qos_matrix.shape[0]} users x {self.qos_matrix.shape[1]} services\n")
            f.write("\n" + "-" * 70 + "\n")
            f.write(f"{'Method':<12} {'MAE':<12} {'RMSE':<12} {'Train(s)':<12} {'Predict(s)':<12}\n")
            f.write("-" * 70 + "\n")

            for name, metrics in results.items():
                f.write(f"{name:<12} {metrics['MAE']:<12.4f} {metrics['RMSE']:<12.4f} "
                       f"{metrics['Train Time']:<12.2f} {metrics['Predict Time']:<12.2f}\n")

        print(f"\n结果已保存到: {output_file}")


def main():
    """主函数"""
    import sys

    # 检查是否提供了数据文件路径
    if len(sys.argv) > 1:
        data_file = sys.argv[1]
    else:
        # 默认使用 dataset#1 的响应时间数据
        data_file = '../data/dataset#1/rtMatrix.txt'

    # 运行实验，使用数据子集以加快速度
    experiment = QoSExperimentQuick(
        density=0.2,
        random_seed=42,
        max_users=100,  # 使用前100个用户
        max_services=500  # 使用前500个服务
    )

    try:
        experiment.load_data(filepath=data_file)
        results = experiment.run_experiment()
        print("\n实验完成！")
    except FileNotFoundError:
        print(f"错误: 找不到数据文件 '{data_file}'")
        print("请确保数据文件存在，或指定正确的文件路径")
        print("用法: python experiment_quick.py [数据文件路径]")
        sys.exit(1)


if __name__ == "__main__":
    main()
