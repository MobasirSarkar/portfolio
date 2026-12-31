import { BufferAttribute, BufferGeometry, CanvasTexture, LinearFilter, Mesh, NearestFilter, PlaneGeometry, Points, ShaderMaterial, Vector2, Vector3 } from "three";
import { clamp } from "@/lib/math";
import { channels, colour, noise, still } from "@/lib/plate";
import { skyWords } from "@/lib/words";
import { createStage } from "./stage";
import { crossed, inMemory, layStars, type SkyParts } from "./stars";

const reach = 7, hazeScale = 8, sparkle = 7;

/** The haze of the Milky Way, broken by dust. Small, and smoothed when it is drawn. */
function paintHaze(canvas: HTMLCanvasElement, width: number, height: number) {
  const layers = (x: number, y: number) => {
    let total = 0, share = 0.5;
    for (let i = 0; i < 5; i++, share /= 2) {
      total += share * noise(x, y);
      x = x * 2.03 + 17.1;
      y = y * 2.03 + 9.7;
    }
    return total;
  };
  canvas.width = Math.ceil(width / hazeScale);
  canvas.height = Math.ceil(height / hazeScale);
  const context = canvas.getContext("2d", inMemory)!, image = context.createImageData(canvas.width, canvas.height);
  for (let j = 0; j < canvas.height; j++)
    for (let i = 0; i < canvas.width; i++) {
      const x = i * hazeScale, y = j * hazeScale, d = (y - height * 0.3 + (x - width * 0.42) * 0.42) / (height * 0.25), band = Math.exp(-d * d);
      const dust = clamp((layers(x / 95 + 40, y / 95 + 21) - 0.5) * 6) * Math.exp(-d * d * 3);
      image.data[(j * canvas.width + i) * 4] = 255 * band * clamp(layers(x / 170 + 3, y / 170 + 8) * 1.55 - 0.16) ** 2 * (1 - 0.8 * dust);
      image.data[(j * canvas.width + i) * 4 + 3] = 255;
    }
  context.putImageData(image, 0, 0);
}

