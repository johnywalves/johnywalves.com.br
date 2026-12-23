import React, { useMemo } from "react"
import PropTypes from "prop-types"
import {
  CartesianGrid,
  Line,
  LineChart as Chart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { formatDate, formatDateFull } from "./utils"

const HEIGHT = 260

const evenly = (min, max, count) =>
  Array.from({ length: count }, (_, i) => min + ((max - min) * i) / (count - 1))

const LineChart = ({
  points,
  average,
  ideal,
  target,
  color,
  formatY,
  label,
}) => {
  const { rows, minX, maxX, minY, maxY } = useMemo(() => {
    const averageByTime = new Map((average || []).map((p) => [p.x, p.y]))
    const hasIdeal = ideal && ideal.length > 1

    const idealAt = (time) => {
      const [from, to] = ideal
      const ratio = to.x === from.x ? 0 : (time - from.x) / (to.x - from.x)
      return from.y + (to.y - from.y) * Math.min(1, Math.max(0, ratio))
    }

    const times = new Set(points.map((p) => p.x))
    if (hasIdeal) ideal.forEach((p) => times.add(p.x))

    const pointByTime = new Map(points.map((p) => [p.x, p.y]))

    const list = [...times]
      .sort((a, b) => a - b)
      .map((x) => ({
        x,
        value: pointByTime.has(x) ? pointByTime.get(x) : null,
        average: averageByTime.has(x) ? averageByTime.get(x) : null,
        ideal: hasIdeal ? idealAt(x) : null,
      }))

    const ys = [
      target,
      ...points.map((p) => p.y),
      ...(hasIdeal ? ideal.map((p) => p.y) : []),
    ]
    const rawMin = Math.min(...ys)
    const rawMax = Math.max(...ys)
    const margin = (rawMax - rawMin) * 0.08 || 1

    return {
      rows: list,
      minX: list[0].x,
      maxX: list[list.length - 1].x,
      minY: rawMin - margin,
      maxY: rawMax + margin,
    }
  }, [points, average, ideal, target])

  const xTicks = evenly(minX, maxX, 4)
  const yTicks = evenly(minY, maxY, 5)

  return (
    <div className="chart" role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height={HEIGHT}>
        <Chart data={rows} margin={{ top: 16, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid
            stroke="var(--texts)"
            strokeOpacity={0.12}
            vertical={false}
          />
          <XAxis
            dataKey="x"
            type="number"
            scale="time"
            domain={[minX, maxX]}
            ticks={xTicks}
            tickFormatter={formatDate}
            tick={{ fill: "var(--texts)", fontSize: 11 }}
            stroke="var(--texts)"
            strokeOpacity={0.3}
          />
          <YAxis
            type="number"
            domain={[minY, maxY]}
            ticks={yTicks}
            tickFormatter={formatY}
            tick={{ fill: "var(--texts)", fontSize: 11 }}
            stroke="var(--texts)"
            strokeOpacity={0.3}
            width={48}
          />
          <Tooltip
            labelFormatter={formatDateFull}
            formatter={(value, name) => [formatY(value), name]}
            contentStyle={{
              background: "var(--background)",
              border: "1px solid var(--highlight)",
              borderRadius: 8,
              color: "var(--texts)",
            }}
            labelStyle={{ color: "var(--texts)" }}
            itemStyle={{ color: "var(--texts)" }}
          />
          <ReferenceLine
            y={target}
            stroke="var(--third)"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            label={{
              value: `meta ${formatY(target)}`,
              position: "insideTopRight",
              fill: "var(--third)",
              fontSize: 11,
            }}
          />
          {ideal && ideal.length > 1 && (
            <Line
              name="Ideal"
              dataKey="ideal"
              stroke="var(--secondary)"
              strokeWidth={1.5}
              strokeDasharray="6 4"
              dot={false}
              activeDot={false}
              isAnimationActive={false}
            />
          )}
          {average && average.length > 1 && (
            <Line
              name="Média 7 dias"
              dataKey="average"
              stroke={color}
              strokeWidth={1.5}
              strokeOpacity={0.5}
              strokeDasharray="2 3"
              dot={false}
              connectNulls
              isAnimationActive={false}
            />
          )}
          <Line
            name="Registro"
            dataKey="value"
            stroke={color}
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: color, stroke: color }}
            activeDot={{ r: 5 }}
            connectNulls
            isAnimationActive={false}
          />
        </Chart>
      </ResponsiveContainer>
    </div>
  )
}

const pointShape = PropTypes.shape({
  x: PropTypes.number.isRequired,
  y: PropTypes.number.isRequired,
})

LineChart.propTypes = {
  points: PropTypes.arrayOf(pointShape).isRequired,
  average: PropTypes.arrayOf(pointShape),
  ideal: PropTypes.arrayOf(pointShape),
  target: PropTypes.number.isRequired,
  color: PropTypes.string.isRequired,
  formatY: PropTypes.func.isRequired,
  label: PropTypes.string.isRequired,
}

export default LineChart
