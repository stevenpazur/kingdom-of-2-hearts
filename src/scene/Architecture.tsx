import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useKingdom } from '../store'
import { glowTexture, gravelTexture, groundTexture, platformTexture } from './textures'
import { PondPetals } from './Sakura'

export const POND = { cx: 0, cz: -3.2, rx: 6.3, rz: 4.5 }
export const TERRACE_Z = 2.7
const VERMILION = '#cc4455'
const LACQUER = '#2a1b2e'

/* ───────────── ground, terrace, path ───────────── */
export function Ground() {
  const grass = useMemo(() => groundTexture(), [])
  const gravel = useMemo(() => gravelTexture(), [])
  const terrace = useMemo(() => platformTexture(), [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -10]} receiveShadow>
        <circleGeometry args={[90, 48]} />
        <meshStandardMaterial map={grass} roughness={1} />
      </mesh>
      {/* gravel path leading through the gate towards the moon */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, -17]}>
        <planeGeometry args={[3, 20]} />
        <meshStandardMaterial map={gravel} roughness={1} />
      </mesh>
      {/* round stone terrace with a sakura inlay */}
      <mesh position={[0, 0.07, TERRACE_Z]} receiveShadow castShadow>
        <cylinderGeometry args={[2.55, 2.65, 0.14, 64]} />
        <meshStandardMaterial color="#6f6580" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.142, TERRACE_Z]} receiveShadow>
        <circleGeometry args={[2.55, 64]} />
        <meshStandardMaterial map={terrace} roughness={0.85} />
      </mesh>
    </group>
  )
}

/* ───────────── pond ───────────── */
const waterVert = /* glsl */ `
  varying vec3 vWorld; varying vec2 vUv;
  void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`
const waterFrag = /* glsl */ `
  uniform float uTime; uniform vec3 uDeep; uniform vec3 uSky; uniform vec3 uMoon; uniform vec3 uMoonColor;
  varying vec3 vWorld; varying vec2 vUv;
  void main() {
    vec3 V = normalize(cameraPosition - vWorld);
    float r1 = sin(vWorld.x * 2.3 + uTime * 0.8) * sin(vWorld.z * 2.0 - uTime * 0.6);
    float r2 = sin(vWorld.x * 7.1 - uTime * 1.5 + vWorld.z * 3.2) * 0.5 + sin(vWorld.z * 9.0 + uTime * 1.1) * 0.35;
    vec3 N = normalize(vec3(r1 * 0.03 + r2 * 0.02, 1.0, r1 * 0.025 - r2 * 0.02));
    float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
    vec3 col = mix(uDeep, uSky, clamp(fres * 1.15 + 0.1, 0.0, 1.0));
    vec3 R = reflect(-V, N);
    vec3 L = normalize(uMoon - vWorld);
    float glint = pow(max(dot(R, L), 0.0), 700.0) * 2.2 + pow(max(dot(R, L), 0.0), 45.0) * 0.3;
    col += uMoonColor * glint;
    float d = length(vUv - 0.5) * 2.0;
    float alpha = smoothstep(1.0, 0.9, d) * 0.96;
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`
export function Pond() {
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uDeep: { value: new THREE.Color('#223566') }, uSky: { value: new THREE.Color('#e0a2c8') },
    uMoon: { value: new THREE.Vector3(-4, 19, -78) }, uMoonColor: { value: new THREE.Color('#fff0e4') },
  }), [])
  useFrame(({ clock }) => { uniforms.uTime.value = clock.elapsedTime })
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[POND.cx, 0.012, POND.cz]} scale={[POND.rx, POND.rz, 1]}>
        <circleGeometry args={[1, 64]} />
        <shaderMaterial uniforms={uniforms} vertexShader={waterVert} fragmentShader={waterFrag} transparent />
      </mesh>
      <PondPetals center={[POND.cx, 0.03, POND.cz]} rx={POND.rx * 0.9} rz={POND.rz * 0.85} />
      <Rocks />
    </group>
  )
}

