/**
 * The HD town's finish over the live town's own picture (the owner, 2026-11-17: "วาดใหม่เป็น 3d เหมือนหน้า test hd
 * ทำให้ครบทุกแมพ"): the whole frame the live town has drawn, on any map, is taken as it is and given what makes the
 * trial's picture look as it does: the glow of what is bright, the hour's colour over everything, the corners drawn in,
 * and what hangs in the air (motes in the sun, fireflies at night, petals), seen by the live town's own camera.
 *
 * It is drawn on a canvas of its own laid over the live town's (which goes on being drawn under it, unseen): nothing of
 * the live town's drawing is changed, and with this off the town is as it always was.
 */
import * as THREE from "three";
import type { LiveView, Quality } from "./engine";
import { NOISE, makeAir, makePost } from "./fx";
import { MAPS } from "./maps";

export interface Finish { /** Wait until the graphics card has done all that was asked of it (for measuring). */ sync(): void; /** The canvas it is drawn on. */ canvas: HTMLCanvasElement; render(src: HTMLCanvasElement, v: LiveView, more: { indoors: boolean; still: boolean; /** Under the ground (the cave), or where the 3D town draws the air itself behind what stands (./engine's `renderAir`): nothing in the air here. */ sunless?: boolean; /** The editor's town: petals in its air. */ town?: boolean; /** How wintry it is (lib/town/season), 0 to 1: no petals and no fireflies in its air then. */ winter?: number; /** False where the live town lays its own clouds' shadows by its weather. */ clouds?: boolean; /** How hard it rains (the live town's weather), 0 to 1. */ rain?: number; /** Where the map is water (tiles), for the mist that lies on it. */ wetAt?: (x: number, y: number) => boolean }): void; dispose(): void }

/** The hours (./engine's SKIES, the same four): the colour over the picture, [colour's strength, corners, glow, motes, fireflies, mist, sun shafts, clouds], how far the lamps are lit, the sun's stand and colour. */
interface Hour { grade: number[]; air: number[]; lamps: number; sun: number[]; col: number }
const H: Record<string, Hour> = {
  morning: { grade: [0.97, 1.0, 1.05], air: [1.04, 0.2, 0.5, 0.5, 0, 1, 0.6, 0.6], lamps: 0, sun: [0.74, 0.5, -0.2], col: 0xffe0c0 },
  day: { grade: [1.0, 1.0, 1.0], air: [1.1, 0.14, 0.4, 0.7, 0, 0, 0.15, 1], lamps: 0, sun: [-0.1, 0.9, 0.6], col: 0xfffaf0 },
  evening: { grade: [1.04, 0.99, 0.95], air: [1.06, 0.24, 0.45, 0.8, 0.25, 0, 0.7, 0.6], lamps: 0.35, sun: [-0.42, 0.45, 0.71], col: 0xff9a52 },
  night: { grade: [0.92, 0.97, 1.08], air: [0.98, 0.34, 0.6, 0, 1, 0.3, 0, 0.3], lamps: 1, sun: [-0.55, 0.58, 0.4], col: 0x86a4ff },
};
const KEYS: Array<[number, string]> = [[0, "night"], [270, "night"], [390, "morning"], [630, "day"], [900, "day"], [1050, "evening"], [1170, "night"], [1440, "night"]];
const PX_SIDE = 45.25, PITCH = Math.PI / 6, YAW = Math.PI / 4;

