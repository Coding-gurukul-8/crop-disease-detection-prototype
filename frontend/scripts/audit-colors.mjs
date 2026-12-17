// Token & consistency audit v2 (run: npm run audit:colors).
// Fails on: raw hex / rgb(), colour utilities outside the design tokens, arbitrary
// Tailwind values, numeric z-index, non-lucide icon packages, inline <svg> outside the
// allow-list, raw <button> and hand-rolled overlays outside the primitives.
// Add an entry to an ALLOW list below only with a reason.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = 'src'

// Files that legitimately hold literal colours (canvas export, theme-colour meta, showcase).
const HEX_ALLOW = {
  'utils/shareCard.ts': 'draws to a <canvas>, which cannot read CSS variables',
  'store/themeStore.ts': 'writes the <meta name="theme-color"> value',
  'pages/UiShowcase.tsx': 'token swatch showcase',
  'hooks/useChartColors.ts': 'chart series palette + CSS-variable fallbacks (recharts needs literal colours)',
  'utils/mockHeatmap.ts': 'draws the mock heatmap to a <canvas>',
  'components/scan/ImageEditor.tsx': 'neutral black crop-mask scrim in an SVG attribute',
}
// Inline <svg> is fine for brand marks, charts and illustrations (lucide has no equivalent).
const SVG_ALLOW = {
  'components/HealthScoreGauge.tsx': 'custom gauge',
  'components/RadialGauge.tsx': 'custom gauge',
  'components/Navbar.tsx': 'brand mark',
  'components/auth/SuccessCelebration.tsx': 'animated check mark',
  'components/brand/LeafPattern.tsx': 'brand pattern',
  'components/brand/Logo.tsx': 'brand mark',
  'components/icons.tsx': 'crop glyphs (no lucide equivalent)',
  'components/illustrations/index.tsx': 'illustrations',
  'components/landing/ProductMock.tsx': 'product mock-up',
  'components/scan/ImageEditor.tsx': 'crop/rotate overlay',
  'pages/UiShowcase.tsx': 'showcase',
}
// Raw <button> is only allowed inside the Button primitive itself.
const BUTTON_ALLOW = { 'components/ui/Button.tsx': 'the primitive' }
// Overlays (backdrop + dialog semantics) must come from the primitives.
const OVERLAY_ALLOW = {
  'components/ui/Modal.tsx': 'primitive', 'components/ui/Drawer.tsx': 'primitive',
  'components/ui/Popover.tsx': 'primitive', 'components/ui/Select.tsx': 'primitive',
  'components/ui/Tooltip.tsx': 'primitive', 'components/ui/ConfirmDialog.tsx': 'primitive',
  'components/ui/ToastHost.tsx': 'primitive',
  'components/tour/ProductTour.tsx': 'tour primitive (z-tour)',
  'components/assistant/AssistantWidget.tsx': 'assistant primitive (z-assistant)',
  'components/scan/ScanOverlay.tsx': 'blocking analysis overlay (z-modal)',
  'components/demo/DemoRoot.tsx': 'mock-only demo tooling',
  'components/demo/DemoPanel.tsx': 'mock-only demo tooling',
  'components/Layout.tsx': 'mobile nav scrim',
  'components/result/ShareMenu.tsx': 'click-away scrim for its own menu',
}

