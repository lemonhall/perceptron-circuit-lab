# 感知机 · T 字识别台

一个使用 Three.js 制作的单层感知机交互演示。左侧 5×5 点阵是 25 个二值输入，中间 25 个旋钮是对应权重，右侧模拟表显示加权和跨越阈值的程度。

## 运行

```powershell
npm install
npm run dev
```

## 验证

```powershell
npm test
npm run build
python qa\visual_check.py
```

视觉检查脚本连接系统 Chrome，并生成桌面、负样本和手机视口截图。

## 模型

最终输出仍然使用原始感知机的硬阈值：

```text
y = 1, when sum(x_i * w_i) + b >= 0
y = 0, otherwise
```

“这是 T”和“这不是 T”按钮使用感知机学习规则更新当前模型：

```text
w_i <- w_i + learning_rate * (target - output) * x_i
```
