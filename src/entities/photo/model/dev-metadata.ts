export interface DevPhotoMetadata {
  description: string
  rating: number
  make: string
  model: string
  lensModel: string
  focalLength: number
  focalLength35mm: number
  fNumber: number
  iso: number
  exposureTime: number
  exposureCompensation: number
  latitude: number
  longitude: number
  gpsAltitude: number
  country: string
  countryCode: string
  region: string
  city: string
  district: string
  fullAddress: string
  placeFormatted: string
}

interface Place {
  city: string
  region: string
  country: string
  countryCode: string
  district: string
  latitude: number
  longitude: number
  altitude: number
}

interface Kit {
  make: string
  model: string
  lensModel: string
  focalLength: number
  focalLength35mm: number
  fNumber: number
  iso: number
  exposureDenominator: number
  exposureCompensation: number
}

const places: Place[] = [
  {
    city: 'Kunming',
    region: 'Yunnan',
    country: 'China',
    countryCode: 'CN',
    district: 'Cuihu',
    latitude: 25.0464,
    longitude: 102.7094,
    altitude: 1892,
  },
  {
    city: 'Dali',
    region: 'Yunnan',
    country: 'China',
    countryCode: 'CN',
    district: 'Erhai',
    latitude: 25.6065,
    longitude: 100.2676,
    altitude: 1976,
  },
  {
    city: 'Lijiang',
    region: 'Yunnan',
    country: 'China',
    countryCode: 'CN',
    district: 'Old Town',
    latitude: 26.8721,
    longitude: 100.2299,
    altitude: 2418,
  },
  {
    city: 'Chengdu',
    region: 'Sichuan',
    country: 'China',
    countryCode: 'CN',
    district: 'Jinjiang',
    latitude: 30.657,
    longitude: 104.0657,
    altitude: 506,
  },
  {
    city: 'Shanghai',
    region: 'Shanghai',
    country: 'China',
    countryCode: 'CN',
    district: 'The Bund',
    latitude: 31.2304,
    longitude: 121.4737,
    altitude: 4,
  },
  {
    city: 'Beijing',
    region: 'Beijing',
    country: 'China',
    countryCode: 'CN',
    district: 'Dongcheng',
    latitude: 39.9042,
    longitude: 116.4074,
    altitude: 44,
  },
  {
    city: 'Hangzhou',
    region: 'Zhejiang',
    country: 'China',
    countryCode: 'CN',
    district: 'West Lake',
    latitude: 30.2486,
    longitude: 120.1485,
    altitude: 10,
  },
  {
    city: 'Kyoto',
    region: 'Kyoto',
    country: 'Japan',
    countryCode: 'JP',
    district: 'Higashiyama',
    latitude: 35.0036,
    longitude: 135.7788,
    altitude: 45,
  },
  {
    city: 'Tokyo',
    region: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    district: 'Shibuya',
    latitude: 35.6595,
    longitude: 139.7004,
    altitude: 38,
  },
  {
    city: 'Paris',
    region: 'Île-de-France',
    country: 'France',
    countryCode: 'FR',
    district: 'Le Marais',
    latitude: 48.8566,
    longitude: 2.3522,
    altitude: 35,
  },
  {
    city: 'London',
    region: 'England',
    country: 'United Kingdom',
    countryCode: 'GB',
    district: 'South Bank',
    latitude: 51.5074,
    longitude: -0.1278,
    altitude: 11,
  },
  {
    city: 'Rome',
    region: 'Lazio',
    country: 'Italy',
    countryCode: 'IT',
    district: 'Trastevere',
    latitude: 41.8894,
    longitude: 12.4706,
    altitude: 21,
  },
  {
    city: 'Reykjavík',
    region: 'Capital Region',
    country: 'Iceland',
    countryCode: 'IS',
    district: 'Harbour',
    latitude: 64.1466,
    longitude: -21.9426,
    altitude: 15,
  },
  {
    city: 'New York',
    region: 'New York',
    country: 'United States',
    countryCode: 'US',
    district: 'Brooklyn',
    latitude: 40.6782,
    longitude: -73.9442,
    altitude: 18,
  },
  {
    city: 'San Francisco',
    region: 'California',
    country: 'United States',
    countryCode: 'US',
    district: 'North Beach',
    latitude: 37.806,
    longitude: -122.4103,
    altitude: 16,
  },
  {
    city: 'Cusco',
    region: 'Cusco',
    country: 'Peru',
    countryCode: 'PE',
    district: 'San Blas',
    latitude: -13.5167,
    longitude: -71.9785,
    altitude: 3399,
  },
]

