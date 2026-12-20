// Corresponding points in each photograph, measured from its top left.
// Left foreground, central foreground, right foreground, crest, valley,
// right skyline, left skyline and distant ridge.
const landmarks = [
  [
    0.14, 0.76, 0.48, 0.8, 0.82, 0.76, 0.55, 0.13, 0.51, 0.58, 0.84, 0.42, 0.29,
    0.46, 0.34, 0.54,
  ],
  [
    0.14, 0.78, 0.46, 0.88, 0.8, 0.8, 0.46, 0.21, 0.53, 0.62, 0.83, 0.4, 0.25,
    0.51, 0.35, 0.59,
  ],
  [
    0.18, 0.82, 0.49, 0.85, 0.76, 0.75, 0.48, 0.12, 0.47, 0.57, 0.73, 0.34,
    0.25, 0.47, 0.34, 0.55,
  ],
];
const vertex = `
attribute vec2 position;
varying vec2 uv;
void main(){
  uv = vec2(position.x, -position.y)*0.5+0.5;
  gl_Position=vec4(position,0.,1.);
}`;
const fragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D first, second;
uniform vec2 a[8], b[8], fitA, fitB;
uniform float t;
void main(){
  float progress = smoothstep(0.,1.,t);
  vec2 flow = vec2(0.);
  float total = 0.12;
  for(int i=0;i<8;i++){
    vec2 start=(a[i]-.5)/fitA+.5;
    vec2 end=(b[i]-.5)/fitB+.5;
    vec2 d=uv-mix(start,end,progress);
    float influence = exp(-dot(d,d)*38.);
    flow += (end-start)*influence;
    total += influence;
  }
  flow /= total;
  // Keep the frame edges fixed and let the dissolve travel across the hills.
  vec2 edge = min(uv,1.-uv);
  flow *= smoothstep(vec2(0.),vec2(.15),edge);
  float wave = .09*sin(uv.x*6.+uv.y*4.)+.04*cos(uv.y*11.-uv.x*3.);
  float blend = smoothstep(.15,.85,progress+wave);
  vec2 u=(uv-.5-flow*progress)*fitA+.5;
  vec2 v=(uv-.5+flow*(1.-progress))*fitB+.5;
  gl_FragColor=mix(texture2D(first,u),texture2D(second,v),blend);
}`;

export function createMorph(
  canvas: HTMLCanvasElement,
  images: HTMLImageElement[],
  from: number,
  to: number,
) {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
  });
  if (!gl || gl.isContextLost()) return;
  const program = gl.createProgram()!;
  const buffer = gl.createBuffer();
  const textures: WebGLTexture[] = [];
  function dispose() {
    textures.forEach((texture) => gl!.deleteTexture(texture));
    gl!.deleteBuffer(buffer);
    gl!.deleteProgram(program);
  }
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose();
    return;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform2fv(uniform("a[0]"), landmarks[from]);
  gl.uniform2fv(uniform("b[0]"), landmarks[to]);
  for (const [i, image] of images.entries()) {
    if (image.naturalWidth > gl.getParameter(gl.MAX_TEXTURE_SIZE)) {
      dispose();
      return;
    }
    const texture = gl.createTexture()!;
    textures.push(texture);
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.uniform1i(uniform(i ? "second" : "first"), i);
  }
  const progress = uniform("t");
  const parent = canvas.parentElement!;
  const aspect = images.map((img) => img.naturalWidth / img.naturalHeight);
  let width = 0,
    height = 0;
  return {
    dispose,
    draw(t: number) {
      if (width !== parent.clientWidth || height !== parent.clientHeight) {
        width = parent.clientWidth;
        height = parent.clientHeight;
        const portrait = width <= height;
        const ratio = Math.min(devicePixelRatio, 1600 / width, 1200 / height);
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(
          (portrait ? width / Math.min(...aspect) : height) * ratio,
        );
        gl.viewport(0, 0, canvas.width, canvas.height);
        aspect.forEach((value, i) => {
          const scale = portrait ? 1 : width / height / value;
          gl.uniform2f(
            uniform(i ? "fitB" : "fitA"),
            Math.min(1, scale),
            Math.min(1, 1 / scale),
          );
        });
      }
      if (width <= height) {
        const ease = t * t * (3 - 2 * t);
        canvas.style.height =
          width * ((1 - ease) / aspect[0] + ease / aspect[1]) + "px";
      } else canvas.style.height = "100%";
      gl.uniform1f(progress, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
