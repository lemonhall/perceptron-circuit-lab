import './style.css'
import { createIcons, RotateCcw, Sparkles, ThumbsDown, ThumbsUp } from 'lucide'
import { createCircuitScene } from './circuit-scene.js'
import {
  SHAPES,
  clampBias,
  clampWeight,
  createInitialState,
  evaluate,
  learn,
} from './perceptron.js'

const app = document.querySelector('#app')

app.innerHTML = `
  <header class="topbar">
    <div class="brand-lockup">
      <span class="brand-mark">P-01</span>
      <div>
        <h1>感知机 · T 字识别台</h1>
        <p>ROSENBLATT PERCEPTRON / 1957</p>
      </div>
    </div>
    <div class="live-state" aria-live="polite">
      <span class="live-dot"></span>
      <span id="header-result">正在计算</span>
    </div>
  </header>

  <main>
    <section class="machine-section" aria-label="三维感知机电路">
      <div id="circuit-stage" class="circuit-stage">
        <div class="formula-hud" aria-live="polite">
          <span class="formula">Σ xᵢwᵢ + b</span>
          <span class="formula-equals">=</span>
          <strong id="net-value">0.00</strong>
          <span class="threshold-mark">阈值 0</span>
        </div>
        <div class="decision-hud">
          <span>神经元输出</span>
          <strong id="decision-value">—</strong>
        </div>
      </div>
      <nav class="shape-rack" aria-label="输入图形">
        <span class="rack-label">输入样本</span>
        <div class="shape-options" id="shape-options"></div>
      </nav>
    </section>

    <section class="control-deck" aria-labelledby="control-title">
      <div class="deck-heading">
        <div>
          <span class="section-index">CALIBRATION / 25 CHANNELS</span>
          <h2 id="control-title">权重调校与学习</h2>
        </div>
        <button class="icon-button" id="reset-model" type="button" title="恢复出厂权重" aria-label="恢复出厂权重">
          <i data-lucide="rotate-ccw"></i>
        </button>
      </div>

      <div class="deck-grid">
        <div class="weight-console">
          <div class="console-label-row">
            <span>权重矩阵</span>
            <span><i class="legend negative"></i>反对 T</span>
            <span><i class="legend positive"></i>支持 T</span>
          </div>
          <div class="weight-matrix" id="weight-matrix" role="grid" aria-label="25 个像素权重"></div>
        </div>

        <div class="precision-console">
          <div class="selected-readout">
            <span id="selected-label">W 01</span>
            <strong id="selected-value">0.00</strong>
          </div>
          <label class="range-label" for="weight-range">选中权重</label>
          <input id="weight-range" class="bipolar-range" type="range" min="-1" max="1" step="0.01" value="0" />
          <div class="range-scale"><span>-1</span><span>0</span><span>+1</span></div>

          <div class="bias-line">
            <label for="bias-range">偏置 b</label>
            <output id="bias-value">0.00</output>
          </div>
          <input id="bias-range" class="bipolar-range bias-range" type="range" min="-2" max="2" step="0.01" value="0" />
          <div class="range-scale"><span>-2</span><span>0</span><span>+2</span></div>
        </div>

        <div class="learning-console">
          <span class="console-kicker">PERCEPTRON LEARNING RULE</span>
          <div class="learning-equation">wᵢ ← wᵢ + η(t − y)xᵢ</div>
          <p id="learning-status" aria-live="polite">等待标注当前图形</p>
          <div class="teach-buttons">
            <button class="teach-button negative-action" id="teach-no" type="button">
              <i data-lucide="thumbs-down"></i>
              <span>这不是 T</span>
            </button>
            <button class="teach-button positive-action" id="teach-yes" type="button">
              <i data-lucide="thumbs-up"></i>
              <span>这是 T</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="signal-ledger" aria-label="本次信号分解">
      <div>
        <span>点亮像素</span>
        <strong id="active-count">0 / 25</strong>
      </div>
      <div>
        <span>加权输入</span>
        <strong id="weighted-sum">0.00</strong>
      </div>
      <div>
        <span>偏置</span>
        <strong id="ledger-bias">0.00</strong>
      </div>
      <div>
        <span>距阈值</span>
        <strong id="threshold-distance">0.00</strong>
      </div>
    </section>
  </main>

  <footer>
    <span>单层二值分类器</span>
    <span>25 INPUTS · 25 WEIGHTS · 1 BIAS · 1 OUTPUT</span>
  </footer>
`

createIcons({ icons: { RotateCcw, Sparkles, ThumbsDown, ThumbsUp } })