function Rocks() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const items = useMemo(() => {
    let s = 9
    const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
    const out: { p: THREE.Vector3; sc: THREE.Vector3; rot: number }[] = []
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2 + r() * 0.08
      const x = POND.cx + Math.cos(a) * (POND.rx + 0.1 + r() * 0.35), z = POND.cz + Math.sin(a) * (POND.rz + 0.1 + r() * 0.3)
      if (Math.abs(x) < 1.9 && (z > -0.6 || z < -5.9)) continue
      const sc = 0.1 + r() * 0.2
      out.push({ p: new THREE.Vector3(x, sc * 0.3, z), sc: new THREE.Vector3(sc * 1.2, sc * 0.8, sc), rot: r() * 6 })
    }
    return out
  }, [])
  useLayoutEffect(() => {
    const m = mesh.current
    if (!m) return
    const d = new THREE.Object3D()
    items.forEach((it, i) => { d.position.copy(it.p); d.scale.copy(it.sc); d.rotation.set(0, it.rot, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix) })
    m.instanceMatrix.needsUpdate = true
  }, [items])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, items.length]} castShadow receiveShadow>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#8b819b" roughness={1} />
    </instancedMesh>
  )
}

/* ───────────── torii gate ───────────── */
function kasagiGeometry() {
  const hw = 3.5
  const s = new THREE.Shape()
  s.moveTo(-hw, 0.34)
  s.quadraticCurveTo(-hw * 0.5, -0.04, 0, -0.04)
  s.quadraticCurveTo(hw * 0.5, -0.04, hw, 0.34)
  s.lineTo(hw + 0.06, 0.66)
  s.quadraticCurveTo(hw * 0.5, 0.3, 0, 0.3)
  s.quadraticCurveTo(-hw * 0.5, 0.3, -hw - 0.06, 0.66)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 24 })
  g.translate(0, 0, -0.3)
  return g
}
export function Torii({ position }: { position: [number, number, number] }) {
  const kasagi = useMemo(() => kasagiGeometry(), [])
  return (
    <group position={position} scale={1.15}>
      {[-2.1, 2.1].map(x => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 2.35, 0]} castShadow><cylinderGeometry args={[0.2, 0.25, 4.7, 16]} /><meshStandardMaterial color={VERMILION} roughness={0.5} emissive="#5a1020" emissiveIntensity={0.25} /></mesh>
          <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.3, 0.32, 0.4, 16]} /><meshStandardMaterial color={LACQUER} roughness={0.6} /></mesh>
        </group>
      ))}
      <mesh position={[0, 3.55, 0]}><boxGeometry args={[5.4, 0.22, 0.26]} /><meshStandardMaterial color={VERMILION} roughness={0.5} emissive="#5a1020" emissiveIntensity={0.25} /></mesh>
      <mesh position={[0, 4.46, 0]}><boxGeometry args={[5.5, 0.3, 0.42]} /><meshStandardMaterial color={LACQUER} roughness={0.55} /></mesh>
      <mesh geometry={kasagi} position={[0, 4.62, 0]} castShadow><meshStandardMaterial color={LACQUER} roughness={0.5} /></mesh>
      <mesh position={[0, 4.0, 0.01]}><boxGeometry args={[0.46, 0.66, 0.1]} /><meshStandardMaterial color="#e8c88e" roughness={0.4} emissive="#8a6a2a" emissiveIntensity={0.35} /></mesh>
    </group>
  )
}

