import { stringify } from '../util/underscore'

const rPercentEscapes = /(?:%[0-9A-Fa-f]{2})+/g

export const url_decode = (x: string) => stringify(x)
  .replace(/\+/g, ' ')
  .replace(rPercentEscapes, decodeURIComponent)
export const url_encode = (x: string) => encodeURIComponent(stringify(x)).replace(/%20/g, '+')
export const cgi_escape = (x: string) => encodeURIComponent(stringify(x))
  .replace(/%20/g, '+')
  .replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())
export const uri_escape = (x: string) => encodeURI(stringify(x))
  .replace(/%5B/g, '[')
  .replace(/%5D/g, ']')

const rSlugifyDefault = /[^\p{M}\p{L}\p{Nd}]+/ug
const rSlugifyReplacers = {
  'raw': /\s+/g,
  'default': rSlugifyDefault,
  'pretty': /[^\p{M}\p{L}\p{Nd}._~!$&'()+,;=@]+/ug,
  'ascii': /[^A-Za-z0-9]+/g,
  'latin': rSlugifyDefault,
  'none': null
}

export function slugify (str: string, mode: keyof typeof rSlugifyReplacers = 'default', cased = false): string {
  str = stringify(str)

  const replacer = rSlugifyReplacers[mode]
  if (replacer) {
    if (mode === 'latin') str = removeAccents(str)
    str = str.replace(replacer, '-').replace(/^-|-$/g, '')
  }

  return cased ? str : str.toLowerCase()
}

function removeAccents (str: string): string {
  return str.replace(/[àáâãäå]/g, 'a')
    .replace(/[ÀÁÂÃÄÅ]/g, 'A')
    .replace(/[æ]/g, 'ae')
    .replace(/[Æ]/g, 'AE')
    .replace(/[ç]/g, 'c')
    .replace(/[Ç]/g, 'C')
    .replace(/[èéêë]/g, 'e')
    .replace(/[ÈÉÊË]/g, 'E')
    .replace(/[ìíîï]/g, 'i')
    .replace(/[ÌÍÎÏ]/g, 'I')
    .replace(/[ð]/g, 'd')
    .replace(/[Ð]/g, 'D')
    .replace(/[ñ]/g, 'n')
    .replace(/[Ñ]/g, 'N')
    .replace(/[òóôõöø]/g, 'o')
    .replace(/[ÒÓÔÕÖØ]/g, 'O')
    .replace(/[ùúûü]/g, 'u')
    .replace(/[ÙÚÛÜ]/g, 'U')
    .replace(/[ýÿ]/g, 'y')
    .replace(/[ÝŸ]/g, 'Y')
    .replace(/[ß]/g, 'ss')
    .replace(/[ẞ]/g, 'SS')
    .replace(/[œ]/g, 'oe')
    .replace(/[Œ]/g, 'OE')
    .replace(/[þ]/g, 'th')
    .replace(/[Þ]/g, 'TH')
}
