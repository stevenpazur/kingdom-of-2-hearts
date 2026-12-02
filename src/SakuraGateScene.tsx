import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { useKingdom } from './store'
import { PrincessLin } from './PrincessLin'
import { Sky } from './scene/Sky'
import { SakuraTree, Petals } from './scene/Sakura'
import { Bridge, Ground, Pond, StoneLantern, TERRACE_Z, Torii, TwoHearts } from './scene/Architecture'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** frames the princess for any screen shape, leaving room for the UI text */
function CameraRig() {
  const { camera, size, pointer } = useThree()
  const entered = useKingdom(s => s.entered)
  const finale = useKingdom(s => s.finale)
  const pos = useRef(new THREE.Vector3(0, 3.4, 16))
  const look = useRef(new THREE.Vector3(0, 2.2, -4))
  const off = useRef({ x: 0, y: 0 })
  const par = useRef({ x: 0, y: 0 })
  const tmp = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ clock }, dt) => {
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    const portrait = aspect < 0.9
    const desktop = size.width >= 900 && aspect >= 1
    const short = size.height < 520
    cam.fov = portrait ? 50 : 40
    const tanV = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    // how much world we need in view: the whole princess (and a bit of garden) at once
    const needH = entered ? (finale ? 3.6 : 3.1) : 4.5
    const needW = entered ? 2.9 : 5.2
    const dist = Math.max(needH / (2 * tanV), needW / (2 * tanV * aspect))
    const tz = TERRACE_Z + dist
    const ty = entered ? 1.5 : 2.0
    pos.current.lerp(tmp.set(0, ty, tz), 1 - Math.exp(-dt * 1.5))
    look.current.lerp(tmp.set(0, entered ? 1.15 : 1.7, entered ? TERRACE_Z : -3), 1 - Math.exp(-dt * 1.5))

    const t = clock.elapsedTime
    const calm = reduced()
    par.current.x += ((calm ? 0 : pointer.x) - par.current.x) * (1 - Math.exp(-dt * 2))
    par.current.y += ((calm ? 0 : pointer.y) - par.current.y) * (1 - Math.exp(-dt * 2))
    camera.position.set(pos.current.x + par.current.x * 0.5 + (calm ? 0 : Math.sin(t * 0.12) * 0.35), pos.current.y + par.current.y * 0.2, pos.current.z)
    camera.lookAt(look.current.x + par.current.x * 0.25, look.current.y, look.current.z)

    // push the scene aside so text and princess never sit on top of each other
    const tx = desktop ? -size.width * 0.15 : 0
    const ty2 = short ? 0 : portrait ? -size.height * (entered ? 0.02 : 0.06) : 0
    off.current.x += (tx - off.current.x) * (1 - Math.exp(-dt * 3))
    off.current.y += (ty2 - off.current.y) * (1 - Math.exp(-dt * 3))
    cam.setViewOffset(size.width, size.height, off.current.x, off.current.y, size.width, size.height)
    cam.updateProjectionMatrix()
  })
  useEffect(() => () => { (camera as THREE.PerspectiveCamera).clearViewOffset() }, [camera])
  return null
}

const TREES: { p: [number, number, number]; s: number; seed: number }[] = [
  { p: [-9.4, 0, -3.8], s: 1.4, seed: 1 }, { p: [9.7, 0, -4.8], s: 1.55, seed: 2 },
  { p: [-11, 0, 3.8], s: 1.2, seed: 3 }, { p: [10.6, 0, 3.2], s: 1.25, seed: 4 },
  { p: [-13, 0, -9], s: 2.1, seed: 5 }, { p: [13.5, 0, -10], s: 2.25, seed: 6 },
  { p: [-6.2, 0, -12.5], s: 1.9, seed: 7 }, { p: [6.4, 0, -13.5], s: 1.85, seed: 8 },
]
const LANTERNS: [number, number, number][] = [[-3.3, 0, 4.2], [3.3, 0, 4.2], [-4.0, 0, 0.6], [4.0, 0, 0.6]]

export function SakuraGateScene() {
  return (
    <>
      <CameraRig />
      <fog attach="fog" args={['#5f4580', 18, 74]} />
      <hemisphereLight args={['#c4b2ff', '#4a3558', 1.0]} />
      <directionalLight position={[-7, 10, -12]} intensity={1.2} color="#aebcff" />
      <directionalLight
        position={[4.5, 6.5, 10]} intensity={2.3} color="#ffe6da" castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-camera-near={1} shadow-camera-far={30} shadow-bias={-0.0004}
      />
      <Environment resolution={128} frames={1}>
        <Lightformer form="circle" intensity={3} color="#ffe6da" position={[-4, 14, -30]} scale={9} />
        <Lightformer form="rect" intensity={0.9} color="#b8a4ff" position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
        <Lightformer form="rect" intensity={1.3} color="#ffc2dc" position={[0, 3, 14]} scale={[26, 8, 1]} />
      </Environment>

      <Sky />
      <Ground />
      <Pond />
      <Bridge />
      <Torii position={[0, 0, -9.6]} />
      <TwoHearts position={[0, 3.35, -9.6]} />
      {TREES.map(t => <SakuraTree key={t.seed} position={t.p} scale={t.s} seed={t.seed} />)}
      {LANTERNS.map((p, i) => <StoneLantern key={i} index={i} position={p} />)}
      <Suspense fallback={null}>
        <PrincessLin position={[0, 0.14, TERRACE_Z]} />
      </Suspense>
      <Petals />
      <Sparkles count={55} scale={[16, 3.2, 13]} position={[0, 1.7, -2]} size={5} speed={0.3} opacity={0.9} color="#ffe7a8" />
      <Sparkles count={40} scale={[20, 7, 16]} position={[0, 4, -2]} size={3} speed={0.2} opacity={0.6} color="#ffd1e6" />
    </>
  )
}
