'use client';

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  COUNTRY_BY_CODE,
  type GlobeDev,
  entryToDev,
  flagEmoji,
} from '@/lib/globe-data';
import type { GlobeResponse } from '@/lib/devwrapped-api';
import { GitHubAvatar } from './GitHubIdentity';
import TopLanguage from './TopLanguage';
import styles from './GlobeView.module.css';

interface GlobeViewProps {
  data: GlobeResponse | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
  focusHandle?: string;
  tokenFor: (handle: string) => string | null;
  pinBusy: boolean;
  pinError: string;
  onBack: () => void;
  onWrap: () => void;
  onRemove: (handle: string) => void;
}

const DEFAULT_DISTANCE = 3.5;
const MIN_DISTANCE = 1.18;
const MAX_DISTANCE = 7;
const num = (value: number) => value.toLocaleString('en-US');

function latLngToVector(lat: number, lng: number, radius = 1) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

function CountUp({ value, reduced, delay = 0 }: { value: number; reduced: boolean; delay?: number }) {
  const [shown, setShown] = useState(reduced ? value : 0);
  const from = useRef(0);
  useEffect(() => {
    if (reduced) {
      setShown(value);
      return;
    }
    const start = from.current;
    let frame = 0;
    const begin = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - begin) / 1700));
      const eased = 1 - Math.pow(1 - t, 4);
      const next = Math.round(start + (value - start) * eased);
      setShown(next);
      from.current = next;
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced, delay]);
  return <>{num(shown)}</>;
}

type Marker = { x: number; y: number; radius: number; visible: boolean };
type Tween = {
  start: number;
  duration: number;
  from: THREE.Vector3;
  rotation: THREE.Quaternion;
  fromDistance: number;
  toDistance: number;
};

