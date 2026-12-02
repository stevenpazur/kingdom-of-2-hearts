import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const rng = (seed: number) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const PALETTE = ['#ffe0ec', '#ffc9dd', '#fdb2cf', '#f79bbd', '#ffeef5', '#fbb9d3'].map(c => new THREE.Color(c))

/** one sakura petal: a rounded teardrop with the little notch at the tip */
export function petalGeometry() {
  const s = new THREE.Shape()
  s.moveTo(0, -0.5)
  s.bezierCurveTo(0.42, -0.2, 0.36, 0.34, 0.1, 0.5)
  s.lineTo(0, 0.38)
  s.lineTo(-0.1, 0.5)
  s.bezierCurveTo(-0.36, 0.34, -0.42, -0.2, 0, -0.5)
  return new THREE.ShapeGeometry(s, 6)
}

function limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number) {
  const dir = new THREE.Vector3().subVectors(b, a)
  const geo = new THREE.CylinderGeometry(r1, r0, dir.length(), 7, 1)
  geo.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()),
    new THREE.Vector3(1, 1, 1),
  ))
  return geo
}

export function SakuraTree({ position, scale = 1, seed = 1 }: { position: [number, number, number]; scale?: number; seed?: number }) {
  const group = useRef<THREE.Group>(null)
  const blossoms = useRef<THREE.InstancedMesh>(null)
  const { trunk, matrices, colors } = useMemo(() => {
    const r = rng(seed * 977)
    const lean = (r() - 0.5) * 0.7
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.18 * lean, 1.0, 0.05), new THREE.Vector3(-0.2 * lean, 1.9, 0.1), new THREE.Vector3(0.3 * lean, 2.7, 0),
    ])
    const pts = curve.getPoints(7)
    const parts: THREE.BufferGeometry[] = []
    for (let i = 0; i < pts.length - 1; i++) {
      const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1)
      parts.push(limb(pts[i], pts[i + 1], 0.27 * (1 - t0) + 0.1, 0.27 * (1 - t1) + 0.1))
    }
    const centers: THREE.Vector3[] = [new THREE.Vector3(0.3 * lean, 3.55, 0)]
    const branches = 6
    for (let b = 0; b < branches; b++) {
      const origin = curve.getPoint(0.42 + (b / branches) * 0.55)
      const th = (b / branches) * Math.PI * 2 + r() * 0.7
      const len = 1.5 + r() * 1.1, up = 0.55 + r() * 0.8
      const mid = origin.clone().add(new THREE.Vector3(Math.cos(th) * len * 0.5, up * 0.55, Math.sin(th) * len * 0.5))
      const end = origin.clone().add(new THREE.Vector3(Math.cos(th) * len, up, Math.sin(th) * len))
      parts.push(limb(origin, mid, 0.09, 0.065), limb(mid, end, 0.065, 0.04))
      centers.push(end.clone().add(new THREE.Vector3(0, 0.25, 0)), mid.clone().add(new THREE.Vector3(0, 0.55, 0)))
    }
    const mats: THREE.Matrix4[] = []
    const cols: THREE.Color[] = []
    centers.forEach((c, ci) => {
      const R = ci === 0 ? 1.5 : 1.05
      const n = ci === 0 ? 62 : 28
      for (let i = 0; i < n; i++) {
        const u = r() * Math.PI * 2, v = Math.acos(2 * r() - 1), d = Math.cbrt(r()) * R
        const p = new THREE.Vector3(Math.sin(v) * Math.cos(u) * d * 1.15, Math.cos(v) * d * 0.8, Math.sin(v) * Math.sin(u) * d * 1.15).add(c)
        const sc = 0.15 + r() * 0.17
        mats.push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), new THREE.Vector3(sc, sc * 0.82, sc)))
        cols.push(PALETTE[Math.floor(r() * PALETTE.length)])
      }
    })
    return { trunk: mergeGeometries(parts)!, matrices: mats, colors: cols }
  }, [seed])

  useLayoutEffect(() => {
    const m = blossoms.current
    if (!m) return
    matrices.forEach((mat, i) => { m.setMatrixAt(i, mat); m.setColorAt(i, colors[i]) })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [matrices, colors])

  useFrame(({ clock }) => {
    if (group.current && !reduced()) group.current.rotation.z = Math.sin(clock.elapsedTime * 0.45 + seed) * 0.011
  })

  return (
    <group position={position} scale={scale}>
      <group ref={group}>
        <mesh geometry={trunk}><meshStandardMaterial color="#4a3047" roughness={0.95} /></mesh>
        <instancedMesh ref={blossoms} args={[undefined, undefined, matrices.length]} frustumCulled={false}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#ffffff" roughness={0.95} emissive="#9b3a6e" emissiveIntensity={0.28} />
        </instancedMesh>
      </group>
    </group>
  )
}

