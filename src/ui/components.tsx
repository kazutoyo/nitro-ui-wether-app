import { useMemo, type ReactNode } from 'react'
import {
  ScrollView, ScrollViewContent, TapGestureRecognizer, Text, View,
  useColorScheme, useSafeAreaInsets,
} from 'nitro-ui-renderer'
import type { City, Forecast } from '../core/api'
import type { FavoriteItem } from '../core/screens/favorites'
import { WeatherSky } from './WeatherSky'
import { condition, degrees, highLow, strings } from './strings'

export const white = 0xffffffff
const softWhite = 0xffffffe0

export function usePalette() {
  return useColorScheme() === 'dark'
    ? { background: 0x17191fff, surface: 0x242731ff, text: white, secondary: 0xb7c0ceff }
    : { background: 0xf3f5faff, surface: white, text: 0x172233ff, secondary: 0x526274ff }
}

function sky(code = 0) {
  let colors = [0x2973d9ff, 0x6bb8f5ff]
  if (code > 86) colors = [0x21243dff, 0x52547aff]
  else if ((code >= 68 && code <= 77) || code >= 83) colors = [0x617899ff, 0xadbfd9ff]
  else if (code >= 49) colors = [0x334561ff, 0x6b8099ff]
  else if (code >= 3) colors = [0x597394ff, 0x99adc7ff]
  return { type: 'linear-gradient' as const, colors, start: { x: 0, y: 0 }, end: { x: 0, y: 1 } }
}

export function useTap(onTap: () => void) {
  return useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = onTap
    return [tap]
  }, [onTap])
}

export function Button({ title, onPress }: { title: string; onPress: () => void }) {
  const gestures = useTap(onPress)
  return (
    <View layout={{ minHeight: 44, paddingVertical: 12, paddingHorizontal: 16, justifyContent: 'center' }}
      style={{ background: 0x174f98ff, cornerRadius: 16 }} gestureRecognizers={gestures}>
      <Text color={white} fontSize={16} fontWeight="semibold" textAlign="center">{title}</Text>
    </View>
  )
}

export function Page({ children, isSky = false, code, focused = false }: {
  children: ReactNode; isSky?: boolean; code?: number; focused?: boolean
}) {
  const colors = usePalette()
  const insets = useSafeAreaInsets()
  return (
    <View layout={{ flex: 1 }} style={{ background: isSky ? sky(code) : colors.background }}>
      {isSky && focused && code !== undefined && <WeatherSky code={code} />}
      <ScrollView contentInsetAdjustmentBehavior="never">
        <ScrollViewContent layout={{ paddingHorizontal: 16, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16, gap: 14 }}>
          {children}
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}

export function Message({ title, detail, children, light = false }: {
  title: string; detail?: string; children?: ReactNode; light?: boolean
}) {
  const colors = usePalette()
  return (
    <View layout={{ padding: 20, gap: 12 }}
      style={{ background: light ? 0x152d5577 : colors.surface, cornerRadius: 22 }}>
      <Text fontWeight="semibold" fontSize={20} color={light ? white : colors.text} textAlign="center">{title}</Text>
      {detail && <Text fontSize={15} color={light ? softWhite : colors.secondary} textAlign="center">{detail}</Text>}
      {children}
    </View>
  )
}

export function ForecastCard({ forecast, place, caption, actions }: {
  forecast: Forecast
  place: string
  caption?: string
  actions?: ReactNode
}) {
  const current = condition(forecast.current.code)
  const today = forecast.daily[0]
  return (
    <>
      <View layout={{ gap: 6, paddingTop: 28, paddingBottom: 22 }}>
        {caption && <Text color={softWhite} fontSize={15} textAlign="center">{caption}</Text>}
        <Text color={white} fontSize={34} fontWeight="medium" textAlign="center">{place}</Text>
        <Text color={white} fontSize={84} textAlign="center" layout={{ marginTop: 2 }}>
          {`${degrees(forecast.current.temperature)}C`}
        </Text>
        {today && <Text color={white} fontSize={18} textAlign="center">{highLow(today.max, today.min)}</Text>}
        <Text color={white} fontSize={19} fontWeight="medium" textAlign="center" layout={{ marginTop: 2 }}>
          {`${current.icon}  ${current.label}`}
        </Text>
      </View>
      {actions}
      <View layout={{ padding: 16, gap: 4 }} style={{ background: 0x19375b66, cornerRadius: 24 }}>
        <Text color={softWhite} fontSize={14} fontWeight="semibold" layout={{ marginBottom: 6 }}>{strings.forecast}</Text>
        {forecast.daily.map((day, index) => {
          const weather = condition(day.code)
          return (
            <View key={day.date} layout={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36 }}>
              <Text color={white} fontSize={15} layout={{ width: 48 }}>
                {index === 0 ? strings.today : day.date.slice(5).replace('-', '/')}
              </Text>
              <Text color={white} fontSize={18} layout={{ width: 28 }}>{weather.icon}</Text>
              <Text color={softWhite} fontSize={13} layout={{ flex: 1 }}>{weather.label}</Text>
              <Text color={softWhite} textAlign="end" layout={{ width: 36 }}>{degrees(day.min)}</Text>
              <Text color={white} textAlign="end" layout={{ width: 36 }}>{degrees(day.max)}</Text>
            </View>
          )
        })}
      </View>
    </>
  )
}

export function CityRow({ city, favorite, onPress }: { city: City; favorite: boolean; onPress: () => void }) {
  const colors = usePalette()
  const gestures = useTap(onPress)
  return (
    <View gestureRecognizers={gestures} layout={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 }}
      style={{ background: colors.surface, cornerRadius: 14 }}>
      <View layout={{ flex: 1, gap: 3 }}>
        <Text color={colors.text} fontWeight="semibold">{city.name}</Text>
        {city.region !== '' && <Text fontSize={13} color={colors.secondary}>{city.region}</Text>}
      </View>
      {favorite && <Text color={0xb96a00ff}>★</Text>}
    </View>
  )
}

export function FavoriteCard({ item, onPress }: { item: FavoriteItem; onPress: () => void }) {
  const gestures = useTap(onPress)
  const weather = item.current && condition(item.current.code)
  return (
    <View gestureRecognizers={gestures} style={{ background: sky(item.current?.code), cornerRadius: 22 }}
      layout={{ padding: 16, minHeight: 110, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View layout={{ flex: 1, gap: 5 }}>
        <Text color={white} fontSize={20} fontWeight="semibold">{item.city.name}</Text>
        {item.city.region !== '' && <Text color={softWhite} fontSize={13}>{item.city.region}</Text>}
        <Text color={softWhite} fontSize={14}>{weather?.label ?? (item.failed ? strings.failed : strings.loading)}</Text>
      </View>
      {item.current && weather && <View layout={{ alignItems: 'flex-end', gap: 4 }}>
        <Text color={white} fontSize={23}>{weather.icon}</Text>
        <Text color={white} fontSize={38} fontWeight="regular">{degrees(item.current.temperature)}</Text>
      </View>}
    </View>
  )
}
