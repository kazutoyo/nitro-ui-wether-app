import { isAbsolute, resolve } from 'node:path'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'

const checkout = process.argv[2]
if (!checkout) throw new Error('Usage: bun run test /path/to/reflex-native-app-demo')

const upstream = isAbsolute(checkout) ? checkout : resolve(checkout)
const staging = await mkdtemp(resolve(tmpdir(), 'nitro-weather-tests-'))
try {
  for (const file of ['weather.test.ts', 'search-city.test.ts', 'favorites.test.ts']) {
    await Bun.write(resolve(staging, file), Bun.file(resolve(upstream, 'tests', file)))
  }
  await Bun.write(resolve(staging, 'sdk.ts'), `export * from ${JSON.stringify(resolve(import.meta.dir, 'reflex-sdk.ts'))}\n`)
  const process = Bun.spawn(['bun', 'test', staging], { stdout: 'inherit', stderr: 'inherit' })
  if (await process.exited !== 0) throw new Error('Shared behavior tests failed')
} finally {
  await rm(staging, { recursive: true, force: true })
}
