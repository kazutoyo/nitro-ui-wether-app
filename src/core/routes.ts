export const tabs = ['weather', 'search', 'favorites'] as const
export type WeatherTab = (typeof tabs)[number]
export type WeatherRoute = { tab: WeatherTab; cityId?: string }

export function parseRoute(path: string): WeatherRoute {
  const [section, id] = path.split('/').filter(Boolean)
  const cityId = id !== undefined && /^\d+$/.test(id) && Number.isSafeInteger(Number(id)) ? id : undefined
  if (section === 'cities' && cityId) return { tab: 'search', cityId }
  if (section === 'search') return { tab: 'search' }
  if (section === 'favorites') return { tab: 'favorites', cityId }
  return { tab: 'weather' }
}
