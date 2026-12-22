import { getCountries, getCountryCallingCode, type CountryCode } from 'libphonenumber-js'

const names = new Intl.DisplayNames(['en'], { type: 'region' })
const collator = new Intl.Collator('en')
const regionName = (code: string) => names.of(code) ?? code

export const phoneCountries = getCountries()
  .map((code: CountryCode) => ({ code, name: regionName(code), dialCode: getCountryCallingCode(code) }))
  .sort((a, b) => collator.compare(a.name, b.name))

// These regions have no country calling code and can still be birth or residence locations.
export const locationCountries = [...new Set([...phoneCountries.map(({ code }) => code), 'AQ', 'BV', 'GS', 'HM', 'PN', 'TF', 'UM'])]
  .map((code) => ({ code, name: regionName(code) }))
  .sort((a, b) => collator.compare(a.name, b.name))
