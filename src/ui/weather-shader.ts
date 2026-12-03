// tgfx compiles this SkSL subset to the active GPU backend.
export const weatherShader = `
uniform float2 uSize;
uniform float uTime;
uniform float uWeather;

float hash(float2 p) {
  return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453);
}

float noise(float2 p) {
  float2 cell = floor(p);
  float2 f = fract(p);
  float2 w = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(cell), hash(cell + float2(1.0, 0.0)), w.x),
    mix(hash(cell + float2(0.0, 1.0)), hash(cell + float2(1.0, 1.0)), w.x),
    w.y
  );
}

float cloud(float2 p) {
  return 0.62 * noise(p)
    + 0.26 * noise(p * 2.08 + float2(17.2, 8.3))
    + 0.12 * noise(p * 4.15 + float2(2.9, 11.5));
}

float rain(float2 p, float t) {
  // Bend the streaks into the wind and stagger each column.
  p.x += 0.24 * p.y;
  float column = floor(p.x);
  float seed = hash(float2(column, 13.0));
  float trail = fract(p.y - t * (1.85 + seed * 1.4) + seed * 11.0);
  float core = 1.0 - smoothstep(0.015, 0.085, abs(fract(p.x) - 0.5));
  return core * smoothstep(0.0, 0.20, trail) * (1.0 - smoothstep(0.23, 0.31, trail));
}

float snow(float2 p, float t) {
  p.x += 0.24 * sin(p.y * 0.65 + t * 0.55);
  p.y -= t * 0.52;
  float2 cell = floor(p);
  float seed = hash(cell);
  float2 center = float2(0.17 + 0.66 * seed, 0.20 + 0.60 * hash(cell + 5.1));
  float radius = 0.037 + 0.062 * seed;
  return (1.0 - smoothstep(radius * 0.44, radius, length(fract(p) - center)))
    * smoothstep(0.18, 0.4, seed);
}

half4 main(float2 pos) {
  float2 uv = pos / max(uSize, float2(1.0));
  float2 p = float2((uv.x - 0.5) * uSize.x / max(uSize.y, 1.0), uv.y);
  float t = uTime;
  float3 top = float3(0.12, 0.32, 0.61);
  float3 horizon = float3(0.32, 0.58, 0.82);
  float coverage = 0.67;
  if (uWeather > 0.5) {
    top = float3(0.095, 0.19, 0.31);
    horizon = float3(0.28, 0.40, 0.53);
    coverage = 0.49;
  }
  if (uWeather > 1.5 && uWeather < 2.5) {
    top = float3(0.15, 0.25, 0.35);
    horizon = float3(0.31, 0.41, 0.48);
    coverage = 0.41;
  }
  if (uWeather > 2.5) {
    top = float3(0.045, 0.11, 0.21);
    horizon = float3(0.14, 0.25, 0.37);
    coverage = 0.43;
  }
  if (uWeather > 3.5 && uWeather < 4.5) {
    top = float3(0.10, 0.20, 0.34);
    horizon = float3(0.24, 0.37, 0.52);
  }
  if (uWeather > 4.5) {
    top = float3(0.045, 0.071, 0.18);
    horizon = float3(0.15, 0.20, 0.34);
  }

  float height = smoothstep(0.0, 0.98, uv.y);
  float3 sky = mix(top, horizon, height);
  if (uWeather < 0.5) {
    float2 sun = float2(-0.23 + 0.018 * sin(t * 0.12), 0.23);
    float glow = 1.0 - smoothstep(0.02, 0.31, length(p - sun));
    sky += float3(0.31, 0.26, 0.19) * glow * glow;

    float2 wind = float2(p.x, p.y + 0.35 * p.x) * float2(5.0, 23.0);
    float cirrus = cloud(wind - float2(t * 0.16, 1.75));
    float veil = smoothstep(0.43, 0.74, cirrus)
      * (1.0 - smoothstep(0.34, 0.78, uv.y));
    sky = mix(sky, float3(0.74, 0.83, 0.93), veil * 0.44);
    return half4(sky * (0.98 - 0.16 * height), 1.0);
  }

  float movingCloud = cloud(p * float2(4.9, 6.6) - float2(t * 0.095, 0.0));
  float wisps = noise(p * float2(6.0, 10.0) - float2(t * 0.17, 2.8));
  float opacity = smoothstep(coverage, coverage + 0.23, movingCloud)
    * mix(0.62, 1.0, wisps) * (1.0 - smoothstep(0.68, 1.10, uv.y));
  float3 cloudColor = mix(float3(0.25, 0.35, 0.48), float3(0.64, 0.72, 0.79),
    (1.0 - height) * 0.72);
  sky = mix(sky, cloudColor, opacity * 0.70);

  if (uWeather > 1.5 && uWeather < 2.5) {
    float fog = noise(p * float2(3.3, 10.5) - float2(t * 0.16, 0.0));
    sky = mix(sky, float3(0.55, 0.62, 0.69), fog * 0.33);
  }
  if ((uWeather > 2.5 && uWeather < 3.5) || uWeather > 4.5) {
    float streaks = rain(p * float2(82.0, 16.0), t);
    float fine = rain(p * float2(124.0, 24.0) + 10.8, t * 0.83);
    sky += float3(0.34, 0.47, 0.58) * (0.55 * streaks + 0.23 * fine);
    if (uWeather > 4.5) {
      float pulse = 1.0 - smoothstep(0.0, 0.40, abs(mod(t + 4.2, 15.0) - 7.0));
      sky += float3(0.11, 0.12, 0.25) * pulse * (1.0 - height);
    }
  }
  if (uWeather > 3.5 && uWeather < 4.5) {
    float flakes = snow(p * 28.0, t);
    float distant = snow(p * 41.0 + float2(7.0, 10.0), t * 0.71);
    sky = mix(sky, float3(0.85, 0.91, 0.97), 0.64 * flakes + 0.26 * distant);
  }

  // Keep forecast text legible over the brightest part of the sky.
  return half4(sky * (0.94 - 0.25 * height), 1.0);
}
`

export function shaderWeather(code: number) {
  if (code <= 2) return 0
  if (code === 3) return 1
  if (code <= 48) return 2
  if (code <= 67 || (code >= 80 && code <= 82)) return 3
  if (code <= 86) return 4
  return 5
}
