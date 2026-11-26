import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { CockpitState, PoliceGesture, TrafficSignal } from '../types';

export type CameraMode = 'chase' | 'cockpit' | 'top';

export interface LiveViolationEvent {
  code: string;
  points: number;
  titleZh: string;
  titleEn: string;
  lawRef: string;
}

export interface TelemetryTick {
  speedKmh: number;
  rpm: number;
  gear: 'P' | 'R' | 'N' | 'D';
  signal: TrafficSignal;
  activeGesture: PoliceGesture;
  headingDeg: number;
}

interface RoadScene3DProps {
  cameraMode: CameraMode;
  forcedGesture: PoliceGesture | null;
  cockpit: CockpitState;
  resetToken: number;
  onTelemetry: (t: TelemetryTick) => void;
  onViolation: (v: LiveViolationEvent) => void;
}

interface OfficerRig {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
}

interface CarRig {
  group: THREE.Group;
  frontWheels: THREE.Mesh[];
  rearWheels: THREE.Mesh[];
  brakeMat: THREE.MeshStandardMaterial;
  leftIndMat: THREE.MeshBasicMaterial;
  rightIndMat: THREE.MeshBasicMaterial;
  headSpot: THREE.SpotLight;
}

function buildOfficer(): OfficerRig {
  const group = new THREE.Group();
  const uniform = new THREE.MeshStandardMaterial({ color: 0x1e3a5f });
  const vest = new THREE.MeshStandardMaterial({
    color: 0xd9f99d,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.55,
  });
  const skin = new THREE.MeshStandardMaterial({ color: 0xf1c27d });
  const glove = new THREE.MeshStandardMaterial({ color: 0xf8fafc });

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.28), uniform);
  legs.position.y = 0.425;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.65, 0.3), vest);
  torso.position.y = 1.18;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), skin);
  head.position.y = 1.72;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.1, 14), uniform);
  cap.position.y = 1.88;
  group.add(legs, torso, head, cap);

  const makeArm = (side: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.34, 1.44, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.14), uniform);
    arm.position.y = -0.28;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.15), glove);
    hand.position.y = -0.62;
    pivot.add(arm, hand);
    return pivot;
  };
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);
  group.add(leftArm, rightArm);
  return { group, leftArm, rightArm };
}

function applyGesturePose(rig: OfficerRig, gesture: PoliceGesture, t: number): void {
  const wave = Math.sin(t * 4.2);
  rig.leftArm.rotation.set(0, 0, 0.15);
  rig.rightArm.rotation.set(0, 0, -0.15);
  switch (gesture) {
    case 'stop':
      rig.leftArm.rotation.set(-Math.PI * 0.78, 0, 0);
      break;
    case 'straight':
      rig.leftArm.rotation.set(0, 0, Math.PI * 0.5);
      rig.rightArm.rotation.set(-0.2, 0, -Math.PI * 0.45 + Math.max(0, wave) * 0.65);
      break;
    case 'left_turn':
      rig.rightArm.rotation.set(-Math.PI * 0.5, 0, 0);
      rig.leftArm.rotation.set(-0.5 + wave * 0.4, 0, Math.PI * 0.25);
      break;
    case 'left_wait':
      rig.leftArm.rotation.set(0, 0, Math.PI * 0.32 + wave * 0.22);
      break;
    case 'right_turn':
      rig.leftArm.rotation.set(-Math.PI * 0.5, 0, 0);
      rig.rightArm.rotation.set(-0.5 + wave * 0.4, 0, -Math.PI * 0.25);
      break;
    case 'lane_change':
      rig.rightArm.rotation.set(-Math.PI * 0.5, wave * 0.45, 0);
      break;
    case 'slow_down':
      rig.rightArm.rotation.set(-0.35 + wave * 0.25, 0, -Math.PI * 0.38);
      break;
    case 'pull_over':
      rig.leftArm.rotation.set(-Math.PI * 0.78, 0, 0);
      rig.rightArm.rotation.set(-0.35, wave * 0.45, -Math.PI * 0.22);
      break;
    case 'none':
      break;
  }
}

