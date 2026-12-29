---
title: Learned Indexes
title_zh: 学习型索引结构 (Learned Indexes)
repo_name: Learned-Indexes
date: 2018-01-23
category: Systems & DB
category_zh: 系统与数据库
language: Python
languages:
  Python: 100
tags:
  - Python
  - TensorFlow
  - B-Tree
  - Database
  - Neural Network
pinned: true
position: 1
stars: 152
forks: 43
status: Paper Impl
status_zh: 论文实现
image: /static/img/projects/learned-indexes.jpg
source: https://github.com/yangjufo/Learned-Indexes
excerpt: Python implementation of the B-Tree learned index structure from Kraska et al.'s landmark paper, comparing neural network CDF models against classic B-Trees.
excerpt_zh: 经典论文《The Case for Learned Index Structures》中 B-Tree 部分的 Python 实现，探索用神经网络拟合数据分布替代传统索引并对比性能。
highlights:
  - 152+ GitHub stars & 43 forks across the database research community
  - Supports both random and exponential integer key distributions
  - Benchmarks full training and sample-based training against B-Tree lookups
highlights_zh:
  - 在数据库研究社区累计获得 152+ GitHub Stars 与 43 个 Fork
  - 同时支持随机分布与指数分布的整数键测试数据集
  - 完整对比全量训练、采样训练与传统 B-Tree 的查询性能与精度
---

## Overview

An open-source Python implementation of the **B-Tree** component from the landmark database paper *["The Case for Learned Index Structures"](https://arxiv.org/abs/1712.01208)* (Kraska, Beutel, Chi, Dean, & Polyzotis, 2017).

Instead of traversing traditional pointer-based tree nodes, a learned index treats index lookup as a **cumulative distribution function (CDF) prediction problem**, training lightweight neural networks to predict key positions within sorted arrays while bounding search error.

## Architecture & File Structure

- `Learned_BTree.py` — Main entry point for dataset generation, training, and benchmarking
- `Trained_NN.py` — Recursive model index (RMI) neural network stage definitions
- `data/` — Synthetic integer datasets (random & exponential distributions)
- `model/` — Serialized trained neural network weights
- `performance/` — Lookup latency and footprint benchmarks comparing Learned Index vs. B-Tree

## Key Capabilities

1. **Distribution Support**: Generates and evaluates sorted integer workloads from both `random` and `exponential` distributions (10K to 10M keys).
2. **Full & Sample Training**: Supports full-dataset training (`-t full`) as well as fast sample-based training (`-t sample -p 0.3`) to measure generalization accuracy vs. training overhead.
3. **End-to-End Comparison**: Records and compares model prediction accuracy, error bounds, and lookup performance against a classic B-Tree baseline.

## Usage Example

```bash
# Train and benchmark on 100,000 random keys
python Learned_BTree.py -t full -d random -n 100000 -c 1

# Run sample training using 30% of the dataset
python Learned_BTree.py -t sample -d random -p 0.3 -c 0
```
