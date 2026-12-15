// 3D-weergave voor de widget "Menselijk lichaam".
// Model: BodyParts3D 4.0 (DBCLS, CC BY 4.0), voor de browser vereenvoudigd door Human Atlas
// (https://github.com/ashemag/human-atlas, MIT). Het idee om per onderdeel verschuiving en zichtbaarheid
// in een kleine GPU-textuur te zetten (één tekenopdracht per stelsel) komt uit Human Atlas.
// Ombouw naar losse stelselbestanden met Nederlandse namen: scripts/anatomie/maak-anatomie.py.
import type * as THREE_NS from "three";
import { deelKleur, isDoorzichtig } from "./data/lichaam";

type T = typeof THREE_NS;

export interface Deel {
  /** Index over alle stelsels heen. */
  i: number;
  id: string;
  en: string;
  o: string;
  d?: string;
  z?: string;
  v?: "s" | "a";
  stelsel: string;
  p: [number, number, number, number, number];
  b: [number[], number[]];
}
export interface StelselBron {
  id: string;
  naam: string;
  bestand: string;
  bytes: number;
  gz: number;
  delen: Deel[];
}
export interface AnatomieIndex {
  bron: string;
  model: Model;
  stelsels: StelselBron[];
  delen: Deel[];
}

export type Model = "man" | "vrouw";
const basis = (m: Model) => `${import.meta.env.BASE_URL}anatomie/${m === "vrouw" ? "vrouw/" : ""}`;
const indexBeloftes = new Map<Model, Promise<AnatomieIndex>>();
export function laadIndex(model: Model = "man"): Promise<AnatomieIndex> {
  const bestaand = indexBeloftes.get(model);
  if (bestaand) return bestaand;
  const indexBelofte: Promise<AnatomieIndex> = fetch(`${basis(model)}anatomie.json`)
    .then((r) => {
      if (!r.ok) throw new Error("Het lichaamsmodel kon niet worden geladen.");
      return r.json();
    })
    .then((j: { bron: string; stelsels: StelselBron[] }) => {
      const delen: Deel[] = [];
      for (const s of j.stelsels)
        for (const d of s.delen) {
          d.stelsel = s.id;
          d.i = delen.length;
          delen.push(d);
        }
      return { ...j, model, delen };
    });
  indexBeloftes.set(model, indexBelofte);
  indexBelofte.catch(() => indexBeloftes.delete(model));
  return indexBelofte;
}

const bufferCache = new Map<string, Promise<ArrayBuffer>>();
async function laadBuffer(model: Model, s: StelselBron): Promise<ArrayBuffer> {
  const sleutel = `${model}/${s.id}`;
  let b = bufferCache.get(sleutel);
  if (!b) {
    b = (async () => {
      const r = await fetch(basis(model) + s.bestand);
      if (!r.ok) throw new Error("Een deel van het lichaamsmodel kon niet worden geladen.");
      const raw = await r.arrayBuffer();
      const kop = new Uint8Array(raw, 0, 2);
      // Sommige servers pakken .gz zelf al uit (Content-Encoding); alleen uitpakken als het nog gzip is.
      const data =
        kop[0] === 0x1f && kop[1] === 0x8b
          ? await new Response(
              new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip")),
            ).arrayBuffer()
          : raw;
      if (data.byteLength !== s.bytes)
        throw new Error("Het lichaamsmodel is niet volledig binnengekomen. Probeer het opnieuw.");
      return data;
    })();
    bufferCache.set(sleutel, b);
    b.catch(() => bufferCache.delete(sleutel));
  }
  return b;
}

export type Aanzicht = "voor" | "zij" | "achter";

export interface Toestand {
  zichtbaar: Set<string>;
  /** Geselecteerde onderdelen (indices). */
  gekozen: Set<number>;
  alleen: boolean;
  uit: number;
  draai: boolean;
}

