import { Component, useEffect, useState, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { PerformanceMonitor, useProgress } from '@react-three/drei'
import * as THREE from 'three'
import { SakuraGateScene } from './SakuraGateScene'
import { useKingdom } from './store'
import { ambience } from './audio'
import { Finale, Garden, Intro, Loader, MemoryModal, StaticBackdrop, TopBar } from './ui'

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onError() }
  render() { return this.state.failed ? null : this.props.children }
}

const webglOk = () => {
  if (location.search.includes('nogl')) return false // debug: skip 3D to test the UI quickly
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
}

/** with ?debug in the URL, exposes the R3F state so automated tests can pause/resume rendering */
function DebugHook() {
  const state = useThree()
  useEffect(() => { if (location.search.includes('debug')) (window as unknown as { __three: unknown }).__three = state })
  return null
}

export default function App() {
  const entered = useKingdom(s => s.entered)
  const soundOn = useKingdom(s => s.soundOn)
  const enter = useKingdom(s => s.enter)
  const [canvasOk, setCanvasOk] = useState(webglOk)
  const [dpr, setDpr] = useState(1.5)
  const { progress, errors } = useProgress()
  const [patience, setPatience] = useState(false)
  const ready = !canvasOk || progress >= 100 || errors.length > 0 || patience
  const [loaderGone, setLoaderGone] = useState(false)

  useEffect(() => { const id = window.setTimeout(() => setPatience(true), 25000); return () => window.clearTimeout(id) }, [])
  useEffect(() => { if (ready) { const id = window.setTimeout(() => setLoaderGone(true), 900); return () => window.clearTimeout(id) } }, [ready])
  useEffect(() => { if (soundOn) void ambience.start(); else ambience.stop() }, [soundOn])
  useEffect(() => {
    const onVis = () => ambience.setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  return (
    <main className="experience" data-stage={entered ? 'garden' : 'intro'}>
      <div className="scene" aria-hidden="true">
        {canvasOk ? (
          <SceneBoundary onError={() => setCanvasOk(false)}>
            <Canvas
              shadows dpr={[1, dpr]} camera={{ position: [0, 3.4, 16], fov: 40, near: 0.1, far: 400 }}
              gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}
            >
              <color attach="background" args={['#5f4580']} />
              <PerformanceMonitor onDecline={() => setDpr(1)} />
              <DebugHook />
              <SakuraGateScene />
            </Canvas>
          </SceneBoundary>
        ) : <StaticBackdrop />}
      </div>

      <div className="vignette" aria-hidden="true" />
      <div className="ui">
        <TopBar />
        {entered ? <Garden /> : <Intro ready={ready} onEnter={enter} />}
        <footer className="footer-note"><span>MADE WITH LOVE · JUST FOR YOU</span></footer>
      </div>

      <MemoryModal />
      <Finale />
      <Loader progress={progress} done={loaderGone} />
    </main>
  )
}
