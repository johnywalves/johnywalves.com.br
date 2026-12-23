const DAY = 24 * 60 * 60 * 1000

export const toTime = (date) => new Date(`${date}T00:00:00`).getTime()

export const diffDays = (from, to) => Math.round((to - from) / DAY)

export const formatDate = (time) =>
  new Date(time).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })

export const formatDateFull = (time) =>
  new Date(time).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })

export const formatNumber = (value, digits = 1) =>
  value.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })

export const formatMinutes = (value) => {
  const minutes = Math.floor(value)
  const seconds = Math.round((value - minutes) * 60)
  return `${minutes}:${String(seconds).padStart(2, "0")}`
}

export const clamp = (value, min = 0, max = 100) =>
  Math.min(max, Math.max(min, value))

/** Progresso 0-100 entre o valor inicial e a meta (serve para subir ou descer). */
export const progress = (start, target, current) =>
  clamp(((current - start) / (target - start)) * 100)

/** Última entrada que possui o campo informado. */
export const lastWith = (entries, field) =>
  [...entries].reverse().find((entry) => typeof entry[field] === "number")

/** Média móvel simples dos últimos `size` pontos. */
export const movingAverage = (points, size = 7) =>
  points.map((point, index) => {
    const slice = points.slice(Math.max(0, index - size + 1), index + 1)
    return {
      ...point,
      y: slice.reduce((sum, item) => sum + item.y, 0) / slice.length,
    }
  })

/** Ritmo médio (unidade/dia) por regressão linear nos últimos `days` dias. */
export const slopePerDay = (points, days = 14) => {
  if (points.length < 2) return null
  const lastX = points[points.length - 1].x
  const recent = points.filter((point) => point.x >= lastX - days * DAY)
  if (recent.length < 2) return null

  const n = recent.length
  const xs = recent.map((point) => point.x / DAY)
  const ys = recent.map((point) => point.y)
  const meanX = xs.reduce((a, b) => a + b, 0) / n
  const meanY = ys.reduce((a, b) => a + b, 0) / n
  const num = xs.reduce((sum, x, i) => sum + (x - meanX) * (ys[i] - meanY), 0)
  const den = xs.reduce((sum, x) => sum + (x - meanX) ** 2, 0)

  return den === 0 ? null : num / den
}
