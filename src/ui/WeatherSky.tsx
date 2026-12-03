import { useEffect, useState } from 'react'
import { AnimationFrameScheduler } from 'nitro-ui-core'
import { Canvas, Fill, Shader, createHandle } from 'nitro-ui-tgfx'
import { View, useRootContext } from 'nitro-ui-renderer'
import { shaderWeather, weatherShader } from './weather-shader'

const cover = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const

export function WeatherSky({ code }: { code: number }) {
  const controller = useRootContext()
  const [size, setSize] = useState(() => controller.view.getFrame())
  const [shader] = useState(createHandle)
  const { width, height } = size

  useEffect(() => {
    const subscription = controller.addOnSizeChangedListener(({ width, height }) => {
      setSize(previous => previous.width === width && previous.height === height
        ? previous
        : { ...previous, width, height })
    })
    setSize(controller.view.getFrame())
    return () => subscription.remove()
  }, [controller])

  const ready = width > 0 && height > 0
  useEffect(() => {
    if (!ready) return

    // Patch the uniform's slot directly on each display tick.
    // React and the canvas scene are only updated when the forecast or size changes.
    const scheduler = new AnimationFrameScheduler()
    let pending = scheduler.requestAnimationFrame(function frame(timestamp) {
      shader.set({ uniforms: { uTime: timestamp / 1000 } })
      pending = scheduler.requestAnimationFrame(frame)
    })

    return () => scheduler.cancelAnimationFrame(pending)
  }, [ready, shader])

  if (!ready) return null

  return (
    <View isUserInteractionEnabled={false} layout={cover}>
      <Canvas layout={{ flex: 1 }} opaque>
        <Fill>
          <Shader ref={shader} source={weatherShader}
            uniforms={{ uSize: [width, height], uTime: 0, uWeather: shaderWeather(code) }} />
        </Fill>
      </Canvas>
    </View>
  )
}
