import { graphql } from "gatsby"

import useLanguage from "utils/useLanguage"

/**
 * Campos da tradução (posts/en) de um artigo. Use `...PostTranslation` no
 * nó do markdown e passe o nó por `localizePost` para exibir em inglês.
 */
export const query = graphql`
  fragment PostTranslation on MarkdownRemark {
    en {
      timeToRead
      frontmatter {
        date(locale: "en", formatString: "MMMM DD, YYYY")
        title
        description
        tags
      }
    }
  }
`

const categoryNames = {
  "Bem-estar": "Well-being",
  "Boas práticas": "Best practices",
}

export const localizeCategory = (category, language) =>
  language === "en" ? (categoryNames[category] ?? category) : category

/**
 * Devolve o nó do artigo com os textos em inglês quando o idioma é "en" e
 * existe tradução; caso contrário mantém o original em português.
 */
export const localizePost = (node, language) => {
  if (language !== "en" || !node?.en) {
    return node
  }

  const { frontmatter, timeToRead } = node.en
  const translated = Object.fromEntries(
    Object.entries(frontmatter ?? {}).filter(([, value]) => value != null)
  )

  return {
    ...node,
    timeToRead: timeToRead ?? node.timeToRead,
    frontmatter: {
      ...node.frontmatter,
      ...translated,
      category: localizeCategory(node.frontmatter.category, language),
    },
  }
}

const useLocalizedPost = () => {
  const language = useLanguage()

  return {
    language,
    localize: (node) => localizePost(node, language),
    localizeCategory: (category) => localizeCategory(category, language),
  }
}

export default useLocalizedPost
