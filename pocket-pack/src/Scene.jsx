import React, { useRef, useEffect, useState, useLayoutEffect } from 'react'
import * as T from 'three'
import { backpack, gearModel, mount } from './model'
import { places } from './plan'

let renderer
const previews = new Map()
function engine() {
  if (!renderer) {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
  }
  return renderer
}
function studio() {
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 70)
  camera.position.z = 25
  const key = new T.DirectionalLight(0xfff6e7, 2.46)
  key.position.set(-5, 9, 6)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, far: 30 })
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.normalBias = 0.018
  key.shadow.bias = -0.0003
  key.shadow.radius = 3
  const rim = new T.DirectionalLight(0xf1f8ff, 2.1)
  rim.position.set(5, 4, -5)
  const fill = new T.DirectionalLight(0xecf6ff, 0.51)
  fill.position.set(4, -0.1, 4)
  scene.add(key, rim, fill, new T.HemisphereLight(0xfffefe, 0xc3c5bc, 1.13))
  const world = new T.Group()
  scene.add(world)
  return { scene, camera, world, dispose: () => key.shadow.dispose() }
}
function preview(type, bag) {
  const key = type + bag?.l
  if (previews.has(key)) return previews.get(key)
  const { world, scene, camera, dispose } = studio()
  const m = new T.Group()
  world.add(m)
  if (bag) backpack(m, bag)
  else gearModel(m, type)
  world.rotation.set(0.35, bag ? -0.52 : -0.54, type === 'tripod' ? -0.67 : -0.075)
  if (type === 'lens' || type === 'tele') world.rotation.set(-0.84, -0.62, 0.18)
  const b = new T.Box3().setFromObject(world, true),
    size = b.getSize(new T.Vector3())
  world.position.sub(b.getCenter(new T.Vector3()))
  camera.zoom = 7.2 / Math.max(size.x, size.y)
  camera.updateProjectionMatrix()
  const r = engine()
  r.setSize(156, 156, false)
  r.render(scene, camera)
  const url = r.domElement.toDataURL()
  previews.set(key, url)
  dispose()
  return url
}
// Each preview needs a WebGL render and a canvas readback. Spread uncached
// items across frames so they don't hold up the first draw of the backpack.
const pending = new Set()
function nextPreview() {
  const job = pending.values().next().value
  if (!job) return
  pending.delete(job)
  job()
  if (pending.size) requestAnimationFrame(nextPreview)
}
export function Thumb({ item, bag }) {
  const type = item?.type || 'bag'
  const key = type + bag?.l
  const [, refresh] = useState(0)
  useEffect(() => {
    if (previews.has(key)) return
    function render() {
      try {
        preview(type, bag)
        refresh((v) => v + 1)
      } catch {
        // Keep the icon in browsers without WebGL.
      }
    }
    if (!pending.size) requestAnimationFrame(nextPreview)
    pending.add(render)
    return () => {
      pending.delete(render)
    }
  }, [type, key, bag])
  const src = previews.get(key)
  return src ? (
    <img className="thumb" src={src} alt="" />
  ) : (
    <span className="thumb placeholder">
      <i className="mi" aria-hidden="true">
        {bag ? 'backpack' : 'photo_camera'}
      </i>
    </span>
  )
}
const yaw = -0.46,
  pitch = 0.32
