import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SHAPES,
  createInitialState,
  evaluate,
  learn,
} from './perceptron.js'

test('factory model recognizes the standard and rough T samples', () => {
  const state = createInitialState()

  assert.equal(evaluate(SHAPES.t.pixels, state.weights, state.bias).output, 1)
  assert.equal(evaluate(SHAPES.roughT.pixels, state.weights, state.bias).output, 1)
})

test('factory model rejects L, X, and a blank input', () => {
  const state = createInitialState()

  assert.equal(evaluate(SHAPES.l.pixels, state.weights, state.bias).output, 0)
  assert.equal(evaluate(SHAPES.x.pixels, state.weights, state.bias).output, 0)
  assert.equal(evaluate(SHAPES.blank.pixels, state.weights, state.bias).output, 0)
})

test('a mislabeled sample updates active weights and bias', () => {
  const state = createInitialState()
  const learned = learn(SHAPES.l.pixels, state.weights, state.bias, 1)

  assert.equal(learned.changed, true)
  assert.ok(learned.bias > state.bias)
  assert.ok(learned.weights[1] > state.weights[1])
  assert.equal(evaluate(SHAPES.l.pixels, learned.weights, learned.bias).output, 1)
})

test('a correctly classified sample leaves the model unchanged', () => {
  const state = createInitialState()
  const learned = learn(SHAPES.t.pixels, state.weights, state.bias, 1)

  assert.equal(learned.changed, false)
  assert.deepEqual(learned.weights, state.weights)
  assert.equal(learned.bias, state.bias)
})