export class Lichaam3D {
  private THREE: T;
  private el: HTMLElement;
  private index: AnatomieIndex;
  private renderer: THREE_NS.WebGLRenderer;
  private scene: THREE_NS.Scene;
  private camera: THREE_NS.PerspectiveCamera;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private controls: any;
  private stateData: Float32Array;
  private stateTex: THREE_NS.DataTexture;
  private selData: Uint8Array;
  private selTex: THREE_NS.DataTexture;
  private breedte: number;
  private meshes = new Map<string, THREE_NS.Mesh[]>();
  private laden = new Map<string, Promise<void>>();
  private centra: Float32Array;
  private pickMat: THREE_NS.ShaderMaterial;
  private pickTarget: THREE_NS.WebGLRenderTarget;
  private aangeraakt = false;
  /** Ruimte (px) die de knoppenbalken boven en onder innemen. */
  marges = { boven: 0, onder: 0, links: 0 };
  /** Beeld zoveel px naar rechts schuiven (ruimte voor het menu links), zonder het draaipunt te verplaatsen. */
  private schuifX = 0;
  private selSterkte = { value: 0.55 };
  private vuil = true;
  private raf = 0;
  private weg = false;
  private ro: ResizeObserver;
  private toestand: Toestand = {
    zichtbaar: new Set(),
    gekozen: new Set(),
    alleen: false,
    uit: 0,
    draai: false,
  };
  private uitNu = 0;
  private klok = performance.now();
  onVoortgang: (laden: string[]) => void = () => {};
  onFout: (f: string) => void = () => {};
  onTik: (deel: Deel | null) => void = () => {};
  /** Wordt elke getekende frame aangeroepen, voor het label bij de selectie. */
  onFrame: () => void = () => {};