export function Scene({ items, bag, mode, expanded, select, focus, reset, cn }) {
  const ref = useRef(),
    callback = useRef(),
    runner = useRef(),
    [fallback, setFallback] = useState(false)
  callback.current = select
  useLayoutEffect(() => {
    let r
    try {
      r = engine()
    } catch {
      setFallback(true)
      return
    }
    const cv = ref.current,
      ctx = cv.getContext('2d')
    const { scene, camera, world, dispose } = studio()
    const body = new T.Group(),
      objects = new T.Group()
    world.add(body, objects)
    let x = yaw,
      y = pitch,
      tx = x,
      ty = y,
      down = null,
      frame = 0,
      ani = null,
      zoom = 1,
      span = 7.81,
      aspect = 1,
      flat = false,
      current,
      active,
      lastFocus
    function draw() {
      const w = cv.clientWidth,
        h = cv.clientHeight
      if (!w || !h) return
      const dpr = Math.min(3, Math.max(2, devicePixelRatio))
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr)
        cv.height = Math.round(h * dpr)
      }
      aspect = w / h
      const v = Math.max(span, (span - (aspect < 0.8 ? 1.35 : 0.4)) / aspect) / zoom / 2
      Object.assign(camera, { top: v, bottom: -v, left: -v * aspect, right: v * aspect })
      camera.updateProjectionMatrix()
      world.rotation.set(y, x, flat ? 0 : -0.038, 'XYZ')
      r.setSize(cv.width, cv.height, false)
      r.render(scene, camera)
      ctx.clearRect(0, 0, cv.width, cv.height)
      ctx.drawImage(r.domElement, 0, 0)
    }
    function tick() {
      frame = 0
      x += (tx - x) * 0.22
      y += (ty - y) * 0.22
      if (ani) {
        const t = Math.min(1, (performance.now() - ani.start) / 670)
        ani.o.position.z = ani.z + (1 - t) ** 3 * 2.5
        ani.o.scale.setScalar(ani.s * (1 + Math.sin(t * Math.PI) * 0.22))
        if (t === 1) ani = null
      }
      draw()
      if (ani || Math.abs(x - tx) + Math.abs(y - ty) > 0.001) request()
    }
    function request() {
      if (!frame) frame = requestAnimationFrame(tick)
    }
    const observer = new ResizeObserver(request)
    observer.observe(cv)
    const ray = new T.Raycaster()
    function pick(e) {
      const b = cv.getBoundingClientRect()
      ray.setFromCamera(
        { x: ((e.clientX - b.left) * 2) / b.width - 1, y: 1 - ((e.clientY - b.top) * 2) / b.height },
        camera,
      )
      let o = ray.intersectObjects(world.children, true)[0]?.object
      while (o && !o.userData.id) o = o.parent
      if (o) callback.current(o.userData.id)
    }
    cv.onpointerdown = (e) => {
      cv.setPointerCapture(e.pointerId)
      down = { x: e.clientX, y: e.clientY, a: x, b: y }
    }
    cv.onpointermove = (e) => {
      if (!down) return
      tx = down.a + (e.clientX - down.x) * 0.015
      ty = T.MathUtils.clamp(down.b + (e.clientY - down.y) * 0.012, -1.32, 1.32)
      request()
    }
    cv.onpointerup = (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) pick(e)
      down = null
    }
    cv.onpointercancel = () => (down = null)
    cv.onkeydown = (e) => {
      if (e.key === 'ArrowRight') tx += 0.25
      if (e.key === 'ArrowLeft') tx -= 0.25
      if (e.key === 'ArrowUp') ty -= 0.2
      if (e.key === 'ArrowDown') ty += 0.2
      if (e.key === 'Home') {
        tx = flat ? 0 : yaw
        ty = flat ? 0 : pitch
        zoom = 1
      }
      if (e.key.startsWith('Arrow')) e.preventDefault()
      request()
    }
    runner.current = {
      update(data, bag, mode, reset, focus) {
        if (current !== bag) {
          current = bag
          body.clear()
          backpack(body, bag)
          body.scale.set(bag.x, bag.y, bag.d)
        }
        const next = mode + ':' + reset
        if (active !== next) {
          flat = mode === 'front'
          tx = flat ? 0 : yaw
          ty = flat ? 0 : pitch
          zoom = 1
          active = next
        }
        objects.clear()
        ani = null
        const extra = Math.ceil(
          Math.max(0, data.length - data.filter((i) => i.pos < places.length).length) / 5,
        )
        span =
          (flat ? 7.3 : 7.78) * Math.max(0.97, bag.y) +
          extra * 1.42 +
          (data.some((i) => i.pos === 14)
            ? 1.28
            : data.some((i) => i.pos === 12 || i.pos === 13)
              ? 0.65
              : 0)
        world.position.y = extra * 0.69 - 0.015 - (data.some((i) => i.pos === 14) ? 0.28 : 0)
        for (const i of data) {
          const o = mount(objects, i, bag)
          if (i.id === focus && lastFocus !== focus + reset) {
            lastFocus = focus + reset
            tx = [9, 10, 11].includes(i.pos) ? 0.62 : i.pos >= places.length ? -0.12 : yaw
            ty = i.pos >= places.length ? 0.18 : pitch
            ani = { o, s: o.scale.x, start: performance.now(), z: o.position.z }
            if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
              x = tx
              y = ty
              ani = null
            }
          }
        }
        cv.dataset.items = data.map((i) => i.id).join(',')
        request()
      },
      zoom(delta) {
        zoom = T.MathUtils.clamp(zoom + delta, 0.72, 1.8)
        request()
      },
    }
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      dispose()
    }
  }, [])
  useEffect(() => {
    runner.current?.update(items, bag, mode, reset, focus)
  }, [items.map((i) => i.id + '-' + i.pos).join(), bag, mode, reset, focus, expanded])
  if (fallback)
    return (
      <div className="fallback">
        {cn ? '当前浏览器未启用 WebGL 2，显示隔间列表' : 'WebGL 2 unavailable · Compartment list'}
        {items.map((i) => (
          <button key={i.id} onClick={() => select(i.id)}>
            {places[i.pos]?.[cn ? 4 : 3] || '!'} · {cn ? i.zh : i.en}
          </button>
        ))}
      </div>
    )
  return (
    <>
      <canvas
        aria-label={cn ? '三维背包，可拖动旋转' : '3D backpack, drag to rotate'}
        tabIndex="0"
        ref={ref}
      />
      {expanded && (
        <div className="zoom">
          {[1, -1].map((k) => (
            <button
              key={k}
              aria-label={k > 0 ? 'Zoom in' : 'Zoom out'}
              onClick={() => runner.current.zoom(0.2 * k)}
            >
              <i className="mi">{k > 0 ? 'add' : 'remove'}</i>
            </button>
          ))}
        </div>
      )}
    </>
  )
}
