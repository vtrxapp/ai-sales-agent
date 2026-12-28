"use client"

import { useEffect, useRef, useState } from "react"

import { Disclosure } from "@/components/ui/page"
import { axis, labelledIndexes, linePath, weekLong, weekShort } from "@/lib/chart"

type Series = {
  /** "Sent" */
  name: string
  /** What follows the figure in a sentence: "1 lead", "2 leads". */
  one: string
  many: string
  values: number[]
}

const MARGIN = { top: 16, right: 20, bottom: 32, left: 40 }
const number = (value: number) => value.toLocaleString("en-US")
const say = (series: Series, index: number) =>
  `${number(series.values[index] ?? 0)} ${series.values[index] === 1 ? series.one : series.many}`

/**
 * Something counted week by week, drawn as SVG at the width it really has, so
 * the text is the same size on a phone and a desktop. One series is an ink
 * line over an accent fill. With `problem`, both are columns side by side.
 * The latest week is picked to start with; pointing, tapping or the arrow keys
 * pick another. Every value is also in the table underneath.
 */
export function WeekChart({
  title,
  weeks,
  main,
  problem,
}: {
  title: string
  /** The Monday each week starts on, oldest first: "2026-12-21". */
  weeks: string[]
  main: Series
  /** A second count that means something went wrong, in the problem colour. */
  problem?: Series
}) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(560)
  const last = weeks.length - 1
  // Kept with the weeks it was picked in, so another date range starts on its latest week.
  const shown = weeks.join()
  const [picked, setPicked] = useState<{ index: number; shown: string } | null>(null)
  const active = picked?.shown === shown ? picked.index : last
  const pick = (index: number) => setPicked({ index: Math.min(last, Math.max(0, index)), shown })

  useEffect(() => {
    if (!box.current) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(200, Math.round(entry.contentRect.width))))
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [])

  const height = width > 480 ? 280 : 220
  const plotWidth = width - MARGIN.left - MARGIN.right
  const plotHeight = height - MARGIN.top - MARGIN.bottom
  const floor = MARGIN.top + plotHeight
  const { top, ticks } = axis(Math.max(0, ...main.values, ...(problem?.values ?? [])))
  const y = (value: number) => floor - (value / top) * plotHeight
  // Columns stand in the middle of their week; a line runs from edge to edge.
  const slot = plotWidth / weeks.length
  const x = (index: number) =>
    problem ? MARGIN.left + slot * (index + 0.5) : MARGIN.left + (last > 0 ? (plotWidth * index) / last : plotWidth / 2)
  const column = Math.max(1, Math.min(20, slot * 0.36))
  const line = linePath(main.values.map((value, i) => [x(i), y(value)]))
  const named = labelledIndexes(weeks.length, plotWidth)
  const highest = Math.max(main.values[active] ?? 0, problem?.values[active] ?? 0)
  const below = y(highest) < 80

  const pickAt = (event: React.PointerEvent<HTMLDivElement>) => {
    const left = event.clientX - event.currentTarget.getBoundingClientRect().left - MARGIN.left
    pick(problem ? Math.floor(left / slot) : Math.round((left / plotWidth) * last))
  }

  return (
    <figure className="min-w-0">
      {problem && (
        <figcaption aria-hidden="true" className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-note">
          <span className="inline-flex items-center gap-2">
            <span className="size-3 rounded-[4px] bg-ink" />
            {main.name}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="size-3 rounded-[4px] bg-danger" />
            {problem.name}
          </span>
        </figcaption>
      )}
      <div
        ref={box}
        role="slider"
        tabIndex={0}
        aria-label={`${title}. Use the arrow keys to move between weeks.`}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={active}
        aria-valuetext={`Week of ${weekLong(weeks[active])}: ${say(main, active)}${problem ? `, ${say(problem, active)}` : ""}`}
        onKeyDown={(event) => {
          const to = {
            ArrowLeft: active - 1,
            ArrowDown: active - 1,
            ArrowRight: active + 1,
            ArrowUp: active + 1,
            Home: 0,
            End: last,
          }[event.key]
          if (to === undefined) return
          event.preventDefault()
          pick(to)
        }}
        onPointerMove={pickAt}
        onPointerDown={pickAt}
        className="relative cursor-pointer touch-pan-y rounded-item"
      >
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          aria-hidden="true"
          className="block max-w-full overflow-visible"
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} stroke="var(--hairline)" />
              <text
                x={MARGIN.left - 12}
                y={y(tick)}
                dy="0.32em"
                textAnchor="end"
                className="fill-quiet text-xs tabular-nums"
              >
                {number(tick)}
              </text>
            </g>
          ))}
          {weeks.map(
            (start, index) =>
              named.has(index) && (
                <text
                  key={start}
                  x={x(index)}
                  y={height - 8}
                  textAnchor="middle"
                  className={index === active ? "fill-ink text-xs font-semibold" : "fill-quiet text-xs"}
                >
                  {weekShort(start)}
                </text>
              )
          )}
          {problem ? (
            weeks.map((start, index) => (
              <g key={start} opacity={index === active ? 1 : 0.75}>
                <Column x={x(index) - column - 1} width={column} top={y(main.values[index] ?? 0)} floor={floor} fill="var(--ink)" />
                <Column x={x(index) + 1} width={column} top={y(problem.values[index] ?? 0)} floor={floor} fill="var(--danger)" />
              </g>
            ))
          ) : (
            <>
              <path d={`${line}L${x(last)},${floor}L${x(0)},${floor}Z`} fill="var(--accent)" fillOpacity={0.4} />
              <path
                d={line}
                fill="none"
                stroke="var(--ink)"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx={x(active)}
                cy={y(main.values[active] ?? 0)}
                r={6}
                fill="var(--ink)"
                stroke="var(--card)"
                strokeWidth={3}
              />
            </>
          )}
        </svg>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 w-max rounded-item bg-solid px-3 py-2 text-note text-on-solid"
          style={{
            left: Math.min(Math.max(x(active), 68), width - 68),
            top: y(highest) + (below ? 14 : -14),
            transform: `translate(-50%, ${below ? "0" : "-100%"})`,
          }}
        >
          <p className="text-xs opacity-75">Week of {weekShort(weeks[active])}</p>
          <p className="font-semibold">{say(main, active)}</p>
          {problem && <p className="font-semibold">{say(problem, active)}</p>}
        </div>
      </div>
      <Disclosure title="Show as a table" className="mt-1">
        <table className="w-full text-left text-body tabular-nums">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="border-b border-hairline text-note text-quiet">
              <th scope="col" className="py-2 pr-4 font-medium">
                Week of
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                {main.name}
              </th>
              {problem && (
                <th scope="col" className="py-2 pl-4 text-right font-medium">
                  {problem.name}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {weeks.map((start, index) => (
              <tr key={start} className="border-b border-hairline last:border-0">
                <th scope="row" className="py-2 pr-4 font-medium">
                  {weekLong(start)}
                </th>
                <td className="py-2 text-right">{number(main.values[index] ?? 0)}</td>
                {problem && <td className="py-2 pl-4 text-right">{number(problem.values[index] ?? 0)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </Disclosure>
    </figure>
  )
}

/** Rounded at the top, square where it stands. Nothing at all for zero. */
function Column({ x, width, top, floor, fill }: { x: number; width: number; top: number; floor: number; fill: string }) {
  const tall = floor - top
  if (tall <= 0) return null
  const r = Math.min(4, width / 2, tall)
  return (
    <path
      d={`M${x},${floor}V${top + r}q0,${-r} ${r},${-r}h${width - 2 * r}q${r},0 ${r},${r}V${floor}Z`}
      fill={fill}
    />
  )
}
