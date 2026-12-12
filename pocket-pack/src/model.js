import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { places } from './plan'
const pi = Math.PI,
  black = 0x202228,
  rubber = 0x303236,
  slit = 0x101118,
  steel = 0x898e90,
  silver = 0xd6d8d4,
  orange = 0xff6b22,
  khaki = 0xb3bba3
const materials = new Map(),
  geos = new Map()
function material(c) {
  if (c?.isMaterial) return c
  if (!materials.has(c))
    materials.set(
      c,
      new T.MeshStandardMaterial({
        color: c,
        roughness: c === steel ? 0.38 : 0.75,
        metalness: c === steel ? 0.22 : 0,
      }),
    )
  return materials.get(c)
}
function geometry(key, make) {
  if (!geos.has(key)) geos.set(key, make())
  return geos.get(key)
}
function add(p, g, c, x, y, z) {
  const o = g ? new T.Mesh(g, material(c)) : new T.Group()
  o.position.set(x, y, z)
  if (g) o.castShadow = o.receiveShadow = true
  p.add(o)
  return o
}
function group(p, x = 0, y = 0, z = 0) {
  return add(p, null, null, x, y, z)
}
function box(p, x, y, z, w, h, d, r, c) {
  return add(
    p,
    geometry(['b', w, h, d, r].join(), () =>
      r ? new RoundedBoxGeometry(w, h, d, r > 0.13 ? 4 : 2, r) : new T.BoxGeometry(w, h, d),
    ),
    c,
    x,
    y,
    z,
  )
}
function cyl(p, x, y, z, r, h, c, vertical = false) {
  const o = add(
    p,
    geometry(['c', r, h].join(), () => new T.CylinderGeometry(r, r, h, r > 0.28 ? 64 : 24)),
    c,
    x,
    y,
    z,
  )
  if (!vertical) o.rotation.x = pi / 2
  return o
}
function tube(p, points, r, c, loop = false) {
  const path = new T.CatmullRomCurve3(
    points.map((a) => new T.Vector3(...a)),
    loop,
  )
  return add(
    p,
    geometry(
      ['t', points, r, loop].join(),
      () => new T.TubeGeometry(path, Math.max(24, points.length * 2), r, 8, loop),
    ),
    c,
    0,
    0,
    0,
  )
}
function outline(w, h, r, z) {
  const points = []
  for (let i = 0; i < 4; i++) {
    let u = ((i + 0.5) * pi) / 2
    for (let j = 0; j <= 8; j++) {
      const a = ((i + j / 8) * pi) / 2
      points.push([
        Math.sign(Math.cos(u)) * (w * 0.5 - r) + Math.cos(a) * r,
        Math.sign(Math.sin(u)) * (h * 0.5 - r) + Math.sin(a) * r,
        z,
      ])
    }
  }
  return points
}
function frame(p, w, h, r, wall, z, d, b, c) {
  const g = geometry(['f', w, h, r, wall, d, b].join(), () => {
    const points = (w, h, r) => outline(w, h, r, 0).map(([x, y]) => new T.Vector2(x, y))
    const shape = new T.Shape(points(w, h, r))
    shape.holes.push(new T.Path(points(w - wall * 2, h - wall * 2, r - wall).reverse()))
    return new T.ExtrudeGeometry(shape, {
      depth: d,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 5,
      curveSegments: 16,
    })
  })
  return add(p, g, c, 0, 0, z)
}
export function backpack(p, bag) {
  const c = bag.color,
    dark = new T.Color(c).multiplyScalar(0.49).getHex(),
    line = new T.Color(c).multiplyScalar(1.45).getHex()
  // Contoured back, grab loop, harness and two compression straps
  box(p, 0, 0, -0.68, 4.02, 5.18, 1.08, 0.49, c)
  box(p, 0, 0, -1.16, 3.6, 4.76, 0.49, 0.24, dark)
  for (let a of [-1, 1]) {
    const s = group(p)
    s.scale.x = a
    box(s, 0.9, 0, -1.38, 1.45, 4.34, 0.22, 0.11, 0x2e3933)
    tube(
      s,
      [
        [0.83, 2.1, -1.17],
        [1.34, 1.68, -1.92],
        [1.44, 0.21, -2.04],
        [1.43, -1.4, -1.61],
        [1.66, -2, -1.14],
      ],
      0.245,
      c,
    )
    tube(
      s,
      [
        [0.83, 2.15, -1.36],
        [1.34, 1.68, -2.14],
        [1.44, 0.22, -2.27],
        [1.43, -1.4, -1.82],
        [1.66, -2, -1.33],
      ],
      0.053,
      dark,
    )
    box(s, 1.46, -0.92, -2.03, 0.53, 0.32, 0.22, 0.08, black)
    box(s, 1.46, -0.92, -2.15, 0.34, 0.18, 0.06, 0.03, steel)
    box(s, 0.61, 2.3, -0.69, 0.36, 0.38, 0.53, 0.09, dark)
  }
  for (let a of [-0.07, 0, 0.07])
    tube(
      p,
      [
        [-0.67, 2.39, -0.64 + a],
        [-0.54, 2.98, -0.68 + a],
        [0, 3.055, -0.71 + a],
        [0.54, 2.98, -0.68 + a],
        [0.67, 2.39, -0.64 + a],
      ],
      0.08,
      dark,
    )
  box(p, 0, 3.045, -0.71, 1.04, 0.21, 0.34, 0.105, c)
  frame(p, 3.92, 5.14, 0.68, 0.16, -0.77, 1.69, 0.115, c)
  tube(p, outline(4.136, 5.35, 0.79, -0.5), 0.028, dark, true)
  tube(p, outline(4.135, 5.35, 0.79, 0.7), 0.038, dark, true)
  tube(p, outline(4.133, 5.35, 0.79, 0.81), 0.025, line, true)
  // Zipper piping and foam insert
  frame(p, 3.92, 5.14, 0.69, 0.1, 0.99, 0.09, 0.045, 0x25362f)
  tube(p, outline(3.91, 5.14, 0.69, 1.104), 0.021, line, true)
  frame(p, 3.7, 4.92, 0.57, 0.1, -0.24, 1.24, 0.073, khaki)
  box(p, 0, 0, -0.128, 3.64, 4.95, 0.31, 0.15, 0x404d42)
  for (let y of [0.47, -1.105]) box(p, 0, y, 0.49, 3.52, 0.165, 1.14, 0.079, khaki)
  for (let [x, y, h] of [
    [0.494, 1.41, 1.84],
    [-0.27, -0.31, 1.55],
    [-0.848, -1.71, 1.12],
    [0.007, -1.71, 1.12],
    [0.84, -1.71, 1.12],
  ])
    box(p, x, y, 0.49, 0.141, h, 1.12, 0.069, khaki)
  for (let a of [-1, 1]) {
    const s = group(p)
    s.scale.x = a
    box(s, 2.02, -1.27, -0.025, 0.39, 1.82, 1.49, 0.19, c)
    box(s, 2.14, -0.53, -0.025, 0.19, 0.16, 1.56, 0.077, dark)
    for (let y of [1.23, -1.41]) {
      box(s, 2.073, y, 0.0, 0.13, 0.266, 1.89, 0.06, dark)
      box(s, 2.15, y, 0.3, 0.173, 0.38, 0.54, 0.067, black)
      box(s, 2.242, y, 0.255, 0.038, 0.208, 0.29, 0.017, 0x49504d)
      box(s, 2.26, y, 0.415, 0.043, 0.29, 0.06, 0.02, 0x737873)
    }
    for (let j = 0; j < 3; j++) box(s, 2.074, 0.8 - j * 0.32, -0.35, 0.08, 0.16, 0.44, 0.035, dark)
  }
  for (let dx of [-0.18, 0.18]) {
    box(p, dx, 2.642, 0.66, 0.22, 0.092, 0.26, 0.045, black)
    tube(
      p,
      [
        [dx, 2.7, 0.72],
        [dx + 0.25, 2.73, 0.32],
        [dx + 0.48, 2.717, 0.04],
      ],
      0.028,
      slit,
    )
    box(p, dx + 0.44, 2.714, 0.12, 0.17, 0.085, 0.42, 0.04, orange).rotation.y = -0.58
  }
  box(p, 0, -2.54, 1.135, 0.84, 0.21, 0.06, 0.03, dark)
  for (let i = -1; i <= 1; i++)
    box(p, i * 0.12, -2.54, 1.177, 0.064, 0.118, 0.03, 0.012, 0xf6edcb).rotation.z = -0.45
}
function lens(p, long = false, accent = orange) {
  const k = group(p)
  if (long) k.scale.z = 1.45
  for (const [r, z, h, c] of [
    [0.44, -0.35, 0.18, black],
    [0.48, -0.24, 0.08, steel],
    [0.5, -0.12, 0.19, black],
    [0.52, 0.01, 0.052, accent],
    [0.52, 0.1, 0.14, slit],
    [0.54, 0.26, 0.26, rubber],
    [0.546, 0.41, 0.065, slit],
    [0.511, 0.45, 0.038, steel],
    [0.48, 0.48, 0.07, slit],
    [0.41, 0.509, 0.025, rubber],
    [0.377, 0.525, 0.026, 0x101a23],
    [0.32, 0.54, 0.023, 0x20324b],
    [0.258, 0.555, 0.021, 0x152335],
    [0.18, 0.564, 0.02, 0x0d121c],
  ])
    cyl(k, 0, 0, z, r, h, c)
  for (let i = 0; i < 52; i++) {
    let a = (2 * pi * i) / 52
    box(
      k,
      Math.sin(a) * 0.545,
      Math.cos(a) * 0.545,
      0.258,
      0.032,
      0.022,
      0.211,
      0,
      i % 2 ? 0x252729 : 0x1c1e22,
    ).rotation.z = -a
  }
  for (let i = 0; i < 18; i++) {
    let a = (2 * pi * i) / 18
    if (i % 6 < 4)
      box(
        k,
        Math.sin(a) * 0.447,
        Math.cos(a) * 0.447,
        0.519,
        0.065,
        0.023,
        0.009,
        0,
        i % 6 === 0 ? orange : 0xa2a9ad,
      ).rotation.z = -a
  }
  for (let [x, y, r, c] of [
    [-0.121, 0.132, 0.081, 0x506995],
    [-0.157, 0.18, 0.037, 0xc8e9f6],
    [0.13, -0.14, 0.053, 0x416f88],
    [0.085, -0.073, 0.023, 0x9ea8ed],
  ])
    cyl(k, x, y, 0.58, r, 0.008, c)
}
function camera(p) {
  box(p, 0, 0, -0.15, 1.9, 1.15, 0.77, 0.16, black)
  box(p, -0.81, -0.043, 0.043, 0.48, 1.21, 0.85, 0.167, rubber)
  box(p, -0.804, 0.38, 0.369, 0.38, 0.12, 0.206, 0.05, 0xd8481b)
  box(p, 0.11, 0.538, -0.14, 0.75, 0.445, 0.79, 0.142, 0x212325)
  box(p, 0.11, 0.761, -0.19, 0.4, 0.043, 0.42, 0.02, steel)
  box(p, 0.11, 0.789, -0.19, 0.3, 0.041, 0.395, 0.02, black)
  for (let x of [-0.68, 0.702]) {
    cyl(p, x, 0.603, -0.14, 0.218, 0.145, slit, true)
    cyl(p, x, 0.685, -0.14, 0.187, 0.035, rubber, true)
    cyl(p, x, 0.714, -0.14, 0.074, 0.035, steel, true)
    box(p, x, 0.739, -0.019, 0.022, 0.008, 0.054, 0, silver)
    box(p, Math.sign(x) * 0.967, 0.391, -0.077, 0.15, 0.146, 0.25, 0.054, steel)
  }
  cyl(p, -0.8, 0.57, 0.24, 0.115, 0.065, steel, true)
  cyl(p, -0.8, 0.61, 0.24, 0.092, 0.065, black, true)
  cyl(p, 0.766, 0.298, 0.251, 0.073, 0.035, orange)
  const barrel = group(p, 0.102, -0.06, 0.59)
  barrel.scale.set(1.18, 1.18, 1.06)
  lens(barrel, false, 0xcd5824)
  for (let j = 0; j < 5; j++)
    box(p, -0.078 + j * 0.081, 0.634, 0.262, 0.052, 0.07 - (j % 2) * 0.018, 0.028, 0, silver).rotation.z =
      -0.22
}
function tripod(p, x) {
  for (let a of [-1, 0, 1]) {
    const z = a === 0 ? 0.226 : -0.11,
      u = a * 0.195
    cyl(p, u, -0.16, z, 0.103, 4.52, rubber, true)
    cyl(p, u, 0.84, z, 0.111, 1.673, black, true)
    for (let y of [-1.99, -1.69, -1.39, 1.71]) {
      cyl(p, u, y, z, 0.123, 0.185, slit, true)
      cyl(p, u, y + 0.071, z, 0.127, 0.025, steel, true)
    }
    cyl(p, u, -2.4, z, 0.113, 0.23, slit, true)
  }
  for (let [r, y, h, c] of [
    [0.372, 1.924, 0.41, black],
    [0.365, 2.13, 0.097, orange],
    [0.21, 2.25, 0.228, slit],
    [0.295, 2.41, 0.25, rubber],
    [0.28, 2.549, 0.063, steel],
  ])
    cyl(p, 0, y, 0, r, h, c, true)
  cyl(p, 0, 2.365, 0.323, 0.116, 0.225, black)
  cyl(p, 0, 2.365, 0.44, 0.087, 0.05, orange)
  box(p, 0, 2.66, 0, 0.674, 0.197, 0.548, 0.056, black)
  box(p, 0, 2.758, 0, 0.527, 0.059, 0.493, 0.022, steel)
  for (let y of [1.23, -1.41]) {
    cyl(p, 0, y, 0.008, 0.412, 0.269, 0x425247, true)
    box(p, 0, y, 0.41, 0.45, 0.33, 0.154, 0.064, black)
    box(p, 0, y, 0.492, 0.27, 0.166, 0.06, 0.026, 0x666a68)
    box(p, 0.23, y, 0.455, 0.096, 0.29, 0.06, 0.03, orange)
  }
}
function pouch(p, c, scale) {
  const k = group(p)
  k.scale.setScalar(scale)
  box(k, 0, 0, 0, 1.75, 1.145, 1.13, 0.295, c)
  tube(k, outline(1.72, 1.13, 0.289, 0.19), 0.034, 0x493629, true)
  for (let x of [-0.502, 0.502]) {
    box(k, x, 0, 0, 0.15, 1.171, 1.167, 0.075, 0x34352e)
    box(k, x, 0.05, 0.593, 0.215, 0.31, 0.08, 0.039, black)
    box(k, x, 0.05, 0.634, 0.113, 0.17, 0.038, 0.019, 0x5f5540)
  }
  box(k, 0, 0, 0.58, 0.52, 0.28, 0.042, 0.02, 0x292c29)
  for (let i = -1; i <= 1; i++)
    box(k, 0.089 * i, 0, 0.607, 0.045, 0.145, 0.03, 0.01, 0xfcd98c).rotation.z = -0.53
}
export function gearModel(p, type) {
  if (type === 'camera') camera(p)
  else if (type === 'mini') {
    camera(p)
    p.scale.setScalar(0.78)
  } else if (['prime', 'lens', 'tele', 'filter'].includes(type)) {
    lens(p, type === 'lens', type === 'prime' ? silver : orange)
    if (type === 'filter') p.scale.set(0.73, 0.73, 0.22)
    if (type === 'tele') {
      p.rotation.y = pi / 2
      p.scale.set(0.96, 0.96, 1.7)
    }
  } else if (type === 'tripod') tripod(p)
  else if (type === 'roll') pouch(p, 0xf6ac34, 1)
  else if (type === 'pouch') {
    pouch(p, 0xab6642, 0.536)
    p.rotation.z = pi / 2
  } else if (type === 'battery') {
    for (let s of [-1, 1]) {
      box(p, s * 0.185, 0, 0, 0.337, 0.95, 0.79, 0.064, black)
      box(p, s * 0.185, 0.269, 0.399, 0.309, 0.093, 0.024, 0.008, orange)
      box(p, s * 0.185, -0.068, 0.398, 0.22, 0.32, 0.026, 0.012, 0x515457)
      for (let i = -1; i <= 1; i++)
        box(p, s * 0.185 + i * 0.069, 0.48, 0.209, 0.038, 0.023, 0.196, 0.009, 0xf7ca6a)
    }
  } else if (type === 'plate') {
    box(p, 0, 0, 0, 0.63, 0.88, 0.4, 0.07, rubber)
    for (let x of [-0.19, 0.19]) box(p, x, 0, 0.199, 0.113, 0.807, 0.067, 0.024, slit)
    cyl(p, 0, 0.033, 0.214, 0.116, 0.078, silver)
    box(p, 0, 0.033, 0.256, 0.158, 0.035, 0.01, 0, black)
  } else if (type === 'cloth') {
    for (let i = 0; i < 3; i++)
      box(
        p,
        0,
        0,
        0.12 * i - 0.12,
        0.65,
        0.92,
        0.172,
        0.085,
        [0x8c81b8, 0xc6bee1, 0xbcb6dc][i],
      ).rotation.z = 0.065 * (1 - i)
    box(p, 0, -0.16, 0, 0.72, 0.264, 0.48, 0.066, 0x75658f)
    box(p, 0, -0.16, 0.246, 0.3, 0.076, 0.023, 0.011, 0xe1e1e7)
  } else if (type === 'drive') {
    box(p, 0, 0, 0, 0.676, 1.01, 0.24, 0.12, 0x436d90)
    box(p, 0, 0.055, 0.12, 0.43, 0.126, 0.015, 0.007, 0xd2dceb)
    box(p, 0, 0.503, 0, 0.17, 0.024, 0.078, 0.012, black)
    cyl(p, 0, -0.31, 0.123, 0.051, 0.025, 0x99daa2)
  } else if (type === 'bottle') {
    cyl(p, 0, 0, 0, 0.42, 2.97, 0x689da3, true)
    cyl(p, 0, 1.57, 0, 0.3, 0.31, black, true)
  } else if (type === 'flash') {
    box(p, 0, -0.56, 0, 0.84, 1.5, 0.72, 0.14, black)
    box(p, 0, 0.53, 0.05, 1.01, 0.81, 1.16, 0.12, rubber)
    box(p, 0, 0.53, 0.624, 0.91, 0.55, 0.113, 0.054, 0xf5f0d9)
  } else {
    const color =
      { card: 0x488a94, cloth: 0xbeacda, light: 0xffecb0, charger: silver, drive: 0x6083ae }[type] ||
      0xc79c73
    box(p, 0, 0, 0, 0.678, 0.954, 0.53, 0.105, color)
    box(p, 0, 0.087, 0.269, 0.5, 0.49, 0.055, 0.026, type === 'light' ? 0xffffff : black)
    for (let j = -1; j <= 1; j++) box(p, 0, 0.09 + 0.088 * j, 0.302, 0.24, 0.027, 0.025, 0.01, silver)
    box(p, 0, -0.357, 0.263, 0.22, 0.057, 0.047, 0.021, orange)
  }
}
export function mount(p, item, bag) {
  const { pos, type } = item
  const spare = pos - places.length
  const [x, y, z] = places[pos] || [((spare % 5) - 2) * 1.17, -3.66 - Math.floor(spare / 5) * 1.36, 0.24]
  const node = group(p, x * bag.x, y * bag.y, z * bag.d)
  node.userData.id = item.id
  const model = group(node)
  gearModel(model, type)
  if (pos >= places.length) node.scale.setScalar(type === 'tripod' ? 0.23 : 0.55)
  else {
    if ([9, 10].includes(pos)) {
      model.rotation.y = -0.44
      box(node, 0.13, 0, -0.197, 0.68, 1.09, 0.29, 0.14, bag.color)
      box(node, 0.12, -0.35, 0.104, 0.88, 0.14, 0.32, 0.054, 0x29382e)
    }
    if (pos === 12 || pos === 13) {
      node.scale.multiplyScalar(0.92)
      box(node, 0, -0.14, -0.146, 0.83, 0.872, 0.35, 0.122, bag.color)
      box(node, 0, -0.24, 0.23, 0.84, 0.16, 0.19, 0.063, 0x29382e)
    }
    if (type === 'bottle' || (type === 'flash' && pos === 11)) {
      for (const y of [-0.94, 0.63])
        box(node, pos === 8 ? -0.07 : 0.13, y, 0.06, 1.13, 0.22, 1.18, 0.1, 0x3d5447)
    }
    if (pos === 7 || pos === 4) model.position.y = 0.075
    if (type === 'flash') node.scale.setScalar(pos === 11 ? 0.88 : 0.52)
    if (type === 'roll') node.scale.setScalar(pos === 14 ? 0.87 : 0.967)
    if (type === 'camera' || type === 'mini') model.position.z = -0.014
    if (type === 'prime') node.scale.setScalar(pos === 1 ? 0.93 : 1.092)
    if (type === 'lens') node.scale.setScalar(0.96)
    if (bag.l === 10 && pos !== 8 && pos !== 11) node.scale.multiplyScalar(0.89)
  }
  return node
}
