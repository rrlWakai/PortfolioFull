export type IntroStage =
  | 'blank'
  | 'background'
  | 'navbar-writing'
  | 'toggle'
  | 'handoff'
  | 'portrait'
  | 'title'
  | 'name'
  | 'description'
  | 'cta'
  | 'complete'

const stages: IntroStage[] = [
  'blank',
  'background',
  'navbar-writing',
  'toggle',
  'handoff',
  'portrait',
  'title',
  'name',
  'description',
  'cta',
  'complete',
]

const builtStages: [IntroStage, string][] = [
  ['background', 'intro-background-built'],
  ['navbar-writing', 'intro-navbar-built'],
  ['toggle', 'intro-theme-built'],
  ['portrait', 'intro-portrait-built'],
  ['title', 'intro-title-built'],
  ['name', 'intro-name-built'],
  ['description', 'intro-description-built'],
  ['cta', 'intro-cta-built'],
]

let releaseGate: (() => void) | null = null
let gateReleased = false
let completed = false

export const introGate = new Promise<void>((resolve) => {
  releaseGate = resolve
})

/** Unblocks the Hero after the Navbar reaches its handoff point. */
export const releaseIntro = () => {
  if (gateReleased) return
  gateReleased = true
  releaseGate?.()
  releaseGate = null
}

export const setIntroStage = (stage: IntroStage) => {
  const stageIndex = stages.indexOf(stage)
  if (stageIndex < 0) return

  if (typeof document !== 'undefined') {
    const root = document.documentElement
    root.dataset.introStage = stage
    for (const [builtAt, className] of builtStages) {
      if (stageIndex >= stages.indexOf(builtAt)) root.classList.add(className)
    }
  }

  if (stage === 'complete') {
    completed = true
    releaseIntro()
  }
}

export const completeIntro = () => setIntroStage('complete')

export const isIntroRunning = () => !completed

/** Viewport point where the pointer leaves the Navbar for the Hero. */
export const introHandoff: { x: number | null; y: number | null } = {
  x: null,
  y: null,
}