/* ───────────── arched taiko bridge ───────────── */
export function Bridge() {
  const { planks, rails, posts } = useMemo(() => {
    const N = 22, z0 = 1.1, L = 8.4, H = 1.05
    const f = (t: number) => ({ z: z0 - t * L, y: 0.14 + H * Math.sin(Math.PI * t) })
    const planks = Array.from({ length: N }, (_, i) => {
      const a = f(i / N), b = f((i + 1) / N)
      const len = Math.hypot(b.z - a.z, b.y - a.y)
      return { pos: [0, (a.y + b.y) / 2, (a.z + b.z) / 2] as [number, number, number], rotX: Math.atan2(b.y - a.y, -(b.z - a.z)), len }
    })
    const mk = (x: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 28 }, (_, i) => { const p = f(i / 27); return new THREE.Vector3(x, p.y + 0.95, p.z) })), 56, 0.055, 8)
    const posts: [number, number, number][] = []
    for (let i = 0; i <= 8; i++) { const p = f(i / 8); posts.push([-1.2, p.y, p.z], [1.2, p.y, p.z]) }
    return { planks, rails: [mk(-1.2), mk(1.2)], posts }
  }, [])
  return (
    <group>
      {planks.map((p, i) => (
        <mesh key={i} position={p.pos} rotation={[p.rotX, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.11, p.len * 1.05]} /><meshStandardMaterial color={i % 2 ? '#a5656f' : '#9a5b68'} roughness={0.8} />
        </mesh>
      ))}
      {rails.map((g, i) => <mesh key={i} geometry={g} castShadow><meshStandardMaterial color={VERMILION} roughness={0.5} emissive="#5a1020" emissiveIntensity={0.2} /></mesh>)}
      {posts.map((p, i) => (
        <group key={i} position={p}>
          <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.065, 0.075, 1.0, 8]} /><meshStandardMaterial color={VERMILION} roughness={0.5} /></mesh>
          <mesh position={[0, 1.05, 0]}><sphereGeometry args={[0.1, 14, 12]} /><meshStandardMaterial color="#e8c88e" roughness={0.35} metalness={0.3} /></mesh>
        </group>
      ))}
    </group>
  )
}

