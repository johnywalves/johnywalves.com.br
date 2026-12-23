import React from "react"
import PropTypes from "prop-types"

import { GoalCard as Card, ProgressBar } from "./styled"

const GoalCard = ({
  title,
  current,
  start,
  target,
  percent,
  color,
  format,
  unit,
  note,
}) => (
  <Card $color={color}>
    <h3>{title}</h3>
    <strong>
      {current === null ? "—" : format(current)} <small>{unit}</small>
    </strong>
    <ProgressBar
      $color={color}
      $percent={percent}
      role="progressbar"
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Progresso ${title}`}
    >
      <span />
    </ProgressBar>
    <p className="range">
      <span>
        início {format(start)} {unit}
      </span>
      <b>{Math.round(percent)}%</b>
      <span>
        meta {format(target)} {unit}
      </span>
    </p>
    {note && <p className="note">{note}</p>}
  </Card>
)

GoalCard.propTypes = {
  title: PropTypes.string.isRequired,
  current: PropTypes.number,
  start: PropTypes.number.isRequired,
  target: PropTypes.number.isRequired,
  percent: PropTypes.number.isRequired,
  color: PropTypes.string.isRequired,
  format: PropTypes.func.isRequired,
  unit: PropTypes.string.isRequired,
  note: PropTypes.string,
}

export default GoalCard