export function createFinish(canvas: HTMLCanvasElement, quality: Quality): Finish {
  const lite = quality !== "high";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
  scene.add(camera);
  let tex: THREE.CanvasTexture | null = null, texOf: HTMLCanvasElement | null = null, texSize = "";
  const post = makePost(renderer, scene, camera, lite, 0.8);
  // (smoke: the town's bathhouse's chimney and the forge's kiln, where ./engine has them, on level ground)
  const chimneys: THREE.Vector3[] = [];
  {
    const T = MAPS.town;
    T.objects.forEach((o) => {
      const name = T.names[o[0]], sp = T.sprites[o[1]];
      if (!sp || (name !== "bathhouse" && name !== "forge")) return;
      // (the bathhouse's: its chimney's mouth as its picture has it, 352 across and 13 down, six tiles up)
      if (name === "bathhouse") { const ix = o[2] + 352 * o[4], iy = o[3] + 13 * o[4] + 6 * 39.2; chimneys.push(new THREE.Vector3((ix / 32 + iy / 16) / 2, 6, (iy / 16 - ix / 32) / 2)); }
      // (the forge's: its kiln's mouth as its picture has it on the map, 248 across and 204 down)
      else { const ix = o[2] + 248 * o[4], iy = o[3] + 204 * o[4] + 1.2 * 39.2; chimneys.push(new THREE.Vector3((ix / 32 + iy / 16) / 2, 1.2, (iy / 16 - ix / 32) / 2)); }
    });
  }
  let wetNow: ((x: number, y: number) => boolean) | undefined;
  const air = makeAir(scene, camera, { small: lite, fore: null, heightAt: () => 0, wetAt: (x, z) => wetNow?.(x, z) ?? false, chimneys, far: false, ratio: Math.min(window.devicePixelRatio || 1, 2) });
  // clouds' shadows, drifting over the land (./engine's own, the same two noises): a sheet on the ground under the view
  // that darkens what is under it, the things standing there with the ground
  const cloudGeo = new THREE.PlaneGeometry(260, 260);
  cloudGeo.rotateX(-Math.PI / 2);
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: { hdTime: { value: 0 }, hdCloud: { value: 0 } },
    vertexShader: "varying vec2 hdAt; void main() { vec4 w = modelMatrix * vec4(position, 1.0); hdAt = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float hdTime; uniform float hdCloud; varying vec2 hdAt;
${NOISE}
void main() {
      float hdSh = smoothstep(0.5, 0.74, hdNoise(hdAt * 0.045 + hdTime * vec2(0.05, 0.018)) * 0.65 + hdNoise(hdAt * 0.11 - hdTime * vec2(0.03, 0.04)) * 0.35);
      gl_FragColor = vec4(vec3(1.0 - hdCloud * 0.26 * hdSh), 1.0);
    }`,
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
  });
  const clouds = new THREE.Mesh(cloudGeo, cloudMat);
  clouds.frustumCulled = false; clouds.renderOrder = -10;
  scene.add(clouds);
  const eye = new THREE.Vector3(), sunDir = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), sunCol = new THREE.Color(), cA = new THREE.Color(), cB = new THREE.Color();
  const grade = [1, 1, 1], airNow = [1, 0.2, 0.4, 0, 0, 0, 0, 0];
  let sized = "", last = 0, wasIn: boolean | null = null, dark = 0, room = 0;
  return {
    canvas,
    render(src, v, more) {
      const w = Math.max(1, Math.round(v.cw)), h = Math.max(1, Math.round(v.ch)), dpr = Math.min(v.dpr, lite ? 1.5 : 2);
      // (drawn on exactly the frame's own pixels: on a screen scaled by a quarter or a half a size worked out again came a
      // pixel off, and the whole picture, the walkers and the names with it, was stretched soft; the owner, 2026-11-18:
      // "ภาพตัวละครไม่ชัดเลย")
      void w; void h; void dpr;
      if (`${src.width},${src.height}` !== sized) { sized = `${src.width},${src.height}`; renderer.setPixelRatio(1); renderer.setSize(src.width, src.height, false); post.setSize(src.width, src.height, 1); }
      // the live town's frame, as it is
      const size = `${src.width},${src.height}`;
      if (!tex || texOf !== src || texSize !== size) {
        tex?.dispose();
        tex = new THREE.CanvasTexture(src);
        tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.NearestFilter;
        texOf = src; texSize = size;
        scene.background = tex;
      }
      tex.needsUpdate = true;

      // the hour
      const m = ((v.min % 1440) + 1440) % 1440;
      let i = 0;
      while (i < KEYS.length - 2 && m >= KEYS[i + 1][0]) i++;
      const t = (m - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]), k = t * t * (3 - 2 * t), A = H[KEYS[i][1]], B = H[KEYS[i + 1][1]], mix = (a: number, b: number) => a + (b - a) * k;
      for (let j = 0; j < 3; j++) grade[j] = mix(A.grade[j], B.grade[j]);
      for (let j = 0; j < airNow.length; j++) airNow[j] = mix(A.air[j], B.air[j]);
      const lamps = mix(A.lamps, B.lamps);
      sunDir.set(mix(A.sun[0], B.sun[0]), mix(A.sun[1], B.sun[1]), mix(A.sun[2], B.sun[2])).normalize();
      sunCol.copy(cA.setHex(A.col)).lerp(cB.setHex(B.col), k);

      // the live town's own camera
      const half = v.ch / (2 * PX_SIDE * v.s);
      camera.top = half; camera.bottom = -half; camera.right = (half * v.cw) / v.ch; camera.left = -camera.right;
      camera.updateProjectionMatrix();
      eye.set((v.cx / 32 + v.cy / 16) / 2, 0, (v.cy / 16 - v.cx / 32) / 2);
      camera.position.set(eye.x + Math.sin(YAW) * Math.cos(PITCH) * 250, Math.sin(PITCH) * 250, eye.z + Math.cos(YAW) * Math.cos(PITCH) * 250);
      camera.lookAt(eye);
      camera.updateMatrixWorld();
      right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);

      // (the live town has laid its own night and weather over the frame: here the hour only colours it a little, and
      // what is bright in it glows, more by night when the bright things are its lamps)
      const sec = performance.now() / 1000, gone = Math.min(0.05, last ? sec - last : 0), dt = more.still ? 0 : gone;
      last = sec;
      // Indoors the light is the room's (./engine's): warmer, closer about the corners. Going in or out the picture goes
      // dark and comes back.
      if (more.indoors !== wasIn) { if (wasIn !== null) dark = 1; wasIn = more.indoors; }
      dark = Math.max(0, dark - gone * 2.4);
      room += ((more.indoors ? 1 : 0) - room) * Math.min(1, gone * 4);
      const lightUp = 1 - dark * dark, warm = room * 0.8;
      post.look([(grade[0] + (1.08 - grade[0]) * warm) * lightUp, (grade[1] + (1.0 - grade[1]) * warm) * lightUp, (grade[2] + (0.88 - grade[2]) * warm) * lightUp],
        airNow[0], airNow[1] * 0.8 + 0.14 * room, (0.16 + 0.3 * lamps) * (1 - 0.45 * room));
      wetNow = more.wetAt;
      const out = more.indoors || more.sunless ? 0 : 1, wet = Math.max(0, Math.min(1, more.rain ?? 0)) * out;
      clouds.visible = more.clouds !== false && !more.indoors && airNow[7] > 0.02;
      clouds.position.set(Math.round(eye.x), 0, Math.round(eye.z));
      if (!more.still) cloudMat.uniforms.hdTime.value = sec;
      cloudMat.uniforms.hdCloud.value = airNow[7];
      air.update(dt, sec, eye, half, v.cw / v.ch, {
        motes: airNow[3] * 0.5 * out * (1 - wet), flies: airNow[4] * out * (1 - wet) * (1 - (more.winter ?? 0)), mist: wetNow ? Math.max(airNow[5], wet * 0.5) * out : 0, rays: airNow[6] * 0.6 * out * (1 - wet), rain: wet, dry: null, dim: lamps, petals: more.town ? (1 - lamps) * 0.4 * (1 - (more.winter ?? 0)) : 0, smoke: more.town ? 1 : 0,
        sunX: sunDir.dot(right), sunY: sunDir.dot(up), sun: sunCol,
      });
      post.render();
    },
    sync() { renderer.getContext().finish(); },
    dispose() { cloudGeo.dispose(); cloudMat.dispose(); tex?.dispose(); post.dispose(); air.dispose(); renderer.dispose(); },
  };
}
