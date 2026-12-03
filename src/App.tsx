import { Platform } from 'nitro-ui-core'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentRef } from 'react'
import {
  createBottomTabNavigator, createStackNavigator, NavigationContainer, useNavigation,
  type StackNavigationProp, type TabNavigationProp,
} from 'nitro-ui-navigation'
import { Keyboard, Text, TextInput, View, type TextInputRef } from 'nitro-ui-renderer'
import cloudIcon from './assets/icons/cloud.png'
import searchIcon from './assets/icons/search.png'
import starIcon from './assets/icons/star.png'
import { createCityScreen } from './core/screens/city'
import { createFavoritesScreen } from './core/screens/favorites'
import { createSearchScreen } from './core/screens/search'
import { createWeatherScreen } from './core/screens/weather'
import type { Deps } from './core/deps'
import { parseRoute } from './core/routes'
import type { Screen } from './core/store'
import { device, services } from './device'
import { Button, CityRow, FavoriteCard, ForecastCard, Message, Page, usePalette, white } from './ui/components'
import { strings } from './ui/strings'

const skyHeader = Platform.select({ ios: white, android: undefined })

type Tabs = { Weather: undefined; Search: undefined; Favorites: undefined }
type Routes = { Current: undefined; SearchList: undefined; FavoriteList: undefined; City: { id: string } }
type StackNav = StackNavigationProp<Routes>

const Tab = createBottomTabNavigator<Tabs>()
const Stack = createStackNavigator<Routes>()

function useScreen<S, A extends { type: string }>(
  make: (deps: Deps) => Screen<S, A>,
  appear: A,
) {
  const navigation = useNavigation<StackNav>()
  const [screen] = useState(() => make({
    ...services,
    nav: {
      navigate() {
        navigation.getParent<TabNavigationProp<Tabs>>()?.navigate('Search')
      },
      push(path) { navigation.push('City', { id: path.slice(path.lastIndexOf('/') + 1) }) },
      back() { navigation.goBack() },
    },
  }))
  const state = useSyncExternalStore(screen.subscribe, screen.getState)
  useEffect(() => {
    const focus = () => { void screen.send(appear) }
    const unsubscribe = navigation.addListener('focus', focus)
    if (navigation.isFocused()) focus()
    return unsubscribe
  }, [appear, navigation, screen])
  return { state, send: screen.send, navigation }
}

function useScreenFocus(navigation: StackNav) {
  const [focused, setFocused] = useState(() => navigation.isFocused())
  useEffect(() => {
    const sync = () => setFocused(navigation.isFocused())
    const removeFocus = navigation.addListener('focus', sync)
    const removeBlur = navigation.addListener('blur', sync)
    sync()
    return () => { removeFocus(); removeBlur() }
  }, [navigation])
  return focused
}

const appear = { type: 'Appear' } as const

function Weather() {
  const { state, send, navigation } = useScreen(createWeatherScreen, appear)
  const focused = useScreenFocus(navigation)
  const place = state.status === 'loaded' ? state.place : null
  return (
    <Page isSky focused={focused} code={state.status === 'loaded' ? state.forecast.current.code : undefined}>
      {(state.status === 'idle' || state.status === 'loading') && <Message title={strings.loading} light />}
      {state.status === 'loaded' && (
        <ForecastCard forecast={state.forecast} place={place || strings.myLocation}
          caption={place ? strings.myLocation : undefined} />
      )}
      {state.status === 'permissionDenied' && (
        <Message title={strings.locationOff} detail={strings.allowLocation} light>
          <Button title={state.canAskAgain ? strings.allowAgain : strings.settings}
            onPress={() => void send({ type: state.canAskAgain ? 'Retry' : 'OpenSettings' })} />
          <Button title={strings.findCity} onPress={() => void send({ type: 'OpenSearch' })} />
        </Message>
      )}
      {state.status === 'error' && (
        <Message title={strings.weatherError} detail={state.message} light>
          <Button title={strings.retry} onPress={() => void send({ type: 'Retry' })} />
        </Message>
      )}
    </Page>
  )
}

function Search() {
  const { state, send } = useScreen(createSearchScreen, appear)
  const colors = usePalette()
  const searched = state.query.trim() !== '' && state.status !== 'idle'
  const favorites = useMemo(() => new Set(state.favorites.map((city) => city.id)), [state.favorites])
  const input = useRef<TextInputRef>(null)
  const submit = useCallback(() => {
    if (input.current) void send({ type: 'ChangeQuery', query: input.current.text })
    void Keyboard.dismiss()
    void send({ type: 'Submit' })
  }, [send])

  return (
    <Page>
      <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput ref={input} placeholder={strings.placeholder} defaultValue={state.query}
          layout={{ flex: 1, minHeight: 46, paddingHorizontal: 12 }}
          style={{ background: colors.surface, cornerRadius: 14 }}
          onTextChanged={({ text, markedTextRange }) => {
            if (!markedTextRange) void send({ type: 'ChangeQuery', query: text })
          }} />
        <Button title={strings.search} onPress={submit} />
      </View>
      {!searched && <Message title={strings.findCity} detail={strings.searchHint} />}
      {!searched && state.favorites.map((city) => (
        <CityRow key={city.id} city={city} favorite onPress={() => void send({ type: 'Open', id: city.id })} />
      ))}
      {searched && state.status === 'loading' && <Text color={colors.secondary}>{strings.loading}</Text>}
      {searched && state.status === 'error' && (
        <Message title={strings.searchError} detail={state.error}>
          <Button title={strings.retry} onPress={submit} />
        </Message>
      )}
      {searched && state.status === 'loaded' && (state.results.length ? (
        <>
          <Text color={colors.secondary} fontWeight="semibold">{strings.results}</Text>
          {state.results.map((city) => <CityRow key={city.id} city={city} favorite={favorites.has(city.id)}
            onPress={() => void send({ type: 'Open', id: city.id })} />)}
        </>
      ) : <Message title={strings.noResults} detail={state.query} />)}
    </Page>
  )
}

