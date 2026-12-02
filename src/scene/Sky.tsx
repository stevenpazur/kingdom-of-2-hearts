import { useMemo } from 'react'
import * as THREE from 'three'
import { glowTexture, moonTexture } from './textures'

const vertex = /* glsl */ `
  varying vec3 vDir;
  void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`
const fragment = /* glsl */ `
  uniform vec3 uHorizon; uniform vec3 uMid; uniform vec3 uTop; uniform vec3 uGlowDir; uniform vec3 uGlow;
  varying vec3 vDir;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.2, h));
    c = mix(c, uTop, smoothstep(0.16, 0.7, h));
    c = mix(c, uMid * 0.6, smoothstep(0.0, -0.3, vDir.y));
    float g = pow(max(dot(normalize(vDir), normalize(uGlowDir)), 0.0), 18.0);
    c += uGlow * g * 0.55;
    c += (hash(gl_FragCoord.xy) - 0.5) / 120.0;
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`

function ridge(seed: number, width: number, base: number, amp: number, peak?: { x: number; h: number; w: number }) {
  const pts: [number, number][] = []
  const n = 90
  for (let i = 0; i <= n; i++) {
    const x = -width / 2 + (i / n) * width
    let y = base + amp * (0.55 * Math.sin(x * 0.11 + seed) + 0.3 * Math.sin(x * 0.27 + seed * 2.1) + 0.15 * Math.sin(x * 0.61 + seed * 3.3)) + amp
    if (peak) y += peak.h * Math.pow(Math.max(0, 1 - Math.abs(x - peak.x) / peak.w), 1.5)
    pts.push([x, y])
  }
  const s = new THREE.Shape()
  s.moveTo(-width / 2, -6)
  pts.forEach(([x, y]) => s.lineTo(x, y))
  s.lineTo(width / 2, -6)
  s.closePath()
  return new THREE.ShapeGeometry(s)
}

export function Sky() {
  const skyMat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uHorizon: { value: new THREE.Color('#f7b3b5') }, uMid: { value: new THREE.Color('#9a62a6') }, uTop: { value: new THREE.Color('#171244') },
      uGlowDir: { value: new THREE.Vector3(-0.04, 0.2, -1) }, uGlow: { value: new THREE.Color('#ffd0c8') },
    },
    vertexShader: vertex, fragmentShader: fragment,
  }), [])
  const mountains = useMemo(() => [
    { z: -62, y: -1, color: '#b7819f', geo: ridge(1.2, 190, 5, 2.2, { x: 24, h: 13, w: 22 }) },
    { z: -50, y: -1, color: '#8b5f93', geo: ridge(4.4, 170, 3.4, 2.4) },
    { z: -39, y: -1, color: '#604579', geo: ridge(7.7, 150, 2.2, 2.0) },
  ], [])
  const stars = useMemo(() => {
    const p: number[] = []
    let s = 42
    const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
    for (let i = 0; i < 520; i++) {
      const u = r() * Math.PI * 2, v = 0.28 + r() * 0.72, rad = Math.sqrt(1 - v * v)
      p.push(Math.cos(u) * rad * 140, v * 140, Math.sin(u) * rad * 140)
    }
    return new THREE.Float32BufferAttribute(p, 3)
  }, [])
  const moonMap = useMemo(() => moonTexture(), [])
  const halo = useMemo(() => glowTexture('rgba(255,224,214,1)'), [])

  return (
    <group>
      <mesh material={skyMat} renderOrder={-10}><sphereGeometry args={[150, 32, 24]} /></mesh>
      <points renderOrder={-9}>
        <bufferGeometry><primitive attach="attributes-position" object={stars} /></bufferGeometry>
        <pointsMaterial size={2.2} sizeAttenuation={false} color="#fff4fb" transparent opacity={0.85} depthWrite={false} fog={false} />
      </points>
      {/* the moon, framed above the gate */}
      <group position={[-4, 19, -78]}>
        <sprite scale={[46, 46, 1]}><spriteMaterial map={halo} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></sprite>
        <mesh><sphereGeometry args={[5, 48, 32]} /><meshBasicMaterial map={moonMap} fog={false} toneMapped={false} /></mesh>
      </group>
      {mountains.map((m, i) => (
        <mesh key={i} geometry={m.geo} position={[0, m.y, m.z]}><meshBasicMaterial color={m.color} fog={false} toneMapped={false} /></mesh>
      ))}
    </group>
  )
}
