// Presenter checklist content. Mirrors DEMO_SCRIPT.md (keep the two in sync).
// This is a guide, not automation: "Go there" only navigates, the presenter still does every action.
import type { DemoScenario } from '@/services/mock/demoKeys'
import type { ScriptLength } from '@/components/demo/demoStore'

export interface ChecklistStep {
  id: string
  /** Minutes:seconds into the talk, for pacing. */
  at: string
  title: string
  /** What to do on screen. */
  action: string
  /** What to say. */
  say: string
  /** Where "Go there" navigates. Omit when the step happens on the current page. */
  route?: string
  /** Opens the demo panel instead of navigating. */
  panel?: boolean
}

const welcome: ChecklistStep = {
  id: 'welcome',
  at: '0:00',
  title: 'Show the welcome wizard',
  action: 'Complete the three onboarding steps (pick Tomato and Orange).',
  say: 'A new farmer is guided in under a minute. Nothing is stored on a server in this prototype.',
  route: '/welcome',
}

const TEN: ChecklistStep[] = [
  { id: 'login', at: '0:00', title: 'Log in with one click', action: 'Use demo account, then Log in.', say: 'Farmers lose crops because disease is spotted late. CropCare gives a first answer from one photo.', route: '/login' },
  { id: 'dashboard', at: '1:00', title: 'Dashboard', action: 'Point at the stats, the recent scans and the alerts strip.', say: 'Everything here is sample data. This is what a returning farmer sees.', route: '/dashboard' },
  { id: 'scan-blight', at: '2:00', title: 'Scan a sample: Tomato leaf', action: 'Click Try a sample on the Tomato leaf. The scan runs by itself.', say: 'Upload, preprocess, run the model, prepare advice. The result is simulated until the model is trained.', route: '/scan' },
  { id: 'result', at: '3:00', title: 'Read the result', action: 'Open the guidance sections. Then Was this correct? > No > Submit feedback.', say: 'Confidence, severity and plain-language advice, with no doses or product names on purpose. Feedback feeds retraining.' },
  { id: 'uncertain', at: '4:00', title: 'Show an uncertain scan', action: 'Back to New Scan, click Try a sample on the blurry photo.', say: 'When the model is unsure it says so and asks for a better photo, rather than guessing.', route: '/scan' },
  { id: 'network', at: '5:00', title: 'Weak connection', action: 'Open the demo panel (Ctrl+Shift+D): set Slow 3G, run a sample, then switch Offline on.', say: 'Farms have poor signal. Scans can be saved and analysed when the connection returns.', panel: true },
  { id: 'history', at: '6:00', title: 'History', action: 'Filter by crop, sort by Confidence, open a row, press Back.', say: 'Filters and sort survive navigation.', route: '/history' },
  { id: 'insights', at: '7:00', title: 'Insights and fields', action: 'Show the charts, then a field page.', say: 'Trends across crops and fields. The Power user scenario shows a late blight outbreak in the last three weeks.', route: '/insights' },
  { id: 'assistant', at: '8:00', title: 'Ask AgriBot', action: 'Click Ask AgriBot and ask how to prevent late blight.', say: 'Scripted answers in this prototype.' },
  { id: 'language', at: '9:00', title: 'Switch language', action: 'Panel > Language > Hindi, then Bengali, then English.', say: 'English, Hindi and Bengali are supported.', panel: true },
  { id: 'wrap', at: '9:30', title: 'Wrap up', action: 'Open About.', say: 'Placeholders stay until the model is trained and expert-reviewed advice is added. Questions?', route: '/about' },
]

const THREE: ChecklistStep[] = [
  { id: 'login', at: '0:00', title: 'Log in and show the dashboard', action: 'Use demo account, then Log in.', say: 'One photo of a leaf gives a first diagnosis.', route: '/login' },
  { id: 'scan-blight', at: '0:30', title: 'Scan a sample: Tomato leaf', action: 'Scan > Try a sample > Tomato leaf. Read the result.', say: 'Disease, confidence, severity and advice in seconds. The result is simulated for now.', route: '/scan' },
  { id: 'uncertain', at: '1:15', title: 'Uncertain scan', action: 'Scan > Try a sample > Blurry, dim photo.', say: 'When unsure, it says so.', route: '/scan' },
  { id: 'history', at: '1:50', title: 'History and insights', action: 'Show History, then Insights.', say: 'Every scan is kept and trends are charted.', route: '/history' },
  { id: 'language', at: '2:25', title: 'Language and close', action: 'Panel > Language > Hindi. Then back to English.', say: 'Available in English, Hindi and Bengali. Thank you.', panel: true },
]

export function buildChecklist(length: ScriptLength, scenario: DemoScenario): ChecklistStep[] {
  const base = length === '3' ? THREE : TEN
  return scenario === 'fresh' ? [welcome, ...base] : base
}