function City({ route }: { route: { params: Routes['City'] } }) {
  const { state, send, navigation } = useScreen((deps) => createCityScreen(deps, route.params), appear)
  const focused = useScreenFocus(navigation)
  const [writeError, setWriteError] = useState<string>()
  return (
    <Page isSky focused={focused} code={state.status === 'loaded' ? state.forecast.current.code : undefined}>
      {state.status === 'loaded' ? (
        <ForecastCard forecast={state.forecast} place={state.city.name} caption={state.city.region} actions={
          <>
            <View layout={{ alignSelf: 'center' }}>
              <Button title={state.favorite ? `★ ${strings.removeFavorite}` : `☆ ${strings.addFavorite}`}
                onPress={() => {
                  setWriteError(undefined)
                  void send({ type: 'ToggleFavorite' }).catch((error: unknown) => setWriteError(String(error)))
                }} />
            </View>
            {writeError && <Message title={strings.failed} detail={writeError} light />}
          </>
        } />
      ) : state.status === 'error' ? (
        <Message title={strings.weatherError} detail={state.message} light>
          <Button title={strings.retry} onPress={() => void send({ type: 'Retry' })} />
        </Message>
      ) : <Message title={strings.loading} light />}
    </Page>
  )
}

function Favorites() {
  const { state, send } = useScreen(createFavoritesScreen, appear)
  return (
    <Page>
      {state.status === 'loaded' && state.items.length === 0 &&
        <Message title={strings.noFavorites} detail={strings.favoriteHint} />}
      {state.items.map((item) => (
        <FavoriteCard key={item.city.id} item={item} onPress={() => void send({ type: 'Open', id: item.city.id })} />
      ))}
    </Page>
  )
}

function CurrentStack() {
  return (
    <Stack.Navigator initialRouteName="Current">
      <Stack.Screen name="Current" component={Weather} options={{ title: strings.myLocation, headerShown: false }} />
    </Stack.Navigator>
  )
}

function SearchStack() {
  return (
    <Stack.Navigator initialRouteName="SearchList">
      <Stack.Screen name="SearchList" component={Search} options={{ title: strings.search }} />
      <Stack.Screen name="City" component={City} options={{ title: strings.city, headerTintColor: skyHeader }} />
    </Stack.Navigator>
  )
}

function FavoritesStack() {
  return (
    <Stack.Navigator initialRouteName="FavoriteList">
      <Stack.Screen name="FavoriteList" component={Favorites} options={{ title: strings.favorites }} />
      <Stack.Screen name="City" component={City} options={{ title: strings.city, headerTintColor: skyHeader }} />
    </Stack.Navigator>
  )
}

export function App() {
  const navigation = useRef<ComponentRef<typeof NavigationContainer>>(null)
  const onReady = useCallback(() => {
    device.setRouteListener((path) => {
      const nav = navigation.current
      if (!nav) return
      const { tab, cityId } = parseRoute(path)
      const name = tab === 'search' ? 'Search' : tab === 'favorites' ? 'Favorites' : 'Weather'
      if (name === 'Weather') {
        nav.navigate(name)
        return
      }
      const root = nav.getRootState()
      if (!root) return
      const routes = root.routes.map((route) => route.name === name ? {
        ...route,
        state: {
          routes: [
            { name: name === 'Search' ? 'SearchList' : 'FavoriteList' },
            ...(cityId ? [{ name: 'City', params: { id: cityId } }] : []),
          ],
        },
      } : route)
      nav.resetRoot({ ...root, routes, index: routes.findIndex((route) => route.name === name) })
    })
  }, [])
  useEffect(() => () => device.setRouteListener(undefined), [])
  return (
    <NavigationContainer ref={navigation} onReady={onReady}>
      <Tab.Navigator initialRouteName="Weather">
        <Tab.Screen name="Weather" component={CurrentStack} options={{ title: strings.weather, tabBarIcon: Platform.select({ ios: { sfSymbol: 'cloud.sun' }, android: cloudIcon }) }} />
        <Tab.Screen name="Search" component={SearchStack} options={{ title: strings.search, tabBarIcon: Platform.select({ ios: { sfSymbol: 'magnifyingglass' }, android: searchIcon }) }} />
        <Tab.Screen name="Favorites" component={FavoritesStack} options={{ title: strings.favorites, tabBarIcon: Platform.select({ ios: { sfSymbol: 'star' }, android: starIcon }) }} />
      </Tab.Navigator>
    </NavigationContainer>
  )
}
