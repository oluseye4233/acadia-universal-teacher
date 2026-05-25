/**
 * DeepL Pro API client — 25 Tier 1 languages (MVP-MTA-001)
 */

const DEEPL_API = 'https://api.deepl.com/v2'

// Tier 1: 25 languages supported at MVP
export const TIER1_LANGUAGES = [
  { code: 'EN', name: 'English' },
  { code: 'ZH', name: 'Chinese (Simplified)' },
  { code: 'ES', name: 'Spanish' },
  { code: 'AR', name: 'Arabic' },
  { code: 'FR', name: 'French' },
  { code: 'PT', name: 'Portuguese' },
  { code: 'HI', name: 'Hindi' },
  { code: 'BN', name: 'Bengali' },
  { code: 'RU', name: 'Russian' },
  { code: 'JA', name: 'Japanese' },
  { code: 'DE', name: 'German' },
  { code: 'KO', name: 'Korean' },
  { code: 'IT', name: 'Italian' },
  { code: 'TR', name: 'Turkish' },
  { code: 'NL', name: 'Dutch' },
  { code: 'PL', name: 'Polish' },
  { code: 'SV', name: 'Swedish' },
  { code: 'NO', name: 'Norwegian' },
  { code: 'DA', name: 'Danish' },
  { code: 'FI', name: 'Finnish' },
  { code: 'EL', name: 'Greek' },
  { code: 'RO', name: 'Romanian' },
  { code: 'CS', name: 'Czech' },
  { code: 'HU', name: 'Hungarian' },
  { code: 'TL', name: 'Filipino' },
]

export async function translateText(
  text: string,
  targetLang: string,
  sourceLang = 'EN'
): Promise<string> {
  const apiKey = process.env.DEEPL_API_KEY
  if (!apiKey) throw new Error('DEEPL_API_KEY not set')

  const response = await fetch(`${DEEPL_API}/translate`, {
    method: 'POST',
    headers: {
      'Authorization': `DeepL-Auth-Key ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: [text],
      target_lang: targetLang.toUpperCase(),
      source_lang: sourceLang.toUpperCase(),
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`DeepL error: ${err}`)
  }

  const data = await response.json()
  return data.translations[0].text as string
}

export async function translateBatch(
  texts: string[],
  targetLang: string,
  sourceLang = 'EN'
): Promise<string[]> {
  const apiKey = process.env.DEEPL_API_KEY
  if (!apiKey) throw new Error('DEEPL_API_KEY not set')

  const response = await fetch(`${DEEPL_API}/translate`, {
    method: 'POST',
    headers: {
      'Authorization': `DeepL-Auth-Key ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: texts,
      target_lang: targetLang.toUpperCase(),
      source_lang: sourceLang.toUpperCase(),
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`DeepL batch error: ${err}`)
  }

  const data = await response.json()
  return data.translations.map((t: any) => t.text)
}
