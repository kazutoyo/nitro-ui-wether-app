import { language } from '../device'

const en = {
  weather: 'Weather', search: 'Search', favorites: 'Favorites', city: 'City',
  myLocation: 'My Location', today: 'Today', forecast: '7-Day Forecast',
  locationOff: 'Location Access Is Off',
  allowLocation: 'Allow location access to see the weather where you are.',
  allowAgain: 'Allow Again', settings: 'Open Settings', findCity: 'Search for a City',
  weatherError: "Couldn't Load the Weather", retry: 'Try Again', loading: 'Loading…',
  placeholder: 'City name (e.g. Tokyo)', searchHint: 'Search by city name to see its weather.',
  searchError: 'Search Failed', noResults: 'No Results', results: 'Results',
  noFavorites: 'No Favorites Yet', favoriteHint: 'Tap ☆ on a city to add it here.',
  addFavorite: 'Add Favorite', removeFavorite: 'Remove Favorite', failed: "Couldn't load",
}
const ja: typeof en = {
  weather: '天気', search: '検索', favorites: 'お気に入り', city: '都市',
  myLocation: '現在地', today: '今日', forecast: '7日間の予報',
  locationOff: '位置情報が許可されていません',
  allowLocation: '現在地の天気を表示するには、位置情報の利用を許可してください。',
  allowAgain: 'もう一度許可する', settings: '設定を開く', findCity: '都市を検索する',
  weatherError: '天気を取得できませんでした', retry: '再試行', loading: '読み込み中…',
  placeholder: '都市名（例：Tokyo）', searchHint: '都市名で検索して、天気を見られます。',
  searchError: '検索できませんでした', noResults: '検索結果がありません', results: '検索結果',
  noFavorites: 'お気に入りはまだありません', favoriteHint: '都市の詳細で ☆ を押すと、ここに並びます。',
  addFavorite: 'お気に入りに追加', removeFavorite: 'お気に入りから削除', failed: '取得できませんでした',
}
export const strings = language === 'ja' ? ja : en

const conditions = [
  [0, '☀️', 'Clear', '快晴'],
  [2, '🌤️', 'Sunny', '晴れ'],
  [3, '☁️', 'Cloudy', 'くもり'],
  [48, '🌫️', 'Fog', '霧'],
  [57, '🌧️', 'Drizzle', '霧雨'],
  [67, '🌧️', 'Rain', '雨'],
  [77, '🌨️', 'Snow', '雪'],
  [82, '🌦️', 'Showers', 'にわか雨'],
  [86, '🌨️', 'Snow Showers', 'にわか雪'],
  [Infinity, '⛈️', 'Thunderstorm', '雷雨'],
] as const

export function condition(code: number) {
  const [, icon, en, ja] = conditions.find(([max]) => code <= max) ?? conditions[9]
  return { icon, label: language === 'ja' ? ja : en }
}

export const degrees = (value: number) => `${Math.sign(value) * Math.round(Math.abs(value))}°`

export function highLow(max: number, min: number) {
  return language === 'ja'
    ? `最高 ${degrees(max)}　最低 ${degrees(min)}`
    : `H:${degrees(max)}  L:${degrees(min)}`
}
