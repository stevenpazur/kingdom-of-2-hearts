import { useEffect, useRef } from 'react'
import { useAnimations, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { useKingdom } from './store'

// Swap to '/models/princess_hq.glb' for the full 1M-triangle version (desktop only).
export const MODEL_URL = '/models/princess_web.glb'

type Props = { position?: [number, number, number]; scale?: number }

export function PrincessLin({ position = [0, 0, 0], scale = 1 }: Props) {
  const { scene, animations } = useGLTF(MODEL_URL)
  const { actions, mixer } = useAnimations(animations, scene)
  const current = useRef<THREE.AnimationAction | null>(null)
  const entered = useKingdom(s => s.entered)
  const finale = useKingdom(s => s.finale)

  useEffect(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false }
    })
  }, [scene])

  const play = (name: string, once = false) => {
    const next = actions[name]
    if (!next || current.current === next) return
    next.reset()
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity)
    next.clampWhenFinished = once
    next.fadeIn(0.35).play()
    current.current?.fadeOut(0.35)
    current.current = next
  }

  // Idle on load; any one-shot clip returns to Idle when it finishes
  useEffect(() => {
    play('Idle')
    const onDone = () => play('Idle')
    mixer.addEventListener('finished', onDone)
    return () => mixer.removeEventListener('finished', onDone)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions, mixer])

  useEffect(() => {
    if (!entered) return
    const id = window.setTimeout(() => play('Wave', true), 900)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entered, actions])

  useEffect(() => {
    if (!finale) return
    const id = window.setTimeout(() => play('Bow', true), 600)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finale, actions])

  return (
    <group position={position} scale={scale}>
      <primitive object={scene} />
    </group>
  )
}

useGLTF.setDecoderPath('/draco/')
useGLTF.preload(MODEL_URL)
