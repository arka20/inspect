import { VisualizerPreset } from '../types';

/**
 * Cosmic Nebula - Flowing, colorful gas clouds that pulse with the music.
 */
const nebula: VisualizerPreset = {
  id: 'nebula',
  name: 'Cosmic Nebula',
  description: 'Flowing cosmic clouds that pulse and swirl with the music',
  palette: [
    [0.1, 0.0, 0.3],   // deep purple
    [0.0, 0.4, 0.8],   // blue
    [0.8, 0.1, 0.5],   // magenta
    [0.1, 0.8, 0.6],   // teal
    [1.0, 0.3, 0.1],   // orange
  ],
  fragmentShader: `
precision mediump float;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_volume;
uniform float u_bass;
uniform float u_mid;
uniform float u_treble;
uniform float u_beat;
uniform float u_sensitivity;
uniform float u_colorIntensity;
uniform float u_mirror;
uniform float u_bgBrightness;
uniform vec3 u_color0;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform vec3 u_color3;
uniform vec3 u_color4;

// Simplex-style noise
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                      -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
                            + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
                           dot(x12.zw,x12.zw)), 0.0);
  m = m*m; m = m*m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float fbm(vec2 p) {
  float f = 0.0;
  float w = 0.5;
  for (int i = 0; i < 5; i++) {
    f += w * snoise(p);
    p *= 2.0;
    w *= 0.5;
  }
  return f;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 p = uv * 2.0 - 1.0;
  p.x *= u_resolution.x / u_resolution.y;

  if (u_mirror > 0.5) {
    p.x = abs(p.x);
  }

  float audio = u_volume * u_sensitivity;
  float t = u_time * 0.3;

  // Warp coordinates based on audio
  vec2 warp = vec2(
    fbm(p * 1.5 + t + u_bass * 0.5),
    fbm(p * 1.5 + t * 1.1 + u_treble * 0.5)
  );

  float n1 = fbm(p + warp * (1.0 + audio * 2.0) + t * 0.2);
  float n2 = fbm(p * 2.0 + warp * 0.5 + t * 0.3 + u_mid);
  float n3 = fbm(p * 0.5 - warp + t * 0.1 + u_bass * 0.3);

  // Mix colors based on noise layers
  vec3 col = mix(u_color0, u_color1, smoothstep(-0.5, 0.5, n1));
  col = mix(col, u_color2, smoothstep(0.0, 0.8, n2) * 0.6);
  col = mix(col, u_color3, smoothstep(-0.2, 0.6, n3) * 0.4);

  // Beat flash
  col += u_color4 * u_beat * 0.4;

  // Brightness boost from audio
  col *= 0.7 + audio * 1.5;
  col *= u_colorIntensity;

  // Add glow at center
  float glow = exp(-length(p) * 1.5) * (0.3 + u_bass * 0.7);
  col += glow * u_color3;

  col = max(col, vec3(u_bgBrightness));
  col = clamp(col, 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`,
};

/**
 * Waveform Terrain - 3D-looking waveform landscape.
 */
