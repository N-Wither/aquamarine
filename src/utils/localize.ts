export type LanguageMap = Record<string, Record<string, string>> & {default: Record<string, string>}
export type LanguageSource = 'navigator' | 'document'

export function createLocalizer(
  languageMap: LanguageMap,
  subjectTo: LanguageSource = 'navigator',
) {
  let lang = 'default'

  if (subjectTo == 'navigator') {
    lang =
      navigator?.language.toLowerCase() ??
      document.documentElement?.lang.toLowerCase()
  } else if (subjectTo == 'document') {
    lang =
      document.documentElement?.lang.toLowerCase() ??
      navigator?.language.toLowerCase()
  } else {
    throw new TypeError('"subjectTo" must be "navigator" or "document"!')
  }

  const tables = Object.entries(languageMap)
    .map(([tag, translations]) => ({ tag: tag.toLowerCase(), translations }))
    .sort((a, b) => a.tag.split('-').length - b.tag.split('-').length)

  let table: Record<string, string> | undefined
  while (lang) {
    const match = tables.find(({ tag }) => tag === lang) ??
      tables.find(({ tag }) => tag !== 'default' && tag.startsWith(`${lang}-`))
    if (match) {
      table = match.translations
      break
    }
    lang = lang.slice(0, Math.max(0, lang.lastIndexOf('-')))
  }

  return function (key: string, fallback?: string) {
    if (fallback == undefined) {
      if ('default' in languageMap) {
        fallback = languageMap?.default[key]
      } else fallback = key
    }
    if (table == undefined) return fallback
    return table[key] || fallback
  }
}
