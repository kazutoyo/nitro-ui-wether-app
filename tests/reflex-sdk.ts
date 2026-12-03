import { createHttpApi } from '../src/core/api'
import { sendByName } from '../src/core/inspect'
import { parseRoute, tabs, type WeatherTab } from '../src/core/routes'
import { createCityScreen } from '../src/core/screens/city'
import { createFavoritesScreen } from '../src/core/screens/favorites'
import { createSearchScreen } from '../src/core/screens/search'
import { createWeatherScreen } from '../src/core/screens/weather'
import type { Deps, Permission } from '../src/core/deps'
import cityTokyo from './fixtures/city-1850147.json'
import forecastTokyo from './fixtures/forecast-tokyo.json'
import searchEmpty from './fixtures/search-empty.json'
import searchTokyo from './fixtures/search-tokyo.json'

type Environment = {
  location?: Partial<Permission> & { positionError?: string; place?: string | null; placeError?: string }
  http?: 'fixtures' | 'offline' | { status: number }
  weatherCode?: number
}

type Launch = Environment & { route?: string; favorites?: number[] }

export const TOKYO = {
  id: 1850147, name: '東京都', region: '東京都, 日本', latitude: 35.6895, longitude: 139.69171,
}

const fixtureFetch = async (rawUrl: string, weatherCode?: number) => {
  const url = new URL(rawUrl)
  const ok = (data: unknown) => ({ ok: true, status: 200, json: async () => data })
  switch (url.pathname) {
    case '/v1/search':
      return ok(url.searchParams.get('name') === 'Tokyo' ? searchTokyo : searchEmpty)
    case '/v1/forecast':
      if (weatherCode === undefined) return ok(forecastTokyo)
      return ok({
        ...forecastTokyo,
        current: { ...forecastTokyo.current, weather_code: weatherCode },
        daily: { ...forecastTokyo.daily, weather_code: [weatherCode, ...forecastTokyo.daily.weather_code.slice(1)] },
      })
    case '/v1/get': {
      const city = [cityTokyo, ...searchTokyo.results].find(({ id }) => String(id) === url.searchParams.get('id'))
      if (city) return ok(city)
    }
  }
  throw new Error(`No fixture for ${rawUrl}`)
}

export async function launch(options: Launch = {}) {
  let requests = 0
  let settingsOpened = 0
  let environment = options
  let networkViolations = 0
  const realFetch = globalThis.fetch
  const cities = await Promise.all((options.favorites ?? []).map((id) => createHttpApi(fixtureFetch).city(id)))
  const favorites = new Map(cities.map((city) => [city.id, city]))
  const start = parseRoute(options.route ?? '/')
  let tab = start.tab
  let city: ReturnType<typeof createCityScreen> | undefined
  let cityPath: string
  const coords = { latitude: TOKYO.latitude, longitude: TOKYO.longitude }

  const deps: Deps = {
    api: createHttpApi(async (url) => {
      requests++
      if (environment.http === 'offline') throw new Error('Cannot connect to the network')
      if (typeof environment.http === 'object') {
        return { ok: false, status: environment.http.status, json: async () => ({}) }
      }
      return fixtureFetch(url, environment.weatherCode)
    }),
    location: {
      async requestPermission() {
        return { granted: environment.location?.granted ?? true, canAskAgain: environment.location?.canAskAgain ?? true }
      },
      async getCurrentPosition() {
        if (environment.location?.positionError) throw new Error(environment.location.positionError)
        return coords
      },
      async placeName() {
        if (environment.location?.placeError) throw new Error(environment.location.placeError)
        return environment.location?.place === undefined ? '新宿区' : environment.location.place
      },
      openSettings() { settingsOpened++ },
    },
    favorites: {
      async list() { return [...favorites.values()] },
      async add(city) { favorites.set(city.id, city) },
      async remove(id) { favorites.delete(id) },
    },
    nav: {
      navigate() { tab = 'search'; city = undefined },
      push(path) {
        const id = parseRoute(path).cityId
        if (!id) throw new Error(`Invalid city path: ${path}`)
        cityPath = path
        city = createCityScreen(deps, { id })
      },
      back() { city = undefined },
    },
  }
  const screens = {
    weather: createWeatherScreen(deps),
    search: createSearchScreen(deps),
    favorites: createFavoritesScreen(deps),
  }

  if (start.cityId) deps.nav.push(`/${tab === 'search' ? 'cities' : 'favorites'}/${start.cityId}`)
  const focused = () => city ?? screens[tab]
  const snapshot = () => {
    const screen = focused()
    return {
      name: screen.name,
      path: city ? cityPath : tab === 'weather' ? '/' : `/${tab}`,
      state: screen.getState(),
      actions: [...screen.actions, 'SelectTab'],
      env: { httpRequests: requests, settingsOpened, favorites: [...favorites.keys()], networkViolations },
    }
  }

  async function withoutNetwork<T>(run: () => Promise<T>): Promise<T> {
    globalThis.fetch = Object.assign(async () => {
      networkViolations++
      throw new Error('Network access from the fixture test')
    }, realFetch)
    try {
      const result = await run()
      if (networkViolations) throw new Error('Network access from the fixture test')
      return result
    } finally {
      globalThis.fetch = realFetch
    }
  }

  await withoutNetwork(() => sendByName(focused(), 'Appear'))
  return {
    async ls() { return snapshot() },
    async do(action: string, input: Record<string, unknown> = {}) {
      return withoutNetwork(async () => {
        const previous = focused()
        if (action === 'SelectTab') {
          if (!tabs.includes(input.tab as WeatherTab)) throw new Error('Invalid input for SelectTab')
          tab = input.tab as WeatherTab
          city = undefined
        } else {
          await sendByName(previous, action, input, ['SelectTab'])
        }
        if (focused() !== previous) await sendByName(focused(), 'Appear')
        return snapshot()
      })
    },
    async env(changes: Environment) {
      environment = { ...environment, ...changes, location: { ...environment.location, ...changes.location } }
      return snapshot()
    },
  }
}
