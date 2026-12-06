import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export function CyberGlobe3D({ className = '' }) {
  const containerRef = useRef(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglReady(false);
      return undefined;
    }

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.z = 5.6;

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Inner Glowing Cyber Core
    const coreGeo = new THREE.IcosahedronGeometry(1.15, 2);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      wireframe: true,
      transparent: true,
      opacity: 0.48,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    // 2. Solid Translucent Energy Core
    const innerGeo = new THREE.SphereGeometry(0.86, 28, 28);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.16,
    });
    rootGroup.add(new THREE.Mesh(innerGeo, innerMat));

    // 3. Outer Shield Geodesic Mesh
    const shieldGeo = new THREE.IcosahedronGeometry(1.62, 1);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    });
    const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    rootGroup.add(shieldMesh);

    // 4. Three Tilted Orbital Defense Rings
    const createRing = (radius, color, tiltX, tiltY) => {
      const geo = new THREE.TorusGeometry(radius, 0.014, 12, 96);
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.78,
      });
      const ring = new THREE.Mesh(geo, mat);
      ring.rotation.x = tiltX;
      ring.rotation.y = tiltY;
      rootGroup.add(ring);
      return ring;
    };

    const ring1 = createRing(1.95, 0x22d3ee, Math.PI / 2.6, 0.3);
    const ring2 = createRing(2.18, 0xa855f7, -Math.PI / 3.2, -0.5);
    const ring3 = createRing(2.38, 0x10b981, Math.PI / 5, 0.9);

    // 4B. Volumetric Expanding 4D Pulse Wave Rings
    const pulseGeo = new THREE.RingGeometry(1.18, 1.24, 64);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
    });
    const pulseWave = new THREE.Mesh(pulseGeo, pulseMat);
    pulseWave.rotation.x = Math.PI / 2.4;
    rootGroup.add(pulseWave);

    // Orbiting Threat-Intercept Beacon Nodes
    const beaconGeo = new THREE.SphereGeometry(0.065, 12, 12);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    rootGroup.add(beacon);

    // 5. Floating 3D Threat-Telemetry Particle Field
    const particleCount = 190;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      const r = 1.9 + Math.random() * 1.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x67e8f9,
      size: 0.045,
      transparent: true,
      opacity: 0.85,
    });
    const particles = new THREE.Points(pGeo, pMat);
    rootGroup.add(particles);

    // Pointer interactivity
    let targetRotX = 0.15;
    let targetRotY = 0;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e) => {
      if (isDragging) {
        targetRotY += (e.clientX - lastX) * 0.008;
        targetRotX += (e.clientY - lastY) * 0.008;
        lastX = e.clientX;
        lastY = e.clientY;
      } else {
        const rect = container.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 0.45;
        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 0.35;
        targetRotY = nx;
        targetRotX = ny;
      }
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!reducedMotion) {
        coreMesh.rotation.y += 0.0045;
        coreMesh.rotation.x += 0.002;
        shieldMesh.rotation.y -= 0.003;
        shieldMesh.rotation.z += 0.0018;
        ring1.rotation.z += 0.008;
        ring2.rotation.z -= 0.006;
        ring3.rotation.y += 0.005;
        particles.rotation.y += 0.0015;
        rootGroup.position.y = Math.sin(t * 1.4) * 0.06;

        // 4D Volumetric Pulse Wave & Orbiting Beacon
        const pulseCycle = (t * 0.55) % 1;
        const s = 1 + pulseCycle * 1.35;
        pulseWave.scale.set(s, s, 1);
        pulseMat.opacity = (1 - pulseCycle) * 0.55;
        beacon.position.set(
          Math.cos(t * 1.6) * 1.95,
          Math.sin(t * 1.1) * 0.85,
          Math.sin(t * 1.6) * 1.95
        );
      }

      rootGroup.rotation.y += (targetRotY - rootGroup.rotation.y) * 0.05;
      rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.05;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      coreGeo.dispose();
      coreMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      shieldGeo.dispose();
      shieldMat.dispose();
      pulseGeo.dispose();
      pulseMat.dispose();
      beaconGeo.dispose();
      beaconMat.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
    };
  }, []);

  if (!webglReady) {
    return (
      <div className={`grid place-items-center rounded-2xl border border-cyan-500/30 bg-slate-950/70 p-8 ${className}`}>
        <div className="w-36 h-36 rounded-full border-2 border-cyan-400/60 animate-spin" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`w-full h-full cursor-grab active:cursor-grabbing select-none ${className}`}
      aria-label="Interactive 3D Cyber Defense Shield"
    />
  );
}
