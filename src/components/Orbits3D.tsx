import React, { useState, useEffect, useRef } from 'react';
import { Planet } from '../types';
import { PLANETS } from '../data/planets';
import * as THREE from 'three';
import {
  Play,
  Pause,
  RefreshCw,
  Zap,
  Info,
  Maximize2,
  Compass,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';

interface Orbits3DProps {
  onSelectPlanet: (planet: Planet) => void;
}

export default function Orbits3D({ onSelectPlanet }: Orbits3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // สเตตควบคุมของแอนิเมชัน (State variables synchronized with controls)
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [showOrbitLines, setShowOrbitLines] = useState(true);
  const [speedMode, setSpeedMode] = useState<'visual' | 'physics'>('visual');
  const [scaleMode, setScaleMode] = useState<'visual' | 'semi-realistic'>('visual');
  const [cameraPreset, setCameraPreset] = useState<'iso' | 'top' | 'front'>('iso');

  // สเตตข้อมูลตำแหน่งพิกัด HTML เหนือหน้าจอวิดเจ็ต 3D (Projected Screen Coordinates for Labels)
  const [labels, setLabels] = useState<
    Array<{
      id: string;
      nameTh: string;
      nameEn: string;
      color: string;
      type: string;
      x: number;
      y: number;
      visible: boolean;
      distance: number; // ระยะห่างจากจุดศูนย์กลางดึงการเรียงหน้าหลัง
    }>
  >([]);

  // พิกัดมุมกล้อง (Camera Angle controllers)
  const cameraAngleRef = useRef({ x: 0.8, y: 0.5, distance: 23 });
  const isDraggingRef = useRef(false);
  const previousMousePosRef = useRef({ x: 0, y: 0 });

  // จัดพิกัดสะสมตำแหน่งเชิงขั้วโคจร (Angles state to control position)
  const anglesRef = useRef<Record<string, number>>({
    mercury: Math.random() * Math.PI * 2,
    venus: Math.random() * Math.PI * 2,
    earth: Math.random() * Math.PI * 2,
    mars: Math.random() * Math.PI * 2,
    jupiter: Math.random() * Math.PI * 2,
    saturn: Math.random() * Math.PI * 2,
    uranus: Math.random() * Math.PI * 2,
    neptune: Math.random() * Math.PI * 2,
  });

  // อ้างอิงขนาดและอัตราโคจร (Sizing properties inside three.js stage)
  const orbitSizesRef = useRef<
    Record<string, { orbitalRadius: number; sizeScale: number; speedScale: number }>
  >({
    mercury: { orbitalRadius: 3.5, sizeScale: 0.14, speedScale: 1.5 },
    venus: { orbitalRadius: 5.0, sizeScale: 0.22, speedScale: 1.1 },
    earth: { orbitalRadius: 6.8, sizeScale: 0.24, speedScale: 0.9 },
    mars: { orbitalRadius: 8.5, sizeScale: 0.18, speedScale: 0.75 },
    jupiter: { orbitalRadius: 11.5, sizeScale: 0.48, speedScale: 0.4 },
    saturn: { orbitalRadius: 15.0, sizeScale: 0.42, speedScale: 0.3 },
    uranus: { orbitalRadius: 18.0, sizeScale: 0.32, speedScale: 0.2 },
    neptune: { orbitalRadius: 21.0, sizeScale: 0.30, speedScale: 0.12 },
  });

  // ฟังก์ชันรีเซ็ตมุม
  const handleResetCamera = () => {
    if (cameraPreset === 'iso') {
      cameraAngleRef.current = { x: 0.8, y: 0.5, distance: 23 };
    } else if (cameraPreset === 'top') {
      cameraAngleRef.current = { x: 0.0, y: Math.PI / 2 * 0.99, distance: 24 }; // ยอดเกือบ 90 องศาเพื่อเลี่ยงกิมบอลล็อก
    } else {
      cameraAngleRef.current = { x: 0.0, y: 0.05, distance: 23 };
    }
  };

  // แขวนรีเซ็ตองศาที่ดวงดาวเรียงเป็นแนวยาว (Reset angles)
  const handleResetOrbits = () => {
    anglesRef.current = {
      mercury: 0,
      venus: 0.5,
      earth: 1.0,
      mars: 1.5,
      jupiter: 2.0,
      saturn: 2.5,
      uranus: 3.0,
      neptune: 3.5,
    };
  };

  useEffect(() => {
    handleResetCamera();
  }, [cameraPreset]);

  // แกนกลาง Three.js เมาท์
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = 620;

    // 1. สร้าง Scene & กล้อง Perspective
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x020208, 0.008);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);

    // 2. สร้างเรนเดอเรอร์
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // 3. กำหนดความส่องแสงสากล (PointLight & AmbientLight)
    const ambientLight = new THREE.AmbientLight(0x1a1a35, 0.85); // ปรับปริภูมิความมืดขอบอวกาศ
    scene.add(ambientLight);

    const sunLight = new THREE.PointLight(0xfffde7, 5.5, 80, 1.2); // มีแดดยูนิเวิร์สพวยพุ่งจากใจกลางระบบ
    scene.add(sunLight);

    // 4. สร้างดาวระยิบระยับคู่หู 2,000 จุด (Deep Space Starfield)
    const starsQty = 1800;
    const starsGeometry = new THREE.BufferGeometry();
    const starsPositions = new Float32Array(starsQty * 3);
    const starsColors = new Float32Array(starsQty * 3);

    for (let i = 0; i < starsQty; i++) {
      // สุ่มจุดพิกัดในทรงกลมรัศมีเวิ้งว้าง (60 - 250)
      const r = 60 + Math.random() * 200;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      starsPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starsPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starsPositions[i * 3 + 2] = r * Math.cos(phi);

      // สุ่มสีโทนนิลเนบิวลา น้ำเงินคราม ขาวอมฟ้า ทอง
      const randColor = Math.random();
      if (randColor > 0.8) {
        starsColors[i * 3] = 0.9; starsColors[i * 3 + 1] = 0.9; starsColors[i * 3 + 2] = 1.0; // ขาวนวล
      } else if (randColor > 0.5) {
        starsColors[i * 3] = 0.4; starsColors[i * 3 + 1] = 0.7; starsColors[i * 3 + 2] = 1.0; // ครามฟ้า
      } else if (randColor > 0.3) {
        starsColors[i * 3] = 1.0; starsColors[i * 3 + 1] = 0.85; starsColors[i * 3 + 2] = 0.5; // เหลืองทองอ่อน
      } else {
        starsColors[i * 3] = 0.15; starsColors[i * 3 + 1] = 0.15; starsColors[i * 3 + 2] = 0.35; // สลัว
      }
    }

    starsGeometry.setAttribute('position', new THREE.BufferAttribute(starsPositions, 3));
    starsGeometry.setAttribute('color', new THREE.BufferAttribute(starsColors, 3));

    const starsMaterial = new THREE.PointsMaterial({
      size: 0.45,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
    });
    const starField = new THREE.Points(starsGeometry, starsMaterial);
    scene.add(starField);

    // 5. ดวงอาทิตย์ - ราชาแห่งขุมความร้อนระอุ (Procedural Glowing Star Sun Core)
    const sunCanvas = document.createElement('canvas');
    sunCanvas.width = 256;
    sunCanvas.height = 128;
    const sunCtx = sunCanvas.getContext('2d')!;
    const sunGrad = sunCtx.createLinearGradient(0, 0, 0, sunCanvas.height);
    sunGrad.addColorStop(0, '#ffffff');
    sunGrad.addColorStop(0.3, '#ffb800');
    sunGrad.addColorStop(0.7, '#ff3d00');
    sunGrad.addColorStop(1, '#810000');
    sunCtx.fillStyle = sunGrad;
    sunCtx.fillRect(0, 0, sunCanvas.width, sunCanvas.height);
    
    // แต้มลายกอสมิกและพายุสุริยะด้านนอก
    sunCtx.fillStyle = 'rgba(255,255,255,0.15)';
    for (let i = 0; i < 20; i++) {
      sunCtx.beginPath();
      sunCtx.ellipse(Math.random() * 256, Math.random() * 128, 15, 6, Math.random(), 0, Math.PI * 2);
      sunCtx.fill();
    }
    const sunTex = new THREE.CanvasTexture(sunCanvas);

    const sunGeometry = new THREE.SphereGeometry(1.6, 48, 48);
    const sunMaterial = new THREE.MeshBasicMaterial({
      map: sunTex,
    });
    const sunMesh = new THREE.Mesh(sunGeometry, sunMaterial);
    scene.add(sunMesh);

    // วงแหวนรัศมีเรืองแสงดวงอาทิตย์ (Outer Solar Corona Aura)
    const coronaGeo = new THREE.SphereGeometry(1.82, 32, 32);
    const coronaMat = new THREE.MeshBasicMaterial({
      color: 0xffa726,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    });
    const coronaMesh = new THREE.Mesh(coronaGeo, coronaMat);
    scene.add(coronaMesh);

    // 6. รังสรรค์กลุ่มดาวเคราะห์ทั้ง 8 (Procedural Generation of 8 Planets)
    interface PlanetMeshGroup {
      id: string;
      group: THREE.Group;
      planetSphere: THREE.Mesh;
      cloudSphere: THREE.Mesh | null;
      ringMesh: THREE.Mesh | null;
    }
    const activePlanetGroups: PlanetMeshGroup[] = [];

    // ดึงแผนภาพสกินวาดประดับแบบเรียลไทม์จำลอง (Procedural mapping logic)
    const drawProceduralTexture = (planet: Planet) => {
      const pCanvas = document.createElement('canvas');
      pCanvas.width = 256;
      pCanvas.height = 128;
      const ctx = pCanvas.getContext('2d')!;

      // ไล่เฉดพื้นผิวตามพารามิเตอร์ดั้งเดิม
      const grad = ctx.createLinearGradient(0, 0, 0, pCanvas.height);
      grad.addColorStop(0, planet.textureParams.color1);
      grad.addColorStop(0.5, planet.textureParams.color2);
      grad.addColorStop(1, planet.textureParams.color1);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, pCanvas.width, pCanvas.height);

      // วาดโครงปูดิบชื้นเด่นชัด
      if (planet.id === 'mercury') {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        for (let i = 0; i < 200; i++) {
          ctx.fillRect(Math.random() * 256, Math.random() * 128, 1.2, 1.2);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.1)';
        for (let i = 0; i < 15; i++) {
          ctx.beginPath();
          ctx.arc(Math.random() * 256, Math.random() * 128, 4 + Math.random() * 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      else if (planet.id === 'venus') {
        ctx.fillStyle = 'rgba(255, 235, 204, 0.2)';
        for (let i = 0; i < 8; i++) {
          ctx.fillRect(0, (i * 20 - 10) % 128, 256, 12);
        }
      }
      else if (planet.id === 'earth') {
        // แผ่นดินระวายโลกเขียวชอุ่ม
        ctx.fillStyle = '#2e7d32';
        const continents = [
          { x: 30, y: 35, rx: 25, ry: 15 },
          { x: 50, y: 75, rx: 18, ry: 25 },
          { x: 140, y: 40, rx: 40, ry: 20 },
          { x: 120, y: 70, rx: 20, ry: 20 },
          { x: 210, y: 85, rx: 15, ry: 10 }
        ];
        continents.forEach(cont => {
          ctx.beginPath();
          ctx.ellipse(cont.x, cont.y, cont.rx, cont.ry, 0.1, 0, Math.PI * 2);
          ctx.fill();
        });
        // ขั้วโลกน้ำแข็ง
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 256, 11);
        ctx.fillRect(0, 118, 256, 10);
      }
      else if (planet.id === 'mars') {
        ctx.fillStyle = 'rgba(62,39,35,0.5)';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.ellipse(50 + i * 40, 60 + (i * 13) % 25, 18, 9, -0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        // กำแพงขั้วดาวอักษร
        ctx.fillStyle = '#ffebe8';
        ctx.fillRect(110, 0, 36, 4);
        ctx.fillRect(110, 124, 36, 4);
      }
      else if (planet.id === 'jupiter') {
        const bandsColor = planet.textureParams.stripeColors || ['#ffe0b2', '#8d6e63'];
        bandsColor.forEach((col, idx) => {
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.5;
          ctx.fillRect(0, 15 + idx * 18, 256, 12);
        });
        ctx.globalAlpha = 1.0;
        // จุดแดงใหญ่ GRS
        ctx.fillStyle = '#d50000';
        ctx.beginPath();
        ctx.ellipse(170, 85, 12, 6, 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
      else if (planet.id === 'saturn') {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(0, 30, 256, 8);
        ctx.fillRect(0, 75, 256, 10);
      }
      else if (planet.id === 'neptune') {
        // แถบมืดเงา
        ctx.fillStyle = 'rgba(13,23,76,0.6)';
        ctx.beginPath();
        ctx.ellipse(100, 70, 15, 8, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }

      return new THREE.CanvasTexture(pCanvas);
    };

    // แขวนทลยวงเวียนวาดเส้นระนาบโคจร (THREE.Line Loop)
    const orbitLineMeshes: THREE.Line[] = [];

    PLANETS.forEach((planet) => {
      const config = orbitSizesRef.current[planet.id];
      if (!config) return;

      const pGroup = new THREE.Group();

      // สร้างผิวหนังทรงกลม (Planet Layer)
      const pTex = drawProceduralTexture(planet);
      const pGeometry = new THREE.SphereGeometry(config.sizeScale, 32, 32);
      const pMaterial = new THREE.MeshStandardMaterial({
        map: pTex,
        roughness: 0.8,
        metalness: 0.1,
      });
      const pSphere = new THREE.Mesh(pGeometry, pMaterial);
      
      // ตั้งแกนเอียงฤดูกาลหมุน (Axial Tilt)
      const tiltAngle = planet.textureParams.axialTilt !== undefined ? planet.textureParams.axialTilt : 23.5;
      pSphere.rotateZ((tiltAngle * Math.PI) / 180);

      // ปรับรูปทรงเบี้ยวแป้นที่ขั้วโลก (Oblate Spheroid) ตามหลักฟิสิกส์วงโคจรหมุนรอบตัวเองเร็ว
      if (planet.id === 'jupiter') {
        pSphere.scale.set(1.064, 1.0, 1.064);
      } else if (planet.id === 'saturn') {
        pSphere.scale.set(1.102, 1.0, 1.102);
      } else if (planet.id === 'uranus') {
        pSphere.scale.set(1.023, 1.0, 1.023);
      } else if (planet.id === 'neptune') {
        pSphere.scale.set(1.017, 1.0, 1.017);
      }

      pGroup.add(pSphere);

      // สร้างชั้นบรรยากาศเรืองแสงนุ่มนวลภายนอก (Atmospheric Glow Halo) เพิ่มมิติสมจริงตระการตา
      let glowColor = 0x000000;
      let glowOpacity = 0;

      if (planet.id === 'earth') {
        glowColor = 0x4fc3f7; // สีฟ้าใสของโลกชั้นโอโซน
        glowOpacity = 0.38;
      } else if (planet.id === 'venus') {
        glowColor = 0xffb300; // แอมเบอร์ส้มหนาของดาวศุกร์
        glowOpacity = 0.42;
      } else if (planet.id === 'mars') {
        glowColor = 0xff7043; // แดงสลัวของดาวอังคาร
        glowOpacity = 0.20;
      } else if (planet.id === 'jupiter') {
        glowColor = 0xffcc80; // ส้มครีมของดาวพฤหัส
        glowOpacity = 0.25;
      } else if (planet.id === 'saturn') {
        glowColor = 0xffe082; // มัสตาร์ดทองของดาวเสาร์
        glowOpacity = 0.22;
      } else if (planet.id === 'uranus') {
        glowColor = 0x26a69a; // เขียวอมฟ้าอ่อนของดาวยูเรนัส
        glowOpacity = 0.28;
      } else if (planet.id === 'neptune') {
        glowColor = 0x29b6f6; // ฟ้าสดของดาวเนปจูน
        glowOpacity = 0.32;
      }

      if (glowOpacity > 0) {
        // ให้ทรงกลมแสงกว้างกว่าดาวเคราะห์เล็กน้อย
        const glowGeo = new THREE.SphereGeometry(config.sizeScale * 1.12, 16, 16);
        const glowMat = new THREE.MeshBasicMaterial({
          color: glowColor,
          transparent: true,
          opacity: glowOpacity,
          blending: THREE.AdditiveBlending,
          side: THREE.BackSide, // ให้แสงเรืองออกทางด้านขอบข้างพลาสมาฟุ้ง
        });
        const glowSphere = new THREE.Mesh(glowGeo, glowMat);

        // ปรับสเกลเบี้ยวแป้นให้สอดคล้องกัน
        if (planet.id === 'jupiter') {
          glowSphere.scale.set(1.064, 1.0, 1.064);
        } else if (planet.id === 'saturn') {
          glowSphere.scale.set(1.102, 1.0, 1.102);
        } else if (planet.id === 'uranus') {
          glowSphere.scale.set(1.023, 1.0, 1.023);
        } else if (planet.id === 'neptune') {
          glowSphere.scale.set(1.017, 1.0, 1.017);
        }

        glowSphere.rotateZ((tiltAngle * Math.PI) / 180);
        pGroup.add(glowSphere);
      }

      // สร้างแผ่นละอองก๊าซทับ (Cloud Overlay Layer)
      let cloudMesh: THREE.Mesh | null = null;
      const cOpacity = planet.textureParams.cloudOpacity !== undefined ? planet.textureParams.cloudOpacity : 0;
      if (cOpacity > 0) {
        const cloudCanvas = document.createElement('canvas');
        cloudCanvas.width = 128;
        cloudCanvas.height = 64;
        const cCtx = cloudCanvas.getContext('2d')!;
        cCtx.clearRect(0, 0, 128, 64);
        cCtx.fillStyle = '#ffffff';
        cCtx.globalAlpha = cOpacity * 0.88;
        // วาดกิ่งเมฆสุ่มวน
        for (let i = 0; i < 9; i++) {
          cCtx.beginPath();
          cCtx.ellipse(10 + i * 14, 15 + (i * 12) % 30, 18, 5, 0.08, 0, Math.PI * 2);
          cCtx.fill();
        }
        const cTex = new THREE.CanvasTexture(cloudCanvas);
        const cGeometry = new THREE.SphereGeometry(config.sizeScale * 1.05, 32, 32);
        const cMaterial = new THREE.MeshStandardMaterial({
          map: cTex,
          transparent: true,
          opacity: 0.85,
          blending: THREE.NormalBlending,
          depthWrite: false,
        });
        cloudMesh = new THREE.Mesh(cGeometry, cMaterial);
        cloudMesh.rotateZ((tiltAngle * Math.PI) / 180);

        // ปรับสเกลเมฆแป้นตามทรงลูกแม่
        if (planet.id === 'jupiter') {
          cloudMesh.scale.set(1.064, 1.0, 1.064);
        } else if (planet.id === 'saturn') {
          cloudMesh.scale.set(1.102, 1.0, 1.102);
        } else if (planet.id === 'uranus') {
          cloudMesh.scale.set(1.023, 1.0, 1.023);
        } else if (planet.id === 'neptune') {
          cloudMesh.scale.set(1.017, 1.0, 1.017);
        }

        pGroup.add(cloudMesh);
      }

      // วาดวงแหวนฟิสิกส์แรเงา (Ring geometry)
      let ringMesh: THREE.Mesh | null = null;
      if (planet.textureParams.hasRings) {
        const ringRadVal = planet.textureParams.ringRadius || 1.8;
        const ringGeometry = new THREE.RingGeometry(config.sizeScale * 1.4, config.sizeScale * 1.4 * ringRadVal, 64);
        
        // หมุนวงแหวนราบขนาบเสมอสนามวงจร
        ringGeometry.rotateX(Math.PI / 2);

        // ดักวาดลายเส้น Cassini gap ละเอียดสวยหรูบนวงแหวน
        const ringCanvas = document.createElement('canvas');
        ringCanvas.width = 128;
        ringCanvas.height = 4;
        const ringCtx = ringCanvas.getContext('2d')!;
        ringCtx.clearRect(0, 0, 128, 4);
        
        const ringColor = planet.textureParams.ringColor || '#ffffff';
        
        // เส้นขนานกระเจิงอนุภาค
        for (let i = 0; i < 128; i++) {
          const ratio = i / 128;
          let alpha = 0.55;
          if (ratio < 0.1 || ratio > 0.95) alpha = 0;
          else if (ratio > 0.52 && ratio < 0.59) alpha = 0.05; // Cassini division
          else alpha = 0.35 + Math.sin(ratio * 90) * 0.15;

          ringCtx.fillStyle = ringColor;
          ringCtx.globalAlpha = alpha;
          ringCtx.fillRect(i, 0, 1, 4);
        }
        const ringTex = new THREE.CanvasTexture(ringCanvas);

        const ringMaterial = new THREE.MeshBasicMaterial({
          map: ringTex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: planet.id === 'uranus' ? 0.45 : 0.85,
        });
        ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
        ringMesh.rotateZ((tiltAngle * Math.PI) / 180);
        pGroup.add(ringMesh);
      }

      scene.add(pGroup);

      activePlanetGroups.push({
        id: planet.id,
        group: pGroup,
        planetSphere: pSphere,
        cloudSphere: cloudMesh,
        ringMesh,
      });

      // 7. สลักเส้นล้อมกรอบวงโคจร (3D Orbit Paths Line Loops)
      const pathGeo = new THREE.BufferGeometry();
      const pointsArray: THREE.Vector3[] = [];
      const steps = 128;
      const oRad = config.orbitalRadius;

      // เคสพิจารณาวรรณะรีเล็กน้อยพองามสมจริง (Subtle Ellipse ratio)
      const ellipseFactor = planet.id === 'mercury' ? 0.91 : (planet.id === 'mars' ? 0.95 : 0.985);

      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        pointsArray.push(new THREE.Vector3(oRad * Math.cos(theta), 0, oRad * ellipseFactor * Math.sin(theta)));
      }
      pathGeo.setFromPoints(pointsArray);

      const pathMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(planet.color),
        transparent: true,
        opacity: 0.16,
        linewidth: 1,
      });
      const orbitLine = new THREE.Line(pathGeo, pathMat);
      scene.add(orbitLine);
      orbitLineMeshes.push(orbitLine);
    });

    // 8. กลศาสตร์เรนเดอร์ และดึงการลากเมาส์หมุนมุมกล้อง (Drag orbit controller)
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const delta = clock.getDelta();

      // สเกลมิติตามความต้องการควบคุมของผู้ใช้ (Show orbit toggle)
      orbitLineMeshes.forEach(line => {
        line.visible = showOrbitLines;
      });

      // ปรับมุมมองกล้องตามพารามิเตอร์มุมขั้วโลกรอบศูย์
      const theta = cameraAngleRef.current.x;
      const phi = cameraAngleRef.current.y;
      const dist = cameraAngleRef.current.distance;

      camera.position.x = dist * Math.sin(theta) * Math.cos(phi);
      camera.position.y = dist * Math.sin(phi);
      camera.position.z = dist * Math.cos(theta) * Math.cos(phi);
      camera.lookAt(0, 0, 0);

      // หมุนดึงความกว้างสุริยา (Sun Rotation)
      sunMesh.rotateY(0.001);
      coronaMesh.rotateY(-0.0005);

      // อัปเดตพิกัดตำแหน่งในวงโคจร (Orbit update frame)
      const labelData: typeof labels = [];

      activePlanetGroups.forEach((pPack) => {
        const planetConfig = PLANETS.find((x) => x.id === pPack.id)!;
        const sizeConfig = orbitSizesRef.current[pPack.id]!;
        let scaleFactor = scaleMode === 'visual' ? 1.0 : 
          (pPack.id === 'mercury' || pPack.id === 'venus' || pPack.id === 'earth' || pPack.id === 'mars' ? 0.72 : 1.25);

        // ตัวคัดเกรดรัศมีพิกัด
        const baseRad = sizeConfig.orbitalRadius * scaleFactor;
        const ellipseRatio = pPack.id === 'mercury' ? 0.91 : (pPack.id === 'mars' ? 0.95 : 0.985);

        // ยอดคำนวณสปีดแบบ Keplerian (Speed calculation)
        let speedVal = sizeConfig.speedScale;
        if (speedMode === 'physics') {
          if (pPack.id === 'mercury') speedVal = 3.73;
          else if (pPack.id === 'venus') speedVal = 1.46;
          else if (pPack.id === 'earth') speedVal = 0.9;
          else if (pPack.id === 'mars') speedVal = 0.48;
          else if (pPack.id === 'jupiter') speedVal = 0.076;
          else if (pPack.id === 'saturn') speedVal = 0.03;
          else if (pPack.id === 'uranus') speedVal = 0.011;
          else if (pPack.id === 'neptune') speedVal = 0.0055;
        }

        // หากกำลังรักษาสถานะเล่นเวลา (If timeline is actively playing)
        if (isPlaying) {
          const angleStep = speedVal * 0.12 * speedMultiplier * delta;
          anglesRef.current[pPack.id] = (anglesRef.current[pPack.id] + angleStep) % (Math.PI * 2);
        }

        // คืนพิกัดเชิงขั้ว (Polar translation)
        const curAngle = anglesRef.current[pPack.id];
        const px = baseRad * Math.cos(curAngle);
        const pz = baseRad * ellipseRatio * Math.sin(curAngle);
        
        pPack.group.position.set(px, 0, pz);

        // หมุนตระแกรงรอบตัวเอง (Self planetary rotation speed)
        const spinSpeed = planetConfig.textureParams.rotationSpeed !== undefined 
          ? planetConfig.textureParams.rotationSpeed 
          : 0.0035;
        pPack.planetSphere.rotateY(spinSpeed * 10 * (isPlaying ? speedMultiplier : 0.1) * delta * 50);
        
        if (pPack.cloudSphere) {
          pPack.cloudSphere.rotateY(spinSpeed * 11.2 * (isPlaying ? speedMultiplier : 0.1) * delta * 50);
        }

        // ฉายรังสีพิกัด 3D ตัวดาวเคราะห์แปลงเป็นหน้าต่าง 2D HTML
        const worldPos = new THREE.Vector3();
        pPack.planetSphere.getWorldPosition(worldPos);

        // คัดกรองระยะห่างจากกล้องเพื่อเรียงลำดับชั้นความมืดตื้นลึก
        const cameraDistance = worldPos.distanceTo(camera.position);

        const screenPos = worldPos.clone();
        screenPos.project(camera);

        // เช็กแผ่นกั้นลิตกล้องหลัง (Ensure it's facing camera)
        const isBehind = screenPos.z > 1;

        const screenX = (screenPos.x * 0.5 + 0.5) * width;
        const screenY = (-(screenPos.y * 0.5) + 0.5) * height;

        labelData.push({
          id: pPack.id,
          nameTh: planetConfig.nameTh,
          nameEn: planetConfig.nameEn,
          color: planetConfig.color,
          type: planetConfig.type,
          x: screenX,
          y: screenY,
          visible: !isBehind && screenX >= 0 && screenX <= width && screenY >= 0 && screenY <= height,
          distance: cameraDistance,
        });
      });

      // สลักเพิ่มป้ายพิกัด HUD สำหรับดวงอาทิตย์ (Sun Core Static HUD Label)
      const sunWorldPos = new THREE.Vector3(0, 0, 0);
      const sunScreenPos = sunWorldPos.clone();
      sunScreenPos.project(camera);
      const sunIsBehind = sunScreenPos.z > 1;
      const sunScreenX = (sunScreenPos.x * 0.5 + 0.5) * width;
      const sunScreenY = (-(sunScreenPos.y * 0.5) + 0.5) * height;
      const sunPlanetData = PLANETS.find(p => p.id === 'sun');
      if (sunPlanetData) {
        const cameraDistance = sunWorldPos.distanceTo(camera.position);
        labelData.push({
          id: 'sun',
          nameTh: sunPlanetData.nameTh,
          nameEn: sunPlanetData.nameEn,
          color: sunPlanetData.color,
          type: sunPlanetData.type,
          x: sunScreenX,
          y: sunScreenY,
          visible: !sunIsBehind && sunScreenX >= 0 && sunScreenX <= width && sunScreenY >= 0 && sunScreenY <= height,
          distance: cameraDistance,
        });
      }

      // อัปเดตพิกัด React State กองสั่นสะท้าน (Sort labels by distance so closed ones overlap correctly)
      labelData.sort((a, b) => b.distance - a.distance);
      setLabels(labelData);

      renderer.render(scene, camera);
    };

    animate();

    // 9. ระบบอีเวนท์อินเตอร์แอกทีฟลากจอบเมาส์ (Mouse Drag Camera rotation mechanics)
    const handleMouseDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      previousMousePosRef.current = {
        x: e.clientX,
        y: e.clientY,
      };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;

      const deltaX = e.clientX - previousMousePosRef.current.x;
      const deltaY = e.clientY - previousMousePosRef.current.y;

      cameraAngleRef.current.x -= deltaX * 0.006;
      cameraAngleRef.current.y = Math.max(
        -Math.PI / 2 * 0.9,
        Math.min(Math.PI / 2 * 0.9, cameraAngleRef.current.y - deltaY * 0.006)
      );

      previousMousePosRef.current = {
        x: e.clientX,
        y: e.clientY,
      };
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    // ล้อเลื่อนรองรับย่อขยายมิติขอบเวหา
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      cameraAngleRef.current.distance = Math.max(
        8,
        Math.min(48, cameraAngleRef.current.distance + e.deltaY * 0.02)
      );
    };

    // สัมผัสมือถือโคจรคู่พาสเทลสัมผัส (Touch support)
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDraggingRef.current = true;
        previousMousePosRef.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
        };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDraggingRef.current || e.touches.length !== 1) return;

      const deltaX = e.touches[0].clientX - previousMousePosRef.current.x;
      const deltaY = e.touches[0].clientY - previousMousePosRef.current.y;

      cameraAngleRef.current.x -= deltaX * 0.008;
      cameraAngleRef.current.y = Math.max(
        -Math.PI / 2 * 0.9,
        Math.min(Math.PI / 2 * 0.9, cameraAngleRef.current.y - deltaY * 0.008)
      );

      previousMousePosRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    };

    const canvasEl = canvasRef.current;
    canvasEl.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    canvasEl.addEventListener('wheel', handleWheel, { passive: false });

    canvasEl.addEventListener('touchstart', handleTouchStart);
    canvasEl.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('touchend', handleMouseUp);

    // ดักปรับขนาดเฟรม (Responsive Resize observer)
    const handleResize = () => {
      if (!containerRef.current || !canvasRef.current) return;
      const nextWidth = containerRef.current.clientWidth;
      camera.aspect = nextWidth / height;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, height);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(containerRef.current);

    // ล้างหน่วยความจำแฝง (Cleanup memory)
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      
      canvasEl.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      canvasEl.removeEventListener('wheel', handleWheel);

      canvasEl.removeEventListener('touchstart', handleTouchStart);
      canvasEl.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);

      // เคลียร์ Mesh
      starsGeometry.dispose();
      starsMaterial.dispose();
      sunGeometry.dispose();
      sunMaterial.dispose();
      sunTex.dispose();
      coronaGeo.dispose();
      coronaMat.dispose();

      activePlanetGroups.forEach(g => {
        g.planetSphere.geometry.dispose();
        if (Array.isArray(g.planetSphere.material)) {
          g.planetSphere.material.forEach(m => m.dispose());
        } else {
          g.planetSphere.material.dispose();
        }
        if (g.cloudSphere) {
          g.cloudSphere.geometry.dispose();
          (g.cloudSphere.material as THREE.Material).dispose();
        }
        if (g.ringMesh) {
          g.ringMesh.geometry.dispose();
          (g.ringMesh.material as THREE.Material).dispose();
        }
      });

      renderer.dispose();
    };
  }, [isPlaying, speedMultiplier, showOrbitLines, speedMode, scaleMode]);

  return (
    <div
      ref={containerRef}
      id="orbits-3d-stage"
      className="relative w-full rounded-3xl bg-slate-950/70 border border-slate-800/80 p-6 md:p-8 flex flex-col items-center overflow-hidden"
    >
      
      {/* ส่วนหัวแสดงผล HUD คอนโทรลของ 3D System */}
      <div className="w-full flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800/60 pb-5 mb-6 z-10">
        <div>
          <h3 className="font-sans font-extrabold text-xl text-white flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-400"></span>
            </span>
            ห้องจำลองวงโคจรดาราศาสตร์ 3มิติ (3D Interactive Orrery Sandbox)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            จำลองกลศาสตร์การหมุนรอบดาราเรียลไทม์ หมุนลากกล้องได้รอบทิศทาง 360&deg; ปัดวงล้อซูมเข้ากุมรายละเอียดคลิกจิ้มตัวดาวเพื่อดักสำรวจ 3D
          </p>
        </div>

        {/* HUD คอนโทรลตั้งประจุโคจรสากล */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* 1. สลับสเกลจำลองแบบดาราศาสตร์ฟิสิกส์ */}
          <div className="flex bg-slate-900/90 p-1 rounded-xl border border-slate-800" title="เลือกความเร็วการหมุนรอบของดาวเคราะห์">
            <button
              onClick={() => setSpeedMode('visual')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                speedMode === 'visual'
                  ? 'bg-cyan-500 text-slate-950 font-extrabold'
                  : 'text-slate-450 hover:text-slate-200'
              }`}
            >
              สเกลเน้นรับชม (2D Match)
            </button>
            <button
              onClick={() => setSpeedMode('physics')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                speedMode === 'physics'
                  ? 'bg-indigo-600 text-white font-extrabold shadow-md'
                  : 'text-slate-450 hover:text-slate-200'
              }`}
            >
              เคปเลอร์ฟิสิกส์จริง 🌌
            </button>
          </div>

          {/* 2. สลับระยะห่างดาวเคราะห์เชิงมิติ */}
          <div className="flex bg-slate-900/90 p-1 rounded-xl border border-slate-800" title="ปรับสมดุลระยะห่างของโคจรดาวเคราะห์">
            <button
              onClick={() => setScaleMode('visual')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                scaleMode === 'visual'
                  ? 'bg-teal-500 text-slate-950 font-extrabold'
                  : 'text-slate-450 hover:text-slate-200'
              }`}
            >
              ระยะห่างเท่าฝุ่น
            </button>
            <button
              onClick={() => setScaleMode('semi-realistic')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                scaleMode === 'semi-realistic'
                  ? 'bg-purple-600 text-white font-extrabold shadow-md'
                  : 'text-slate-450 hover:text-slate-200'
              }`}
            >
              ขยายอวกาศนที
            </button>
          </div>
        </div>
      </div>

      {/* แถบชุดเครื่องมือควบคุมความเร็วระดับไมโครวินาที (Live Space HUD panel) */}
      <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4 z-15">
        <div className="flex gap-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              isPlaying
                ? 'bg-slate-900 text-cyan-400 border-cyan-500/30 hover:bg-slate-850'
                : 'bg-cyan-500 text-slate-950 border-cyan-400 hover:bg-cyan-400'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause size={13} /> หยุดเวลา
              </>
            ) : (
              <>
                <Play size={13} /> เดินเวลาแบบ 3D
              </>
            )}
          </button>
          
          <button
            onClick={handleResetOrbits}
            className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-850 text-slate-350 hover:text-white border border-slate-800 rounded-xl text-xs flex items-center justify-center transition-all cursor-pointer"
            title="รีเซ็ตวงดาวเร่งพู่"
          >
            <RefreshCw size={13} />
          </button>
        </div>

        {/* ย่อลดเส้นโคจร */}
        <button
          onClick={() => setShowOrbitLines(!showOrbitLines)}
          className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            showOrbitLines
              ? 'bg-purple-950/40 text-purple-300 border-purple-500/30 hover:bg-purple-900/40'
              : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-850'
          }`}
        >
          {showOrbitLines ? (
            <>
              <EyeOff size={13} /> ซ่อนเส้นโคจร 3 มิติ
            </>
          ) : (
            <>
              <Eye size={13} /> เปิดเส้นโคจร
            </>
          )}
        </button>

        {/* ปรับสเกลกล้องไว */}
        <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 justify-between items-center px-2">
          <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
            <Compass size={11} className="text-slate-500" /> มุมกล้อง:
          </span>
          <div className="flex gap-1.5">
            {(['iso', 'top', 'front'] as const).map((preset) => (
              <button
                key={preset}
                onClick={() => setCameraPreset(preset)}
                className={`px-2 py-0.5 rounded text-[9.5px] font-mono tracking-widest uppercase font-bold transition-all cursor-pointer ${
                  cameraPreset === preset
                    ? 'bg-slate-800 text-cyan-400 border border-cyan-800/40'
                    : 'text-slate-500 hover:text-slate-350'
                }`}
              >
                {preset === 'iso' ? 'เฉียง' : preset === 'top' ? 'บน' : 'ระนาบ'}
              </button>
            ))}
          </div>
        </div>

        {/* ระดับพิกขุมความไว (Timeline multiplier slider) */}
        <div className="flex items-center gap-2 bg-slate-900 px-3.5 py-1.5 rounded-xl border border-slate-800">
          <Zap size={11} className="text-amber-400 shrink-0" />
          <span className="text-[10px] text-slate-405 font-mono shrink-0">สปีดโคจร:</span>
          <input
            type="range"
            min="0.1"
            max="5.0"
            step="0.1"
            value={speedMultiplier}
            onChange={(e) => setSpeedMultiplier(parseFloat(e.target.value))}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
          <span className="text-[10.5px] font-mono font-bold text-cyan-400 shrink-0 w-8 text-right">{speedMultiplier.toFixed(1)}x</span>
        </div>
      </div>

      {/* บล็อกฉาก 3D Canvas มหึมาอลังการ */}
      <div className="relative w-full h-[620px] rounded-2xl bg-slate-950 border border-slate-900 overflow-hidden select-none cursor-grab active:cursor-grabbing">
        
        {/* หน้าต่างบอกใบระแบบ 3D HUD (Deep Space Grid Lines) */}
        <div className="absolute inset-x-0 top-0 p-4 pt-4 flex justify-between pointer-events-none z-10">
          <div className="bg-slate-950/80 border border-slate-850 rounded-xl p-2.5 backdrop-blur text-[9.5px] font-mono leading-relaxed text-slate-500">
            <span className="text-cyan-400 font-bold">&#9670; ORBIT_RENDER_ENGINE: WebGL2</span> <br />
            CAMERA_COORD: PERSPECTIVE_3D <br />
            STARS_RENDERED: 1,800_PTS
          </div>
          <div className="bg-slate-950/80 border border-slate-850 rounded-xl p-2.5 backdrop-blur text-[9.5px] font-mono text-slate-500 text-right">
            SUN_FLARE: ACTIVE_DECAY <br />
            INTERACT_TIP: <span className="text-indigo-400 font-bold">CLICK_PLANET_TO_ZOOM</span>
          </div>
        </div>

        {/* หน้าต่างกล้อง 3D Canvas แท้จริง */}
        <canvas ref={canvasRef} className="w-full h-full block bg-transparent" />

        {/* คำทำนายฉายรังสีพิกัดตำแหน่งเป็น Floating Interactive HTML Badges */}
        {labels.map((lbl) => {
          if (!lbl.visible) return null;

          const planetData = PLANETS.find(p => p.id === lbl.id);
          if (!planetData) return null;

          return (
            <div
              key={`label-${lbl.id}`}
              style={{
                position: 'absolute',
                left: `${lbl.x}px`,
                top: `${lbl.y}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className="absolute pointer-events-auto z-10 flex flex-col items-center group/lbl transition-all duration-150"
            >
              {/* สัญลักษณ์จุดศูนย์กลางเรืองแสง */}
              <div
                className="w-2.5 h-2.5 rounded-full border border-white cursor-pointer transition-transform duration-300 group-hover/lbl:scale-135"
                style={{
                  backgroundColor: lbl.color,
                  boxShadow: `0 0 10px ${lbl.color}`,
                }}
                onClick={() => onSelectPlanet(planetData)}
              />

              {/* เส้นรหัสแนวรับดิ่งเชื่อมโยงบอกฉาก */}
              <div className="w-0.5 h-5 bg-gradient-to-b from-transparent to-slate-700/60" />

              {/* แผ่นป้าย HUD บอกรายละเอียดของดาวเคราะห์ดิกดัก */}
              <div
                onClick={() => onSelectPlanet(planetData)}
                className="bg-slate-950/90 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/50 p-2.5 rounded-xl flex items-center justify-between gap-3 text-left w-36 shadow-lg shadow-black/80 backdrop-blur cursor-pointer select-none transition-all hover:-translate-y-0.5 active:scale-95 text-slate-100"
              >
                <div>
                  <div className="text-[11px] font-black tracking-tight flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: lbl.color }} />
                    {lbl.nameTh}
                  </div>
                  <div className="text-[8.5px] text-slate-450 font-mono uppercase mt-0.5">
                    {lbl.nameEn}
                  </div>
                </div>
                <div className="flex flex-col items-end shrink-0">
                  <div className="text-[7.5px] font-mono font-bold bg-slate-900 px-1 py-0.5 rounded border border-slate-800 text-slate-400 capitalize">
                    {lbl.type === 'gas' ? 'แก๊ส' : lbl.type === 'ice' ? 'น้ำแข็ง' : lbl.type === 'star' ? 'ดาวฤกษ์' : 'หิน'}
                  </div>
                  <div className="text-[8px] text-cyan-400 font-bold flex items-center gap-0.5 mt-1 opacity-0 group-hover/lbl:opacity-100 transition-all">
                    หมุน <Info size={9} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* แขนแผ่นป้ายสอนการกระทำฉบับพกพา */}
        <div className="absolute inset-x-0 bottom-4 flex justify-center pointer-events-none z-10">
          <span className="bg-slate-950/80 border border-slate-850 px-4 py-2 rounded-full text-[10.5px] font-sans font-medium text-slate-350 shadow-2xl flex items-center gap-2 backdrop-blur">
            <Sparkles size={12} className="text-amber-400 animate-spin" />
            ลองคลิกป้ายชื่อดาว หรือหมุนรอบดวงอาทิตย์อย่างเพลิดเพลิน
          </span>
        </div>

      </div>

    </div>
  );
}