const waveform: VisualizerPreset = {
  id: 'waveform',
  name: 'Waveform Terrain',
  description: 'Audio waveform landscape with neon glow',
  palette: [
    [0.0, 1.0, 0.8],   // cyan
    [1.0, 0.0, 0.6],   // pink
    [0.2, 0.0, 0.4],   // dark purple
    [0.0, 0.5, 1.0],   // bright blue
    [1.0, 1.0, 0.0],   // yellow
  ],
  fragmentShader: `
precision mediump float;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_volume;
uniform float u_bass;
uniform float u_mid;
uniform float u_treble;
uniform float u_beat;
uniform float u_sensitivity;
uniform float u_colorIntensity;
uniform float u_mirror;
uniform float u_bgBrightness;
uniform sampler2D u_frequencyData;
uniform vec3 u_color0;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform vec3 u_color3;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 p = uv;

  if (u_mirror > 0.5) {
    p.x = 0.5 - abs(p.x - 0.5);
  }

  float audio = u_volume * u_sensitivity;
  vec3 col = vec3(u_bgBrightness);

  // Draw multiple wave lines
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float yOffset = 0.15 + fi * 0.1;
    float freq = texture2D(u_frequencyData, vec2(p.x, 0.0)).r;

    // Wave function
    float wave = sin(p.x * 10.0 + u_time * (2.0 + fi * 0.3) + fi * 0.8) * 0.05;
    wave += sin(p.x * 20.0 - u_time * 1.5 + fi) * 0.02 * u_treble;
    wave += sin(p.x * 5.0 + u_time * 0.5) * 0.08 * u_bass;
    wave *= audio * 1.5 + 0.3;

    float y = yOffset + wave;
    float dist = abs(p.y - y);

    // Neon glow effect
    float glow = 0.003 / (dist + 0.001);
    glow *= 0.3 + audio * 0.7;

    // Color based on wave index
    float t = fi / 8.0;
    vec3 waveColor = mix(u_color0, u_color1, t);
    waveColor = mix(waveColor, u_color3, sin(u_time * 0.5 + fi) * 0.3 + 0.3);

    col += waveColor * glow * 0.15;
  }

  // Beat pulse overlay
  col += u_color1 * u_beat * 0.15 * (1.0 - length(uv - 0.5) * 1.5);

  col *= u_colorIntensity;
  col = clamp(col, 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`,
};

/**
 * Particle Galaxy - Rotating particle field that reacts to music.
 */
const particles: VisualizerPreset = {
  id: 'particles',
  name: 'Particle Galaxy',
  description: 'Swirling particle field responding to every beat',
  palette: [
    [1.0, 0.8, 0.2],   // gold
    [1.0, 0.2, 0.4],   // red
    [0.2, 0.6, 1.0],   // blue
    [0.8, 0.2, 1.0],   // purple
    [0.2, 1.0, 0.6],   // green
  ],
  fragmentShader: `
precision mediump float;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_volume;
uniform float u_bass;
uniform float u_mid;
uniform float u_treble;
uniform float u_beat;
uniform float u_sensitivity;
uniform float u_colorIntensity;
uniform float u_mirror;
uniform float u_bgBrightness;
uniform vec3 u_color0;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform vec3 u_color3;
uniform vec3 u_color4;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 p = (uv - 0.5) * 2.0;
  p.x *= u_resolution.x / u_resolution.y;

  if (u_mirror > 0.5) {
    p.x = abs(p.x);
  }

  float audio = u_volume * u_sensitivity;
  vec3 col = vec3(u_bgBrightness);

  float t = u_time;

  // Multiple particle layers
  for (int layer = 0; layer < 4; layer++) {
    float fl = float(layer);
    float layerDepth = 1.0 + fl * 0.5;
    float speed = 0.2 + fl * 0.1;

    for (int i = 0; i < 30; i++) {
      float fi = float(i);
      float seed = fi + fl * 100.0;

      // Particle position in polar coordinates
      float angle = hash(vec2(seed, 0.0)) * 6.28318 + t * speed * (hash(vec2(seed, 1.0)) - 0.3);
      float radius = hash(vec2(seed, 2.0)) * (1.5 + u_bass * 0.8) + 0.1;

      // Expand on beat
      radius += u_beat * 0.3 * hash(vec2(seed, 3.0));

      vec2 particlePos = vec2(cos(angle), sin(angle)) * radius / layerDepth;
      float dist = length(p - particlePos);

      // Particle size varies with audio
      float size = (0.01 + audio * 0.02) / layerDepth;
      float brightness = smoothstep(size, size * 0.1, dist);

      // Glow
      brightness += 0.002 / (dist + 0.01) * audio;

      // Color per layer
      vec3 particleColor;
      if (layer == 0) particleColor = u_color0;
      else if (layer == 1) particleColor = u_color1;
      else if (layer == 2) particleColor = u_color2;
      else particleColor = u_color3;

      // Shift color with treble
      particleColor = mix(particleColor, u_color4, u_treble * 0.4);

      col += particleColor * brightness * 0.3;
    }
  }

  // Central glow
  float centerGlow = exp(-length(p) * (2.0 - audio)) * (0.2 + u_bass * 0.5);
  col += mix(u_color0, u_color3, 0.5) * centerGlow;

  col *= u_colorIntensity;
  col = clamp(col, 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`,
};

