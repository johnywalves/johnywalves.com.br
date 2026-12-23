import { useEffect, useState } from "react"

import Strings from "components/strings"

const DEFAULT_LANGUAGE = "pt"

/**
 * Idioma da interface. Começa no padrão para o HTML estático (SSR) e a
 * hidratação coincidirem, depois troca para o idioma do navegador.
 */
const useLanguage = () => {
  const [language, setLanguage] = useState(DEFAULT_LANGUAGE)

  useEffect(() => {
    setLanguage(Strings.getLanguage())
  }, [])

  return language
}

export default useLanguage