const kits: Kit[] = [
  {
    make: 'NIKON CORPORATION',
    model: 'NIKON Z f',
    lensModel: 'NIKKOR Z 40mm f/2',
    focalLength: 40,
    focalLength35mm: 40,
    fNumber: 2,
    iso: 200,
    exposureDenominator: 500,
    exposureCompensation: 0,
  },
  {
    make: 'FUJIFILM',
    model: 'X100VI',
    lensModel: 'FUJINON 23mm f/2',
    focalLength: 23,
    focalLength35mm: 35,
    fNumber: 2,
    iso: 320,
    exposureDenominator: 250,
    exposureCompensation: 0.3,
  },
  {
    make: 'SONY',
    model: 'ILCE-7CM2',
    lensModel: 'FE 35mm F1.4 GM',
    focalLength: 35,
    focalLength35mm: 35,
    fNumber: 1.4,
    iso: 100,
    exposureDenominator: 1000,
    exposureCompensation: -0.3,
  },
  {
    make: 'Leica Camera AG',
    model: 'LEICA Q3',
    lensModel: 'Summilux 28mm f/1.7 ASPH',
    focalLength: 28,
    focalLength35mm: 28,
    fNumber: 1.7,
    iso: 160,
    exposureDenominator: 320,
    exposureCompensation: 0.7,
  },
  {
    make: 'RICOH IMAGING COMPANY, LTD.',
    model: 'RICOH GR IIIx',
    lensModel: 'GR LENS 26.1mm f/2.8',
    focalLength: 26.1,
    focalLength35mm: 40,
    fNumber: 2.8,
    iso: 400,
    exposureDenominator: 125,
    exposureCompensation: -0.7,
  },
]

const captions = [
  (place: Place) => `Late light over ${place.city}`,
  (place: Place) => `A quiet corner of ${place.district}, ${place.city}`,
  (place: Place) => `After the rain in ${place.city}`,
  (place: Place) => `Morning haze above ${place.city}`,
]

function hash(value: string) {
  let result = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index)
    result = Math.imul(result, 16777619)
  }
  return result >>> 0
}

function unit(seed: string) {
  return (hash(seed) % 10000) / 10000
}

export function devPhotoMetadata(fileName: string): DevPhotoMetadata {
  const place = places[hash(fileName) % places.length] ?? places[0]
  const kit = kits[hash(`${fileName}:kit`) % kits.length] ?? kits[0]
  if (!place || !kit) {
    throw new Error('Mock photo metadata is not configured')
  }
  const latitude = place.latitude + (unit(`${fileName}:lat`) - 0.5) * 0.04
  const longitude = place.longitude + (unit(`${fileName}:lng`) - 0.5) * 0.04
  const altitude = Math.round(
    place.altitude + (unit(`${fileName}:alt`) - 0.5) * 24,
  )
  const rating = 1 + (hash(`${fileName}:rating`) % 5)
  const description =
    captions[hash(`${fileName}:caption`) % captions.length]?.(place) ??
    place.city
  const fullAddress = `${place.district}, ${place.city}, ${place.region}, ${place.country}`

  return {
    description,
    rating,
    make: kit.make,
    model: kit.model,
    lensModel: kit.lensModel,
    focalLength: kit.focalLength,
    focalLength35mm: kit.focalLength35mm,
    fNumber: kit.fNumber,
    iso: kit.iso,
    exposureTime: 1 / kit.exposureDenominator,
    exposureCompensation: kit.exposureCompensation,
    latitude,
    longitude,
    gpsAltitude: altitude,
    country: place.country,
    countryCode: place.countryCode,
    region: place.region,
    city: place.city,
    district: place.district,
    fullAddress,
    placeFormatted: `${place.city}, ${place.region}`,
  }
}