export function createSky(canvas: HTMLCanvasElement, { sky, origin }: SkyParts) {
  const stage = createStage(canvas), mask = document.createElement("canvas"), cloud = document.createElement("canvas");
  const covered = new CanvasTexture(mask), haze = new CanvasTexture(cloud);
  covered.flipY = haze.flipY = false;
  covered.generateMipmaps = haze.generateMipmaps = false;
  covered.minFilter = covered.magFilter = NearestFilter;
  haze.minFilter = haze.magFilter = LinearFilter;

  const uniforms = {
    ...stage.uniforms,
    covered: { value: covered },
    haze: { value: haze },
    area: { value: new Vector2() },
    drift: { value: new Vector2() },
    travel: { value: 0 },
    ink: { value: new Vector3() },
  };

  const cover = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    vertexShader: /* glsl */ `
      varying vec2 at;
      void main() { at = vec2(position.x, -position.y) * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D haze, grain;
      uniform vec3 speck, ink;
      varying vec2 at;
      void main() {
        // The grain hides the steps between such close shades.
        float loose = texelFetch(grain, ivec2(gl_FragCoord.xy) & 63, 0).r - .5;
        gl_FragColor = vec4(mix(speck, ink, .25), max(0., texture2D(haze, at).r * .045 + loose / 160.));
      }`,
  }));

  const geometry = new BufferGeometry();
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    vertexShader: /* glsl */ `
      attribute float radius, light, tint, speed, seed;
      uniform sampler2D covered;
      uniform vec2 area, drift;
      uniform float pixels, time, travel;
      uniform vec3 speck, ink;
      varying float vRadius, vSize, vLight, vCross;
      varying vec3 vColour;
      void main() {
        vec2 at = position.xy;
        bool passing = speed > 0.;
        vCross = step(${crossed}, seed) * float(passing);
        if (passing) at = vec2(mod(at.x - travel * speed, area.x + 20.) - 10., at.y) + drift * speed / 17.;
        // Passing stars move, so they look up whether they are over a letter wherever they have got to.
        bool hidden = passing && texture2D(covered, at / area).r > .5;
        float shine = 1. + (passing ? .28 : .14) * sin(time * (.6 + seed * 1.4) + seed * 60.);
        vLight = light * shine;
        vRadius = radius * pixels;
        vSize = 2. * ceil((vCross > 0. ? 6. * shine : light > 1. ? radius * 7. : radius * 3.4) * pixels) + 1.;
        vColour = tint == 1. ? mix(speck, ink, .45) : tint == 2. ? speck * vec3(1.05, .9, .76) : speck;
        gl_PointSize = vSize;
        gl_Position = hidden ? vec4(2., 2., 2., 1.) : projectionMatrix * vec4(at, 0., 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform float pixels;
      varying float vRadius, vSize, vLight, vCross;
      varying vec3 vColour;
      void main() {
        vec2 at = (gl_PointCoord - .5) * vSize;
        if (vCross > 0.) {
          float thin = .55 * pixels, line = min(abs(at.x), abs(at.y)), far = max(abs(at.x) * 1.2, abs(at.y));
          gl_FragColor = vec4(vColour, vLight * (1. - smoothstep(thin * .6, thin * 1.4, line)) * step(far, vSize * .5));
          return;
        }
        float d = length(at) / vRadius;
        float seen = vLight * (exp(-d * d * .5) + (vLight > 1. ? .035 * exp(-d * .75) : 0.));
        gl_FragColor = vec4(vColour, 1. - exp(-seen * 1.25));
      }`,
  });
  const points = new Points(geometry, material);
  cover.frustumCulled = points.frustumCulled = false;
  stage.scene.add(cover, points);


  function draw() {
    const { width, height } = stage.fit();
    // Another page may have taken over while this one was loading.
    if (!width) return;
    const words = skyWords(sky);
    uniforms.area.value.set(width, height);
    uniforms.ink.value.fromArray(channels(colour("ink")).map((c) => c / 255));

    mask.width = width;
    mask.height = height;
    const context = mask.getContext("2d", inMemory)!;
    context.fillStyle = "#fff";
    for (const { left, top, right, bottom } of words) context.fillRect(left - sparkle, top - sparkle, right - left + 2 * sparkle, bottom - top + 2 * sparkle);
    paintHaze(cloud, width, height);
    for (const texture of [covered, haze]) {
      texture.dispose();
      texture.needsUpdate = true;
    }

    const { position, radius, light, tint, speed, seed } = layStars({ sky, origin }, width, height, words);
    const set = (name: string, data: number[], size = 1) => geometry.setAttribute(name, new BufferAttribute(new Float32Array(data), size));
    set("position", position, 3);
    set("radius", radius);
    set("light", light);
    set("tint", tint);
    set("speed", speed);
    set("seed", seed);
    stage.render();
  }

  // Passing stars are nearer, so they shift a little with the pointer too.
  const target = new Vector2();
  const look = (event: PointerEvent) => target.set(0.5 - event.clientX / innerWidth, 0.5 - event.clientY / innerHeight).multiplyScalar(2 * reach);
  if (!still()) addEventListener("pointermove", look, { passive: true });
  let pace = 1, wanted = 1, last = 0;
  stage.play((seconds) => {
    const passed = Math.min(0.1, seconds - last);
    last = seconds;
    pace += (wanted - pace) * Math.min(1, passed * 1.2);
    uniforms.travel.value += passed * pace;
    uniforms.drift.value.lerp(target, 0.05);
  });

  return {
    draw,
    /** The stars pass faster while the ship is out. */
    hurry: (on: boolean) => { wanted = on ? 3 : 1; },
    dispose() {
      removeEventListener("pointermove", look);
      for (const thing of [geometry, material, cover.geometry, cover.material, covered, haze]) thing.dispose();
      stage.dispose();
    },
  };
}
export type SkyScene = ReturnType<typeof createSky>;
