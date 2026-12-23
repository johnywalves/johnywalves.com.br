import React from "react"

import Blueprint from "components/Blueprint"
import Seo from "components/seo"

import WeightPage from "views/WeightPage"

const titlePage = "Controle de Peso"
const descriptionPage =
  "Acompanhamento diário de peso, bíceps e corrida de 10 km até o aniversário"

const Weight = () => {
  return (
    <Blueprint content title={titlePage} description={descriptionPage}>
      <WeightPage />
    </Blueprint>
  )
}

export default Weight

export const Head = ({ location }) => (
  <Seo location={location} title={titlePage} description={descriptionPage} />
)
