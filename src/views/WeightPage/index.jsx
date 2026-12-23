import React, { useEffect, useMemo, useState } from "react"

import data from "src/data/weight.json"

import GoalCard from "./GoalCard"
import LineChart from "./LineChart"
import { Wrapper, Header, Countdown, Grid, Panel, Table, Help } from "./styled"
import {
  toTime,
  diffDays,
  formatDateFull,
  formatNumber,
  formatMinutes,
  progress,
  lastWith,
  movingAverage,
  slopePerDay,
} from "./utils"

const DAY = 24 * 60 * 60 * 1000

const COLORS = {
  weight: "var(--highlight)",
  biceps: "var(--secondary)",
  run10k: "var(--third)",
}

const fmtKg = (v) => formatNumber(v, 1)
const fmtCm = (v) => formatNumber(v, 1)

const WeightPage = () => {
  const [today, setToday] = useState(null)

  useEffect(() => {
    const now = new Date()
    setToday(
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    )
  }, [])

  const { goals, deadline } = data
  const deadlineTime = toTime(deadline)

  const entries = useMemo(
    () => [...data.entries].sort((a, b) => toTime(a.date) - toTime(b.date)),
    []
  )

  const series = (field) =>
    entries
      .filter((entry) => typeof entry[field] === "number")
      .map((entry) => ({ x: toTime(entry.date), y: entry[field] }))

  const startTime = toTime(entries[0].date)

  const ideal = (field) => [
    { x: startTime, y: goals[field].start },
    { x: deadlineTime, y: goals[field].target },
  ]

  const idealAt = (field, time) => {
    const { start, target } = goals[field]
    const ratio = Math.min(
      1,
      Math.max(0, (time - startTime) / (deadlineTime - startTime))
    )
    return start + (target - start) * ratio
  }

  const weightPoints = series("weight")
  const bicepsPoints = series("biceps")
  const runPoints = series("run10k")

  const current = (field) => {
    const last = lastWith(entries, field)
    return last ? last[field] : goals[field].start
  }

  const weight = current("weight")
  const biceps = current("biceps")
  const run10k = current("run10k")

  const lastWeightTime = weightPoints[weightPoints.length - 1].x
  const daysLeft =
    today === null ? null : Math.max(0, diffDays(today, deadlineTime))
  const lost = goals.weight.start - weight
  const remaining = Math.max(0, weight - goals.weight.target)
  const neededPerWeek =
    daysLeft === null
      ? null
      : daysLeft > 0
        ? remaining / (daysLeft / 7)
        : remaining
  const slope = slopePerDay(weightPoints)
  const paceWeek = slope === null ? null : -slope * 7
  const projection =
    slope !== null && slope < 0 && remaining > 0
      ? lastWeightTime + (remaining / -slope) * DAY
      : null
  const gap = weight - idealAt("weight", lastWeightTime)

  let weightNote
  if (remaining === 0) weightNote = "Meta atingida!"
  else if (gap <= 0)
    weightNote = `${formatNumber(-gap)} kg à frente do planejado.`
  else weightNote = `${formatNumber(gap)} kg atrás do planejado.`

  const reversed = [...entries].reverse()

  return (
    <Wrapper>
      <Header>
        <div>
          <h1>Controle de Peso</h1>
          <p>
            Meta: {goals.weight.target} kg, bíceps {goals.biceps.target} cm e 10
            km em {goals.run10k.target} min até {formatDateFull(deadlineTime)}.
          </p>
        </div>
        <Countdown>
          <div>
            <strong>{daysLeft === null ? "—" : daysLeft}</strong>
            <small>dias restantes</small>
          </div>
          <div>
            <strong>{formatNumber(remaining)} kg</strong>
            <small>a perder</small>
          </div>
        </Countdown>
      </Header>

      <Grid>
        <GoalCard
          title="Peso"
          current={weight}
          start={goals.weight.start}
          target={goals.weight.target}
          percent={progress(goals.weight.start, goals.weight.target, weight)}
          color={COLORS.weight}
          format={fmtKg}
          unit="kg"
          note={weightNote}
        />
        <GoalCard
          title="Bíceps"
          current={biceps}
          start={goals.biceps.start}
          target={goals.biceps.target}
          percent={progress(goals.biceps.start, goals.biceps.target, biceps)}
          color={COLORS.biceps}
          format={fmtCm}
          unit="cm"
        />
        <GoalCard
          title="10 km"
          current={run10k}
          start={goals.run10k.start}
          target={goals.run10k.target}
          percent={progress(goals.run10k.start, goals.run10k.target, run10k)}
          color={COLORS.run10k}
          format={formatMinutes}
          unit="min"
          note={`Pace ${formatMinutes(run10k / 10)} min/km (meta ${formatMinutes(
            goals.run10k.target / 10
          )}).`}
        />
      </Grid>

      <Grid>
        <Panel>
          <h2>Perdido</h2>
          <strong>{formatNumber(Math.max(0, lost))} kg</strong>
        </Panel>
        <Panel>
          <h2>Necessário por semana</h2>
          <strong>
            {neededPerWeek === null
              ? "—"
              : `${formatNumber(neededPerWeek, 2)} kg`}
          </strong>
        </Panel>
        <Panel>
          <h2>Ritmo (últimos 14 dias)</h2>
          <strong>
            {paceWeek === null ? "—" : `${formatNumber(paceWeek, 2)} kg/sem`}
          </strong>
        </Panel>
        <Panel>
          <h2>Projeção da meta</h2>
          <strong>
            {remaining === 0
              ? "Atingida"
              : projection === null
                ? "—"
                : formatDateFull(projection)}
          </strong>
          {projection !== null && projection > deadlineTime && (
            <small>Depois do prazo. Aumente o ritmo.</small>
          )}
        </Panel>
      </Grid>

      <Panel>
        <h2>Peso (kg)</h2>
        <LineChart
          points={weightPoints}
          average={movingAverage(weightPoints)}
          ideal={ideal("weight")}
          target={goals.weight.target}
          color={COLORS.weight}
          formatY={fmtKg}
          label="Gráfico de peso ao longo do tempo"
        />
        <p className="legend">
          <span>Linha: peso diário</span>
          <span>Pontilhado fino: média de 7 dias</span>
          <span>Tracejado roxo: trajetória ideal até o prazo</span>
        </p>
      </Panel>

      <Grid>
        <Panel>
          <h2>Bíceps (cm)</h2>
          <LineChart
            points={bicepsPoints}
            ideal={ideal("biceps")}
            target={goals.biceps.target}
            color={COLORS.biceps}
            formatY={fmtCm}
            label="Gráfico de bíceps ao longo do tempo"
          />
        </Panel>
        <Panel>
          <h2>Tempo nos 10 km (min)</h2>
          <LineChart
            points={runPoints}
            ideal={ideal("run10k")}
            target={goals.run10k.target}
            color={COLORS.run10k}
            formatY={formatMinutes}
            label="Gráfico do tempo nos 10 km ao longo do tempo"
          />
        </Panel>
      </Grid>

      <Panel>
        <h2>Registros</h2>
        <Table>
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Peso (kg)</th>
                <th>Bíceps (cm)</th>
                <th>10 km (min)</th>
              </tr>
            </thead>
            <tbody>
              {reversed.map((entry) => (
                <tr key={entry.date}>
                  <td>{formatDateFull(toTime(entry.date))}</td>
                  <td>
                    {typeof entry.weight === "number"
                      ? fmtKg(entry.weight)
                      : "—"}
                  </td>
                  <td>
                    {typeof entry.biceps === "number"
                      ? fmtCm(entry.biceps)
                      : "—"}
                  </td>
                  <td>
                    {typeof entry.run10k === "number"
                      ? formatMinutes(entry.run10k)
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Table>
        <Help>
          Para atualizar, adicione uma linha em{" "}
          <code>src/data/weight.json</code> no formato{" "}
          <code>
            {`{ "date": "2027-01-01", "weight": 127.4, "biceps": 42.2, "run10k": 54.5 }`}
          </code>
          . Só <code>date</code> é obrigatório; biceps e run10k podem ficar de
          fora nos dias sem medição (run10k em minutos decimais, 54.5 = 54:30).
        </Help>
      </Panel>
    </Wrapper>
  )
}

export default WeightPage