const EARTH_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vViewDir = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const EARTH_FRAGMENT = /* glsl */ `
  uniform sampler2D dayMap;
  uniform sampler2D nightMap;
  uniform sampler2D specMap;
  uniform vec3 sunDir;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 v = normalize(vViewDir);
    float d = dot(n, sunDir);
    float dayAmount = smoothstep(-0.14, 0.22, d);
    vec3 day = texture2D(dayMap, vUv).rgb;
    vec3 night = texture2D(nightMap, vUv).rgb;
    float water = texture2D(specMap, vUv).r;

    vec3 lit = day * (0.07 + 1.35 * max(d, 0.0));
    float glint = pow(max(dot(reflect(-sunDir, n), v), 0.0), 55.0) * water * 1.1;
    vec3 dayColor = lit + vec3(0.9, 0.95, 1.0) * glint;
    vec3 nightColor = day * 0.025 + night * vec3(1.6, 1.15, 0.65);

    float dusk = smoothstep(-0.05, 0.12, d) * (1.0 - smoothstep(0.12, 0.38, d));
    vec3 color = mix(nightColor, dayColor, dayAmount) + vec3(0.32, 0.12, 0.04) * dusk * 0.35;

    float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    color += vec3(0.25, 0.52, 1.0) * rim * (0.15 + 0.6 * dayAmount) * 0.9;

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

const ATMOSPHERE_VERTEX = /* glsl */ `
  varying vec3 vNormalV;
  void main() {
    vNormalV = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ATMOSPHERE_FRAGMENT = /* glsl */ `
  varying vec3 vNormalV;
  void main() {
    float intensity = pow(max(0.68 - dot(vNormalV, vec3(0.0, 0.0, 1.0)), 0.0), 3.2);
    gl_FragColor = vec4(0.28, 0.58, 1.0, 1.0) * intensity * 1.7;
  }
`;

export default function GlobeView({ data, loading, error, onRetry, focusHandle, tokenFor, pinBusy, pinError, onBack, onWrap, onRemove }: GlobeViewProps) {
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const hoverRef = useRef<HTMLDivElement>(null);
  const markerEls = useRef(new Map<string, HTMLSpanElement>());
  const api = useRef<{ flyTo: (lat: number, lng: number, distance: number) => void; zoom: (factor: number) => void; resume: (on: boolean) => void } | null>(null);

  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [boardOpen, setBoardOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [openTile, setOpenTile] = useState<'devs' | 'country' | null>(null);
  const closeTimer = useRef(0);
  const statsRef = useRef<HTMLElement>(null);

  const devs = useMemo(() => (data?.devs ?? []).flatMap((entry) => {
    const dev = entryToDev(entry, !!tokenFor(entry.handle));
    return dev ? [dev] : [];
  }), [data, tokenFor]);
  const stats = data?.stats ?? { developers: 0, commits: 0, projects: 0, topCountry: null };
  const countryTotals = (data?.countries ?? []).map((country) => ({
    ...country,
    code: country.country,
    name: COUNTRY_BY_CODE[country.country]?.name ?? country.country,
  }));
  const leaderboard = data?.leaderboard ?? [];
  const rankOf = new Map(leaderboard.map(({ handle, rank }) => [handle, rank]));
  const you = devs.find((dev) => dev.you);
  const selected = devs.find((dev) => dev.id === selectedId);
  const focusDev = devs.find((dev) => dev.id === focusHandle);
  const topTen = leaderboard.slice(0, 10);
  const youRank = you ? rankOf.get(you.id) : undefined;
  const youOutsideTop = youRank !== undefined && youRank > 10;

  const devsRef = useRef(devs);
  devsRef.current = devs;
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;
  const select = useCallback((id: string | null, fly = true) => {
    if (id) setBoardOpen(false);
    setSelectedId(id);
    api.current?.resume(id === null);
    if (id && fly) {
      const dev = devsRef.current.find((candidate) => candidate.id === id);
      if (dev) api.current?.flyTo(dev.lat, dev.lng, 1.75);
    }
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const overlay = overlayRef.current;
    if (!stage || !overlay) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    stage.appendChild(renderer.domElement);
    renderer.domElement.className = styles.canvas;
    const onContextLost = (event: Event) => {
      event.preventDefault();
      setFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
    const start = latLngToVector(18, 12).multiplyScalar(9);
    camera.position.copy(start);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = MIN_DISTANCE;
    controls.maxDistance = MAX_DISTANCE;
    controls.zoomSpeed = 0.8;
    controls.autoRotate = !reduced;
    controls.autoRotateSpeed = 1.1;

    const manager = new THREE.LoadingManager(() => setLoaded(true));
    const loader = new THREE.TextureLoader(manager);
    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    const load = (file: string, srgb: boolean) => {
      const texture = loader.load(`/globe/${file}`, undefined, undefined, () => setFailed(true));
      texture.anisotropy = anisotropy;
      if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    };
    const dayMap = load('earth_atmos_2048.jpg', true);
    const nightMap = load('earth_lights_2048.png', true);
    const specMap = load('earth_specular_2048.jpg', false);
    const cloudMap = load('earth_clouds_1024.png', true);

    const sunDir = new THREE.Vector3(1, 0.25, 0.6).normalize();
    const earthMaterial = new THREE.ShaderMaterial({
      uniforms: { dayMap: { value: dayMap }, nightMap: { value: nightMap }, specMap: { value: specMap }, sunDir: { value: sunDir } },
      vertexShader: EARTH_VERTEX,
      fragmentShader: EARTH_FRAGMENT,
    });
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 128), earthMaterial);
    scene.add(earth);

    const cloudMaterial = new THREE.MeshLambertMaterial({ map: cloudMap, transparent: true, opacity: 0.55, depthWrite: false });
    const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.012, 96, 96), cloudMaterial);
    scene.add(clouds);
    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    scene.add(sun, new THREE.AmbientLight(0x1a2438, 0.4));

    const atmosphereMaterial = new THREE.ShaderMaterial({
      vertexShader: ATMOSPHERE_VERTEX,
      fragmentShader: ATMOSPHERE_FRAGMENT,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(1.16, 64, 64), atmosphereMaterial);
    scene.add(atmosphere);

    const starCount = 2600;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const direction = new THREE.Vector3().randomDirection().multiplyScalar(70 + Math.random() * 30);
      starPositions.set([direction.x, direction.y, direction.z], i * 3);
      const warmth = Math.random();
      const brightness = 0.45 + Math.random() * 0.55;
      starColors.set([brightness, brightness * (0.85 + warmth * 0.15), brightness * (1 - warmth * 0.25)], i * 3);
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMaterial = new THREE.PointsMaterial({ size: 0.28, vertexColors: true, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false });
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    // ----- sizing -----
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = stage;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(h, 1);
      // On narrow screens widen the field of view so the whole globe fits.
      camera.fov = camera.aspect < 1 ? 40 / Math.max(camera.aspect, 0.55) : 40;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    resize();

    // ----- camera flights -----
    let tween: Tween | null = null;
    let resumeTimer = 0;
    const flyTo = (lat: number, lng: number, distance: number, duration = 1.5) => {
      const from = camera.position.clone().normalize();
      const to = latLngToVector(lat, lng).normalize();
      tween = {
        start: performance.now(),
        duration: duration * 1000,
        from,
        rotation: new THREE.Quaternion().setFromUnitVectors(from, to),
        fromDistance: camera.position.length(),
        toDistance: distance,
      };
      controls.enabled = false;
      controls.autoRotate = false;
    };
    const resume = (on: boolean) => {
      window.clearTimeout(resumeTimer);
      if (on && !reduced) resumeTimer = window.setTimeout(() => (controls.autoRotate = true), 1200);
      else controls.autoRotate = false;
    };
    api.current = {
      flyTo: (lat, lng, distance) => flyTo(lat, lng, distance),
      zoom: (factor) => {
        const direction = camera.position.clone().normalize();
        const next = THREE.MathUtils.clamp(camera.position.length() * factor, MIN_DISTANCE, MAX_DISTANCE);
        const target = new THREE.Vector3().copy(direction);
        const lat = 90 - (Math.acos(target.y) * 180) / Math.PI;
        const lng = (Math.atan2(target.z, -target.x) * 180) / Math.PI - 180;
        flyTo(lat, lng, next, 0.6);
      },
      resume,
    };
    flyTo(20, 14, DEFAULT_DISTANCE, reduced ? 0.01 : 2.8);

    controls.addEventListener('start', () => {
      window.clearTimeout(resumeTimer);
      controls.autoRotate = false;
    });
    controls.addEventListener('end', () => {
      if (selectedRef.current === null) resume(true);
    });

    // ----- markers + picking -----
    const markers = new Map<string, Marker>();
    const positions = new Map<string, THREE.Vector3>();
    const tmp = new THREE.Vector3();
    const hoverLabel = hoverRef.current;
    let hoverId: string | null = null;

    const nearest = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      let best: string | null = null;
      let bestDistance = Infinity;
      for (const [id, marker] of markers) {
        if (!marker.visible) continue;
        const distance = Math.hypot(marker.x - x, marker.y - y);
        if (distance <= marker.radius && distance < bestDistance) {
          bestDistance = distance;
          best = id;
        }
      }
      return best;
    };

    let down: { x: number; y: number } | null = null;
    const onDown = (event: PointerEvent) => (down = { x: event.clientX, y: event.clientY });
    const onUp = (event: PointerEvent) => {
      if (!down) return;
      const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
      down = null;
      if (moved > 5) return;
      const id = nearest(event.clientX, event.clientY);
      if (id) select(id);
      else if (selectedRef.current) select(null);
    };
    const onMove = (event: PointerEvent) => {
      if (down || !hoverLabel) return;
      const id = nearest(event.clientX, event.clientY);
      if (id === hoverId) {
        if (id) hoverLabel.style.transform = `translate3d(${markers.get(id)!.x}px, ${markers.get(id)!.y}px, 0)`;
        return;
      }
      hoverId = id;
      renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
      const dev = id ? devsRef.current.find((candidate) => candidate.id === id) : undefined;
      if (dev && id) {
        hoverLabel.textContent = `${dev.name} · ${num(dev.commits)} commits`;
        hoverLabel.dataset.show = 'true';
        hoverLabel.style.transform = `translate3d(${markers.get(id)!.x}px, ${markers.get(id)!.y}px, 0)`;
      } else {
        hoverLabel.dataset.show = 'false';
      }
    };
    const onLeave = () => {
      if (hoverLabel) hoverLabel.dataset.show = 'false';
      hoverId = null;
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerleave', onLeave);
    renderer.domElement.style.cursor = 'grab';

    // ----- render loop -----
    const clock = new THREE.Clock();
    const identity = new THREE.Quaternion();
    const slerped = new THREE.Quaternion();
    let frame = 0;
    let lod = '';

    const render = () => {
      frame = requestAnimationFrame(render);
      const delta = Math.min(clock.getDelta(), 0.05);

      if (tween) {
        const t = Math.min(1, (performance.now() - tween.start) / tween.duration);
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        slerped.copy(identity).slerp(tween.rotation, eased);
        const distance = tween.fromDistance + (tween.toDistance - tween.fromDistance) * eased;
        camera.position.copy(tween.from).applyQuaternion(slerped).multiplyScalar(distance);
        if (t >= 1) {
          tween = null;
          controls.enabled = true;
          if (selectedRef.current === null) resume(true);
        }
      }

      const distance = camera.position.length();
      controls.rotateSpeed = THREE.MathUtils.clamp((distance - 1) * 0.32, 0.12, 0.9);
      controls.update(delta);

      // Light the globe from a fixed angle relative to the viewer, so a
      // day/night terminator with city lights is always on screen.
      sunDir.copy(camera.position).normalize();
      sunDir.applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.72).add(new THREE.Vector3(0, 0.22, 0)).normalize();
      sun.position.copy(sunDir).multiplyScalar(10);
      clouds.rotation.y += delta * 0.006;
      stars.rotation.y += delta * 0.002;

      const width = stage.clientWidth;
      const height = stage.clientHeight;
      const nextLod = distance < 1.85 ? 'near' : distance < 2.6 ? 'mid' : 'far';
      if (nextLod !== lod) {
        lod = nextLod;
        overlay.dataset.lod = nextLod;
      }

      if (markers.size > devsRef.current.length) {
        const live = new Set(devsRef.current.map((dev) => dev.id));
        for (const id of markers.keys()) if (!live.has(id)) markers.delete(id);
      }

      for (const dev of devsRef.current) {
        const el = markerEls.current.get(dev.id);
        if (!el) continue;
        let position = positions.get(dev.id);
        if (!position) {
          position = latLngToVector(dev.lat, dev.lng, 1.004);
          positions.set(dev.id, position);
        }
        const facing = position.dot(camera.position);
        if (facing <= 1.003) {
          if (el.dataset.hidden !== 'true') el.dataset.hidden = 'true';
          const marker = markers.get(dev.id);
          if (marker) marker.visible = false;
          continue;
        }
        tmp.copy(position).project(camera);
        const x = (tmp.x * 0.5 + 0.5) * width;
        const y = (-tmp.y * 0.5 + 0.5) * height;
        el.dataset.hidden = 'false';
        el.style.opacity = String(Math.min(1, (facing - 1) / 0.1));
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        const radius = dev.you || dev.id === selectedRef.current || lod === 'near' ? 20 : 14;
        markers.set(dev.id, { x, y, radius, visible: true });
      }

      renderer.render(scene, camera);
    };
    render();

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(resumeTimer);
      observer.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerleave', onLeave);
      [dayMap, nightMap, specMap, cloudMap].forEach((texture) => texture.dispose());
      [earth, clouds, atmosphere].forEach((mesh) => mesh.geometry.dispose());
      [earthMaterial, cloudMaterial, atmosphereMaterial, starMaterial].forEach((material) => material.dispose());
      starGeometry.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      api.current = null;
    };
  }, [reduced, select]);

  // After adding a wrap, glide to the new pin once the globe has appeared.
  useEffect(() => {
    if (!loaded || !focusDev) return;
    const timer = window.setTimeout(() => select(focusDev.id), reduced ? 100 : 3200);
    return () => window.clearTimeout(timer);
  }, [loaded, focusDev, reduced, select]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.fullscreenElement) {
        if (selectedRef.current) select(null);
        else onBack();
      }
      if (event.key === '+' || event.key === '=') api.current?.zoom(0.7);
      if (event.key === '-') api.current?.zoom(1.4);
    };
    const onFullscreen = () => setFullscreen(!!document.fullscreenElement);
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFullscreen);
    };
  }, [onBack, select]);

  useEffect(() => {
    if (!openTile) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!statsRef.current?.contains(event.target as Node)) setOpenTile(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpenTile(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [openTile]);

  const hoverTile = (tile: 'devs' | 'country') => ({
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      window.clearTimeout(closeTimer.current);
      setOpenTile(tile);
    },
    onPointerLeave: (event: React.PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      window.clearTimeout(closeTimer.current);
      closeTimer.current = window.setTimeout(() => setOpenTile((current) => (current === tile ? null : current)), 180);
    },
  });

  const flyToCountry = (code: string) => {
    const country = COUNTRY_BY_CODE[code];
    if (!country) return;
    select(null, false);
    api.current?.flyTo(country.lat, country.lng, 2.3);
    setOpenTile(null);
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen?.().catch(() => {});
  };

  const top = countryTotals.find((country) => country.code === stats.topCountry);
  const selectedCountry = selected ? COUNTRY_BY_CODE[selected.country] : undefined;
  const share = selected && stats.commits ? (selected.commits / stats.commits) * 100 : 0;
  const ticker = countryTotals.slice(0, 14);

  const tiles = [
    { label: 'Developers on the globe', value: stats.developers, hue: '#7AB8FF' },
    { label: 'Total commits · 2026', value: stats.commits, hue: '#F6339A' },
    { label: 'Total projects', value: stats.projects, hue: '#3DDC97' },
  ];

  return (
    <div ref={rootRef} className={styles.root} data-loaded={loaded}>
      <div ref={stageRef} className={styles.stage} aria-hidden={failed} />
      <div ref={overlayRef} className={styles.overlay} data-lod="far" aria-hidden="true">
        {devs.map((dev) => (
          <span
            key={dev.id}
            ref={(el) => {
              if (el) markerEls.current.set(dev.id, el);
              else markerEls.current.delete(dev.id);
            }}
            className={styles.marker}
            data-you={!!dev.you}
            data-selected={dev.id === selectedId}
            data-hidden="true"
            style={{ '--pin': dev.color } as CSSProperties}
          >
            <GitHubAvatar handle={dev.handle} src={dev.avatarUrl} className={styles.pin} />
            {dev.you && <span className={styles.youTag}>YOU</span>}
          </span>
        ))}
        <div ref={hoverRef} className={styles.hover} data-show="false" />
      </div>

      <div className={styles.vignette} aria-hidden="true" />
      <p className={styles.giant} aria-hidden="true">GLOBAL</p>

      {!loaded && !failed && (
        <div className={styles.loader} role="status">
          <span className={styles.loaderRing} aria-hidden="true" />
          Charting the world…
        </div>
      )}
      {failed && (
        <div className={styles.loader} role="alert">
          The globe needs WebGL, which this browser has turned off.
          <button type="button" className={styles.ghost} onClick={onBack}>Back to Dev Wrapped</button>
        </div>
      )}

      <header className={styles.title}>
        <button type="button" className={styles.back} onClick={onBack}>
          <span aria-hidden="true">←</span> Back
        </button>
        <p className={styles.eyebrow}><i aria-hidden="true" />Global developer activity</p>
        <h1>
          <span className={styles.titleTop}>Dev Wrapped</span>
          <span className={styles.titleBottom}>Global</span>
        </h1>
      </header>

      {data && <section ref={statsRef} className={styles.stats} aria-label="Global totals">
        <div
          className={styles.tile}
          data-interactive="true"
          data-open={openTile === 'devs'}
          style={{ '--i': 0, '--hue': '#7AB8FF' } as CSSProperties}
          {...hoverTile('devs')}
        >
          <button
            type="button"
            className={styles.tileTrigger}
            aria-expanded={openTile === 'devs'}
            aria-controls="globe-devs-list"
            onClick={() => setOpenTile((current) => (current === 'devs' ? null : 'devs'))}
          >
            <span className={styles.tileLabel}>Developers on the globe</span>
            <strong><CountUp value={stats.developers} reduced={reduced} delay={400} /><i className={styles.caret} aria-hidden="true" /></strong>
          </button>
          <div id="globe-devs-list" className={`${styles.dropdown} ${styles.dropLeft}`} hidden={openTile !== 'devs'}>
            <p className={styles.dropHead}>
              <b>{num(stats.developers)}</b> developers across <b>{countryTotals.length}</b> countries
            </p>
            <ol className={styles.dropList}>
              {devs.map((dev) => {
                const country = COUNTRY_BY_CODE[dev.country];
                return (
                  <li key={dev.id}>
                    <button
                      type="button"
                      data-you={!!dev.you}
                      style={{ '--pin': dev.color } as CSSProperties}
                      onClick={() => {
                        setOpenTile(null);
                        select(dev.id);
                      }}
                    >
                      <span className={styles.dropRank}>{rankOf.get(dev.id) ?? '—'}</span>
                      <GitHubAvatar handle={dev.handle} src={dev.avatarUrl} className={styles.dropAvatar} />
                      <span className={styles.dropName}>
                        {dev.name}{dev.you && <em>you</em>}
                        <small>{country && `${flagEmoji(country.code)} ${country.name}`}</small>
                      </span>
                      <span className={styles.dropValue}>{num(dev.commits)}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {tiles.slice(1).map((tile, index) => (
          <div key={tile.label} className={styles.tile} style={{ '--i': index + 1, '--hue': tile.hue } as CSSProperties}>
            <span className={styles.tileLabel}>{tile.label}</span>
            <strong><CountUp value={tile.value} reduced={reduced} delay={550 + index * 150} /></strong>
          </div>
        ))}

        <div
          className={`${styles.tile} ${styles.tileCountry}`}
          data-interactive="true"
          data-open={openTile === 'country'}
          style={{ '--i': 3, '--hue': '#FF9F43' } as CSSProperties}
          {...hoverTile('country')}
        >
          <button
            type="button"
            className={styles.tileTrigger}
            aria-expanded={openTile === 'country'}
            aria-controls="globe-country-list"
            onClick={() => setOpenTile((current) => (current === 'country' ? null : 'country'))}
          >
            <span className={styles.tileLabel}>Country with most commits</span>
            <strong>
              {top && <span className={styles.flag} aria-hidden="true">{flagEmoji(top.code)}</span>}
              {top?.name ?? '—'}
              <i className={styles.caret} aria-hidden="true" />
            </strong>
            {top && <small><CountUp value={top.commits} reduced={reduced} delay={900} /> commits · {top.developers} devs</small>}
          </button>
          <div id="globe-country-list" className={`${styles.dropdown} ${styles.dropRight}`} hidden={openTile !== 'country'}>
            <p className={styles.dropHead}>Top 20 countries by commits · <b>2026</b></p>
            <ol className={styles.dropList}>
              {countryTotals.slice(0, 20).map((country, index) => (
                <li key={country.code}>
                  <button
                    type="button"
                    style={{ '--pin': '#FF9F43', '--fill': `${(country.commits / Math.max(1, top?.commits ?? 0)) * 100}%` } as CSSProperties}
                    onClick={() => flyToCountry(country.code)}
                  >
                    <span className={styles.dropRank}>{index + 1}</span>
                    <span className={styles.dropFlag} aria-hidden="true">{flagEmoji(country.code)}</span>
                    <span className={styles.dropName}>
                      {country.name}
                      <small>{country.developers} {country.developers === 1 ? 'dev' : 'devs'}</small>
                    </span>
                    <span className={styles.dropValue}>{num(country.commits)}</span>
                    <span className={styles.dropBar} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>}

      {data && <aside className={styles.board} data-open={boardOpen} aria-label="2026 commit leaderboard">
        <button
          type="button"
          className={styles.boardToggle}
          aria-expanded={boardOpen}
          onClick={() => setBoardOpen((open) => !open)}
        >
          <span>Leaderboard</span>
          <span aria-hidden="true">{boardOpen ? '▾' : '▴'}</span>
        </button>
        <TopLanguage />
        <div className={styles.boardHead}>
          <h2>Top committers</h2>
          <p>Most commits in <em>2026</em></p>
        </div>
        <ol className={styles.rows}>
          {!topTen.length && <li>No developers have placed a pin yet.</li>}
          {topTen.map((leader, index) => {
            const pin = devs.find((dev) => dev.id === leader.handle);
            return (
              <li key={leader.handle} style={{ '--i': index } as CSSProperties}>
                <LeaderRow dev={leader} pin={pin} max={topTen[0].commits} active={leader.handle === selectedId} onPick={() => select(leader.handle)} />
              </li>
            );
          })}
          {you && youOutsideTop && (
            <>
              <li className={styles.gap} aria-hidden="true">· · ·</li>
              <li style={{ '--i': 10 } as CSSProperties}>
                <LeaderRow dev={{ ...you, rank: youRank }} pin={you} max={topTen[0]?.commits ?? 0} active={you.id === selectedId} onPick={() => select(you.id)} />
              </li>
            </>
          )}
        </ol>
      </aside>}

      <div className={styles.dock}>
        {error && (
          <section className={`${styles.card} ${styles.invite}`} role="alert">
            <div className={styles.cardBody}>
              <p className={styles.cardMeta}>{error}</p>
              <button type="button" className={styles.cta} onClick={onRetry}>Try again</button>
            </div>
          </section>
        )}
        {loading && !data && loaded && !error && <p className={styles.card} role="status">Loading globe pins…</p>}
        {selected ? (
          <section className={styles.card} key={selected.id} style={{ '--pin': selected.color } as CSSProperties}>
            <button type="button" className={styles.cardClose} aria-label="Close profile" onClick={() => select(null)}>×</button>
            <GitHubAvatar handle={selected.handle} src={selected.avatarUrl} className={styles.cardAvatar} />
            <div className={styles.cardBody}>
              {rankOf.has(selected.id) && <p className={styles.cardRank}>#{rankOf.get(selected.id)} in the world</p>}
              <h3>{selected.name}{selected.you && <em>you</em>}</h3>
              <p className={styles.cardMeta}>
                @{selected.handle} · {selectedCountry ? `${flagEmoji(selectedCountry.code)} ${selectedCountry.name}` : selected.country}
              </p>
              <dl>
                <div><dt>Commits</dt><dd>{num(selected.commits)}</dd></div>
                <div><dt>Projects</dt><dd>{selected.repos}</dd></div>
                <div><dt>Of global</dt><dd>{share > 0 && share < 0.1 ? '<0.1' : share.toFixed(1)}%</dd></div>
              </dl>
              {selected.you && (
                <button type="button" className={styles.linkButton} disabled={pinBusy} onClick={() => onRemove(selected.handle)}>{pinBusy ? 'Removing…' : 'Remove me from the globe'}</button>
              )}
              {pinError && <p className={styles.cardMeta} role="alert">{pinError}</p>}
            </div>
          </section>
        ) : data && !you && !error ? (
          <section className={`${styles.card} ${styles.invite}`}>
            <div className={styles.cardBody}>
              <p className={styles.cardRank}>Your pin is missing</p>
              <h3>Put your wrap on the map</h3>
              <p className={styles.cardMeta}>Wrap your year, then add it to the globe from your Top 5s and choose your country.</p>
              <button type="button" className={styles.cta} onClick={onWrap}>Wrap my year</button>
            </div>
          </section>
        ) : null}
      </div>

      <svg className={styles.badge} viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <path id="badge-circle" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
        </defs>
        <text>
          <textPath href="#badge-circle">DRAG TO SPIN · SCROLL TO ZOOM · CLICK A PIN · </textPath>
        </text>
        <circle cx="60" cy="60" r="5" />
      </svg>

      <div className={styles.controls} role="group" aria-label="Globe controls">
        <button type="button" aria-label="Zoom in" onClick={() => api.current?.zoom(0.62)}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => api.current?.zoom(1.6)}>−</button>
        <button
          type="button"
          aria-label="Reset view"
          onClick={() => {
            select(null, false);
            api.current?.flyTo(20, 14, DEFAULT_DISTANCE);
          }}
        >⌂</button>
        <button type="button" aria-label={fullscreen ? 'Exit full screen' : 'Full screen'} onClick={toggleFullscreen}>
          {fullscreen ? '⤡' : '⤢'}
        </button>
      </div>

      <div className={styles.ticker} aria-label="Commits by country">
        <div className={styles.tickerTrack}>
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1}>
              {ticker.map((country) => (
                <li key={country.code}>
                  <span aria-hidden="true">{flagEmoji(country.code)}</span> {country.name}
                  <b>{num(country.commits)}</b>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}

function LeaderRow({ dev, pin, max, active, onPick }: {
  dev: GlobeResponse['leaderboard'][number];
  pin?: GlobeDev;
  max: number;
  active: boolean;
  onPick: () => void;
}) {
  const { rank } = dev;
  const country = COUNTRY_BY_CODE[dev.country];
  return (
    <button
      type="button"
      className={styles.row}
      data-active={active}
      data-you={!!pin?.you}
      data-podium={rank <= 3}
      onClick={onPick}
      disabled={!pin}
      style={{ '--pin': pin?.color ?? '#7AB8FF', '--fill': `${Math.max(6, (dev.commits / Math.max(1, max)) * 100)}%` } as CSSProperties}
    >
      <span className={styles.rank}>{rank}</span>
      <GitHubAvatar handle={dev.handle} src={pin?.avatarUrl} className={styles.rowAvatar} />
      <span className={styles.rowText}>
        <strong>{dev.name}{pin?.you && <em>you</em>}</strong>
        <small>{country && `${flagEmoji(country.code)} ${country.name}`}</small>
      </span>
      <span className={styles.rowCommits}>{num(dev.commits)}</span>
      <span className={styles.bar} aria-hidden="true" />
    </button>
  );
}
