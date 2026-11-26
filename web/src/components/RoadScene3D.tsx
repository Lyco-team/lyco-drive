import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { CockpitState, PoliceGesture, TrafficSignal } from '../types';

interface RoadScene3DProps {
  signal: TrafficSignal;
  gesture: PoliceGesture;
  pedestrianOnCrosswalk: boolean;
  cockpit: CockpitState;
}

interface OfficerRig {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
}

function buildOfficer(): OfficerRig {
  const group = new THREE.Group();
  const uniform = new THREE.MeshStandardMaterial({ color: 0x1e3a5f });
  const vest = new THREE.MeshStandardMaterial({ color: 0xd9f99d, emissive: 0x365314, emissiveIntensity: 0.45 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xf1c27d });
  const glove = new THREE.MeshStandardMaterial({ color: 0xf8fafc });

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.28), uniform);
  legs.position.y = 0.425;
  group.add(legs);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.65, 0.3), vest);
  torso.position.y = 1.18;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), skin);
  head.position.y = 1.72;
  group.add(head);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.1, 16), uniform);
  cap.position.y = 1.88;
  group.add(cap);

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

export function RoadScene3D({
  signal,
  gesture,
  pedestrianOnCrosswalk,
  cockpit,
}: RoadScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ signal, gesture, pedestrianOnCrosswalk, cockpit });
  stateRef.current = { signal, gesture, pedestrianOnCrosswalk, cockpit };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.Fog(0x0f172a, 18, 46);

    const camera = new THREE.PerspectiveCamera(
      54,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100,
    );
    camera.position.set(0, 1.55, 6.2);
    camera.lookAt(0, 1.2, -4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xcbd5e1, 0.75));
    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.position.set(6, 12, 8);
    scene.add(sun);

    const beamLight = new THREE.SpotLight(0xfef08a, 0, 26, Math.PI / 5, 0.4);
    beamLight.position.set(0, 0.9, 4.8);
    beamLight.target.position.set(0, 0.2, -10);
    scene.add(beamLight, beamLight.target);

    // Asphalt road & intersection
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(11, 44), roadMat);
    mainRoad.rotation.x = -Math.PI / 2;
    scene.add(mainRoad);

    const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(44, 11), roadMat);
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.position.set(0, 0.005, -6);
    scene.add(crossRoad);

    // Stop line + zebra crosswalk stripes
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const stopLine = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.3), whiteMat);
    stopLine.rotation.x = -Math.PI / 2;
    stopLine.position.set(2.4, 0.015, 2.2);
    scene.add(stopLine);

    for (let i = -4; i <= 4; i++) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.6), whiteMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(i * 1.05, 0.015, -0.3);
      scene.add(stripe);
    }

    // 3D Traffic Light gantry
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 5.2, 12), poleMat);
    pole.position.set(4.5, 2.6, -1.6);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 0.14), poleMat);
    arm.position.set(2.0, 5.0, -1.6);
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.68, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x090d16 }),
    );
    box.position.set(0.6, 5.0, -1.6);
    scene.add(pole, arm, box);

    const redMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 0.1 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0x422006, emissive: 0xf59e0b, emissiveIntensity: 0.1 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x052e16, emissive: 0x22c55e, emissiveIntensity: 0.1 });

    const lampGeo = new THREE.SphereGeometry(0.19, 16, 16);
    const redLamp = new THREE.Mesh(lampGeo, redMat);
    redLamp.position.set(0.05, 5.0, -1.4);
    const yellowLamp = new THREE.Mesh(lampGeo, yellowMat);
    yellowLamp.position.set(0.6, 5.0, -1.4);
    const greenLamp = new THREE.Mesh(lampGeo, greenMat);
    greenLamp.position.set(1.15, 5.0, -1.4);
    scene.add(redLamp, yellowLamp, greenLamp);

    // 3D Traffic Police Officer in intersection center
    const officer = buildOfficer();
    officer.group.position.set(0, 0, -4.2);
    scene.add(officer.group);

    // 3D Pedestrian on zebra crosswalk
    const ped = new THREE.Group();
    const pedBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.9, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xf97316 }),
    );
    pedBody.position.y = 0.85;
    const pedHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfde68a }),
    );
    pedHead.position.y = 1.5;
    ped.add(pedBody, pedHead);
    ped.position.set(-2.5, 0, -0.3);
    scene.add(ped);

    // Ego vehicle hood & turn indicators
    const hood = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.25, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.4 }),
    );
    hood.position.set(0, 0.72, 4.9);
    scene.add(hood);

    const leftBlinkMat = new THREE.MeshBasicMaterial({ color: 0x451a03 });
    const rightBlinkMat = new THREE.MeshBasicMaterial({ color: 0x451a03 });
    const leftInd = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.08), leftBlinkMat);
    leftInd.position.set(-0.92, 0.86, 4.35);
    const rightInd = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.08), rightBlinkMat);
    rightInd.position.set(0.92, 0.86, 4.35);
    scene.add(leftInd, rightInd);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const cur = stateRef.current;

      redMat.emissiveIntensity = cur.signal === 'red' ? 2.4 : 0.08;
      yellowMat.emissiveIntensity = cur.signal === 'yellow' ? 2.4 : 0.08;
      greenMat.emissiveIntensity = cur.signal === 'green' ? 2.4 : 0.08;

      officer.group.visible = cur.gesture !== 'none';
      applyGesturePose(officer, cur.gesture, t);

      ped.visible = cur.pedestrianOnCrosswalk;
      if (cur.pedestrianOnCrosswalk) {
        ped.position.x = Math.sin(t * 0.9) * 2.8;
      }

      beamLight.intensity = cur.cockpit.lights.high_beam ? 8 : cur.cockpit.lights.low_beam ? 3.5 : 0;
      const blinkOn = Math.floor(t * 2.5) % 2 === 0;
      const leftOn = blinkOn && (cur.cockpit.lights.left_turn || cur.cockpit.aux.hazard);
      const rightOn = blinkOn && (cur.cockpit.lights.right_turn || cur.cockpit.aux.hazard);
      leftBlinkMat.color.setHex(leftOn ? 0xf59e0b : 0x334155);
      rightBlinkMat.color.setHex(rightOn ? 0xf59e0b : 0x334155);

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
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="scene-viewport"
      role="img"
      aria-label="3D intersection with traffic light, crosswalk pedestrian, and animated traffic police officer"
    />
  );
}