/* ───────────── stone lantern (tap to light) ───────────── */
const UNLIT = new THREE.Color('#8e5b69')
const LIT = new THREE.Color('#ffd9a4')
export function StoneLantern({ position, index }: { position: [number, number, number]; index: number }) {
  const lit = useKingdom(s => s.lit[index])
  const hovered = useKingdom(s => s.hovered === index)
  const open = useKingdom(s => s.open)
  const setHovered = useKingdom(s => s.setHovered)
  const light = useRef<THREE.PointLight>(null)
  const windowMat = useRef<THREE.MeshBasicMaterial>(null)
  const halo = useRef<THREE.Sprite>(null)
  const wisp = useRef<THREE.Group>(null)
  const glow = useRef(0)
  const haloTex = useMemo(() => glowTexture('rgba(255,200,140,1)'), [])
  const wispTex = useMemo(() => glowTexture('rgba(255,190,225,1)'), [])
  const stone = '#9a90a8'

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    glow.current += ((lit ? 1 : 0) - glow.current) * (1 - Math.exp(-dt * 3))
    const flick = 1 + Math.sin(t * 7 + index * 2) * 0.06 + Math.sin(t * 13.7 + index) * 0.03
    const boost = hovered ? 1.35 : 1
    if (light.current) light.current.intensity = (1.2 + glow.current * 7) * flick * boost
    if (windowMat.current) windowMat.current.color.lerpColors(UNLIT, LIT, glow.current)
    if (halo.current) { const s = 1.4 + glow.current * 1.9 + (hovered ? 0.35 : 0); halo.current.scale.set(s, s, 1); (halo.current.material as THREE.SpriteMaterial).opacity = 0.25 + glow.current * 0.55 }
    if (wisp.current) {
      wisp.current.visible = !lit
      wisp.current.position.y = 2.15 + Math.sin(t * 1.6 + index) * 0.1
      const s = 0.5 + Math.sin(t * 3 + index) * 0.07 + (hovered ? 0.15 : 0)
      wisp.current.scale.setScalar(s)
    }
  })

  return (
    <group position={position} scale={1.3}>
      <mesh position={[0, 0.06, 0]} castShadow><cylinderGeometry args={[0.3, 0.34, 0.12, 6]} /><meshStandardMaterial color={stone} roughness={1} /></mesh>
      <mesh position={[0, 0.42, 0]} castShadow><cylinderGeometry args={[0.1, 0.13, 0.62, 8]} /><meshStandardMaterial color={stone} roughness={1} /></mesh>
      <mesh position={[0, 0.76, 0]}><cylinderGeometry args={[0.36, 0.3, 0.09, 6]} /><meshStandardMaterial color={stone} roughness={1} /></mesh>
      <group position={[0, 0.98, 0]}>
        <mesh><boxGeometry args={[0.27, 0.32, 0.27]} /><meshBasicMaterial ref={windowMat} color="#8e5b69" toneMapped={false} /></mesh>
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x * 0.15, 0, z * 0.15]}><boxGeometry args={[0.06, 0.38, 0.06]} /><meshStandardMaterial color={stone} roughness={1} /></mesh>
        ))}
        <mesh position={[0, 0.22, 0]}><boxGeometry args={[0.44, 0.06, 0.44]} /><meshStandardMaterial color={stone} roughness={1} /></mesh>
        <mesh position={[0, -0.2, 0]}><boxGeometry args={[0.44, 0.06, 0.44]} /><meshStandardMaterial color={stone} roughness={1} /></mesh>
      </group>
      <mesh position={[0, 1.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.52, 0.3, 4]} /><meshStandardMaterial color="#7c7189" roughness={1} /></mesh>
      <mesh position={[0, 1.6, 0]}><sphereGeometry args={[0.07, 12, 10]} /><meshStandardMaterial color={stone} roughness={1} /></mesh>
      <pointLight ref={light} position={[0, 1.0, 0.15]} color="#ffbf8a" distance={7} decay={2} />
      <sprite ref={halo} position={[0, 1.0, 0.2]}><spriteMaterial map={haloTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
      <group ref={wisp} position={[0, 2.15, 0]}>
        <sprite><spriteMaterial map={wispTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.95} /></sprite>
      </group>
      {/* generous invisible hit area so lanterns are easy to tap */}
      <mesh
        position={[0, 1.05, 0]}
        onClick={(e) => { e.stopPropagation(); open(index) }}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(index); document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { setHovered(null); document.body.style.cursor = '' }}
      >
        <sphereGeometry args={[0.95, 12, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

/* ───────────── the two hearts floating in the gate ───────────── */
function heartGeometry() {
  const s = new THREE.Shape()
  s.moveTo(0, -0.5)
  s.bezierCurveTo(-0.95, 0.05, -0.55, 0.75, 0, 0.36)
  s.bezierCurveTo(0.55, 0.75, 0.95, 0.05, 0, -0.5)
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.09, bevelSegments: 5, curveSegments: 28 })
  g.center()
  return g
}
export function TwoHearts({ position }: { position: [number, number, number] }) {
  const a = useRef<THREE.Mesh>(null)
  const b = useRef<THREE.Mesh>(null)
  const geo = useMemo(() => heartGeometry(), [])
  const glow = useMemo(() => glowTexture('rgba(255,150,200,1)'), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const ang = t * 0.7
    if (a.current) { a.current.position.set(Math.cos(ang) * 0.55, Math.sin(t * 1.1) * 0.1, Math.sin(ang) * 0.3); a.current.rotation.y = ang * 0.8; a.current.scale.setScalar(0.46 + Math.sin(t * 2.2) * 0.02) }
    if (b.current) { b.current.position.set(-Math.cos(ang) * 0.55, Math.sin(t * 1.1 + 2) * 0.1, -Math.sin(ang) * 0.3); b.current.rotation.y = ang * 0.8 + Math.PI; b.current.scale.setScalar(0.46 + Math.sin(t * 2.2 + 1) * 0.02) }
  })
  return (
    <group position={position}>
      <sprite scale={[5, 5, 1]}><spriteMaterial map={glow} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
      <mesh ref={a} geometry={geo}><meshStandardMaterial color="#ff86b3" emissive="#ff4f93" emissiveIntensity={0.85} roughness={0.3} /></mesh>
      <mesh ref={b} geometry={geo}><meshStandardMaterial color="#bba2ff" emissive="#8a63ff" emissiveIntensity={0.85} roughness={0.3} /></mesh>
      <pointLight color="#ff9ac4" intensity={9} distance={9} decay={2} />
    </group>
  )
}
