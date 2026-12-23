import React from "react"
import { useStaticQuery, graphql } from "gatsby"

import Strings from "components/strings"
import { CardList } from "components/Cards"

import {
  HomeComicsWrapper,
  HomeComicsLink,
  HomeComicsHeader,
  HomeComicsContainer,
  HomeComicsImage,
} from "./styled"

const SectionComics = () => {
  const {
    allMarkdownRemark: { edges },
  } = useStaticQuery(graphql`
    query {
      allMarkdownRemark(
        sort: { frontmatter: { date: DESC } }
        filter: {
          fields: { lang: { eq: "pt" } }
          frontmatter: { published: { ne: false }, category: { eq: "Comic" } }
        }
        limit: 1
      ) {
        edges {
          node {
            frontmatter {
              date(locale: "pt_br", formatString: "DD [de] MMMM [de] YYYY")
              title
              number
              description
              vertical
              transcription
              featuredImage {
                childImageSharp {
                  gatsbyImageData(
                    width: 1200
                    layout: CONSTRAINED
                    placeholder: DOMINANT_COLOR
                    formats: [AUTO, WEBP]
                  )
                }
              }
              featuredImageEn {
                childImageSharp {
                  gatsbyImageData(
                    width: 1200
                    layout: CONSTRAINED
                    placeholder: DOMINANT_COLOR
                    formats: [AUTO, WEBP]
                  )
                }
              }
            }
            fields {
              slug
            }
          }
        }
      }
    }
  `)

  return (
    <HomeComicsWrapper>
      {edges.map(({ node }) => (
        <CardList
          key={node.fields.slug}
          title={Strings.comics.title}
          number={node.frontmatter.number}
          action={Strings.comics.viewAll}
          url="/comics/"
          light
        >
          <li>
            <HomeComicsLink to={node.fields.slug} aria-label="Last Comics">
              <HomeComicsHeader>
                <h3>
                  #{node.frontmatter.number.toString().padStart(3, "0")}
                  <span>●</span>
                  {node.frontmatter.title}
                </h3>
                <small>{node.frontmatter.date}</small>
              </HomeComicsHeader>
              <HomeComicsContainer $vertical={node.frontmatter.vertical}>
                <HomeComicsImage
                  image={
                    (
                      Strings.getLanguage() === "pt"
                        ? node.frontmatter.featuredImage
                        : node.frontmatter.featuredImageEn || node.frontmatter.featuredImage
                    ).childImageSharp.gatsbyImageData
                  }
                  title={node.frontmatter.transcription}
                  alt=""
                />
              </HomeComicsContainer>
            </HomeComicsLink>
          </li>
        </CardList>
      ))}
    </HomeComicsWrapper>
  )
}

export default SectionComics
