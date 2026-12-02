import { create } from 'zustand'
import { MEMORIES } from './memories'

type KingdomState = {
  entered: boolean
  soundOn: boolean
  lit: boolean[]
  openMemory: number | null
  finale: boolean
  finaleSeen: boolean
  hovered: number | null
  enter: (withSound: boolean) => void
  setSound: (on: boolean) => void
  open: (i: number) => void
  close: () => void
  setHovered: (i: number | null) => void
  dismissFinale: () => void
}

export const useKingdom = create<KingdomState>((set, get) => ({
  entered: false,
  soundOn: false,
  lit: MEMORIES.map(() => false),
  openMemory: null,
  finale: false,
  finaleSeen: false,
  hovered: null,
  enter: (withSound) => set({ entered: true, soundOn: withSound }),
  setSound: (soundOn) => set({ soundOn }),
  open: (i) => set((s) => ({ openMemory: i, lit: s.lit.map((v, k) => (k === i ? true : v)) })),
  close: () => {
    const { lit, finaleSeen } = get()
    const done = lit.every(Boolean)
    set({ openMemory: null, finale: done && !finaleSeen ? true : get().finale, finaleSeen: finaleSeen || done })
  },
  setHovered: (hovered) => set({ hovered }),
  dismissFinale: () => set({ finale: false }),
}))