/** drifting petals everywhere in the garden */
export function Petals({ count = 300 }: { count?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => petalGeometry(), [])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const data = useMemo(() => {
    const r = rng(7)
    return Array.from({ length: count }, () => ({
      x: (r() - 0.5) * 34, y: r() * 10, z: -18 + r() * 32, sp: 0.2 + r() * 0.42, ph: r() * 6.28, fr: 0.35 + r() * 0.8,
      rx: r() * 6.28, ry: r() * 6.28, s: 0.075 + r() * 0.075, w: 0.1 + r() * 0.16,
    }))
  }, [count])
  useLayoutEffect(() => {
    const r = rng(21)
    data.forEach((_, i) => mesh.current?.setColorAt(i, PALETTE[Math.floor(r() * PALETTE.length)]))
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true
  }, [data])
  useFrame(({ clock }, dt) => {
    const m = mesh.current
    if (!m) return
    const k = reduced() ? 0.25 : 1
    const t = clock.elapsedTime
    data.forEach((p, i) => {
      p.y -= p.sp * dt * k
      p.x += p.w * dt * k
      if (p.y < 0.06) { p.y = 8.5 + Math.random() * 2; p.x = (Math.random() - 0.5) * 34 }
      if (p.x > 17) p.x = -17
      dummy.position.set(p.x + Math.sin(t * p.fr + p.ph) * 0.55, p.y, p.z)
      dummy.rotation.set(p.rx + t * p.fr * 1.2 * k, p.ry + t * 0.7 * k, t * p.fr * k)
      dummy.scale.setScalar(p.s)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[geo, undefined, count]} frustumCulled={false}>
      <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} transparent opacity={0.94} />
    </instancedMesh>
  )
}

/** petals resting on the pond surface */
export function PondPetals({ center, rx, rz, count = 70 }: { center: [number, number, number]; rx: number; rz: number; count?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => petalGeometry(), [])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const data = useMemo(() => {
    const r = rng(33)
    return Array.from({ length: count }, () => { const a = r() * 6.28, d = Math.sqrt(r()) * 0.9; return { x: Math.cos(a) * d * rx, z: Math.sin(a) * d * rz, ph: r() * 6.28, rot: r() * 6.28, s: 0.1 + r() * 0.08 } })
  }, [count, rx, rz])
  useLayoutEffect(() => {
    const r = rng(5)
    data.forEach((_, i) => mesh.current?.setColorAt(i, PALETTE[Math.floor(r() * PALETTE.length)]))
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true
  }, [data])
  useFrame(({ clock }) => {
    const m = mesh.current
    if (!m) return
    const t = clock.elapsedTime
    data.forEach((p, i) => {
      dummy.position.set(center[0] + p.x + Math.sin(t * 0.2 + p.ph) * 0.25, center[1], center[2] + p.z + Math.cos(t * 0.17 + p.ph) * 0.2)
      dummy.rotation.set(-Math.PI / 2, 0, p.rot + Math.sin(t * 0.25 + p.ph) * 0.4)
      dummy.scale.setScalar(p.s)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[geo, undefined, count]} frustumCulled={false}>
      <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} transparent opacity={0.9} />
    </instancedMesh>
  )
}
