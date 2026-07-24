import * as THREE from 'three'

const COLORS = {
  brass: 0xb7833c,
  brassDark: 0x51361f,
  enamel: 0x151a1c,
  enamelLight: 0x252b2d,
  green: 0x7bea9a,
  amber: 0xffb84f,
  red: 0xef645d,
  ivory: 0xe6e2cf,
}

const tempColor = new THREE.Color()

function roundedLabel(text, width = 2.5, height = 0.52, options = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 112
  const context = canvas.getContext('2d')
  context.clearRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = options.background ?? 'rgba(0, 0, 0, 0)'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = options.color ?? '#d8d4bd'
  context.font = `${options.weight ?? 600} ${options.size ?? 40}px "Microsoft YaHei", sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(text, canvas.width / 2, canvas.height / 2)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(width, height, 1)
  return sprite
}

function createMeterFaceTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 480
  const context = canvas.getContext('2d')
  context.fillStyle = '#9ab5b3'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.strokeStyle = '#667c7b'
  context.lineWidth = 10
  context.strokeRect(5, 5, canvas.width - 10, canvas.height - 10)
  context.fillStyle = '#27302f'
  context.textAlign = 'center'
  context.font = '600 27px "Microsoft YaHei", sans-serif'
  context.fillText('T 字响应', 256, 48)
  context.font = '700 31px "Microsoft YaHei", sans-serif'
  context.textAlign = 'left'
  context.fillText('非 T', 54, 108)
  context.textAlign = 'right'
  context.fillText('T', 458, 108)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function box(width, height, depth, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function makeWire(points, color, radius = 0.035) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z = 0.42]) => new THREE.Vector3(x, y, z)))
  const material = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.25,
    metalness: 0.15,
    roughness: 0.45,
  })
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, radius, 8, false), material)
  mesh.castShadow = true
  return { curve, mesh, material }
}

export function createCircuitScene(container, handlers) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x080b0d)
  scene.fog = new THREE.Fog(0x080b0d, 17, 30)

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60)
  camera.position.set(0, 0.3, 18.2)

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.domElement.setAttribute('aria-label', '可交互的三维感知机电路')
  container.append(renderer.domElement)

  const tooltip = document.createElement('div')
  tooltip.className = 'knob-tooltip'
  tooltip.setAttribute('role', 'tooltip')
  container.append(tooltip)

  const ambient = new THREE.HemisphereLight(0xb9d7df, 0x24170e, 1.25)
  scene.add(ambient)

  const keyLight = new THREE.DirectionalLight(0xffe2b8, 4.2)
  keyLight.position.set(-6, 8, 12)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(2048, 2048)
  keyLight.shadow.camera.left = -12
  keyLight.shadow.camera.right = 12
  keyLight.shadow.camera.top = 8
  keyLight.shadow.camera.bottom = -8
  scene.add(keyLight)

  const rimLight = new THREE.PointLight(0x58bfe8, 35, 24, 2)
  rimLight.position.set(8, 1, 8)
  scene.add(rimLight)

  const board = new THREE.Group()
  board.rotation.x = -0.055
  scene.add(board)

  const enamelMaterial = new THREE.MeshPhysicalMaterial({
    color: COLORS.enamel,
    metalness: 0.7,
    roughness: 0.32,
    clearcoat: 0.55,
    clearcoatRoughness: 0.26,
  })
  const boardBase = box(17.8, 8.6, 0.52, enamelMaterial)
  boardBase.position.z = 0
  board.add(boardBase)

  const brassMaterial = new THREE.MeshStandardMaterial({ color: COLORS.brass, metalness: 0.9, roughness: 0.25 })
  ;[
    [0, 4.24, 17.4, 0.08],
    [0, -4.24, 17.4, 0.08],
    [-8.82, 0, 0.08, 8.25],
    [8.82, 0, 0.08, 8.25],
  ].forEach(([x, y, width, height]) => {
    const rail = box(width, height, 0.12, brassMaterial)
    rail.position.set(x, y, 0.34)
    board.add(rail)
  })

  const screwMaterial = new THREE.MeshStandardMaterial({ color: 0x85837b, metalness: 1, roughness: 0.2 })
  ;[[-8.35, 3.75], [8.35, 3.75], [-8.35, -3.75], [8.35, -3.75]].forEach(([x, y]) => {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 24), screwMaterial)
    screw.rotation.x = Math.PI / 2
    screw.position.set(x, y, 0.38)
    screw.castShadow = true
    board.add(screw)
    const slot = box(0.18, 0.025, 0.025, new THREE.MeshBasicMaterial({ color: 0x242526 }))
    slot.position.set(x, y, 0.45)
    slot.rotation.z = 0.5
    board.add(slot)
  })

  const title = roundedLabel('ROSENBLATT · T 字识别单元', 5.6, 0.48, { color: '#d4a85d', size: 34 })
  title.position.set(0, 3.75, 0.55)
  board.add(title)

  const sectionLabels = [
    ['像素输入', -6.2],
    ['权重矩阵', -1.5],
    ['加权求和', 2.3],
    ['判别输出', 6.05],
  ]
  sectionLabels.forEach(([text, x]) => {
    const label = roundedLabel(text, 2.2, 0.42, { color: '#9da5a0', size: 32 })
    label.position.set(x, 3.15, 0.55)
    board.add(label)
  })

  const panelMaterial = new THREE.MeshStandardMaterial({ color: COLORS.enamelLight, metalness: 0.55, roughness: 0.42 })
  const inputPlate = box(3.8, 4.5, 0.16, panelMaterial)
  inputPlate.position.set(-6.2, 0.45, 0.38)
  board.add(inputPlate)
  const weightPlate = box(3.8, 4.5, 0.16, panelMaterial)
  weightPlate.position.set(-1.5, 0.45, 0.38)
  board.add(weightPlate)

  const targets = []
  const pixelLights = []
  const weightKnobs = []
  const rowSignalWires = []
  const sumWires = []
  const particles = []
  const cellGeometry = new THREE.BoxGeometry(0.52, 0.52, 0.18)
  const cellFrameMaterial = new THREE.MeshStandardMaterial({ color: 0x090c0d, metalness: 0.75, roughness: 0.28 })

  function gridPosition(index, centerX) {
    const column = index % 5
    const row = Math.floor(index / 5)
    return [centerX - 1.44 + column * 0.72, 1.88 - row * 0.72]
  }

  for (let index = 0; index < 25; index += 1) {
    const [x, y] = gridPosition(index, -6.2)
    const frame = new THREE.Mesh(cellGeometry, cellFrameMaterial)
    frame.position.set(x, y, 0.58)
    frame.castShadow = true
    frame.userData = { type: 'pixel', index, label: `像素 ${Math.floor(index / 5) + 1}-${(index % 5) + 1}` }
    board.add(frame)
    targets.push(frame)

    const lightMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x243128,
      emissive: COLORS.green,
      emissiveIntensity: 0,
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    })
    const light = box(0.39, 0.39, 0.08, lightMaterial)
    light.position.set(x, y, 0.71)
    board.add(light)
    pixelLights.push(light)
  }

  const knobBaseMaterial = new THREE.MeshStandardMaterial({ color: COLORS.brassDark, metalness: 0.85, roughness: 0.3 })
  const knobCapMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x3a4242,
    metalness: 0.76,
    roughness: 0.24,
    clearcoat: 0.7,
  })

  function createKnob(x, y, index = null, isBias = false) {
    const group = new THREE.Group()
    group.position.set(x, y, 0.58)
    board.add(group)

    const radius = isBias ? 0.47 : 0.235
    const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.22, radius * 1.22, 0.12, 24), knobBaseMaterial)
    base.rotation.x = Math.PI / 2
    group.add(base)

    const rotor = new THREE.Group()
    group.add(rotor)
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.02, isBias ? 0.34 : 0.24, 24), knobCapMaterial)
    cap.rotation.x = Math.PI / 2
    cap.position.z = isBias ? 0.14 : 0.1
    cap.castShadow = true
    rotor.add(cap)

    const markerMaterial = new THREE.MeshStandardMaterial({
      color: COLORS.ivory,
      emissive: COLORS.ivory,
      emissiveIntensity: 0.35,
    })
    const marker = box(radius * 0.16, radius * 0.72, 0.05, markerMaterial)
    marker.position.set(0, radius * 0.48, isBias ? 0.34 : 0.25)
    rotor.add(marker)

    const ringMaterial = new THREE.MeshStandardMaterial({ color: COLORS.amber, emissive: COLORS.amber, emissiveIntensity: 0.15 })
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.28, isBias ? 0.035 : 0.022, 8, 30), ringMaterial)
    ring.position.z = 0.04
    group.add(ring)

    cap.userData = {
      type: isBias ? 'bias' : 'weight',
      index,
      label: isBias ? '阈值偏置 b' : `权重 w${index + 1}`,
    }
    targets.push(cap)
    return { group, rotor, ring, value: 0, targetAngle: 0 }
  }

  for (let index = 0; index < 25; index += 1) {
    const [x, y] = gridPosition(index, -1.5)
    weightKnobs.push(createKnob(x, y, index))
  }

  const biasKnob = createKnob(2.3, -2.35, null, true)
  const biasLabel = roundedLabel('偏置  b', 1.4, 0.38, { color: '#d0c8aa', size: 32 })
  biasLabel.position.set(2.3, -3.05, 0.58)
  board.add(biasLabel)

  const biasWire = makeWire([[2.3, -1.86], [2.3, -1.15], [2.3, -0.25]], 0x8f6033, 0.05)
  board.add(biasWire.mesh)

  for (let row = 0; row < 5; row += 1) {
    const y = 1.88 - row * 0.72
    const incoming = makeWire([[-4.5, y], [-4.05, y], [-3.75, y]], row % 2 ? 0x3e7e61 : 0x437687)
    board.add(incoming.mesh)
    rowSignalWires.push(incoming)

    const outgoing = makeWire([[0.4, y], [1.05, y], [1.48, 0.55 + (2 - row) * 0.12]], row % 2 ? 0x7d6140 : 0x76584c)
    board.add(outgoing.mesh)
    sumWires.push(outgoing)

    const particleMaterial = new THREE.MeshStandardMaterial({ color: COLORS.green, emissive: COLORS.green, emissiveIntensity: 3 })
    const particle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), particleMaterial)
    particle.userData = { curve: outgoing.curve, offset: row / 5 }
    board.add(particle)
    particles.push(particle)
  }

  const coil = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.72, 0.12, 92, 12, 2, 3),
    new THREE.MeshStandardMaterial({ color: COLORS.brass, metalness: 0.8, roughness: 0.24, emissive: 0x4c2d0f }),
  )
  coil.scale.set(1, 1, 0.22)
  coil.position.set(2.3, 0.55, 0.76)
  coil.castShadow = true
  board.add(coil)
  const sigma = roundedLabel('Σ', 0.8, 0.8, { color: '#fff1c4', size: 64 })
  sigma.position.set(2.3, 0.55, 1.05)
  board.add(sigma)

  const outputWire = makeWire([[3.05, 0.55], [3.55, 0.55], [3.85, 0.2]], 0x8a673b, 0.055)
  board.add(outputWire.mesh)

  const meterBody = box(3.9, 4.25, 0.38, new THREE.MeshStandardMaterial({ color: 0x252a29, metalness: 0.72, roughness: 0.3 }))
  meterBody.position.set(6.05, 0.4, 0.52)
  board.add(meterBody)
  const meterFace = box(3.42, 3.22, 0.08, new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createMeterFaceTexture(),
    roughness: 0.72,
  }))
  meterFace.position.set(6.05, 0.72, 0.77)
  board.add(meterFace)

  const pivot = new THREE.Vector3(6.05, -0.15, 0.9)
  for (let index = 0; index <= 10; index += 1) {
    const angle = THREE.MathUtils.degToRad(70 - index * 14)
    const major = index === 0 || index === 5 || index === 10
    const tick = box(major ? 0.055 : 0.035, major ? 0.34 : 0.22, 0.025, new THREE.MeshBasicMaterial({ color: 0x252a27 }))
    tick.position.set(pivot.x + Math.sin(angle) * 1.2, pivot.y + Math.cos(angle) * 1.2, 0.86)
    tick.rotation.z = -angle
    board.add(tick)
  }

  const needlePivot = new THREE.Group()
  needlePivot.position.copy(pivot)
  board.add(needlePivot)
  const needle = box(0.055, 1.38, 0.04, new THREE.MeshBasicMaterial({ color: 0xb83d34 }))
  needle.position.y = 0.67
  needlePivot.add(needle)
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.11, 24), brassMaterial)
  hub.rotation.x = Math.PI / 2
  hub.position.copy(pivot)
  board.add(hub)

  const glass = box(3.5, 3.3, 0.08, new THREE.MeshPhysicalMaterial({
    color: 0xcce4e8,
    transparent: true,
    opacity: 0.16,
    roughness: 0.08,
    transmission: 0.45,
    metalness: 0,
  }))
  glass.position.set(6.05, 0.72, 1.02)
  board.add(glass)

  const lampMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x4a1816,
    emissive: COLORS.red,
    emissiveIntensity: 0.05,
    clearcoat: 1,
    roughness: 0.18,
  })
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 16), lampMaterial)
  lamp.scale.z = 0.55
  lamp.position.set(6.05, -1.65, 0.92)
  lamp.castShadow = true
  board.add(lamp)
  const lampLabel = roundedLabel('THRESHOLD', 1.6, 0.3, { color: '#aaa58f', size: 27 })
  lampLabel.position.set(6.05, -2.18, 0.72)
  board.add(lampLabel)

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 28),
    new THREE.MeshStandardMaterial({ color: 0x07090a, roughness: 0.88, metalness: 0.08 }),
  )
  floor.position.z = -1.25
  floor.receiveShadow = true
  scene.add(floor)

  let state = null
  let desiredNeedle = -THREE.MathUtils.degToRad(70)
  let elapsed = 0
  const clock = new THREE.Clock()

  function updateKnob(knob, value, range = 1) {
    knob.value = value
    knob.targetAngle = THREE.MathUtils.lerp(-Math.PI * 0.72, Math.PI * 0.72, (value + range) / (range * 2))
    const normalized = (value + range) / (range * 2)
    tempColor.setHSL(0.01 + normalized * 0.31, 0.7, 0.54)
    knob.ring.material.color.copy(tempColor)
    knob.ring.material.emissive.copy(tempColor)
  }

  function setState(nextState) {
    state = nextState
    nextState.pixels.forEach((value, index) => {
      const material = pixelLights[index].material
      material.color.setHex(value ? 0x8bf2a5 : 0x243128)
      material.emissiveIntensity = value ? 2.4 : 0.03
    })
    nextState.weights.forEach((value, index) => updateKnob(weightKnobs[index], value))
    updateKnob(biasKnob, nextState.bias, 2)
    const gaugeValue = THREE.MathUtils.clamp(nextState.result.confidence, 0, 1)
    desiredNeedle = THREE.MathUtils.lerp(THREE.MathUtils.degToRad(70), THREE.MathUtils.degToRad(-70), gaugeValue)
    lampMaterial.emissive.setHex(nextState.result.output ? COLORS.green : COLORS.red)
    lampMaterial.color.setHex(nextState.result.output ? 0x45965b : 0x4a1816)
    lampMaterial.emissiveIntensity = nextState.result.output ? 3.4 : 0.28
    outputWire.material.color.setHex(nextState.result.output ? COLORS.green : COLORS.amber)
    outputWire.material.emissive.setHex(nextState.result.output ? COLORS.green : COLORS.amber)
    outputWire.material.emissiveIntensity = nextState.result.output ? 1.8 : 0.25
  }

  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  let hovered = null
  let active = null
  let dragStart = null

  function intersections(event) {
    const rect = renderer.domElement.getBoundingClientRect()
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(pointer, camera)
    return raycaster.intersectObjects(targets, false)
  }

  function showTooltip(event, target) {
    if (!target) {
      tooltip.classList.remove('is-visible')
      return
    }
    const data = target.userData
    let value = ''
    if (data.type === 'weight') value = ` · ${state?.weights[data.index].toFixed(2)}`
    if (data.type === 'bias') value = ` · ${state?.bias.toFixed(2)}`
    if (data.type === 'pixel') value = state?.pixels[data.index] ? ' · 亮' : ' · 灭'
    tooltip.textContent = `${data.label}${value}`
    tooltip.style.left = `${event.offsetX}px`
    tooltip.style.top = `${event.offsetY}px`
    tooltip.classList.add('is-visible')
  }

  renderer.domElement.addEventListener('pointerdown', (event) => {
    const hit = intersections(event)[0]?.object
    if (!hit) return
    const data = hit.userData
    if (data.type === 'pixel') {
      handlers.onPixelChange(data.index, state.pixels[data.index] ? 0 : 1)
      return
    }
    active = data
    dragStart = {
      x: event.clientX,
      y: event.clientY,
      value: data.type === 'bias' ? state.bias : state.weights[data.index],
    }
    renderer.domElement.setPointerCapture(event.pointerId)
    renderer.domElement.style.cursor = 'grabbing'
  })

  renderer.domElement.addEventListener('pointermove', (event) => {
    if (active) {
      const delta = (event.clientX - dragStart.x) - (event.clientY - dragStart.y)
      const range = active.type === 'bias' ? 2 : 1
      const value = THREE.MathUtils.clamp(dragStart.value + (delta / 90) * range, -range, range)
      if (active.type === 'bias') handlers.onBiasChange(value)
      else handlers.onWeightChange(active.index, value)
      return
    }
    const hit = intersections(event)[0]?.object ?? null
    hovered = hit
    renderer.domElement.style.cursor = hit ? (hit.userData.type === 'pixel' ? 'pointer' : 'grab') : 'default'
    showTooltip(event, hit)
  })

  function releasePointer() {
    active = null
    dragStart = null
    renderer.domElement.style.cursor = hovered ? 'grab' : 'default'
  }
  renderer.domElement.addEventListener('pointerup', releasePointer)
  renderer.domElement.addEventListener('pointercancel', releasePointer)
  renderer.domElement.addEventListener('pointerleave', () => {
    if (!active) showTooltip(null, null)
  })
  renderer.domElement.addEventListener('wheel', (event) => {
    const hit = intersections(event)[0]?.object
    if (!hit || hit.userData.type === 'pixel') return
    event.preventDefault()
    const data = hit.userData
    const current = data.type === 'bias' ? state.bias : state.weights[data.index]
    const value = current + (event.deltaY < 0 ? 0.05 : -0.05)
    if (data.type === 'bias') handlers.onBiasChange(value)
    else handlers.onWeightChange(data.index, value)
  }, { passive: false })

  function resize() {
    const width = container.clientWidth
    const height = container.clientHeight
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.position.z = camera.aspect < 1 ? 35 : camera.aspect < 1.4 ? 20.5 : 18.2
    camera.updateProjectionMatrix()
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container)
  resize()

  function animate() {
    requestAnimationFrame(animate)
    const delta = Math.min(clock.getDelta(), 0.05)
    elapsed += delta
    weightKnobs.forEach((knob) => {
      knob.rotor.rotation.z = THREE.MathUtils.lerp(knob.rotor.rotation.z, knob.targetAngle, 0.16)
    })
    biasKnob.rotor.rotation.z = THREE.MathUtils.lerp(biasKnob.rotor.rotation.z, biasKnob.targetAngle, 0.16)
    needlePivot.rotation.z = THREE.MathUtils.lerp(needlePivot.rotation.z, desiredNeedle, 0.1)
    coil.rotation.z += delta * 0.15
    particles.forEach((particle, index) => {
      const activeRow = state?.pixels.slice(index * 5, index * 5 + 5).some(Boolean)
      const progress = (elapsed * (activeRow ? 0.36 : 0.08) + particle.userData.offset) % 1
      particle.position.copy(particle.userData.curve.getPointAt(progress))
      particle.visible = activeRow
    })
    renderer.render(scene, camera)
  }
  animate()

  return { setState }
}
