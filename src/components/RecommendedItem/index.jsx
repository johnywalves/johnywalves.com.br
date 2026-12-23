import React from "react"

import Strings from "components/strings"
import useLocalizedPost from "utils/useLocalizedPost"

import { RecommendedLink, RecommendedCover, RecommendedContent } from "./styled"

const Item = ({ recommended: original }) => {
  const { localize } = useLocalizedPost()
  const recommended = localize(original)
  const {
    frontmatter: { date, title, description, featuredImage },
    fields: { slug },
    timeToRead,
  } = recommended

  return (
    <RecommendedLink to={slug}>
      <RecommendedCover
        image={featuredImage.childImageSharp.gatsbyImageData}
        alt=""
      />
      <RecommendedContent>
        <time>
          {date} <span>●</span> {timeToRead} {Strings.blog.readTime}
        </time>
        <h3>{title}</h3>
        <p>{description}</p>
      </RecommendedContent>
    </RecommendedLink>
  )
}

export default Item