  constructor(
    THREE: T,
    OrbitControls: new (c: THREE_NS.Camera, el: HTMLElement) => unknown,
    el: HTMLElement,
    index: AnatomieIndex,
  ) {
    this.THREE = THREE;
    this.el = el;
    this.index = index;
    const r = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.domElement.style.touchAction = "none";
    r.domElement.style.display = "block";
    r.domElement.setAttribute(
      "aria-label",
      "3D-model van het menselijk lichaam. Slepen om te draaien, knijpen of scrollen om te zoomen, tikken om een orgaan te kiezen.",
    );
    el.appendChild(r.domElement);
    this.renderer = r;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
    const c = new OrbitControls(this.camera, r.domElement) as {
      enableDamping: boolean;
      dampingFactor: number;
      minDistance: number;
      maxDistance: number;
      target: THREE_NS.Vector3;
      autoRotateSpeed: number;
      autoRotate: boolean;
      addEventListener: (e: string, f: () => void) => void;
      update: () => boolean;
      dispose: () => void;
      zoomToCursor?: boolean;
    };
    c.enableDamping = true;
    c.dampingFactor = 0.09;
    c.minDistance = 0.08;
    c.maxDistance = 12;
    c.autoRotateSpeed = 1.4;
    c.zoomToCursor = true;
    c.addEventListener("start", () => {
      this.aangeraakt = true;
    });
    c.addEventListener("change", () => {
      this.vuil = true;
    });
    this.controls = c;
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa3ad, 1.25));
    const licht = new THREE.DirectionalLight(0xfffaf2, 2.1);
    licht.position.set(-2, 4, 3);
    this.scene.add(licht);
    const achter = new THREE.DirectionalLight(0xe8f0ff, 1.3);
    achter.position.set(2, 2, -3);
    this.scene.add(achter);
    const voor = new THREE.DirectionalLight(0xffffff, 0.6);
    voor.position.set(0.5, 1, 4);
    this.scene.add(voor);

    const n = index.delen.length;
    this.breedte = THREE.MathUtils.ceilPowerOfTwo(n);
    this.stateData = new Float32Array(this.breedte * 4);
    this.stateTex = new THREE.DataTexture(
      this.stateData,
      this.breedte,
      1,
      THREE.RGBAFormat,
      THREE.FloatType,
    );
    this.selData = new Uint8Array(this.breedte * 4);
    this.selTex = new THREE.DataTexture(this.selData, this.breedte, 1);
    this.centra = new Float32Array(n * 3);
    index.delen.forEach((d, i) => {
      for (let k = 0; k < 3; k++) this.centra[i * 3 + k] = (d.b[0][k]! + d.b[1][k]!) / 2;
    });

    this.pickMat = new THREE.ShaderMaterial({
      uniforms: { partState: { value: this.stateTex }, stateWidth: { value: this.breedte } },
      vertexShader: `attribute float partIndex; uniform sampler2D partState; uniform float stateWidth; varying float vIdx; varying float vZicht;
        void main(){ vec4 s = texture2D(partState, vec2((partIndex + 0.5) / stateWidth, 0.5)); vIdx = partIndex; vZicht = s.w;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position + s.xyz, 1.0); }`,
      fragmentShader: `varying float vIdx; varying float vZicht;
        void main(){ if (vZicht < 0.5) discard; float id = floor(vIdx + 0.5) + 1.0;
        gl_FragColor = vec4(mod(id, 256.0) / 255.0, floor(id / 256.0) / 255.0, 0.0, 1.0); }`,
      side: THREE.DoubleSide,
    });
    this.pickTarget = new THREE.WebGLRenderTarget(1, 1);

    this.ro = new ResizeObserver(() => this.maat());
    this.ro.observe(el);
    this.maat();
    this.aanzicht("voor", false);
    this.koppelTik();
    const lus = () => {
      if (this.weg) return;
      this.raf = requestAnimationFrame(lus);
      this.tik();
    };
    lus();
  }

  private maat() {
    const w = Math.max(1, this.el.clientWidth),
      h = Math.max(1, this.el.clientHeight);
    // Op 4K-borden niet meer pixels tekenen dan nodig: maximaal ~8 miljoen.
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(8e6 / (w * h)));
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.camera.aspect = w / h;
    this.zetOffset();
    this.vuil = true;
  }

  private zetOffset() {
    const w = Math.max(1, this.el.clientWidth),
      h = Math.max(1, this.el.clientHeight);
    if (this.schuifX) this.camera.setViewOffset(w, h, -this.schuifX, 0, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  private materiaal(doorzichtig: boolean, opacity: number) {
    const THREE = this.THREE;
    const huid = doorzichtig;
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.05,
      roughness: 0.55,
      side: THREE.DoubleSide,
      transparent: huid,
      opacity: huid ? opacity : 1,
      depthWrite: !huid,
    });
    m.onBeforeCompile = (sh) => {
      sh.uniforms["partState"] = { value: this.stateTex };
      sh.uniforms["selState"] = { value: this.selTex };
      sh.uniforms["stateWidth"] = { value: this.breedte };
      sh.uniforms["selSterkte"] = this.selSterkte;
      sh.vertexShader =
        "attribute float partIndex; uniform sampler2D partState; uniform sampler2D selState; uniform float stateWidth; varying float vZicht; varying float vSel;\n" +
        sh.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          vec2 suv = vec2((partIndex + 0.5) / stateWidth, 0.5); vec4 st = texture2D(partState, suv);
          transformed += st.xyz; vZicht = st.w; vSel = texture2D(selState, suv).r;`,
        );
      sh.fragmentShader =
        "varying float vZicht; varying float vSel; uniform float selSterkte;\n" +
        sh.fragmentShader
          .replace(
            "#include <clipping_planes_fragment>",
            "#include <clipping_planes_fragment>\nif (vZicht < 0.5) discard;",
          )
          .replace(
            "#include <color_fragment>",
            "#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.72, 0.82), vSel * selSterkte);\nif (vSel > 0.5) diffuseColor.a = max(diffuseColor.a, 0.85);",
          );
    };
    return m;
  }

  /** Laadt een stelsel (eenmalig) en zet het in de scène. */
  laad(id: string): Promise<void> {
    let p = this.laden.get(id);
    if (p) return p;
    const s = this.index.stelsels.find((x) => x.id === id);
    if (!s) return Promise.resolve();
    p = (async () => {
      const buf = await laadBuffer(this.index.model, s);
      if (this.weg) return;
      const groepen: [Deel[], boolean][] = [
        [s.delen.filter((d) => !isDoorzichtig(s.id, d)), false],
        [s.delen.filter((d) => isDoorzichtig(s.id, d)), true],
      ];
      const lijst: THREE_NS.Mesh[] = [];
      for (const [delen, doorzichtig] of groepen) {
        if (!delen.length) continue;
        const mesh = this.bouwMesh(s.id, delen, buf, doorzichtig);
        this.scene.add(mesh);
        lijst.push(mesh);
      }
      this.meshes.set(s.id, lijst);
      if (!this.aangeraakt) this.aanzicht("voor");
      this.zetToestand(this.toestand);
      this.vuil = true;
    })();
    p.catch((e) => {
      this.laden.delete(id);
      this.onFout(e instanceof Error ? e.message : "Laden mislukt.");
    });
    this.laden.set(id, p);
    return p;
  }

  private bouwMesh(stelsel: string, delen: Deel[], buf: ArrayBuffer, doorzichtig: boolean) {
    const THREE = this.THREE;
    let nv = 0,
      ni = 0;
    for (const d of delen) {
      nv += d.p[3];
      ni += d.p[4];
    }
    const pos = new Float32Array(nv * 3),
      nor = new Int8Array(nv * 3),
      kleur = new Uint8Array(nv * 3),
      idx = new Float32Array(nv);
    const ind = new Uint32Array(ni);
    let v0 = 0,
      i0 = 0;
    const kl = new THREE.Color();
    for (const d of delen) {
      const [po, no, io, vc, ic] = d.p;
      const [lo, hi] = d.b;
      const q = new Uint16Array(buf, po, vc * 3);
      for (let k = 0; k < vc * 3; k++) {
        const a = k % 3;
        pos[v0 * 3 + k] = lo[a]! + (q[k]! / 65535) * (hi[a]! - lo[a]! || 1);
      }
      nor.set(new Int8Array(buf, no, vc * 3), v0 * 3);
      kl.set(deelKleur(stelsel, d.o, d.v)); // three zet hex om naar lineaire kleur, zoals vertex-kleuren verwachten
      const r = Math.round(kl.r * 255),
        g = Math.round(kl.g * 255),
        b = Math.round(kl.b * 255);
      for (let k = 0; k < vc; k++) {
        kleur[(v0 + k) * 3] = r;
        kleur[(v0 + k) * 3 + 1] = g;
        kleur[(v0 + k) * 3 + 2] = b;
        idx[v0 + k] = d.i;
      }
      const src = new Uint16Array(buf, io, ic);
      for (let k = 0; k < ic; k++) ind[i0 + k] = src[k]! + v0;
      v0 += vc;
      i0 += ic;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3, true));
    g.setAttribute("color", new THREE.BufferAttribute(kleur, 3, true));
    g.setAttribute("partIndex", new THREE.BufferAttribute(idx, 1));
    g.setIndex(new THREE.BufferAttribute(ind, 1));
    const mesh = new THREE.Mesh(g, this.materiaal(doorzichtig, stelsel === "huid" ? 0.16 : 0.38));
    mesh.frustumCulled = false;
    mesh.renderOrder = doorzichtig ? (stelsel === "huid" ? 6 : 5) : 0;
    mesh.name = stelsel;
    mesh.userData["doorzichtig"] = doorzichtig;
    return mesh;
  }

  geladen(id: string) {
    return this.meshes.has(id);
  }

  zetToestand(t: Toestand) {
    const nieuwDraai = t.draai !== this.toestand.draai;
    this.toestand = t;
    this.controls.autoRotate = t.draai;
    this.selSterkte.value = t.alleen ? 0 : 0.55;
    if (nieuwDraai) this.vuil = true;
    this.schrijfState();
  }

  private schrijfState() {
    const t = this.toestand,
      k = this.uitNu;
    this.index.delen.forEach((d, i) => {
      const zicht = t.alleen ? t.gekozen.has(i) : t.zichtbaar.has(d.stelsel) || t.gekozen.has(i);
      const c = this.centra;
      // Uit elkaar: alles schuift weg van het midden van het lichaam, organen het verst.
      const f =
        k *
        (d.stelsel === "skelet" || d.stelsel === "spieren" || d.stelsel === "huid" ? 0.55 : 1.1);
      this.stateData[i * 4] = c[i * 3]! * f * 1.6;
      this.stateData[i * 4 + 1] = (c[i * 3 + 1]! - 1.0) * f * 0.45;
      this.stateData[i * 4 + 2] = (c[i * 3 + 2]! + 0.02) * f * 2.2;
      this.stateData[i * 4 + 3] = zicht ? 1 : 0;
      this.selData[i * 4] = t.gekozen.has(i) ? 255 : 0;
    });
    this.stateTex.needsUpdate = true;
    this.selTex.needsUpdate = true;
    this.vuil = true;
  }

  /** Huidige positie (met verschuiving) van het midden van een onderdeel. */
  positie(i: number) {
    return new this.THREE.Vector3(
      this.centra[i * 3]! + this.stateData[i * 4]!,
      this.centra[i * 3 + 1]! + this.stateData[i * 4 + 1]!,
      this.centra[i * 3 + 2]! + this.stateData[i * 4 + 2]!,
    );
  }

  /** Midden van een groep onderdelen (met verschuiving). */
  midden(indices: number[]) {
    const v = new this.THREE.Vector3();
    for (const i of indices) v.add(this.positie(i));
    return v.divideScalar(Math.max(1, indices.length));
  }

  /** Schermpositie (px binnen de widget) van een punt, of null als het achter de camera ligt. */
  scherm(p: THREE_NS.Vector3) {
    const v = p.clone().project(this.camera);
    if (v.z > 1) return null;
    return { x: ((v.x + 1) / 2) * this.el.clientWidth, y: ((1 - v.y) / 2) * this.el.clientHeight };
  }

  private doos(indices: Iterable<number>) {
    const THREE = this.THREE,
      box = new THREE.Box3(),
      d = this.index.delen;
    for (const i of indices) {
      const o = new THREE.Vector3(
        this.stateData[i * 4],
        this.stateData[i * 4 + 1],
        this.stateData[i * 4 + 2],
      );
      box.expandByPoint(new THREE.Vector3().fromArray(d[i]!.b[0]).add(o));
      box.expandByPoint(new THREE.Vector3().fromArray(d[i]!.b[1]).add(o));
    }
    return box;
  }

  /** Camera zo zetten dat de gegeven onderdelen (of alles wat zichtbaar is) passen. */
  pas(indices?: number[], richting?: THREE_NS.Vector3, ruimte = 1.06) {
    const THREE = this.THREE;
    const lijst =
      indices ??
      this.index.delen.filter((_, i) => this.stateData[i * 4 + 3]! > 0.5).map((d) => d.i);
    const box = lijst.length
      ? this.doos(lijst)
      : new THREE.Box3(new THREE.Vector3(-0.3, 0, -0.2), new THREE.Vector3(0.3, 1.75, 0.2));
    const midden = box.getCenter(new THREE.Vector3()),
      maat = box.getSize(new THREE.Vector3());
    const dir = (richting ?? this.camera.position.clone().sub(this.controls.target)).normalize();
    const fov = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const hoog = maat.y / 2,
      breed = Math.max(maat.x, maat.z) / 2;
    // Alleen de vrije strook tussen knoppen boven en onder telt als beeld.
    const h = Math.max(1, this.el.clientHeight);
    const vrij = Math.max(0.35, (h - this.marges.boven - this.marges.onder) / h);
    const w = Math.max(1, this.el.clientWidth);
    const links = Math.min(this.marges.links, w * 0.5);
    const vrijB = (w - links) / w;
    this.schuifX = links / 2;
    this.zetOffset();
    const afstand =
      Math.max(
        hoog / (Math.tan(fov) * vrij),
        breed / (Math.tan(fov) * this.camera.aspect * vrijB),
      ) *
        ruimte +
      Math.max(maat.x, maat.z) / 2;
    // Doel iets verschuiven zodat het model midden in die vrije strook staat.
    const schuif = ((this.marges.onder - this.marges.boven) / h) * Math.tan(fov) * afstand;
    midden.y -= schuif;
    this.controls.target.copy(midden);
    this.camera.position.copy(midden).addScaledVector(dir, Math.max(0.15, afstand));
    this.controls.update();
    this.vuil = true;
  }

  aanzicht(a: Aanzicht, pas = true) {
    const THREE = this.THREE;
    const dir =
      a === "voor"
        ? new THREE.Vector3(0, 0.05, 1)
        : a === "achter"
          ? new THREE.Vector3(0, 0.05, -1)
          : new THREE.Vector3(1, 0.05, 0);
    if (!pas) {
      this.controls.target.set(0, 0.88, 0);
      this.camera.position.set(0, 0.95, 4.6);
      this.controls.update();
      return;
    }
    const sel = [...this.toestand.gekozen];
    this.pas(this.toestand.alleen && sel.length ? sel : undefined, dir);
  }

  zoom(factor: number) {
    const t = this.controls.target as THREE_NS.Vector3;
    const v = this.camera.position.clone().sub(t).multiplyScalar(factor);
    if (v.length() < 0.08 || v.length() > 12) return;
    this.camera.position.copy(t).add(v);
    this.controls.update();
    this.vuil = true;
  }

  private koppelTik() {
    const el = this.renderer.domElement;
    const neer = new Map<number, { x: number; y: number }>();
    let meer = false;
    el.addEventListener("pointerdown", (e) => {
      neer.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (neer.size > 1) meer = true;
    });
    const los = (e: PointerEvent) => {
      const s = neer.get(e.pointerId);
      neer.delete(e.pointerId);
      if (!s) return;
      const was = meer;
      if (neer.size === 0) meer = false;
      if (
        was ||
        Math.hypot(e.clientX - s.x, e.clientY - s.y) > (e.pointerType === "touch" ? 12 : 6)
      )
        return;
      const r = el.getBoundingClientRect();
      const i = this.kies(
        e.clientX - r.left,
        e.clientY - r.top,
        e.pointerType === "touch" ? 14 : 6,
      );
      this.onTik(i >= 0 ? this.index.delen[i]! : null);
    };
    el.addEventListener("pointerup", los);
    el.addEventListener("pointercancel", (e) => neer.delete(e.pointerId));
  }

  /** GPU-keuze: tekent onderdeelnummers in een klein vak rond de tik en kiest het dichtstbijzijnde. */
  private kies(x: number, y: number, straal: number): number {
    const r = this.renderer,
      w = this.el.clientWidth,
      h = this.el.clientHeight,
      dpr = r.getPixelRatio();
    const n = Math.max(1, Math.round(straal * 2 * dpr) | 1);
    if (this.pickTarget.width !== n) this.pickTarget.setSize(n, n);
    // Eerst zonder doorzichtige delen (huid, longen) kiezen, zodat je erdoorheen kunt tikken.
    const doorzichtig = [...this.meshes.values()].flat().filter((m) => m.userData["doorzichtig"]);
    for (const m of doorzichtig) m.visible = false;
    let best = this.kiesPas(x, y, n, w, h, dpr);
    for (const m of doorzichtig) m.visible = true;
    if (best < 0 && doorzichtig.length) best = this.kiesPas(x, y, n, w, h, dpr);
    this.vuil = true;
    return best;
  }

  private kiesPas(x: number, y: number, n: number, w: number, h: number, dpr: number): number {
    const r = this.renderer;
    const sx = (x - this.schuifX) * dpr;
    this.camera.setViewOffset(w * dpr, h * dpr, sx - n / 2, y * dpr - n / 2, n, n);
    this.scene.overrideMaterial = this.pickMat;
    const oudeKleur = r.getClearAlpha();
    r.setClearColor(0x000000, 0);
    r.setRenderTarget(this.pickTarget);
    r.clear();
    r.render(this.scene, this.camera);
    r.setRenderTarget(null);
    r.setClearColor(0x000000, oudeKleur);
    this.scene.overrideMaterial = null;
    this.zetOffset();
    const px = new Uint8Array(n * n * 4);
    r.readRenderTargetPixels(this.pickTarget, 0, 0, n, n, px);
    let best = -1,
      bestD = Infinity;
    const m = (n - 1) / 2;
    for (let yy = 0; yy < n; yy++)
      for (let xx = 0; xx < n; xx++) {
        const o = (yy * n + xx) * 4,
          id = px[o]! + px[o + 1]! * 256;
        if (!id) continue;
        const dd = (xx - m) ** 2 + (yy - m) ** 2;
        if (dd < bestD) {
          bestD = dd;
          best = id - 1;
        }
      }
    return best;
  }

  private tik() {
    const nu = performance.now(),
      dt = Math.min(0.05, (nu - this.klok) / 1000);
    this.klok = nu;
    if (Math.abs(this.uitNu - this.toestand.uit) > 0.0005) {
      this.uitNu += (this.toestand.uit - this.uitNu) * (1 - Math.exp(-8 * dt));
      if (Math.abs(this.uitNu - this.toestand.uit) <= 0.0005) this.uitNu = this.toestand.uit;
      this.schrijfState();
    }
    const beweegt = this.controls.update();
    if (!this.vuil && !beweegt && !this.controls.autoRotate) return;
    this.vuil = false;
    this.renderer.render(this.scene, this.camera);
    this.onFrame();
  }

  opruimen() {
    this.weg = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.controls.dispose();
    for (const m of [...this.meshes.values()].flat()) {
      m.geometry.dispose();
      (m.material as THREE_NS.Material).dispose();
    }
    this.pickMat.dispose();
    this.pickTarget.dispose();
    this.stateTex.dispose();
    this.selTex.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
