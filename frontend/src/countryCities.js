const countryCodes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ')
const names = new Intl.DisplayNames(['en'], { type: 'region' })
const preferredNames = { GB: 'United Kingdom', US: 'United States', KR: 'South Korea', CN: 'China' }

export const countries = countryCodes.map((code) => ({ code, name: preferredNames[code] || names.of(code) }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'))

export function countryName(code) {
  return countries.find((country) => country.code === code)?.name || ''
}

// Curated tourist popularity order, with the most familiar destinations first.
export const popularCities = {
  MY: ['Kuala Lumpur', 'George Town', 'Melaka', 'Kota Kinabalu', 'Johor Bahru', 'Kuching', 'Ipoh', 'Kuantan'],
  SG: ['Singapore'],
  TH: ['Bangkok', 'Phuket', 'Chiang Mai', 'Pattaya', 'Krabi', 'Ayutthaya', 'Chiang Rai', 'Hua Hin'],
  ID: ['Denpasar', 'Jakarta', 'Yogyakarta', 'Bandung', 'Surabaya', 'Malang', 'Medan', 'Makassar'],
  CN: ['Beijing', 'Shanghai', 'Xi’an', 'Chengdu', 'Guilin', 'Hangzhou', 'Suzhou', 'Chongqing'],
  JP: ['Tokyo', 'Kyoto', 'Osaka', 'Hiroshima', 'Nara', 'Sapporo', 'Fukuoka', 'Nagoya'],
  KR: ['Seoul', 'Busan', 'Jeju City', 'Incheon', 'Gyeongju', 'Daegu', 'Daejeon', 'Suwon'],
  GB: ['London', 'Edinburgh', 'Manchester', 'Liverpool', 'Bath', 'Oxford', 'York', 'Bristol'],
  FR: ['Paris', 'Nice', 'Lyon', 'Marseille', 'Bordeaux', 'Strasbourg', 'Toulouse', 'Avignon'],
  CH: ['Zurich', 'Lucerne', 'Geneva', 'Bern', 'Interlaken', 'Lausanne', 'Lugano', 'Basel'],
  IT: ['Rome', 'Venice', 'Florence', 'Milan', 'Naples', 'Verona', 'Bologna', 'Pisa'],
  US: ['New York', 'Los Angeles', 'Las Vegas', 'San Francisco', 'Orlando', 'Miami', 'Chicago', 'Washington'],
}

export function cityNameKey(name) {
  return String(name || '').normalize('NFKD').replace(/\p{M}/gu, '').replace(/[’']/g, "'").trim().toLocaleLowerCase('en')
}

export function restoreCitySelection(destinations = []) {
  const entries = destinations.map((value) => {
    if (typeof value !== 'string') return null
    const [name, ...region] = value.split(',').map((part) => part.trim())
    const listedCountries = Object.entries(popularCities).filter(([, cities]) => cities.some((city) => cityNameKey(city) === cityNameKey(name)))
    const country = countries.find((item) => cityNameKey(item.name) === cityNameKey(region.join(', ')))
      || (!region.length && listedCountries.length === 1 ? countries.find((item) => item.code === listedCountries[0][0]) : null)
    return country ? { name, country: country.name, countryCode: country.code, placeId: null, region: null } : null
  })
  const countryCode = entries[0]?.countryCode || ''
  if (!countryCode || entries.length > 3 || entries.some((entry) => entry?.countryCode !== countryCode)) {
    return { countryCode: '', destinations: [] }
  }
  return { countryCode, destinations: entries }
}
