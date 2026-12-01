import {
  ACESFilmicToneMapping,
  BoxGeometry,
  Color,
  DirectionalLight,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  Quaternion,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three"
import { MEATBALL_FLAVORS } from "@/content/emporio"
import { contactShadow, noiseNormalMap, studioEnvironment } from "@/lib/render-realism"

/** Smooth 3D value noise in about -1..1, for lumping the ball's surface. */
function noise3(x: number, y: number, z: number) {
  const hash = (i: number, j: number, k: number) => {
    const h = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453
    return (h - Math.floor(h)) * 2 - 1
  }
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const zi = Math.floor(z)
  const fade = (t: number) => t * t * (3 - 2 * t)
  const u = fade(x - xi)
  const v = fade(y - yi)
  const w = fade(z - zi)
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t
  const corner = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz)
  return lerp(
    lerp(lerp(corner(0, 0, 0), corner(1, 0, 0), u), lerp(corner(0, 1, 0), corner(1, 1, 0), u), v),
    lerp(lerp(corner(0, 0, 1), corner(1, 0, 1), u), lerp(corner(0, 1, 1), corner(1, 1, 1), u), v),
    w,
  )
}

/** A hand-rolled ball: a sphere pushed in and out by two scales of noise. */
function meatballGeometry() {
  const geometry = new IcosahedronGeometry(1, 48)
  const position = geometry.attributes.position
  const point = new Vector3()
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).normalize()
    const lumps = noise3(point.x * 2.2 + 3, point.y * 2.2, point.z * 2.2) * 0.07
    const crumbs = noise3(point.x * 9, point.y * 9 + 5, point.z * 9) * 0.03
    // Slightly flattened underneath, where it sat in the pan.
    const squash = point.y < -0.55 ? (point.y + 0.55) * 0.18 : 0
    point.multiplyScalar(1 + lumps + crumbs - squash)
    position.setXYZ(i, point.x, point.y, point.z)
  }
  geometry.computeVertexNormals()
  return geometry
}

/**
 * The Step 3 meatball: one ball that turns as the page scrolls and changes flavour
 * (colour, sauce sheen and garnish) from one meatball to the next.
 */
export function createMeatballScene(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true })
  if (!context) return

  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  const camera = new OrthographicCamera(-1.65, 1.65, 2.45, -2.45, 0.1, 30)
  camera.position.set(0, 1.6, 10)
  camera.lookAt(0, -0.1, 0)

  const scene = new Scene()
  const environment = studioEnvironment(renderer)
  scene.environment = environment
  const key = new DirectionalLight("#fff1dc", 1.6)
  key.position.set(-3, 5, 6)
  const rim = new DirectionalLight("#ffd9b0", 0.7)
  rim.position.set(4, 2, -4)
  const shadow = contactShadow(2.6, 1.2, -1.32, 0.55)
  const tilt = new Group()
  const ball = new Group()
  tilt.add(ball)
  scene.add(tilt, key, rim, shadow)

  const crumb = noiseNormalMap(40, 3, 5, 9, 2)
  const geometry = meatballGeometry()
  // Browned meat with a glossy coat of sauce over it.
  const material = new MeshPhysicalMaterial({
    color: MEATBALL_FLAVORS[0].meat,
    roughness: 0.72,
    normalMap: crumb,
    normalScale: new Vector2(0.9, 0.9),
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
    sheen: 0.4,
    sheenColor: new Color(MEATBALL_FLAVORS[0].glaze),
    sheenRoughness: 0.5,
  })
  const meatball = new Mesh(geometry, material)
  meatball.scale.setScalar(1.2)
  ball.add(meatball)

  // Garnish flecks scattered over the top of the ball.
  const fleckGeometry = new BoxGeometry(0.09, 0.016, 0.05)
  const fleckMaterial = new MeshStandardMaterial({
    color: MEATBALL_FLAVORS[0].fleck,
    roughness: 0.7,
  })
  const flecks = new InstancedMesh(fleckGeometry, fleckMaterial, 70)
  const matrix = new Matrix4()
  const turn = new Quaternion()
  const up = new Vector3(0, 1, 0)
  for (let i = 0; i < flecks.count; i++) {
    // Golden-angle spiral over the upper half, nudged a little at random.
    const t = (i + 0.5) / flecks.count
    const y = 1 - t * 0.85
    const r = Math.sqrt(1 - y * y)
    const angle = i * 2.39996 + Math.sin(i * 12.9) * 0.4
    const normal = new Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r)
    turn.setFromUnitVectors(up, normal)
    const spin = new Quaternion().setFromAxisAngle(normal, i * 1.7)
    matrix.compose(
      normal.clone().multiplyScalar(1.2 * 1.05),
      spin.multiply(turn),
      new Vector3(1, 1, 0.6 + (i % 3) * 0.3),
    )
    flecks.setMatrixAt(i, matrix)
  }
  ball.add(flecks)

  const meats = MEATBALL_FLAVORS.map((flavor) => new Color(flavor.meat))
  const glazes = MEATBALL_FLAVORS.map((flavor) => new Color(flavor.glaze))
  const fleckColors = MEATBALL_FLAVORS.map((flavor) => new Color(flavor.fleck))
  const last = MEATBALL_FLAVORS.length - 1

  function draw(position: number, spinning: boolean, pointerX: number, pointerY: number) {
    const first = Math.max(0, Math.min(last, Math.floor(position)))
    const next = Math.min(first + 1, last)
    const blend = Math.max(0, Math.min(1, (position - first - 0.35) / 0.3))
    material.color.lerpColors(meats[first], meats[next], blend)
    material.sheenColor.lerpColors(glazes[first], glazes[next], blend)
    fleckMaterial.color.lerpColors(fleckColors[first], fleckColors[next], blend)
    // A small dip in size mid-change, so each new ball seems to arrive.
    const swap = Math.sin(blend * Math.PI)
    ball.scale.setScalar(1 - swap * 0.08)
    ball.rotation.y = spinning ? position * Math.PI * 2 + 0.4 : 0.4
    tilt.rotation.set(pointerY * 0.12 + 0.08, pointerX * 0.15, -pointerX * 0.05)
    renderer.render(scene, camera)
  }

  return {
    draw,
    resize(width: number, height: number) {
      const vertical = 2.1
      const horizontal = vertical * (width / height)
      camera.left = -horizontal
      camera.right = horizontal
      camera.top = vertical
      camera.bottom = -vertical
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      fleckGeometry.dispose()
      fleckMaterial.dispose()
      flecks.dispose()
      shadow.geometry.dispose()
      shadow.material.map?.dispose()
      shadow.material.dispose()
      environment.dispose()
      crumb.dispose()
      renderer.dispose()
    },
  }
}
