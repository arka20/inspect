import { ExpoWebGLRenderingContext } from 'expo-gl';
import { AudioData, EMPTY_AUDIO_DATA, VisualizerPreset, VisualizerSettings } from '../types';

const VERTEX_SHADER = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

/**
 * Renders shader-based visuals to an Expo GL context.
 * Handles compiling shaders, uploading audio uniforms, and the render loop.
 */
export class ShaderRenderer {
  private gl: ExpoWebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private animationFrame: number | null = null;
  private startTime: number = Date.now();
  private audioData: AudioData = { ...EMPTY_AUDIO_DATA };
  private settings: VisualizerSettings | null = null;
  private currentPreset: VisualizerPreset | null = null;
  private frequencyTexture: WebGLTexture | null = null;

  initialize(gl: ExpoWebGLRenderingContext) {
    this.gl = gl;
    this.startTime = Date.now();
    this.setupGeometry();
    this.createFrequencyTexture();
  }

  private setupGeometry() {
    const gl = this.gl!;
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    // Full-screen quad as two triangles
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
  }

  private createFrequencyTexture() {
    const gl = this.gl!;
    this.frequencyTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.frequencyTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private updateFrequencyTexture() {
    const gl = this.gl!;
    const data = new Uint8Array(this.audioData.frequencyData);
    gl.bindTexture(gl.TEXTURE_2D, this.frequencyTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, data.length, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, data);
  }

  loadPreset(preset: VisualizerPreset) {
    if (!this.gl) return;
    this.currentPreset = preset;
    this.compileShader(preset.fragmentShader);
  }

  private compileShader(fragmentSource: string) {
    const gl = this.gl!;

    // Clean up old program
    if (this.program) {
      gl.deleteProgram(this.program);
    }

    const vertShader = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(vertShader, VERTEX_SHADER);
    gl.compileShader(vertShader);
    if (!gl.getShaderParameter(vertShader, gl.COMPILE_STATUS)) {
      console.error('Vertex shader error:', gl.getShaderInfoLog(vertShader));
      return;
    }

    const fragShader = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(fragShader, fragmentSource);
    gl.compileShader(fragShader);
    if (!gl.getShaderParameter(fragShader, gl.COMPILE_STATUS)) {
      console.error('Fragment shader error:', gl.getShaderInfoLog(fragShader));
      return;
    }

    const program = gl.createProgram()!;
    gl.attachShader(program, vertShader);
    gl.attachShader(program, fragShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program));
      return;
    }

    this.program = program;
    gl.useProgram(program);

    // Set up position attribute
    const positionLoc = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);
  }

  updateAudio(data: AudioData) {
    this.audioData = data;
  }

  updateSettings(settings: VisualizerSettings) {
    this.settings = settings;
  }

  startRenderLoop() {
    const render = () => {
      this.renderFrame();
      this.animationFrame = requestAnimationFrame(render);
    };
    render();
  }

  private renderFrame() {
    const gl = this.gl;
    if (!gl || !this.program || !this.settings) return;

    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this.program);

    // Upload uniforms
    const time = ((Date.now() - this.startTime) / 1000) * this.settings.speed;
    this.setUniform1f('u_time', time);
    this.setUniform2f('u_resolution', width, height);
    this.setUniform1f('u_volume', this.audioData.volume);
    this.setUniform1f('u_bass', this.audioData.bass);
    this.setUniform1f('u_mid', this.audioData.mid);
    this.setUniform1f('u_treble', this.audioData.treble);
    this.setUniform1f('u_beat', this.audioData.beatIntensity);
    this.setUniform1f('u_sensitivity', this.settings.sensitivity);
    this.setUniform1f('u_colorIntensity', this.settings.colorIntensity);
    this.setUniform1f('u_mirror', this.settings.mirror ? 1.0 : 0.0);
    this.setUniform1f('u_bgBrightness', this.settings.backgroundBrightness);

    // Upload frequency texture
    this.updateFrequencyTexture();
    const freqLoc = gl.getUniformLocation(this.program, 'u_frequencyData');
    if (freqLoc) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.frequencyTexture);
      gl.uniform1i(freqLoc, 0);
    }

    // Upload palette colors if preset has them
    if (this.currentPreset?.palette) {
      for (let i = 0; i < Math.min(this.currentPreset.palette.length, 5); i++) {
        const c = this.currentPreset.palette[i];
        this.setUniform3f(`u_color${i}`, c[0], c[1], c[2]);
      }
    }

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.flush();
    gl.endFrameEXP();
  }

  private setUniform1f(name: string, value: number) {
    const loc = this.gl!.getUniformLocation(this.program!, name);
    if (loc) this.gl!.uniform1f(loc, value);
  }

  private setUniform2f(name: string, x: number, y: number) {
    const loc = this.gl!.getUniformLocation(this.program!, name);
    if (loc) this.gl!.uniform2f(loc, x, y);
  }

  private setUniform3f(name: string, x: number, y: number, z: number) {
    const loc = this.gl!.getUniformLocation(this.program!, name);
    if (loc) this.gl!.uniform3f(loc, x, y, z);
  }

  stop() {
    if (this.animationFrame != null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }

  destroy() {
    this.stop();
    if (this.gl && this.program) {
      this.gl.deleteProgram(this.program);
    }
    this.gl = null;
    this.program = null;
  }
}