function buildPlayerCar(scene: THREE.Scene): CarRig {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.45, roughness: 0.35 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.2 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0xef4444,
    emissiveIntensity: 0.15,
  });
  const leftIndMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
  const rightIndMat = new THREE.MeshBasicMaterial({ color: 0x334155 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 4.2), bodyMat);
  chassis.position.y = 0.55;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.58, 2.05), cabinMat);
  cabin.position.set(0, 1.06, -0.15);
  group.add(chassis, cabin);

  // Rear brake lights + front/rear turn signals
  const brakeL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.08), brakeMat);
  brakeL.position.set(-0.62, 0.62, 2.11);
  const brakeR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.08), brakeMat);
  brakeR.position.set(0.62, 0.62, 2.11);
  const indFL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.08), leftIndMat);
  indFL.position.set(-0.76, 0.6, -2.11);
  const indFR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.08), rightIndMat);
  indFR.position.set(0.76, 0.6, -2.11);
  const indRL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.08), leftIndMat);
  indRL.position.set(-0.84, 0.62, 2.11);
  const indRR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.08), rightIndMat);
  indRR.position.set(0.84, 0.62, 2.11);
  group.add(brakeL, brakeR, indFL, indFR, indRL, indRR);

  // 4 wheels
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const makeWheel = (x: number, z: number): THREE.Mesh => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.36, z);
    group.add(w);
    return w;
  };
  const frontWheels = [makeWheel(-0.98, -1.32), makeWheel(0.98, -1.32)];
  const rearWheels = [makeWheel(-0.98, 1.32), makeWheel(0.98, 1.32)];

  const headSpot = new THREE.SpotLight(0xfef08a, 0, 38, Math.PI / 4.2, 0.45);
  headSpot.position.set(0, 0.9, -2.0);
  const headTarget = new THREE.Object3D();
  headTarget.position.set(0, 0.1, -18);
  group.add(headSpot, headTarget);
  headSpot.target = headTarget;

  scene.add(group);
  return { group, frontWheels, rearWheels, brakeMat, leftIndMat, rightIndMat, headSpot };
}

function buildCityWorld(scene: THREE.Scene) {
  // Ground grass
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.95 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  scene.add(ground);

  // 3x3 grid of roads (spaced every 48m: -48, 0, +48)
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const yellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  for (const offset of [-48, 0, 48]) {
    const ns = new THREE.Mesh(new THREE.PlaneGeometry(12, 160), roadMat);
    ns.rotation.x = -Math.PI / 2;
    ns.position.set(offset, 0, 0);
    scene.add(ns);

    const ew = new THREE.Mesh(new THREE.PlaneGeometry(160, 12), roadMat);
    ew.rotation.x = -Math.PI / 2;
    ew.position.set(0, 0.004, offset);
    scene.add(ew);

    // Double yellow centerlines
    const yNS = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 160), yellowMat);
    yNS.rotation.x = -Math.PI / 2;
    yNS.position.set(offset, 0.01, 0);
    scene.add(yNS);

    const yEW = new THREE.Mesh(new THREE.PlaneGeometry(160, 0.18), yellowMat);
    yEW.rotation.x = -Math.PI / 2;
    yEW.position.set(0, 0.012, offset);
    scene.add(yEW);
  }

  // Crosswalks & stop lines around central intersection (0, 0)
  for (let i = -4; i <= 4; i++) {
    const zNorth = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 2.8), whiteMat);
    zNorth.rotation.x = -Math.PI / 2;
    zNorth.position.set(i * 1.1, 0.016, -7.8);
    const zSouth = zNorth.clone();
    zSouth.position.z = 7.8;
    scene.add(zNorth, zSouth);
  }
  const stopSouth = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.35), whiteMat);
  stopSouth.rotation.x = -Math.PI / 2;
  stopSouth.position.set(2.8, 0.018, 10.2);
  scene.add(stopSouth);

  // City buildings in the 4 quadrants around (0,0) and outer blocks
  const palette = [0x334155, 0x475569, 0x1e3a8a, 0x3b0764, 0x3f3f46, 0x155e75];
  const blockCenters = [-24, 24];
  let idx = 0;
  for (const bx of blockCenters) {
    for (const bz of blockCenters) {
      for (const dx of [-8, 8]) {
        for (const dz of [-8, 8]) {
          const h = 7 + ((idx * 5) % 16);
          const b = new THREE.Mesh(
            new THREE.BoxGeometry(11, h, 11),
            new THREE.MeshStandardMaterial({ color: palette[idx % palette.length], roughness: 0.7 }),
          );
          b.position.set(bx + dx, h / 2, bz + dz);
          scene.add(b);
          idx++;
        }
      }
    }
  }
}

