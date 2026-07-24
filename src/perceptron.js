export const GRID_SIZE = 5
export const CELL_COUNT = GRID_SIZE * GRID_SIZE

function shape(rows) {
  return rows.flatMap((row) => [...row].map((cell) => Number(cell)))
}

export const SHAPES = {
  t: {
    label: '标准 T',
    pixels: shape(['11111', '00100', '00100', '00100', '00100']),
  },
  roughT: {
    label: '歪一点的 T',
    pixels: shape(['11110', '00100', '00100', '00110', '00100']),
  },
  l: {
    label: '字母 L',
    pixels: shape(['01000', '01000', '01000', '01000', '01111']),
  },
  x: {
    label: '字母 X',
    pixels: shape(['10001', '01010', '00100', '01010', '10001']),
  },
  blank: {
    label: '清空',
    pixels: Array(CELL_COUNT).fill(0),
  },
}

export function createInitialWeights() {
  return SHAPES.t.pixels.map((pixel) => (pixel ? 0.24 : -0.08))
}

export function evaluate(pixels, weights, bias) {
  const contributions = pixels.map((pixel, index) => pixel * weights[index])
  const net = contributions.reduce((sum, value) => sum + value, bias)
  const output = net >= 0 ? 1 : 0
  const confidence = 1 / (1 + Math.exp(-net * 0.72))

  return { contributions, net, output, confidence }
}

export function learn(pixels, weights, bias, target, learningRate = 0.28) {
  const before = evaluate(pixels, weights, bias)
  const error = target - before.output

  if (error === 0) {
    return { weights: [...weights], bias, error, changed: false }
  }

  return {
    weights: weights.map((weight, index) => clampWeight(
      weight + learningRate * error * pixels[index],
    )),
    bias: clampBias(bias + learningRate * error),
    error,
    changed: true,
  }
}

export function clampWeight(value) {
  return Math.max(-1, Math.min(1, Math.round(value * 100) / 100))
}

export function clampBias(value) {
  return Math.max(-2, Math.min(2, Math.round(value * 100) / 100))
}

export function createInitialState() {
  return {
    pixels: [...SHAPES.t.pixels],
    weights: createInitialWeights(),
    bias: -1.55,
  }
}
