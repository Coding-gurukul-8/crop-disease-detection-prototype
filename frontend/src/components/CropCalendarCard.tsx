import { CalendarDays } from 'lucide-react'

interface Props { crops: string[] }

const GUIDANCE: Record<string, { sow: string; grow: string; harvest: string }> = {
  tomato: { sow: 'Jun–Jul / Oct–Nov', grow: 'Aug–Oct / Nov–Feb', harvest: 'Oct–Dec / Jan–Mar' },
  // GENERAL guidance for the demo (eastern India, approximate). Verify with a local agricultural officer.
  orange: { sow: 'Perennial tree: plant Jun–Aug', grow: 'Year-round care', harvest: 'Varies by variety (often winter)' },
  soybean: { sow: 'Jun–Jul (monsoon)', grow: 'Jul–Sep', harvest: 'Oct–Nov' },
  peach: { sow: 'Perennial tree: plant in winter dormancy', grow: 'Year-round care', harvest: 'Late spring–summer (varies)' },
  squash: { sow: 'Feb–Mar / Jun–Jul', grow: 'Mar–May / Jul–Aug', harvest: 'Apr–Jun / Aug–Sep' },
  potato: { sow: 'Oct–Nov', grow: 'Nov–Jan', harvest: 'Jan–Mar' },
  pepper: { sow: 'Jun–Jul / Oct–Nov', grow: 'Aug–Oct / Nov–Feb', harvest: 'Oct–Dec / Jan–Mar' },
  'bell pepper': { sow: 'Jun–Jul / Oct–Nov', grow: 'Aug–Oct / Nov–Feb', harvest: 'Oct–Dec / Jan–Mar' }
}

function getGuidance(crop: string) {
  const key = crop.toLowerCase()
  return GUIDANCE[key] ?? {
    sow: 'Varies by region',
    grow: 'Follow local crop calendar',
    harvest: 'Depends on variety'
  }
}

export default function CropCalendarCard({ crops }: Props) {
  return (
    <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <CalendarDays size={19} className="text-primary-600" aria-hidden="true" />
        <h2 className="font-semibold text-ink">Crop calendar</h2>
      </div>
      <p className="mt-1 text-xs text-ink-muted">General seasonal guidance · not location-specific advice</p>
      {crops.length === 0 ? (
        <p className="mt-4 text-sm text-ink-muted">Choose preferred crops in your <a href="/profile" className="font-medium text-primary-700 underline dark:text-primary-300">profile</a> to see their seasonal timeline.</p>
      ) : (
        <div className="mt-4 space-y-4">
          {crops.map((crop) => {
            const guidance = getGuidance(crop)
            return (
              <div key={crop}>
                <p className="mb-2 text-sm font-semibold text-ink">{crop}</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ['Sowing', guidance.sow, 'bg-primary-500'],
                    ['Growing', guidance.grow, 'bg-success-500'],
                    ['Harvest', guidance.harvest, 'bg-warning-500']
                  ].map(([label, value, color]) => (
                    <div key={label} className="min-w-0 rounded-lg bg-surface-muted p-2">
                      <div className={`mb-2 h-1.5 rounded-full ${color}`} />
                      <p className="text-xs font-semibold text-ink">{label}</p>
                      <p className="mt-1 text-xs text-ink-muted">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}