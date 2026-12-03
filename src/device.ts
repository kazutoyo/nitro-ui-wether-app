import { WeatherDevice } from 'app-weatherdevice'
import { createHttpApi, type City } from './core/api'
import type { Deps } from './core/deps'

export const device = new WeatherDevice()
export const language = device.language().startsWith('ja') ? 'ja' : 'en'

function readFavorites(): City[] {
  try {
    const cities: unknown = JSON.parse(device.readFavorites())
    return Array.isArray(cities) ? cities : []
  } catch {
    return []
  }
}

export const services: Omit<Deps, 'nav'> = {
  api: createHttpApi(fetch, language),
  location: {
    async requestPermission() {
      const permission = await device.requestPermission()
      return { granted: permission === 'granted', canAskAgain: permission === 'ask' }
    },
    getCurrentPosition: () => device.currentPosition(),
    async placeName(coords) {
      return (await device.placeName(coords)) ?? null
    },
    openSettings: () => device.openSettings(),
  },
  favorites: {
    async list() { return readFavorites() },
    async add(city) {
      const cities = readFavorites()
      if (!cities.some(({ id }) => id === city.id)) {
        device.saveFavorites(JSON.stringify([...cities, city]))
      }
    },
    async remove(id) {
      device.saveFavorites(JSON.stringify(readFavorites().filter((city) => city.id !== id)))
    },
  },
}
