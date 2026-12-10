import * as THREE from 'three'

// ============================================================
// Type extensions for custom properties
// ============================================================
interface SolidGroup extends THREE.Group {
  occ: THREE.Mesh
  lm: THREE.LineBasicMaterial
}

interface TubeMesh extends THREE.Mesh {
  mat: THREE.MeshBasicMaterial
}

// ============================================================
// Common: color from --ink CSS variable
// ============================================================
function getInkColor(): THREE.Color {
  if (typeof window === 'undefined') return new THREE.Color('#f1f1f1')
  const c = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#f1f1f1'
  return new THREE.Color(c)
}

// Hidden-line solid (occluder mesh + LineSegments)
function solid(geo: THREE.BufferGeometry, opacity = 0.85, threshold = 15): SolidGroup {
  const g = new THREE.Group() as SolidGroup
  const occMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1
  })
  const lineMat = new THREE.LineBasicMaterial({ transparent: true, opacity })
  lineMat.color = getInkColor()

  const occ = new THREE.Mesh(geo, occMat)
  const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geo, threshold), lineMat)
  g.add(occ, lines)
  g.occ = occ
  g.lm = lineMat
  return g
}

// Tube mesh for rings
function tube(geo: THREE.BufferGeometry, opacity = 0.9): TubeMesh {
  const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity })
  mat.color = getInkColor()
  const m = new THREE.Mesh(geo, mat)
  ;(m as unknown as TubeMesh).mat = mat
  return m as unknown as TubeMesh
}

// Update ink color on all materials
export function updateInkColor(object: THREE.Object3D) {
  const ink = getInkColor()
  object.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      if (o.material instanceof THREE.MeshBasicMaterial) {
        o.material.color.copy(ink)
      }
    } else if (o instanceof THREE.LineSegments) {
      if (o.material instanceof THREE.LineBasicMaterial) {
        o.material.color.copy(ink)
      }
    }
  })
}

// ============================================================
// Scene builder return type
// ============================================================
export interface SceneBuilderResult {
  group: THREE.Group
  update: (t: number, hover: number) => void
}

// ============================================================
// 1. Discovery: icosahedron + tilted torus ring + orbiting dot
// ============================================================
export function buildDiscovery(_g: THREE.Group): SceneBuilderResult {
  const group = new THREE.Group()
  const core = solid(new THREE.IcosahedronGeometry(0.8, 1), 0.75, 1)

  const orbit = new THREE.Group()
  orbit.rotation.set(1.15, 0, 0.35)
  orbit.add(tube(new THREE.TorusGeometry(1.3, 0.012, 8, 140)))

  const dot = tube(new THREE.SphereGeometry(0.075, 16, 12), 1)
  orbit.add(dot)

  group.add(core, orbit)

  return {
    group,
    update: (t: number) => {
      core.rotation.y = t * 0.3
      core.rotation.x = t * 0.12
      dot.position.set(Math.cos(t * 0.9) * 1.3, Math.sin(t * 0.9) * 1.3, 0)
    }
  }
}

// ============================================================
// 2. Proposal & Agreement: four pages fanning out
// ============================================================
export function buildProposal(_g: THREE.Group): SceneBuilderResult {
  const group = new THREE.Group()
  const pages: SolidGroup[] = []

  for (let i = 0; i < 4; i++) {
    const s = solid(new THREE.BoxGeometry(1.05, 1.45, 0.025), 0.8)
    group.add(s)
    pages.push(s)
  }

  return {
    group,
    update: (t: number, h: number) => {
      pages.forEach((s, i) => {
        const k = i - 1.5
        s.rotation.z = k * (0.1 + 0.14 * h) + Math.sin(t * 0.5) * 0.03
        s.position.set(k * 0.06, 0, k * 0.2)
      })
      group.rotation.set(0.2, -0.55 + Math.sin(t * 0.4) * 0.12, 0)
    }
  }
}

