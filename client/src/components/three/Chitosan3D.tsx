import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * 3D хитозановая полимерная цепь · vanilla Three.js (без R3F).
 * 5 hex-колец в линии с auto-rotation. Альфа-канал, antialias, low-poly.
 * Чистится корректно при unmount (RAF, geometry, materials, renderer).
 */
export default function Chitosan3D() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    /* ── Scene ── */
    const scene = new THREE.Scene();

    /* ── Camera ── */
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 28);
    camera.lookAt(0, 0, 0);

    /* ── Renderer ── */
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    /* ── Materials ── */
    const mintColor = new THREE.Color('#3D7A6D');
    const atomMaterial = new THREE.MeshBasicMaterial({ color: mintColor });
    const ringMaterial = new THREE.LineBasicMaterial({
      color: mintColor,
      transparent: true,
      opacity: 0.7,
    });
    const bondMaterial = new THREE.LineBasicMaterial({
      color: mintColor,
      transparent: true,
      opacity: 0.55,
    });

    /* ── Build polymer chain ── */
    const polymer = new THREE.Group();
    const ringCount = 5;
    const ringRadius = 2;
    const ringSpacing = 4.6;
    const sphereGeom = new THREE.SphereGeometry(0.28, 14, 14);
    const ringPositions: THREE.Vector3[][] = [];

    for (let r = 0; r < ringCount; r++) {
      const xOffset = (r - (ringCount - 1) / 2) * ringSpacing;
      const yOffset = r % 2 === 0 ? 0 : 1.2;
      const zOffset = r % 2 === 0 ? 0 : 0.8;

      const ringGroup = new THREE.Group();
      const atomPositions: THREE.Vector3[] = [];

      // 6 atoms in hexagon
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const x = Math.cos(angle) * ringRadius;
        const y = Math.sin(angle) * ringRadius;
        const pos = new THREE.Vector3(x, y, 0);
        atomPositions.push(pos);

        const sphere = new THREE.Mesh(sphereGeom, atomMaterial);
        sphere.position.copy(pos);
        ringGroup.add(sphere);
      }

      // Ring outline (closed polygon)
      const ringGeom = new THREE.BufferGeometry().setFromPoints([
        ...atomPositions,
        atomPositions[0],
      ]);
      const ringLine = new THREE.LineLoop(ringGeom, ringMaterial);
      ringGroup.add(ringLine);

      // Save world positions for bond computation
      ringGroup.position.set(xOffset, yOffset, zOffset);
      polymer.add(ringGroup);

      const worldPositions = atomPositions.map((p) =>
        p.clone().add(ringGroup.position)
      );
      ringPositions.push(worldPositions);
    }

    // Bonds between consecutive rings (atom 0 of next ↔ atom 3 of prev — the connection point)
    for (let r = 0; r < ringCount - 1; r++) {
      const fromAtom = ringPositions[r][0]; // right side of prev
      const toAtom = ringPositions[r + 1][3]; // left side of next
      const bondGeom = new THREE.BufferGeometry().setFromPoints([fromAtom, toAtom]);
      const bondLine = new THREE.Line(bondGeom, bondMaterial);
      polymer.add(bondLine);
    }

    scene.add(polymer);

    /* ── Animation ── */
    let raf = 0;
    const start = performance.now();
    const animate = (t: number) => {
      const elapsed = (t - start) / 1000;
      // gentle compound rotation
      polymer.rotation.y = elapsed * 0.18;
      polymer.rotation.x = Math.sin(elapsed * 0.25) * 0.18;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    /* ── Resize ── */
    const handleResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    /* ── Cleanup ── */
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      sphereGeom.dispose();
      atomMaterial.dispose();
      ringMaterial.dispose();
      bondMaterial.dispose();
      polymer.traverse((obj) => {
        if (obj instanceof THREE.Line || obj instanceof THREE.LineLoop) {
          obj.geometry.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full" aria-hidden="true" />;
}