/**
 * Spectrum Bars - Classic audio spectrum analyzer with a modern twist.
 */
const spectrum: VisualizerPreset = {
  id: 'spectrum',
  name: 'Spectrum Flux',
  description: 'Stylized frequency spectrum with reflection',
  palette: [
    [0.0, 1.0, 0.5],   // green
    [0.0, 0.8, 1.0],   // cyan
    [0.5, 0.0, 1.0],   // purple
    [1.0, 0.0, 0.3],   // red
    [1.0, 0.6, 0.0],   // orange
  ],
  fragmentShader: `
precision mediump float;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_volume;
uniform float u_bass;
uniform float u_mid;
uniform float u_treble;
uniform float u_beat;
uniform float u_sensitivity;
uniform float u_colorIntensity;
uniform float u_mirror;
uniform float u_bgBrightness;
uniform sampler2D u_frequencyData;
uniform vec3 u_color0;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform vec3 u_color3;
uniform vec3 u_color4;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  float audio = u_volume * u_sensitivity;
  vec3 col = vec3(u_bgBrightness);

  float numBars = 32.0;
  float barIndex = floor(uv.x * numBars);
  float barUV = barIndex / numBars;

  // Get frequency value for this bar
  float freq = texture2D(u_frequencyData, vec2(barUV, 0.0)).r;
  freq *= u_sensitivity;

  float barHeight = freq * 0.8 + 0.02;
  float barWidth = 0.7 / numBars;
  float barCenter = (barIndex + 0.5) / numBars;
  float xDist = abs(uv.x - barCenter);

  // Upward bars
  float isBar = step(xDist, barWidth * 0.5) * step(1.0 - uv.y, barHeight);

  // Reflection (mirrored, faded)
  float isReflection = step(xDist, barWidth * 0.5) * step(uv.y, barHeight * 0.3) * (1.0 - uv.y / (barHeight * 0.3 + 0.001));

  // Color gradient from bottom to top
  float heightRatio = (1.0 - uv.y) / max(barHeight, 0.01);
  vec3 barColor = mix(u_color0, u_color1, heightRatio * 0.5);
  barColor = mix(barColor, u_color3, pow(heightRatio, 2.0));

  // Beat color shift
  barColor = mix(barColor, u_color4, u_beat * 0.3);

  col += barColor * isBar * u_colorIntensity;
  col += barColor * isReflection * 0.2 * u_colorIntensity;

  // Ambient glow behind bars
  float glowAmount = freq * 0.1 * audio;
  col += mix(u_color2, u_color0, uv.x) * glowAmount;

  col = clamp(col, 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`,
};

/**
 * Kaleidoscope - Psychedelic mirror symmetry visuals.
 */
