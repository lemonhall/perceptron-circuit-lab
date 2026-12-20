# 感知机 · T 字识别台

一台使用 Three.js 制作的单层感知机 3D 实验装置。它把抽象公式映射成一套可以直接操作的模拟电路：左侧 5×5 点阵提供 25 个二值输入，中间 25 个旋钮控制对应权重，偏置旋钮设定触发门槛，右侧指针表显示神经元距离判别阈值还有多远。

在线演示：https://perceptron-circuit-lab.vercel.app

## 功能

- 5×5 可点击像素输入板
- 标准 T、歪 T、L、X 和空白示例
- 25 个可拖动、滚轮调节的 Three.js 金属权重旋钮
- 可调偏置、动态信号粒子、求和线圈和模拟指针表
- “这是 T / 这不是 T”在线教学按钮
- 精确权重矩阵与数值滑杆
- 桌面和手机响应式布局
- 系统 Chrome 自动截图与画布像素检查

## 感知机模型

最终判断使用 Rosenblatt 感知机的硬阈值：

```text
net = sum(x_i * w_i) + b
y = 1, when net >= 0
y = 0, otherwise
```

表针使用连续响应值表示 `net` 距离阈值的程度，但不会改变最终的二值判断。

教学按钮使用原始感知机学习规则：

```text
w_i <- w_i + learning_rate * (target - output) * x_i
b   <- b   + learning_rate * (target - output)
```

## 本地运行

环境要求：Node.js 20 或更高版本、npm 10 或更高版本。

```powershell
npm install
npm run dev
```

默认由 Vite 输出本地访问地址。

## 验证

```powershell
npm test
npm run build
python qa\visual_check.py
```

视觉检查脚本使用 Playwright 连接系统 Chrome，验证：

- 标准 T 判定为 T
- L 判定为非 T
- 正样本教学会更新权重并改变判断
- 手动调节权重会立即影响输出
- 桌面与手机没有横向溢出
- WebGL 画布包含有效像素且浏览器控制台无错误

截图生成在 `qa/`，并由 `.gitignore` 排除。

## 代码结构

```text
src/
  perceptron.js       纯感知机模型与学习规则
  perceptron.test.js  模型单元测试
  circuit-scene.js    Three.js 场景、材质、光照和射线交互
  main.js             页面结构、状态管理和模型/场景连接
  style.css           控制台界面与响应式布局
qa/
  visual_check.py     Playwright 视觉与交互验收
```

核心模型不依赖 Three.js 或 DOM，因此可以独立测试，也可以被其他界面或命令行程序复用。

## 部署

项目使用 Vite 的默认 `dist` 输出，可直接部署到 Vercel：

```powershell
npx vercel --prod --yes
```

## 技术栈

- Vite
- Three.js
- Lucide
- Node.js Test Runner
- Playwright（视觉 QA）

---

> **License notice (2026-12-20):** this repository is licensed under the **MIT + NO CLAUDE License (MITNC-1.0)** — see [LICENSE](LICENSE). It supersedes earlier license statements in this README. Third-party components keep their original licenses. Upstream license: https://github.com/the-shop/mitnc