// ============================================================
// 3. Design: construction cube + inner octahedron
// ============================================================
export function buildDesign(_g: THREE.Group): SceneBuilderResult {
  const group = new THREE.Group()

  const cube = solid(new THREE.BoxGeometry(1.4, 1.4, 1.4), 0.55)
  cube.occ.visible = false // occluder only

  const oct = solid(new THREE.OctahedronGeometry(0.62), 0.95)

  group.add(cube, oct)

  return {
    group,
    update: (t: number) => {
      cube.rotation.set(t * 0.2, t * 0.3, 0)
      oct.rotation.set(-t * 0.35, -t * 0.25, t * 0.1)
    }
  }
}

// ============================================================
// 4. Testing: 3x3 grid of cubes that lift sequentially
// ============================================================
export function buildTesting(_g: THREE.Group): SceneBuilderResult {
  const group = new THREE.Group()
  const cubes: SolidGroup[] = []

  for (let i = 0; i < 9; i++) {
    const c = solid(new THREE.BoxGeometry(0.34, 0.34, 0.34), 0.4)
    c.position.set((i % 3 - 1) * 0.55, 0, (Math.floor(i / 3) - 1) * 0.55)
    group.add(c)
    cubes.push(c)
  }
  group.rotation.set(0.55, 0.6, 0)

  return {
    group,
    update: (t: number) => {
      const step = Math.floor(t * 1.5) % 13
      cubes.forEach((c, i) => {
        const on = i < step && step <= 9
        const targetY = on ? 0.3 : 0
        const targetOp = on ? 1 : 0.4
        c.position.y += (targetY - c.position.y) * 0.12
        if (c.lm) c.lm.opacity += (targetOp - c.lm.opacity) * 0.12
      })
    }
  }
}

// ============================================================
// 5. Launch: cone + falling rings trail
// ============================================================
export function buildLaunch(_g: THREE.Group): SceneBuilderResult {
  const group = new THREE.Group()

  const body = new THREE.Group()
  body.add(solid(new THREE.ConeGeometry(0.42, 1.4, 4), 0.95))
  body.rotation.z = -0.3
  group.add(body)

  const rings: TubeMesh[] = []
  for (let i = 0; i < 3; i++) {
    const r = tube(new THREE.TorusGeometry(0.5, 0.01, 8, 64))
    r.rotation.x = Math.PI / 2
    group.add(r)
    rings.push(r)
  }

  return {
    group,
    update: (t: number) => {
      body.position.y = 0.2 + Math.sin(t * 1.2) * 0.08
      rings.forEach((r, i) => {
        const f = (t * 0.5 + i / 3) % 1
        r.position.y = -0.5 - f * 1.2
        r.scale.setScalar(1 + f * 0.5)
        if (r.mat) r.mat.opacity = (1 - f) * 0.8
      })
    }
  }
}

// ============================================================
// 6. Support and Growth: six rising bars
// ============================================================
export function buildSupport(_g: THREE.Group): SceneBuilderResult {
  const group = new THREE.Group()
  const bars: SolidGroup[] = []

  for (let i = 0; i < 6; i++) {
    const geo = new THREE.BoxGeometry(0.4, 1, 0.4)
    geo.translate(0, 0.5, 0)
    const b = solid(geo, 0.5 + i * 0.09)
    b.position.set((i - 2.5) * 0.55, -0.9, 0)
    group.add(b)
    bars.push(b)
  }
  group.rotation.set(0.2, -0.6, 0)

  return {
    group,
    update: (t: number) => {
      bars.forEach((b, i) => {
        b.scale.y = (0.35 + i * 0.3) * (1 + 0.08 * Math.sin(t * 1.1 - i * 0.6))
      })
      group.rotation.y = -0.6 + Math.sin(t * 0.3) * 0.25
    }
  }
}

// Type for tube mesh
interface TubeMesh extends THREE.Mesh {
  mat: THREE.MeshBasicMaterial
}

// Array of all builders in order
export const sceneBuilders = [
  buildDiscovery,
  buildProposal,
  buildDesign,
  buildTesting,
  buildLaunch,
  buildSupport
]