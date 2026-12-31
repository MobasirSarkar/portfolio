import { DataTexture, NearestFilter, OrthographicCamera, RedFormat, Scene, Vector3, WebGLRenderer, type IUniform } from "three";
import { blueNoise, channels, colour, still } from "@/lib/plate";

/** A see-through three.js canvas measured in page pixels, with y pointing down like the page. */
export function createStage(canvas: HTMLCanvasElement) {
  const renderer = start(canvas);
  const scene = new Scene(), camera = new OrthographicCamera(0, 1, 0, 1, -1, 1);
  const noise = bytes(blueNoise, 64, 64);
  const uniforms = {
    grain: { value: noise },
    speck: { value: new Vector3() },
    pixels: { value: 1 },
    time: { value: 0 },
  } satisfies Record<string, IUniform>;

  /** Matches the canvas to its size on the page and to the current light. */
  function fit() {
    const { clientWidth: width, clientHeight: height } = canvas;
    uniforms.pixels.value = Math.min(2, Math.max(1, Math.round(devicePixelRatio || 1)));
    renderer?.setPixelRatio(uniforms.pixels.value);
    renderer?.setSize(width, height, false);
    camera.right = width;
    camera.bottom = height;
    camera.updateProjectionMatrix();
    uniforms.speck.value.fromArray(channels(colour("text")).map((c) => c / 255));
    return { width, height };
  }

  const render = () => renderer?.render(scene, camera);
  let request = 0, watcher: IntersectionObserver | undefined;

  // The graphics card can restart, and after two restarts the browser gives nothing back until a reload.
  // `data-lost` hides the canvas, which would be painted white, and shows what stands in for it.
  const lost = () => { canvas.dataset.lost = ""; };
  if (!renderer) lost();
  const restored = () => {
    render();
    delete canvas.dataset.lost;
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);

  /** Calls `frame` about 30 times a second while the canvas is on screen, or never if motion is off. */
  function play(frame: (seconds: number) => void) {
    if (still()) return;
    let last = 0;
    const next = (now: number) => {
      request = requestAnimationFrame(next);
      if (now - last < 32) return;
      last = now;
      uniforms.time.value = now / 1000;
      frame(now / 1000);
      render();
    };
    watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(request);
      if (entry.isIntersecting) request = requestAnimationFrame(next);
    });
    watcher.observe(canvas);
  }

  function dispose() {
    watcher?.disconnect();
    cancelAnimationFrame(request);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", restored);
    noise.dispose();
    renderer?.dispose();
    // The browser allows 16 of these at once and is slow to clear them. A canvas still on the page may be used again.
    if (!canvas.isConnected) renderer?.forceContextLoss();
  }

  return { scene, uniforms, fit, render, play, dispose };
}

/** The browser can refuse three.js, on an old machine or after the graphics card has failed. */
function start(canvas: HTMLCanvasElement) {
  try {
    return new WebGLRenderer({ canvas, alpha: true });
  } catch {
    return null;
  }
}

/** A picture with one byte for each point, read without smoothing. */
export function bytes(data: Uint8Array<ArrayBuffer>, width: number, height: number) {
  const texture = new DataTexture(data, width, height, RedFormat);
  texture.minFilter = texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}
