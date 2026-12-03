import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/WeatherDevice'

export interface Coordinates {
  latitude: number
  longitude: number
}

@iOS({ language: 'swift', implementation: { className: 'HybridWeatherDevice' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridWeatherDevice' } })
export declare class WeatherDevice extends HybridObject {
  public constructor()
  language(): string
  requestPermission(): Promise<string>
  currentPosition(): Promise<Coordinates>
  placeName(coords: Coordinates): Promise<string | undefined>
  openSettings(): void
  setRouteListener(listener?: (path: string) => void): void
  readFavorites(): string
  saveFavorites(json: string): void
}