export function RoadScene3D({
  cameraMode,
  forcedGesture,
  cockpit,
  resetToken,
  onTelemetry,
  onViolation,
}: RoadScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ cameraMode, forcedGesture, cockpit, onTelemetry, onViolation });
  propsRef.current = { cameraMode, forcedGesture, cockpit, onTelemetry, onViolation };
  const resetRef = useRef(resetToken);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);
    scene.fog = new THREE.Fog(0x0b1220, 38, 125);

    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      240,
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xcbd5e1, 0.85));
    const sun = new THREE.DirectionalLight(0xffffff, 0.95);
    sun.position.set(30, 50, 25);
    scene.add(sun);

    buildCityWorld(scene);
    const player = buildPlayerCar(scene);

    // Central intersection Traffic Light gantry
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.2, 12), poleMat);
    pole.position.set(6.8, 3.1, -6.8);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.18, 0.18), poleMat);
    arm.position.set(3.4, 6.0, -6.8);
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.82, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x090d16 }),
    );
    housing.position.set(2.4, 6.0, -6.8);
    scene.add(pole, arm, housing);

    const redMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 0.1 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0x422006, emissive: 0xf59e0b, emissiveIntensity: 0.1 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x052e16, emissive: 0x22c55e, emissiveIntensity: 0.1 });
    const lampGeo = new THREE.SphereGeometry(0.24, 16, 16);
    const redLamp = new THREE.Mesh(lampGeo, redMat);
    redLamp.position.set(1.7, 6.0, -6.55);
    const yellowLamp = new THREE.Mesh(lampGeo, yellowMat);
    yellowLamp.position.set(2.4, 6.0, -6.55);
    const greenLamp = new THREE.Mesh(lampGeo, greenMat);
    greenLamp.position.set(3.1, 6.0, -6.55);
    scene.add(redLamp, yellowLamp, greenLamp);

    // 3D Traffic Police Officer in central intersection
    const officer = buildOfficer();
    officer.group.position.set(0, 0, -1.8);
    scene.add(officer.group);

    // Walking 3D Pedestrian on south crosswalk (z = 7.8)
    const ped = new THREE.Group();
    const pedBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.95, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xf97316 }),
    );
    pedBody.position.y = 0.88;
    const pedHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfde68a }),
    );
    pedHead.position.y = 1.56;
    ped.add(pedBody, pedHead);
    ped.position.set(-4, 0, 7.8);
    scene.add(ped);

    // 2 cruising NPC AI cars on outer lanes
    const makeNpc = (color: number, x: number, z: number) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 0.9, 4.0),
        new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.5 }),
      );
      m.position.set(x, 0.55, z);
      scene.add(m);
      return m;
    };
    const npc1 = makeNpc(0xe11d48, -3.0, -35);
    const npc2 = makeNpc(0x10b981, 45, 3.0);
    npc2.rotation.y = Math.PI / 2;

    // Driving physics state (GTA arcade feel)
    const keys = new Set<string>();
    const carState = { x: 2.8, z: 26, heading: 0, speed: 0, steer: 0 };
    const cooldowns: Record<string, number> = {};
    let prevZ = carState.z;

    const fireViolation = (now: number, ev: LiveViolationEvent) => {
      if (now - (cooldowns[ev.code] ?? -99) < 5.0) return;
      cooldowns[ev.code] = now;
      propsRef.current.onViolation(ev);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
        keys.add(k);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let lastReport = 0;
    const clock = new THREE.Clock();
    const camPos = new THREE.Vector3(2.8, 4.5, 35);
    const camLook = new THREE.Vector3(2.8, 1.2, 18);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const { cameraMode: mode, forcedGesture: forced, cockpit: cp } = propsRef.current;

      if (resetRef.current !== resetToken) {
        resetRef.current = resetToken;
        carState.x = 2.8;
        carState.z = 26;
        carState.heading = 0;
        carState.speed = 0;
        prevZ = 26;
      }

      // Traffic signal cycle (18s: 8s green, 2s yellow, 8s red)
      const phase = t % 18;
      const signal: TrafficSignal = phase < 8 ? 'green' : phase < 10 ? 'yellow' : 'red';
      redMat.emissiveIntensity = signal === 'red' ? 2.6 : 0.08;
      yellowMat.emissiveIntensity = signal === 'yellow' ? 2.6 : 0.08;
      greenMat.emissiveIntensity = signal === 'green' ? 2.6 : 0.08;

      const activeGesture: PoliceGesture =
        forced ?? (signal === 'red' ? 'stop' : signal === 'yellow' ? 'slow_down' : 'straight');
      officer.group.visible = activeGesture !== 'none';
      applyGesturePose(officer, activeGesture, t);

      // Pedestrian walks across south zebra crosswalk
      ped.position.x = Math.sin(t * 0.75) * 4.8;

      // NPC cars cruise
      npc1.position.z += 9.5 * dt;
      if (npc1.position.z > 75) npc1.position.z = -75;
      npc2.position.x -= 8.0 * dt;
      if (npc2.position.x < -75) npc2.position.x = 75;

      // Player WASD / Arrow driving physics
      const throttle = keys.has('w') || keys.has('arrowup');
      const brakeRev = keys.has('s') || keys.has('arrowdown');
      const handbrake = keys.has(' ') || cp.telemetry.handbrake_engaged;
      const steerInput =
        (keys.has('a') || keys.has('arrowleft') ? 1 : 0) -
        (keys.has('d') || keys.has('arrowright') ? 1 : 0);

      if (handbrake) {
        carState.speed *= Math.max(0, 1 - 6.5 * dt);
      } else if (throttle) {
        carState.speed = Math.min(24, carState.speed + 13 * dt);
      } else if (brakeRev) {
        carState.speed = Math.max(-8, carState.speed - 18 * dt);
      } else {
        carState.speed *= Math.max(0, 1 - 1.8 * dt);
      }
      if (Math.abs(carState.speed) < 0.04) carState.speed = 0;

      carState.steer = THREE.MathUtils.lerp(carState.steer, steerInput * 0.52, Math.min(1, 10 * dt));
      if (Math.abs(carState.speed) > 0.1) {
        const dir = carState.speed >= 0 ? 1 : -1;
        carState.heading += carState.steer * dir * Math.min(1, Math.abs(carState.speed) / 4.5) * 2.4 * dt;
      }

      prevZ = carState.z;
      carState.x = THREE.MathUtils.clamp(carState.x - Math.sin(carState.heading) * carState.speed * dt, -76, 76);
      carState.z = THREE.MathUtils.clamp(carState.z - Math.cos(carState.heading) * carState.speed * dt, -76, 76);

      // Apply transform & wheel animations
      player.group.position.set(carState.x, 0, carState.z);
      player.group.rotation.y = carState.heading;
      for (const w of player.frontWheels) {
        w.rotation.y = carState.steer * 0.7;
        w.rotation.x -= carState.speed * dt * 2.2;
      }
      for (const w of player.rearWheels) {
        w.rotation.x -= carState.speed * dt * 2.2;
      }

      // Cockpit light visuals
      player.brakeMat.emissiveIntensity = brakeRev || handbrake ? 2.5 : 0.18;
      player.headSpot.intensity = cp.lights.high_beam ? 14 : cp.lights.low_beam ? 6 : 0;
      const blinkOn = Math.floor(t * 2.6) % 2 === 0;
      player.leftIndMat.color.setHex(blinkOn && (cp.lights.left_turn || cp.aux.hazard) ? 0xf59e0b : 0x334155);
      player.rightIndMat.color.setHex(blinkOn && (cp.lights.right_turn || cp.aux.hazard) ? 0xf59e0b : 0x334155);

      // Live GTA-style Traffic Law Violation Checks
      const speedKmh = Math.round(Math.abs(carState.speed) * 3.6);
      if (speedKmh > 60) {
        fireViolation(t, {
          code: 'SPEEDING',
          points: 3,
          titleZh: `城市道路超速行驶 (${speedKmh} km/h > 60)`,
          titleEn: `City Speeding (${speedKmh} km/h > 60)`,
          lawRef: '《道路交通安全法》第四十二条',
        });
      }
      if (speedKmh > 12 && !cp.telemetry.seatbelt_fastened) {
        fireViolation(t, {
          code: 'SEATBELT',
          points: 1,
          titleZh: '未系安全带驾驶机动车',
          titleEn: 'Driving without seatbelt fastened',
          lawRef: '《道路交通安全法》第五十一条',
        });
      }
      // Crossing south stop line (z = 10.2 -> < 10.0) in central corridor
      if (prevZ >= 10.0 && carState.z < 10.0 && Math.abs(carState.x) < 6.0) {
        if (activeGesture === 'stop') {
          fireViolation(t, {
            code: 'POLICE_STOP',
            points: 6,
            titleZh: '不服从交警「停止」手势强行闯卡',
            titleEn: 'Disobeyed Traffic Police STOP Gesture',
            lawRef: '《道路交通安全法》第三十八条',
          });
        } else if (signal === 'red' && activeGesture === 'none') {
          fireViolation(t, {
            code: 'RED_LIGHT',
            points: 6,
            titleZh: '违反交通信号灯指示（闯红灯）',
            titleEn: 'Ran Red Traffic Light',
            lawRef: '《道路交通安全法》第三十八条',
          });
        }
      }
      // Crosswalk pedestrian yield check (z around 7.8)
      if (
        Math.abs(carState.z - 7.8) < 2.2 &&
        Math.abs(carState.x - ped.position.x) < 3.6 &&
        speedKmh > 5
      ) {
        fireViolation(t, {
          code: 'CROSSWALK',
          points: 3,
          titleZh: '人行横道未停车礼让正在通过的行人',
          titleEn: 'Failed to yield to pedestrian on crosswalk',
          lawRef: '《道路交通安全法》第四十七条',
        });
      }

      // Smooth GTA Camera Follow (chase / cockpit / top)
      const fwdX = -Math.sin(carState.heading);
      const fwdZ = -Math.cos(carState.heading);
      const desiredPos = new THREE.Vector3();
      const desiredLook = new THREE.Vector3();

      if (mode === 'chase') {
        desiredPos.set(carState.x - fwdX * 8.2, 3.8, carState.z - fwdZ * 8.2);
        desiredLook.set(carState.x + fwdX * 6.5, 1.3, carState.z + fwdZ * 6.5);
      } else if (mode === 'cockpit') {
        desiredPos.set(carState.x + fwdX * 0.25, 1.38, carState.z + fwdZ * 0.25);
        desiredLook.set(carState.x + fwdX * 14, 1.15, carState.z + fwdZ * 14);
      } else {
        desiredPos.set(carState.x, 34, carState.z + 8);
        desiredLook.set(carState.x, 0, carState.z);
      }
      const lerpAlpha = mode === 'cockpit' ? 0.55 : Math.min(1, 7.5 * dt);
      camPos.lerp(desiredPos, lerpAlpha);
      camLook.lerp(desiredLook, lerpAlpha);
      camera.position.copy(camPos);
      camera.lookAt(camLook);

      if (t - lastReport > 0.12) {
        lastReport = t;
        const gear: 'P' | 'R' | 'N' | 'D' = handbrake
          ? 'P'
          : carState.speed < -0.1
            ? 'R'
            : carState.speed > 0.1
              ? 'D'
              : 'N';
        propsRef.current.onTelemetry({
          speedKmh,
          rpm: Math.min(6800, 850 + speedKmh * 68),
          gear,
          signal,
          activeGesture,
          headingDeg: Math.round((((-carState.heading * 180) / Math.PI) % 360 + 360) % 360),
        });
      }

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(container.clientHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [resetToken]);

  return (
    <div
      ref={mountRef}
      className="scene-viewport"
      role="application"
      aria-label="GTA-style free-roam 3D city driving simulator. Use WASD or Arrow keys to drive, Space for handbrake."
    />
  );
}