const COLOR_FAMILIES = new Set(['surface', 'ink', 'line', 'primary', 'neutral', 'success', 'warning', 'danger', 'info', 'white', 'black', 'transparent', 'current', 'inherit'])
const COLOR_PREFIX = /(?:^|[\s"'`:!])(?:dark:|hover:|focus:|focus-visible:|active:|group-hover:|disabled:|sm:|md:|lg:|xl:|motion-safe:|motion-reduce:)*(?:bg|text|border|ring|ring-offset|fill|stroke|from|via|to|divide|outline|decoration|shadow|accent|caret|placeholder)-([a-z]+)(?:-(\d{2,3}))?(?:\/\d+)?(?=[\s"'`]|$)/g
const NON_COLOR = new Set(['left', 'right', 'center', 'justify', 'start', 'end', 'wrap', 'nowrap', 'clip', 'ellipsis', 'balance', 'pretty', 'xs', 'sm', 'base', 'md', 'lg', 'xl', 'xl2', 'code', 'inner', 'dasharray', 'dashoffset', 'inset', 'offset', 'linecap', 'linejoin', 'width', 'opacity', 'none', 'solid', 'dashed', 'dotted', 'double', 'hidden', 'collapse', 'auto', 'opacity', 'x', 'y', 't', 'b', 'l', 'r', 'e', 's', 'top', 'bottom', 'cover', 'contain', 'fixed', 'local', 'scroll', 'repeat', 'no', 'clip', 'origin', 'gradient', 'hero', 'leaf', 'mesh', 'tl', 'tr', 'bl', 'br', 'full', 'min', 'max', 'screen', 'fit', 'transparent', 'soft', 'lift', 'glow', 'card', 'pill', 'page', 'table', 'half', 'result', 'primary', 'ellipsis', 'underline', 'overline', 'wavy', 'from', 'font', 'transform', 'sans', 'serif', 'mono', 'slate', 'zinc', 'gray', 'stone', 'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'])
const FOREIGN = new Set(['slate', 'zinc', 'gray', 'stone', 'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'])
const TOKEN_ONLY_FAMILIES = new Set(['surface', 'ink', 'line'])

const HEX = /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b(?![0-9a-zA-Z_-])/
const RGB_FN = /\b(?:rgba?|hsla?)\((?!var\()/
const ARBITRARY = /(?:^|[\s"'`:])(?:[a-z-]+:)*-?(?:[a-z]+(?:-[a-z]+)*)-\[(?!&|\.)[^\]\s]*\](?=[\s"'`]|$)/g
const ARBITRARY_ALLOWED = /^(?:before:|after:)?(?:content-\[attr\(|transition-\[(?:width|transform|opacity|colors)\])|\[(?:--[a-z-]+|length:|url\()/ // CSS plumbing, not design values
const ARBITRARY_PROPS_OK = /^(?:aria|data|supports|has|group|peer)-/
const Z_NUMERIC = /(?:^|[\s"'`:])(?:[a-z-]+:)*-?z-(?:\d+|\[[^\]]+\])(?=[\s"'`]|$)/
const ICON_PKG = /from\s+['"](?:react-icons|@heroicons|@radix-ui\/react-icons|@phosphor-icons|@tabler|@fortawesome|feather-icons|react-feather|bootstrap-icons)[^'"]*['"]/
const OVERLAY = /\bfixed\s+inset-0\b|role=["']dialog["']|role=["']alertdialog["']/

const hits = []
const rel = (file) => file.split('\\').join('/')
const record = (file, i, rule, line) => hits.push(`${join(ROOT, file)}:${i + 1} [${rule}] ${line.trim().slice(0, 140)}`)

for (const raw of readdirSync(ROOT, { recursive: true })) {
  const file = rel(raw)
  if (!/\.(tsx?|css)$/.test(file) || /\.test\.tsx?$/.test(file) || file.startsWith('test/') || file.startsWith('locales/')) continue
  const isCss = file.endsWith('.css')
  readFileSync(join(ROOT, file), 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return
    if (!isCss) {
      if (!(file in HEX_ALLOW) && (HEX.test(line) || RGB_FN.test(line))) record(file, i, 'raw-colour', line)
      ARBITRARY.lastIndex = 0
      for (const m of line.matchAll(ARBITRARY)) {
        const token = m[0].trim().replace(/^["'`]/, '')
        const base = token.split(':').pop()
        if (ARBITRARY_PROPS_OK.test(base) || ARBITRARY_ALLOWED.test(base)) continue
        record(file, i, 'arbitrary-value', token)
      }
      if (Z_NUMERIC.test(line)) record(file, i, 'z-index', line)
      if (ICON_PKG.test(line)) record(file, i, 'non-lucide-icon', line)
      if (/<svg\b/.test(line) && !(file in SVG_ALLOW)) record(file, i, 'inline-svg', line)
      if (/<button\b/.test(line) && !(file in BUTTON_ALLOW)) record(file, i, 'raw-button', line)
      if (OVERLAY.test(line) && !(file in OVERLAY_ALLOW)) record(file, i, 'hand-rolled-overlay', line)
      COLOR_PREFIX.lastIndex = 0
      for (const m of line.matchAll(COLOR_PREFIX)) {
        const [whole, family, shade] = m
        if (FOREIGN.has(family)) { record(file, i, 'off-palette-colour', whole.trim()); continue }
        if (TOKEN_ONLY_FAMILIES.has(family)) continue
        if (family === 'border' && !shade) continue
        if (NON_COLOR.has(family)) continue
        if (!COLOR_FAMILIES.has(family)) record(file, i, 'unknown-colour-token', whole.trim())
      }
    }
  })
}
console.log(hits.length ? hits.join('\n') + `\n\n${hits.length} finding(s).` : 'Color audit passed.')
process.exit(hits.length ? 1 : 0)
