import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

// Green-on-black terminal palette, dark mode only.
const { theme, problems } = makeColors({
  label: 'Code rain',
  only: 'dark',
  roles: { accent: '#3ddc6a', danger: '#e0564a', success: '#6fe08a', warning: '#d9b23c', pro: '#7fd8c0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#050a06',
        'surface-1': '#0a140c',
        'surface-2': '#0e1a10',
        'surface-3': '#122015',
        'text-primary': '#d6f5dc',
        'text-secondary': '#a8d9b2',
        'text-muted': '#7fb08a',
      },
    },
  },
})

// Deterministic pseudo-random numbers so the scene is the same each load.
let seed = 1337
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

const GLYPHS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789Z:.=*+<>'
  .replace(/[<>]/g, '')
const glyph = () => GLYPHS[Math.floor(rand() * GLYPHS.length)]

const W = 1600
const H = 900
const STEP = 28 // column spacing
const LINE = 24 // glyph height

function column(x: number): string {
  const count = 10 + Math.floor(rand() * 12)
  const length = count * LINE
  const duration = (9 + rand() * 14).toFixed(1)
  const delay = (-rand() * 20).toFixed(1)
  const rest = Math.floor(rand() * (H + length)) - length
  const size = 16 + Math.floor(rand() * 6)
  const dim = (0.35 + rand() * 0.55).toFixed(2)
  let spans = ''

  for (let i = 0; i < count - 1; i++) {
    spans += `<tspan x="${x}" dy="${LINE}">${glyph()}</tspan>`
  }
  const head = `<tspan x="${x}" dy="${LINE}" class="h">${glyph()}</tspan>`

  return (
    `<g transform="translate(0 ${rest})" style="--l:-${length}px;animation:fall ${duration}s linear ${delay}s infinite" opacity="${dim}">` +
    `<text font-size="${size}" fill="url(#t)">${spans}${head}</text></g>`
  )
}

let columns = ''
for (let x = 8; x < W; x += STEP) {
  if (rand() < 0.8) {
    columns += column(x)
  }
}

const SCENE =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
  `<style>` +
  `text{font-family:monospace}` +
  `.h{fill:#d8ffe0}` +
  `@keyframes fall{from{transform:translateY(var(--l))}to{transform:translateY(${H}px)}}` +
  `</style>` +
  `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1">` +
  `<stop offset="0" stop-color="#0b3d17" stop-opacity="0"/>` +
  `<stop offset="0.7" stop-color="#1fa84a"/>` +
  `<stop offset="1" stop-color="#5cff8a"/>` +
  `</linearGradient></defs>` +
  `<rect width="${W}" height="${H}" fill="#020603"/>` +
  columns +
  `</svg>`

const BASE: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: 'code-rain', glass: { blur: 6, tint: '#020603', opacity: 0.55 } },
}

const BUBBLE = { backgroundColor: '#07120ae6', borderColor: '#1f6b34', borderWidth: 1, radius: 6, padding: 12 } as const

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    let set
    try {
      set = await $.theme.set({
        ...BASE,
        style: {
          Text: { fontFamily: ['mono'], color: '#c8f5d2' },
          UserMessage: { ...BUBBLE, color: '#d6f5dc' },
          AssistantMessage: { ...BUBBLE, color: '#c8f5d2' },
          ToolUse: { color: '#9fe0ae', backgroundColor: '#07120ae6', radius: 4, paddingX: 8 },
        },
      })
    } catch (error) {
      $.ui.log(String(error))
      set = await $.theme.set(BASE)
    }

    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    return <Svg source={SCENE} alt="Columns of green glyphs falling slowly down the screen" isInteractive />
  })
}