const elements = {
  shapeOptions: document.querySelector('#shape-options'),
  weightMatrix: document.querySelector('#weight-matrix'),
  weightRange: document.querySelector('#weight-range'),
  biasRange: document.querySelector('#bias-range'),
  selectedLabel: document.querySelector('#selected-label'),
  selectedValue: document.querySelector('#selected-value'),
  biasValue: document.querySelector('#bias-value'),
  headerResult: document.querySelector('#header-result'),
  netValue: document.querySelector('#net-value'),
  decisionValue: document.querySelector('#decision-value'),
  learningStatus: document.querySelector('#learning-status'),
  activeCount: document.querySelector('#active-count'),
  weightedSum: document.querySelector('#weighted-sum'),
  ledgerBias: document.querySelector('#ledger-bias'),
  thresholdDistance: document.querySelector('#threshold-distance'),
}

let state = {
  ...createInitialState(),
  shapeKey: 't',
  selectedWeight: 0,
}

Object.entries(SHAPES).forEach(([key, shape]) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'shape-button'
  button.dataset.shape = key
  button.textContent = shape.label
  button.addEventListener('click', () => {
    state.pixels = [...shape.pixels]
    state.shapeKey = key
    elements.learningStatus.textContent = `${shape.label} 已接入输入端`
    render()
  })
  elements.shapeOptions.append(button)
})

for (let index = 0; index < 25; index += 1) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'weight-cell'
  button.dataset.index = index
  button.setAttribute('role', 'gridcell')
  button.addEventListener('click', () => {
    state.selectedWeight = index
    render()
  })
  elements.weightMatrix.append(button)
}

const circuit = createCircuitScene(document.querySelector('#circuit-stage'), {
  onPixelChange(index, value) {
    state.pixels[index] = value
    state.shapeKey = 'custom'
    elements.learningStatus.textContent = '自定义图形已接入输入端'
    render()
  },
  onWeightChange(index, value) {
    state.weights[index] = clampWeight(value)
    state.selectedWeight = index
    render()
  },
  onBiasChange(value) {
    state.bias = clampBias(value)
    render()
  },
})

function formatSigned(value) {
  if (Math.abs(value) < 0.005) return '0.00'
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}`
}

function render() {
  const result = evaluate(state.pixels, state.weights, state.bias)
  state.result = result

  const decision = result.output ? '是 T' : '非 T'
  elements.headerResult.textContent = `判断：${decision}`
  elements.netValue.textContent = formatSigned(result.net)
  elements.netValue.className = result.output ? 'is-positive' : 'is-negative'
  elements.decisionValue.textContent = decision
  elements.decisionValue.className = result.output ? 'is-positive' : 'is-negative'
  elements.activeCount.textContent = `${state.pixels.filter(Boolean).length} / 25`
  const weightedSum = result.contributions.reduce((sum, value) => sum + value, 0)
  elements.weightedSum.textContent = formatSigned(weightedSum)
  elements.ledgerBias.textContent = formatSigned(state.bias)
  elements.thresholdDistance.textContent = formatSigned(result.net)

  const selected = state.weights[state.selectedWeight]
  elements.selectedLabel.textContent = `W ${String(state.selectedWeight + 1).padStart(2, '0')}`
  elements.selectedValue.textContent = formatSigned(selected)
  elements.weightRange.value = selected
  elements.biasRange.value = state.bias
  elements.biasValue.textContent = formatSigned(state.bias)

  document.querySelectorAll('.shape-button').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.shape === state.shapeKey)
  })

  document.querySelectorAll('.weight-cell').forEach((button, index) => {
    const value = state.weights[index]
    button.classList.toggle('is-selected', index === state.selectedWeight)
    button.dataset.sign = value >= 0 ? 'positive' : 'negative'
    button.style.setProperty('--strength', Math.abs(value))
    button.textContent = value.toFixed(2)
    button.setAttribute('aria-label', `权重 ${index + 1}，${formatSigned(value)}`)
  })

  document.body.dataset.output = result.output ? 'positive' : 'negative'
  circuit.setState(state)
}

elements.weightRange.addEventListener('input', (event) => {
  state.weights[state.selectedWeight] = clampWeight(Number(event.target.value))
  render()
})

elements.biasRange.addEventListener('input', (event) => {
  state.bias = clampBias(Number(event.target.value))
  render()
})

function teach(target) {
  const result = learn(state.pixels, state.weights, state.bias, target)
  state.weights = result.weights
  state.bias = result.bias
  if (result.changed) {
    elements.learningStatus.textContent = target
      ? '正样本：点亮像素的权重已上调'
      : '负样本：点亮像素的权重已下调'
  } else {
    elements.learningStatus.textContent = `当前判断已是“${target ? 'T' : '非 T'}”，无需修正`
  }
  render()
}

document.querySelector('#teach-yes').addEventListener('click', () => teach(1))
document.querySelector('#teach-no').addEventListener('click', () => teach(0))
document.querySelector('#reset-model').addEventListener('click', () => {
  state = { ...createInitialState(), shapeKey: 't', selectedWeight: 0 }
  elements.learningStatus.textContent = '权重与偏置已恢复出厂值'
  render()
})

render()
