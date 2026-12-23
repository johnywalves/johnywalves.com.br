import React from "react"
import PropTypes from "prop-types"

import { formatDate } from "./utils"

const WIDTH = 640
const HEIGHT = 260
const PAD = { top: 16, right: 16, bottom: 28, left: 44 }

const LineChart = ({
  points,
  average,
  ideal,
  target,
  color,
  formatY,
  label,
}) => {
  const all = [...points, ...(ideal || []), ...(average || [])]
  const xs = all.map((p) => p.x)
  const ys = [...all.map((p) => p.y), target]

  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const rawMinY = Math.min(...ys)
  const rawMaxY = Math.max(...ys)
  const margin = (rawMaxY - rawMinY) * 0.08 || 1
  const minY = rawMinY - margin
  const maxY = rawMaxY + margin

  const innerW = WIDTH - PAD.left - PAD.right
  const innerH = HEIGHT - PAD.top - PAD.bottom

  const sx = (x) =>
    PAD.left +
    (maxX === minX ? innerW / 2 : ((x - minX) / (maxX - minX)) * innerW)
  const sy = (y) => PAD.top + (1 - (y - minY) / (maxY - minY)) * innerH

  const path = (list) =>
    list.map((p, i) => `${i ? "L" : "M"}${sx(p.x)},${sy(p.y)}`).join(" ")

  const yTicks = Array.from(
    { length: 5 },
    (_, i) => minY + ((maxY - minY) * i) / 4
  )
  const xTicks = Array.from(
    { length: 4 },
    (_, i) => minX + ((maxX - minX) * i) / 3
  )

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={label}
      preserveAspectRatio="xMidYMid meet"
    >
      {yTicks.map((tick) => (
        <g key={tick}>
          <line
            x1={PAD.left}
            x2={WIDTH - PAD.right}
            y1={sy(tick)}
            y2={sy(tick)}
            className="grid"
          />
          <text x={PAD.left - 6} y={sy(tick) + 4} textAnchor="end">
            {formatY(tick)}
          </text>
        </g>
      ))}

      {xTicks.map((tick) => (
        <text key={tick} x={sx(tick)} y={HEIGHT - 8} textAnchor="middle">
          {formatDate(tick)}
        </text>
      ))}

      <line
        x1={PAD.left}
        x2={WIDTH - PAD.right}
        y1={sy(target)}
        y2={sy(target)}
        className="target"
      />
      <text
        x={WIDTH - PAD.right}
        y={sy(target) - 5}
        textAnchor="end"
        className="target-label"
      >
        meta {formatY(target)}
      </text>

      {ideal && ideal.length > 1 && (
        <path d={path(ideal)} className="ideal" fill="none" />
      )}

      {average && average.length > 1 && (
        <path
          d={path(average)}
          stroke={color}
          className="average"
          fill="none"
        />
      )}

      {points.length > 1 && (
        <path d={path(points)} stroke={color} className="line" fill="none" />
      )}

      {points.map((p) => (
        <circle key={p.x} cx={sx(p.x)} cy={sy(p.y)} r="3.5" fill={color}>
          <title>{`${formatDate(p.x)}: ${formatY(p.y)}`}</title>
        </circle>
      ))}
    </svg>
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