const kaleidoscope: VisualizerPreset = {
  id: 'kaleidoscope',
  name: 'Kaleidoscope',
  description: 'Psychedelic mirrored patterns driven by sound',
  palette: [
    [1.0, 0.1, 0.3],   // red
    [0.1, 0.3, 1.0],   // blue
    [1.0, 0.8, 0.0],   // yellow
    [0.0, 1.0, 0.5],   // green
    [0.8, 0.0, 1.0],   // purple
  ],
  fragmentShader: `
precision mediump float;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_volume;
uniform float u_bass;
uniform float u_mid;
uniform float u_treble;
uniform float u_beat;
uniform float u_sensitivity;
uniform float u_colorIntensity;
uniform float u_mirror;
uniform float u_bgBrightness;
uniform vec3 u_color0;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform vec3 u_color3;
uniform vec3 u_color4;

#define PI 3.14159265359

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 p = (uv - 0.5) * 2.0;
  p.x *= u_resolution.x / u_resolution.y;

  float audio = u_volume * u_sensitivity;

  // Convert to polar
  float r = length(p);
  float a = atan(p.y, p.x);

  // Kaleidoscope fold
  float segments = 6.0 + floor(u_bass * 4.0);
  float segAngle = PI * 2.0 / segments;
  a = mod(a, segAngle);
  a = abs(a - segAngle * 0.5);

  // Back to cartesian (warped)
  vec2 kp = vec2(cos(a), sin(a)) * r;

  float t = u_time;

  // Layered patterns
  float pattern = 0.0;
  pattern += sin(kp.x * 8.0 + t + u_bass * 3.0) * 0.5;
  pattern += sin(kp.y * 6.0 - t * 1.3 + u_mid * 2.0) * 0.5;
  pattern += sin((kp.x + kp.y) * 12.0 + t * 0.7) * 0.3 * u_treble;
  pattern += sin(r * 10.0 - t * 2.0 + audio * 5.0) * 0.4;

  // Color based on pattern value
  vec3 col = vec3(u_bgBrightness);
  col += u_color0 * smoothstep(0.0, 0.8, pattern) * 0.5;
  col += u_color1 * smoothstep(0.3, 1.0, pattern) * 0.4;
  col += u_color2 * smoothstep(-0.5, 0.2, -pattern) * 0.3;

  // Radial color variation
  col = mix(col, u_color3, smoothstep(0.5, 1.5, r) * 0.3);

  // Beat flash
  col += u_color4 * u_beat * 0.3 * (1.0 - r * 0.5);

  // Audio brightness
  col *= 0.6 + audio * 1.2;
  col *= u_colorIntensity;

  // Vignette
  col *= 1.0 - r * 0.3;

  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
}
`,
};

/**
 * Liquid Metal - Smooth, organic metallic fluid simulation.
 */
const liquidMetal: VisualizerPreset = {
  id: 'liquid-metal',
  name: 'Liquid Metal',
  description: 'Organic metallic fluid that flows with the rhythm',
  palette: [
    [0.8, 0.7, 0.6],   // silver
    [1.0, 0.84, 0.0],  // gold
    [0.2, 0.3, 0.5],   // steel blue
    [0.6, 0.2, 0.0],   // bronze
    [0.9, 0.9, 1.0],   // bright silver
  ],
  fragmentShader: `
precision mediump float;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_volume;
uniform float u_bass;
uniform float u_mid;
uniform float u_treble;
uniform float u_beat;
uniform float u_sensitivity;
uniform float u_colorIntensity;
uniform float u_mirror;
uniform float u_bgBrightness;
uniform vec3 u_color0;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform vec3 u_color3;
uniform vec3 u_color4;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                      -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m; m = m*m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 p = (uv - 0.5) * 2.0;
  p.x *= u_resolution.x / u_resolution.y;

  if (u_mirror > 0.5) p.x = abs(p.x);

  float audio = u_volume * u_sensitivity;
  float t = u_time * 0.4;

  // Metallic distortion
  float n1 = snoise(p * 2.0 + t * 0.3 + u_bass * 0.5);
  float n2 = snoise(p * 3.0 - t * 0.2 + vec2(u_mid, u_treble));
  float n3 = snoise(p * 5.0 + vec2(n1, n2) * 0.5 + t * 0.1);

  // Combine for liquid surface
  float surface = n1 * 0.5 + n2 * 0.3 + n3 * 0.2;
  surface = surface * 0.5 + 0.5; // normalize to 0-1

  // Fake specular reflection
  float spec = pow(max(0.0, surface), 3.0 + u_bass * 5.0);

  // Color mixing - metallic tones
  vec3 col = mix(u_color2, u_color0, surface);
  col = mix(col, u_color1, spec * 0.6);
  col += u_color4 * spec * 0.5;

  // Audio-reactive color shifts
  col = mix(col, u_color3, u_beat * 0.3);
  col *= 0.5 + audio * 1.0;
  col *= u_colorIntensity;

  col = max(col, vec3(u_bgBrightness));
  col = clamp(col, 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`,
};

export const PRESETS: VisualizerPreset[] = [
  nebula,
  waveform,
  particles,
  spectrum,
  kaleidoscope,
  liquidMetal,
];

export const PRESET_MAP: Record<string, VisualizerPreset> = Object.fromEntries(
  PRESETS.map((p) => [p.id, p])
);
