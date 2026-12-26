import { useState } from "react"
import { money, shortDate } from "../../shared/lib/format"

const DAYS = 30
const DAY = 24 * 60 * 60 * 1000

/** The server only sends days with sales; the empty ones have to be drawn too. Days are in Indian time. */
const fillDays = (daily) => {
  const byDay = new Map(daily.map(({ day, revenue }) => [day, revenue]))
  return Array.from({ length: DAYS }, (_, index) => {
    const day = new Date(Date.now() - (DAYS - 1 - index) * DAY).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
    return { day, revenue: byDay.get(day) || 0 }
  })
}

/** Rounds the top of the scale up to 1, 2 or 5 times a power of ten. */
const niceMax = (value) => {
  const unit = 10 ** Math.floor(Math.log10(value || 1))
  return [1, 2, 5, 10].find((step) => step * unit >= value) * unit
}

const SalesChart = ({ daily, currency }) => {
  const [active, setActive] = useState(null)
  const days = fillDays(daily)
  const max = niceMax(Math.max(...days.map((entry) => entry.revenue)))
  const shown = days[active]

  return (
    <figure>
      <figcaption className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">Sales, last {DAYS} days</h2>
        <p className="text-sm text-concrete" aria-live="polite">
          {shown ? <>{shortDate(shown.day)}: <strong className="text-ink">{money(shown.revenue, currency)}</strong></> : "Point at a day for its total"}
        </p>
      </figcaption>

      <div className="grid grid-cols-[auto_1fr] gap-x-3 text-xs text-concrete tabular-nums">
        <div className="flex h-52 flex-col justify-between text-right" aria-hidden="true">
          {[max, max / 2, 0].map((tick) => <span key={tick} className="-my-2">{money(tick, currency)}</span>)}
        </div>
        <div className="relative h-52" onPointerLeave={() => setActive(null)}>
          {[0, 50].map((top) => <span key={top} className="absolute inset-x-0 h-px bg-line" style={{ top: `${top}%` }} />)}
          <div className="absolute inset-0 flex border-b border-concrete">
            {days.map((entry, index) => (
              // The whole column reacts, not just the bar, so quiet days are easy to hit
              <button
                key={entry.day} type="button" tabIndex={-1} aria-hidden="true"
                className="flex h-full flex-1 cursor-default items-end justify-center px-px" onPointerEnter={() => setActive(index)} onClick={() => setActive(index)}
              >
                <span
                  className={`w-full max-w-5 rounded-t transition-[height,background-color] duration-500 ease-out-soft ${active === index ? "bg-ink" : "bg-bronze"}`}
                  style={{ height: `${(entry.revenue / max) * 100}%` }}
                />
              </button>
            ))}
          </div>
        </div>
        <span />
        <div className="mt-2 flex justify-between" aria-hidden="true">
          <span>{shortDate(days[0].day)}</span><span>{shortDate(days[DAYS - 1].day)}</span>
        </div>
      </div>

      <details className="mt-5 text-sm">
        <summary className="link w-fit">Show as a table</summary>
        <table className="mt-3 w-full max-w-sm">
          <thead className="text-left text-concrete"><tr><th className="font-medium">Day</th><th className="text-right font-medium">Sales</th></tr></thead>
          <tbody>
            {days.filter((entry) => entry.revenue > 0).map((entry) => (
              <tr key={entry.day} className="border-t border-line"><td className="py-1.5">{shortDate(entry.day)}</td><td className="text-right tabular-nums">{money(entry.revenue, currency)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}

export default SalesChart
