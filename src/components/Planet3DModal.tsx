import { useEffect, useRef, useState } from 'react';
import { Planet } from '../types';
import * as THREE from 'three';
import {
  X,
  Volume2,
  VolumeX,
  Globe,
  TrendingUp,
  CircleDot,
  CheckCircle2,
  Orbit,
  Milestone,
  RotateCw,
  Sliders,
  Paintbrush,
} from 'lucide-react';
import PlanetImageEditor from './PlanetImageEditor';

interface Planet3DModalProps {
  planet: Planet;
  onClose: () => void;
}

export default function Planet3DModal({ planet, onClose }: Planet3DModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechUtterance, setSpeechUtterance] = useState<SpeechSynthesisUtterance | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);

  // สเตตโหมดวิกิ (info) vs สตูดิโอออกแบบความสวยงาม (editor)
  const [modalView, setModalView] = useState<'info' | 'editor'>('info');

  // สเตตผลของการแต่งแต้มเปลือกดวงดาว (Procedural & Design parameters)
  const [editedParams, setEditedParams] = useState({
    color1: planet.textureParams.color1,
    color2: planet.textureParams.color2,
    hasRings: !!planet.textureParams.hasRings,
    ringColor: planet.textureParams.ringColor || '#ffffff',
    ringRadius: planet.textureParams.ringRadius || 1.8,
    spotColor: planet.textureParams.spotColor || '',
    stripeColors: planet.textureParams.stripeColors || [],
    rotationSpeed: planet.textureParams.rotationSpeed !== undefined ? planet.textureParams.rotationSpeed : 0.0035,
    axialTilt: planet.textureParams.axialTilt !== undefined ? planet.textureParams.axialTilt : 23.5,
    cloudOpacity: planet.textureParams.cloudOpacity !== undefined ? planet.textureParams.cloudOpacity : 0,
  });

  // สกินรูปภาพวาดแบบโปร่งและภาพวาดสกินที่อัปโหลดเข้ามารอบลื่น
  const [customDrawing, setCustomDrawing] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);

  // 1. จัดกระบวนการ Text-To-Speech ภาษาไทยบรรยายดวงดาวอย่างทรงเกียรติ
  useEffect(() => {
    if ('speechSynthesis' in window) {
      const introTh = `${planet.nameTh} หรือชื่อภาษาอังกฤษคือ ${planet.nameEn}. เป็น${
        planet.type === 'star'
          ? 'ดาวฤกษ์ดวงแม่ศูนย์กลางของระบบสุริยะ'
          : `ดาวเคราะห์ประเภท${
              planet.type === 'rocky'
                ? 'ดาวเคราะห์หิน'
                : planet.type === 'gas'
                ? 'ดาวเคราะห์แก๊สยักษ์'
                : 'ดาวเคราะห์น้ำแข็งยักษ์'
            }`
      }. ระยะห่างจากดวงอาทิตย์คือ ${planet.distanceFromSun}. ดวงจันทร์บริวาร ${planet.moons} ดวง. เกร็ดความรู้เด่น: ${planet.trivia}`;

      const utterance = new SpeechSynthesisUtterance(introTh);
      utterance.lang = 'th-TH';
      utterance.rate = 1.0;

      utterance.onend = () => {
        setIsSpeaking(false);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
      };

      setSpeechUtterance(utterance);
    }

    // ล้างเวลาเปลี่ยนดวงดาว
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [planet]);

  // ล้างการออกแบบเมื่อย้ายโฟกัสดวงดาวถัดไปป้องกันทับซ้อนกันผิดดวง
  useEffect(() => {
    setEditedParams({
      color1: planet.textureParams.color1,
      color2: planet.textureParams.color2,
      hasRings: !!planet.textureParams.hasRings,
      ringColor: planet.textureParams.ringColor || '#ffffff',
      ringRadius: planet.textureParams.ringRadius || 1.8,
      spotColor: planet.textureParams.spotColor || '',
      stripeColors: planet.textureParams.stripeColors || [],
      rotationSpeed: planet.textureParams.rotationSpeed !== undefined ? planet.textureParams.rotationSpeed : 0.0035,
      axialTilt: planet.textureParams.axialTilt !== undefined ? planet.textureParams.axialTilt : 23.5,
      cloudOpacity: planet.textureParams.cloudOpacity !== undefined ? planet.textureParams.cloudOpacity : 0,
    });
    setCustomDrawing(null);
    setUploadedImage(null);
    setModalView('info');
  }, [planet]);

  const handleSpeakToggle = () => {
    if (!('speechSynthesis' in window)) {
      alert('เบราว์เซอร์ของคุณยังไม่รองรับระบบสังเคราะห์เสียงอ่านไทย');
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      if (speechUtterance) {
        setIsSpeaking(true);
        window.speechSynthesis.speak(speechUtterance);
      }
    }
  };

  // 2. จัดแจงระบบ Three.js สำหรับเรนเดอร์ดาวเคราะห์ 3D หมุน 360 องศาแบบ Procedural + Custom Texture
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    // สร้าง Scene คอสมิกกะทัดรัด
    const scene = new THREE.Scene();

    // กล้องมุมมอง
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 5;

    // เครื่องเรนเดอร์ที่มีความโปร่งใสผสาน UI Glassmorphism
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // แสงอาทิตย์สร้างมิติจุดเด่น
    const dirLight = new THREE.DirectionalLight('#ffffff', 2.2);
    dirLight.position.set(5, 3, 2);
    scene.add(dirLight);

    const ambientLight = new THREE.AmbientLight('#263238', 0.4);
    scene.add(ambientLight);

    // สร้างพื้นผิวจำลองดวงดาวด้วย HTML Canvas วาดเกรเดียนท์ร่วมและประมวลภาพชั้นพิเศษ
    const textureCanvas = document.createElement('canvas');
    textureCanvas.width = 512;
    textureCanvas.height = 256;
    const tcCtx = textureCanvas.getContext('2d')!;

    const buildTextureAndApply = () => {
      tcCtx.clearRect(0, 0, textureCanvas.width, textureCanvas.height);

      if (uploadedImage) {
        // หากผู้ใช้อัปโหลดภาพ เข้าหุ้มผิวคอสมอสทั้งหมด
        const img = new Image();
        img.src = uploadedImage;
        img.onload = () => {
          tcCtx.drawImage(img, 0, 0, textureCanvas.width, textureCanvas.height);
          applyOverlayDrawingAndNotify();
        };
      } else {
        // 1. ฉากหลังพื้นแบบเรียลไลท์ติ้ง
        const grad = tcCtx.createLinearGradient(0, 0, 0, textureCanvas.height);
        grad.addColorStop(0, editedParams.color1);
        grad.addColorStop(0.5, editedParams.color2);
        grad.addColorStop(1, editedParams.color1);
        tcCtx.fillStyle = grad;
        tcCtx.fillRect(0, 0, textureCanvas.width, textureCanvas.height);

        // 2. ออกแบบลายความสมจริงเฉพาะตัวของดาวเคราะห์แต่ละดวง (Custom Planet Detail Layers)
        if (planet.id === 'mercury') {
          // ดาวพุธ: ผิวนอกตะปุ่มตะป่ำหยาบด้วยหลุมอุกกาบาต
          // เติมคลื่นฝุ่นละเอียด (Grain Noise)
          tcCtx.fillStyle = 'rgba(255,255,255,0.04)';
          for (let i = 0; i < 400; i++) {
            const rx = Math.random() * textureCanvas.width;
            const ry = Math.random() * textureCanvas.height;
            tcCtx.fillRect(rx, ry, 1.5, 1.5);
          }
          tcCtx.fillStyle = 'rgba(0,0,0,0.06)';
          for (let i = 0; i < 200; i++) {
            const rx = Math.random() * textureCanvas.width;
            const ry = Math.random() * textureCanvas.height;
            tcCtx.fillRect(rx, ry, 2, 2);
          }
          // วาดผลกระทบหลุมอุกกาบาต 3 มิติ (Crater Ray patterns)
          const craters = [
            { x: 50, y: 40, r: 8 }, { x: 120, y: 180, r: 12 }, { x: 200, y: 80, r: 16 },
            { x: 340, y: 210, r: 6 }, { x: 420, y: 130, r: 10 }, { x: 470, y: 60, r: 14 },
            { x: 80, y: 110, r: 15 }, { x: 270, y: 150, r: 22 }, { x: 310, y: 50, r: 9 },
            { x: 160, y: 230, r: 11 }, { x: 380, y: 90, r: 13 }, { x: 230, y: 220, r: 7 }
          ];
          craters.forEach(c => {
            // เงาหลุมอุกกาบาตด้านมืด
            tcCtx.fillStyle = 'rgba(15,15,15,0.5)';
            tcCtx.beginPath();
            tcCtx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
            tcCtx.fill();

            // ไฮไลต์ขอบสว่างยกตัวของเหวอุกกาบาต
            tcCtx.strokeStyle = 'rgba(230,230,230,0.3)';
            tcCtx.lineWidth = 1;
            tcCtx.beginPath();
            tcCtx.arc(c.x + 1, c.y + 1, c.r, 0, Math.PI * 2);
            tcCtx.stroke();

            // ลวดลายรังสีฝุ่นกระจายออกจากใจกลาง (Ejecta Rays)
            tcCtx.strokeStyle = 'rgba(255,255,255,0.1)';
            tcCtx.lineWidth = 0.5;
            for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
              tcCtx.beginPath();
              tcCtx.moveTo(c.x + Math.cos(angle) * c.r, c.y + Math.sin(angle) * c.r);
              tcCtx.lineTo(c.x + Math.cos(angle) * (c.r * 2.5), c.y + Math.sin(angle) * (c.r * 2.5));
              tcCtx.stroke();
            }
          });
        }
        else if (planet.id === 'venus') {
          // ดาวศุกร์: ชั้นบรรยากาศกรดเมฆหนาทึบพ่นความร้อนระอุ (Sulfuric Haze Sheets)
          // วาดแถบลายเมฆเฉียงทแยงสีครีมแกมทอง (Chevron Wind Patterns)
          tcCtx.fillStyle = 'rgba(255, 235, 204, 0.4)';
          for (let i = 0; i < 15; i++) {
            const h = 15 + (i * 9) % 35;
            const y = (i * 30 - 20) % textureCanvas.height;
            tcCtx.fillStyle = i % 2 === 0 ? 'rgba(255,224,178,0.3)' : 'rgba(255,167,38,0.15)';
            tcCtx.fillRect(0, y, textureCanvas.width, h);
          }
          // คลื่นแอมบริคเรืองรอง
          tcCtx.fillStyle = '#ffe082';
          tcCtx.globalAlpha = 0.15;
          for (let i = 0; i < 8; i++) {
            tcCtx.beginPath();
            tcCtx.ellipse((i * 90) % textureCanvas.width, (i * 40 + 30) % textureCanvas.height, 80, 20, Math.PI / 6, 0, Math.PI * 2);
            tcCtx.fill();
          }
          tcCtx.globalAlpha = 1.0;
        }
        else if (planet.id === 'earth') {
          // โลก: วาดแผนทีกระเบื้องทวีป แรเงา และพิกัดขั้วโลกใต้อย่างสมจริงตระการตา
          // วาดปูทวีปสีเขียวแกมน้ำตาลระบายนูนเฉดเกาะแก่ง
          tcCtx.fillStyle = '#4caf50'; // สีป่าดิบชื้น
          tcCtx.strokeStyle = '#81c784';
          
          // โครงร่างทวีปจำลอง (Procedural continents using multi-shapes)
          const continents = [
            // อเมริกาเหนือความกว้างใหญ่
            { cx: 80, cy: 70, rx: 55, ry: 35 },
            // อเมริกาใต้เรียวยื่นขั้วโลก
            { cx: 120, cy: 160, rx: 35, ry: 50 },
            // แผ่นดินยูเรเชียขนาดมหึมา
            { cx: 320, cy: 65, rx: 75, ry: 40 },
            { cx: 270, cy: 80, rx: 45, ry: 25 },
            // ทวีปแอฟริกาทรงถ้วยแก้วสีชา
            { cx: 280, cy: 135, rx: 35, ry: 40 },
            // ออสเตรเลียสรวงเกาะตอนใต้
            { cx: 410, cy: 170, rx: 25, ry: 18 },
            // เกาะกรีนแลนด์สีทองขาวนูน
            { cx: 180, cy: 30, rx: 25, ry: 12 }
          ];

          continents.forEach(cont => {
            // วาดฝั่งทะเลชายฝั่ง (Shallows - Cyan Aura)
            tcCtx.fillStyle = 'rgba(0, 229, 255, 0.25)';
            tcCtx.beginPath();
            tcCtx.ellipse(cont.cx, cont.cy, cont.rx + 8, cont.ry + 8, 0.1, 0, Math.PI * 2);
            tcCtx.fill();

            // ตัวแผ่นทวีปสีเขียวชอุ่ม (Green Landmass)
            tcCtx.fillStyle = '#388e3c';
            tcCtx.beginPath();
            tcCtx.ellipse(cont.cx, cont.cy, cont.rx, cont.ry, 0, 0, Math.PI * 2);
            tcCtx.fill();

            // แต้มแกนเทือกเขาทะเลทรายสีน้ำตาลทองคำเปลว (Desert/Mountains - Ochre cores)
            tcCtx.fillStyle = '#8d6e63';
            tcCtx.beginPath();
            tcCtx.ellipse(cont.cx + 5, cont.cy - 3, cont.rx * 0.4, cont.ry * 0.45, 0.1, 0, Math.PI * 2);
            tcCtx.fill();
          });

          // เคลือบขาวแผ่นน้ำแข็งคู่สแควร์ (Polar Ice Caps - Antarctica & Arctic)
          tcCtx.fillStyle = '#ffffff';
          tcCtx.fillRect(0, 0, textureCanvas.width, 22); // Arctic polar cap
          tcCtx.fillRect(0, textureCanvas.height - 25, textureCanvas.width, 25); // Antarctic polar cap
        }
        else if (planet.id === 'mars') {
          // ดาวอังคาร: ผืนแห้งแล้งสีหินเหล็กขัดสนิม โอบด้วยธารน้ำแข็งขั้วโลกขาวใส
          // โอบล้อมจุดรอยนูนดาดภูเขาไฟยักษ์โอลิมปัสและหุบเขาลึกพิกัดเทอร์โค
          // วาดแผ่นที่ดาดหินภูเขาไหม้ (Dark volcanic plains - Acidalia, Syrtis Major)
          tcCtx.fillStyle = 'rgba(109, 76, 65, 0.7)';
          const darkPlains = [
            { cx: 100, cy: 110, rx: 45, ry: 20 },
            { cx: 280, cy: 130, rx: 65, ry: 30 },
            { cx: 380, cy: 100, rx: 30, ry: 18 }
          ];
          darkPlains.forEach(plain => {
            tcCtx.beginPath();
            tcCtx.ellipse(plain.cx, plain.cy, plain.rx, plain.ry, -0.2, 0, Math.PI * 2);
            tcCtx.fill();
          });

          // ภูเขาไฟโอลิมปัสเด่นตระการตา (Olympus Mons - circular caldera)
          tcCtx.fillStyle = '#bf360c';
          tcCtx.beginPath();
          tcCtx.arc(150, 90, 14, 0, Math.PI * 2);
          tcCtx.fill();
          tcCtx.fillStyle = '#ff7043';
          tcCtx.beginPath();
          tcCtx.arc(150, 90, 8, 0, Math.PI * 2);
          tcCtx.fill();
          tcCtx.fillStyle = '#3e2723';
          tcCtx.beginPath();
          tcCtx.arc(150, 90, 2.5, 0, Math.PI * 2);
          tcCtx.fill();

          // ธารน้ำแข็งแห้งคาร์บอนขั้วเหนือ-ใต้ (Carbon Polar Ice Caps)
          tcCtx.fillStyle = 'rgba(255,255,255,0.95)';
          tcCtx.beginPath();
          tcCtx.ellipse(textureCanvas.width / 2, 8, 35, 9, 0, 0, Math.PI * 2);
          tcCtx.fill();
          tcCtx.beginPath();
          tcCtx.ellipse(textureCanvas.width / 2, textureCanvas.height - 8, 40, 10, 0, 0, Math.PI * 2);
          tcCtx.fill();
        }
        else if (planet.id === 'jupiter') {
          // ดาวพฤหัสบดี: แนวริ้วพายุแก๊สคอร์ขดปั่นม้วนและจุดแดงใหญ่นามอุโฆษ
          // แถบริ้วลมโค้งมนคลื่นไหว (Turbulent Gas Bands using sin waves)
          const bands = [
            { y: 35, h: 12, col: '#8d6e63' }, { y: 65, h: 18, col: '#b0bec5' },
            { y: 105, h: 22, col: '#a1887f' }, { y: 140, h: 15, col: '#ffe0b2' },
            { y: 185, h: 24, col: '#5d4037' }, { y: 225, h: 14, col: '#bcaaa4' }
          ];

          bands.forEach(b => {
            tcCtx.fillStyle = b.col;
            tcCtx.globalAlpha = 0.85;
            
            // วาดขอบแถบพายุคดเคี้ยวพริ้วไหว
            tcCtx.beginPath();
            tcCtx.moveTo(0, b.y - b.h / 2);
            for (let x = 0; x <= textureCanvas.width; x += 10) {
              const sineVal = Math.sin(x * 0.05) * 4.5 + Math.cos(x * 0.02) * 2;
              tcCtx.lineTo(x, b.y - b.h / 2 + sineVal);
            }
            for (let x = textureCanvas.width; x >= 0; x -= 10) {
              const sineVal = Math.sin(x * 0.05) * 4.5 + Math.cos(x * 0.02) * 2;
              tcCtx.lineTo(x, b.y + b.h / 2 + sineVal);
            }
            tcCtx.closePath();
            tcCtx.fill();
          });
          tcCtx.globalAlpha = 1.0;

          // จุดแดงยักษ์ Great Red Spot ยืนยงแสนล้านกระแสคลื่นม้วน (Great Red Spot at -22 deg latitude!)
          // ออกแบบเกรเดียนท์เฉดส้มแดงเพื่อความนูน
          const grsX = textureCanvas.width * 0.65;
          const grsY = textureCanvas.height * 0.68;
          const grsW = 32;
          const grsH = 17;

          const rSpotGrad = tcCtx.createRadialGradient(grsX, grsY, 1, grsX, grsY, grsW);
          rSpotGrad.addColorStop(0, '#ff1744');
          rSpotGrad.addColorStop(0.4, '#d50000');
          rSpotGrad.addColorStop(0.7, '#ff3d00');
          rSpotGrad.addColorStop(1, 'rgba(93,64,55,0.45)');
          
          tcCtx.fillStyle = rSpotGrad;
          tcCtx.beginPath();
          tcCtx.ellipse(grsX, grsY, grsW, grsH, 0.05, 0, Math.PI * 2);
          tcCtx.fill();

          // เส้นวงขอบแกนลมปั่นม้วนล้อมรอบจุดแดงคิ้วตาพายุ (Swirling lanes around GRS)
          tcCtx.strokeStyle = 'rgba(255,255,255,0.45)';
          tcCtx.lineWidth = 1.5;
          tcCtx.beginPath();
          tcCtx.ellipse(grsX, grsY, grsW + 6, grsH + 3, 0.05, 0, Math.PI * 2);
          tcCtx.stroke();

          // พายุลูกเล็กสีขาวบริวาร (Oval White Storm Spots)
          tcCtx.fillStyle = 'rgba(255,255,255,0.78)';
          const smallStorms = [
            { x: grsX - 90, y: grsY + 12, rx: 7, ry: 4 },
            { x: grsX + 90, y: grsY + 14, rx: 8, ry: 5 },
            { x: 120, y: 75, rx: 9, ry: 5 },
            { x: 260, y: 80, rx: 7, ry: 4 }
          ];
          smallStorms.forEach(s => {
            tcCtx.beginPath();
            tcCtx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2);
            tcCtx.fill();
          });
        }
        else if (planet.id === 'saturn') {
          // ดาวเสาร์: ลายแก๊สสีเหลืองมัสตาร์ดนวลเรียบ อ่อนโยนกอสมิกดั่งทองทรายพรีเมียม
          const bands = [
            { y: 55, h: 14, col: '#ffe082' }, { y: 95, h: 10, col: '#efdeb0' },
            { y: 135, h: 18, col: '#d7ccc8' }, { y: 175, h: 12, col: '#ffe082' },
            { y: 215, h: 16, col: '#bcaaa4' }
          ];
          bands.forEach(b => {
            tcCtx.fillStyle = b.col;
            tcCtx.globalAlpha = 0.55;
            tcCtx.fillRect(0, b.y - b.h / 2, textureCanvas.width, b.h);
          });
          tcCtx.globalAlpha = 1.0;
        }
        else if (planet.id === 'uranus') {
          // ดาวยูเรนัส: น้ำแข็งยักษ์สีฟ้าครามอมเธียมสุดวิจิตร นุ่มนวลนิ่งเกือบไร้พายุ
          // แถบลายจางอ่อนลึกขอบเนบิวลา
          tcCtx.fillStyle = 'rgba(224,247,250,0.18)';
          tcCtx.fillRect(0, textureCanvas.height * 0.35, textureCanvas.width, 10);
          tcCtx.fillRect(0, textureCanvas.height * 0.65, textureCanvas.width, 8);
        }
        else if (planet.id === 'neptune') {
          // ดาวเนปจูน: ครามมหาสมุทรน้ำลึก พร้อมพายุจุดมืดขนาดใหญ่ (Great Dark Spot)
          // แถบลายพายุลมครามโคบอลต์ (Deep blue wind bands)
          tcCtx.fillStyle = 'rgba(26,35,126,0.55)';
          tcCtx.fillRect(0, textureCanvas.height * 0.28, textureCanvas.width, 15);
          tcCtx.fillRect(0, textureCanvas.height * 0.72, textureCanvas.width, 20);

          // จุดพายุเข้ม Great Dark Spot
          const gdsX = textureCanvas.width * 0.35;
          const gdsY = textureCanvas.height * 0.52;
          const gdsW = 24;
          const gdsH = 13;

          const gdsGrad = tcCtx.createRadialGradient(gdsX, gdsY, 1, gdsX, gdsY, gdsW);
          gdsGrad.addColorStop(0, '#0d1b2a');
          gdsGrad.addColorStop(0.5, '#1b263b');
          gdsGrad.addColorStop(1, '#415a77');
          tcCtx.fillStyle = gdsGrad;
          tcCtx.beginPath();
          tcCtx.ellipse(gdsX, gdsY, gdsW, gdsH, -0.1, 0, Math.PI * 2);
          tcCtx.fill();

          // เคลือบขอบพายุเสมือนชั้นเมฆมีเทนเรืองรองขาวจัดริ้ว (Wispy white boundary clouds - Scooter)
          tcCtx.strokeStyle = 'rgba(224,242,241,0.55)';
          tcCtx.lineWidth = 1.2;
          tcCtx.beginPath();
          tcCtx.moveTo(gdsX - 35, gdsY + gdsH + 4);
          tcCtx.quadraticCurveTo(gdsX, gdsY + gdsH + 8, gdsX + 35, gdsY + gdsH + 3);
          tcCtx.stroke();
        }
        else if (planet.id === 'sun') {
          // ดวงอาทิตย์: แผ่นผิวปฏิกิริยานิวเคลียร์ฟิวชัน พายุสุริยะ และเปลวไฟ
          tcCtx.fillStyle = 'rgba(255, 235, 59, 0.25)';
          for (let i = 0; i < 40; i++) {
            tcCtx.beginPath();
            tcCtx.ellipse(
              Math.random() * textureCanvas.width,
              Math.random() * textureCanvas.height,
              15 + Math.random() * 25,
              6 + Math.random() * 10,
              Math.random() * Math.PI,
              0,
              Math.PI * 2
            );
            tcCtx.fill();
          }

          // จุดมืดดวงอาทิตย์ (Sunspots)
          tcCtx.fillStyle = 'rgba(78, 52, 46, 0.75)';
          for (let i = 0; i < 8; i++) {
            tcCtx.beginPath();
            tcCtx.arc(
              Math.random() * textureCanvas.width,
              30 + Math.random() * 68,
              2 + Math.random() * 4,
              0,
              Math.PI * 2
            );
            tcCtx.fill();
          }
        }

        // 3. วาดลายเส้นถลอกบดของเครื่องสกินทั่วไป (หากมีแถบสีลายแต่งเพิ่มเติมจากพาเรนต์โดยทราบบอร์ดปัดสี)
        if (editedParams.stripeColors && editedParams.stripeColors.length > 0 && !['earth', 'jupiter', 'mars', 'mercury', 'neptune'].includes(planet.id)) {
          editedParams.stripeColors.forEach((stripeColor, idx) => {
            tcCtx.fillStyle = stripeColor;
            const yPos = (textureCanvas.height / (editedParams.stripeColors.length + 1)) * (idx + 1);
            const stripeHeight = 10 + (idx * 3.5) % 18;
            tcCtx.globalAlpha = 0.45;
            tcCtx.fillRect(0, yPos - stripeHeight / 2, textureCanvas.width, stripeHeight);
          });
          tcCtx.globalAlpha = 1.0;
        }

        if (editedParams.spotColor && !['jupiter', 'mars', 'neptune'].includes(planet.id)) {
          tcCtx.fillStyle = editedParams.spotColor;
          tcCtx.beginPath();
          tcCtx.ellipse(textureCanvas.width * 0.65, textureCanvas.height * 0.6, 26, 13, 0, 0, Math.PI * 2);
          tcCtx.fill();
        }

        applyOverlayDrawingAndNotify();
      }
    };

    const applyOverlayDrawingAndNotify = () => {
      if (customDrawing) {
        const drawImg = new Image();
        drawImg.src = customDrawing;
        drawImg.onload = () => {
          tcCtx.drawImage(drawImg, 0, 0, textureCanvas.width, textureCanvas.height);
          planetTexture.needsUpdate = true;
        };
      } else {
        planetTexture.needsUpdate = true;
      }
    };

    const planetTexture = new THREE.CanvasTexture(textureCanvas);
    buildTextureAndApply();

    // สร้างทรงกลมดาวเคราะห์
    const planetGeometry = new THREE.SphereGeometry(1.6, 64, 64);
    
    // เปลือกนุ่มนวลกระจายแสงสะท้อน
    const planetMaterial = new THREE.MeshStandardMaterial({
      map: planetTexture,
      roughness: planet.type === 'rocky' ? 0.75 : 0.4,
      metalness: planet.type === 'rocky' ? 0.25 : 0.05,
      emissive: planet.id === 'sun' ? new THREE.Color('#ff3d00') : new THREE.Color('#000000'),
      emissiveIntensity: planet.id === 'sun' ? 0.95 : 0.0,
    });
    
    const planetMesh = new THREE.Mesh(planetGeometry, planetMaterial);
    
    // ปรับรูปทรงเบี้ยวที่ขั้วดาว (Oblate Spheroid) ตามแรงเหวี่ยงหนีศูนย์จริงทางวิทยาศาสตร์
    if (planet.id === 'jupiter') {
      planetMesh.scale.set(1.064, 1.0, 1.064); // ดาวพฤหัสบดีมีสเกลแบนที่ขั้วบอดอย่างชัดเจน
    } else if (planet.id === 'saturn') {
      planetMesh.scale.set(1.102, 1.0, 1.102); // ดาวเสาร์แป้นที่ขั้วมากที่สุดในระบบสุริยะ (~10%)
    } else if (planet.id === 'uranus') {
      planetMesh.scale.set(1.023, 1.0, 1.023);
    } else if (planet.id === 'neptune') {
      planetMesh.scale.set(1.017, 1.0, 1.017);
    }

    scene.add(planetMesh);

    // สร้างทรงกลมชั้นบรรยากาศเรืองแสงฟุ้งขอบพลาสมา (Realistic Atmospheric Glow Aura)
    let glowMesh: THREE.Mesh | null = null;
    let glowGeometry: THREE.SphereGeometry | null = null;
    let glowMaterial: THREE.MeshBasicMaterial | null = null;

    let glowColor = 0x000000;
    let glowOpacity = 0;

    if (planet.id === 'earth') {
      glowColor = 0x4fc3f7; // สีฟ้าโอโซนสดใส
      glowOpacity = 0.38;
    } else if (planet.id === 'venus') {
      glowColor = 0xffb300; // สีแอมเบอร์ส้มครีมร้อนระอุของแก๊สกรดกำมะถัน
      glowOpacity = 0.44;
    } else if (planet.id === 'mars') {
      glowColor = 0xff7043; // สีแดงเหล็กบรรยากาศเบาบาง
      glowOpacity = 0.22;
    } else if (planet.id === 'jupiter') {
      glowColor = 0xffcc80; // บรรยากาศแอมโมเนียหนาร้อนนุ่มนวล
      glowOpacity = 0.28;
    } else if (planet.id === 'saturn') {
      glowColor = 0xffe082; // ไอหมอกแก๊สสีเนยทองหรูหรา
      glowOpacity = 0.25;
    } else if (planet.id === 'uranus') {
      glowColor = 0x26a69a; // บรรยากาศไฮโดรเจนและมีเทนสีฟ้าอมเขียวพาสเทล
      glowOpacity = 0.33;
    } else if (planet.id === 'neptune') {
      glowColor = 0x29b6f6; // บรรยากาศแก๊สมีเทนเข้มข้นสีน้ำเงินสมุทรเจิดจ้า
      glowOpacity = 0.36;
    }

    if (glowOpacity > 0) {
      // ขยายรัศมีพ่นแสงให้กว้างกว่าผิวดาวเคราะห์จริงเล็กน้อย
      glowGeometry = new THREE.SphereGeometry(1.68, 64, 64);
      glowMaterial = new THREE.MeshBasicMaterial({
        color: glowColor,
        transparent: true,
        opacity: glowOpacity,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide, // เผยแสงรุมเรืองกระจายด้านข้างและหลังฟุ้ง (Fresnel/Fringe Effect)
      });
      glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);

      // ทำสเกลแบนแป้นให้เข้าคู่กับรูปทรงดวงแม่
      if (planet.id === 'jupiter') {
        glowMesh.scale.set(1.064, 1.0, 1.064);
      } else if (planet.id === 'saturn') {
        glowMesh.scale.set(1.102, 1.0, 1.102);
      } else if (planet.id === 'uranus') {
        glowMesh.scale.set(1.023, 1.0, 1.023);
      } else if (planet.id === 'neptune') {
        glowMesh.scale.set(1.017, 1.0, 1.017);
      }

      scene.add(glowMesh);
    }

    // สร้างทรงกลมชั้นเมฆละอองก๊าซหมุนอิสระ 3 มิติ (Floating 3D Clouds Overlay)
    let cloudMesh: THREE.Mesh | null = null;
    let cloudGeometry: THREE.SphereGeometry | null = null;
    let cloudMaterial: THREE.MeshStandardMaterial | null = null;
    let cloudTexture: THREE.CanvasTexture | null = null;

    if (editedParams.cloudOpacity > 0) {
      const cloudCanvas = document.createElement('canvas');
      cloudCanvas.width = 512;
      cloudCanvas.height = 256;
      const ccCtx = cloudCanvas.getContext('2d')!;
      
      ccCtx.clearRect(0, 0, cloudCanvas.width, cloudCanvas.height);
      ccCtx.fillStyle = '#ffffff';
      ccCtx.globalAlpha = editedParams.cloudOpacity * 0.9;
      
      const seedPlanetId = planet.id;
      if (seedPlanetId === 'earth') {
        // วาดแนวลายทางของเมฆหมุนเวียนพายุไซโคลนโลกเด่นชัดงามช้อย
        for (let i = 0; i < 22; i++) {
          ccCtx.beginPath();
          const rx = 35 + (i * 97) % 55;
          const ry = 8 + (i * 37) % 15;
          const px = (i * 113) % cloudCanvas.width;
          const py = (i * 53) % (cloudCanvas.height - 40) + 20;
          ccCtx.ellipse(px, py, rx, ry, Math.sin(i * 0.4) * 0.15, 0, Math.PI * 2);
          ccCtx.fill();
        }
      } else if (seedPlanetId === 'venus') {
        // วาดสกินเมฆไอกรดหนาทาบย้อมเฉียงเรียบหรูสีครีมทองอุ่น
        ccCtx.fillStyle = '#ffecd2';
        ccCtx.globalAlpha = editedParams.cloudOpacity * 0.85;
        ccCtx.fillRect(0, 0, cloudCanvas.width, cloudCanvas.height);
        
        ccCtx.fillStyle = '#ffffff';
        for (let i = 0; i < 14; i++) {
          ccCtx.globalAlpha = 0.3 + (i * 0.03);
          const py = (i * 20) % cloudCanvas.height;
          ccCtx.fillRect(0, py, cloudCanvas.width, 10 + (i * 4) % 20);
        }
      } else if (seedPlanetId === 'neptune') {
        // แขนใยเมฆมีเทนหมุนรวดเร็วเป็นแนวยาวพาดจุดพายุมืดสีสมุทรลึก
        ccCtx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        for (let i = 0; i < 7; i++) {
          ccCtx.beginPath();
          const rx = 45 + i * 15;
          const ry = 3 + i * 2;
          const px = (i * 145) % cloudCanvas.width;
          const py = (100 + i * 25) % cloudCanvas.height;
          ccCtx.ellipse(px, py, rx, ry, 0.08, 0, Math.PI * 2);
          ccCtx.fill();
        }
      } else {
        // เมฆพายุทั่วไปสำหรับดาวอื่นๆ หรือกรณีลูกบิดแต่งในสตูดิโอ
        for (let i = 0; i < 12; i++) {
          ccCtx.beginPath();
          const rx = 40 + (i * 83) % 45;
          const ry = 10 + (i * 29) % 12;
          const px = (i * 123) % cloudCanvas.width;
          const py = (i * 61) % cloudCanvas.height;
          ccCtx.ellipse(px, py, rx, ry, 0.1, 0, Math.PI * 2);
          ccCtx.fill();
        }
      }

      cloudTexture = new THREE.CanvasTexture(cloudCanvas);
      // รัศมีกว้างขึ้นเล็กน้อยเพื่อพยุงลอยขึ้นเหนือน้ำแผ่นดินผิวดิน 3 มิติอย่างชัดเจน
      cloudGeometry = new THREE.SphereGeometry(1.612, 64, 64);
      cloudMaterial = new THREE.MeshStandardMaterial({
        map: cloudTexture,
        transparent: true,
        blending: THREE.NormalBlending,
        depthWrite: false, // เพื่อไม่ให้รอยตัดวงรอบบั๊กแผ่นหลังใส
      });
      cloudMesh = new THREE.Mesh(cloudGeometry, cloudMaterial);
      
      // ดึงสเกลแบนแป้นให้ตรงคล้องกับแม่
      if (planet.id === 'jupiter') {
        cloudMesh.scale.set(1.064, 1.0, 1.064);
      } else if (planet.id === 'saturn') {
        cloudMesh.scale.set(1.102, 1.0, 1.102);
      } else if (planet.id === 'uranus') {
        cloudMesh.scale.set(1.023, 1.0, 1.023);
      } else if (planet.id === 'neptune') {
        cloudMesh.scale.set(1.017, 1.0, 1.017);
      }

      scene.add(cloudMesh);
    }

    // ยอดวงแหวน (Rings System)
    let ringMesh: THREE.Mesh | null = null;
    let ringGeometry: THREE.RingGeometry | null = null;
    let ringMaterial: THREE.MeshBasicMaterial | null = null;

    if (editedParams.hasRings) {
      const ringRadius = editedParams.ringRadius || 1.8;
      // พยุงขยายเนื้อวงแหวนสวยงามสากล
      ringGeometry = new THREE.RingGeometry(2.0, 2.0 * ringRadius, 64);
      
      // หมุนตำแหน่งวงแหวนเฉียงตระการตา
      ringGeometry.rotateX(Math.PI / 2.2);

      // สร้างลวดวงแหวนฟิสิกส์ลึกสอยละเอียด ( Cassini & Encke Gaps & High-freq ringlets )
      const ringCanvas = document.createElement('canvas');
      ringCanvas.width = 512; // ละเอียดขึ้นเพื่อรอยแผ่นดักอณูน้ำแข็ง
      ringCanvas.height = 10;
      const rcCtx = ringCanvas.getContext('2d')!;
      rcCtx.clearRect(0, 0, ringCanvas.width, ringCanvas.height);

      for (let i = 0; i < ringCanvas.width; i++) {
        const norm = i / ringCanvas.width;
        let ringGlow = 0;
        
        if (norm < 0.08 || norm > 0.95) {
          // ส่วนปลายในปลายนอกสุดจางหายไป
          ringGlow = 0;
        } else if (norm > 0.58 && norm < 0.65) {
          // ช่องว่างแคสสินี (Cassini Division) พิกลหุบวงเวหา มืดลงดักน้ำแข็งแยกฝุ่นตัวเด่นชัด!
          ringGlow = 0.04;
        } else if (norm > 0.32 && norm < 0.34) {
          // ช่องว่างเองเค (Encke Gap) รอยขดริ้วละเอียดชั้นใน
          ringGlow = 0.12;
        } else {
          // วาดลายเส้นริ้วความถี่สูงเสมือนเศษอนุภาคน้ำแข็งนับพันระยิบระยับ (Cassini dust waves)
          const ringletFreq = Math.sin(norm * 800) * Math.cos(norm * 250);
          ringGlow = 0.45 + 0.55 * (0.5 + 0.5 * ringletFreq);
        }

        rcCtx.fillStyle = editedParams.ringColor;
        rcCtx.globalAlpha = ringGlow * 0.92;
        rcCtx.fillRect(i, 0, 1, ringCanvas.height);
      }
      rcCtx.globalAlpha = 1.0;
      const ringTexture = new THREE.CanvasTexture(ringCanvas);

      ringMaterial = new THREE.MeshBasicMaterial({
        map: ringTexture,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: planet.id === 'uranus' ? 0.65 : 0.88, // วงแหวนดาวยูเรนัสจางสง่าเน้นบางและเท่
      });

      ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
      scene.add(ringMesh);
    }

    // 3. ปรับระดับการลากและหมุนดูรอบองค์ (Mouse / Touch handlers)
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };

    const handleMouseDown = (e: MouseEvent) => {
      isDragging = true;
      setAutoRotate(false);
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: MouseEvent) => {
      const deltaMove = {
        x: e.clientX - previousMousePosition.x,
        y: e.clientY - previousMousePosition.y,
      };

      if (isDragging) {
        const deltaRotationQuaternion = new THREE.Quaternion()
          .setFromEuler(new THREE.Euler(
            (deltaMove.y * Math.PI) / 360,
            (deltaMove.x * Math.PI) / 360,
            0,
            'XYZ'
          ));
        
        planetMesh.quaternion.multiplyQuaternions(deltaRotationQuaternion, planetMesh.quaternion);
        if (cloudMesh) {
          cloudMesh.quaternion.multiplyQuaternions(deltaRotationQuaternion, cloudMesh.quaternion);
        }
        
        if (ringMesh) {
          ringMesh.rotateZ(-deltaMove.x * 0.002);
        }
      }

      previousMousePosition = {
        x: e.clientX,
        y: e.clientY,
      };
    };

    const handleMouseUp = () => {
      isDragging = false;
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDragging = true;
        setAutoRotate(false);
        previousMousePosition = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
        };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isDragging && e.touches.length === 1) {
        const deltaMove = {
          x: e.touches[0].clientX - previousMousePosition.x,
          y: e.touches[0].clientY - previousMousePosition.y,
        };

        const deltaRotationQuaternion = new THREE.Quaternion()
          .setFromEuler(new THREE.Euler(
            (deltaMove.y * Math.PI) / 300,
            (deltaMove.x * Math.PI) / 300,
            0,
            'XYZ'
          ));
        
        planetMesh.quaternion.multiplyQuaternions(deltaRotationQuaternion, planetMesh.quaternion);
        if (cloudMesh) {
          cloudMesh.quaternion.multiplyQuaternions(deltaRotationQuaternion, cloudMesh.quaternion);
        }

        previousMousePosition = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
        };
      }
    };

    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: true });
    canvas.addEventListener('touchend', handleMouseUp);

    // ปรับองศาแกนหมุนเอียงตามพารามิเตอร์รหัสที่เราตั้ง (Axial Tilt angle)
    planetMesh.rotateZ((editedParams.axialTilt * Math.PI) / 180);
    if (cloudMesh) {
      cloudMesh.rotateZ((editedParams.axialTilt * Math.PI) / 180);
    }

    // คอนโทรลลูกกลิ้งซูม
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomSpeed = 0.002;
      camera.position.z = Math.max(2.8, Math.min(8.0, camera.position.z + e.deltaY * zoomSpeed));
    };
    canvas.addEventListener('wheel', handleWheel, { passive: false });

    // รอบความลื่นลูปการหมุนประมวลเรนเดอร์
    let animationFrameId: number;

    const animate = () => {
      if (autoRotate && !isDragging) {
        // ดึงความเร็วรอบหมุนเดี่ยวจากสเตต (Spin Rotation Speed)
        planetMesh.rotateY(editedParams.rotationSpeed);
        if (cloudMesh) {
          // เมฆไหลรื่นลอยเร็วกว่าแผ่นแร่ดินสร้างชั้นความลึก 3 มิติสดใส
          cloudMesh.rotateY(editedParams.rotationSpeed * 1.15);
        }
      }

      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    // เคลียร์ความทรงจำเมมโมรี่หลังล้างโมเดลออกถอดออก
    return () => {
      cancelAnimationFrame(animationFrameId);
      
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleMouseUp);
      canvas.removeEventListener('wheel', handleWheel);

      planetGeometry.dispose();
      planetMaterial.dispose();
      planetTexture.dispose();

      if (cloudGeometry) cloudGeometry.dispose();
      if (cloudMaterial) cloudMaterial.dispose();
      if (cloudTexture) cloudTexture.dispose();

      if (ringGeometry) ringGeometry.dispose();
      if (ringMaterial) ringMaterial.dispose();

      if (glowGeometry) glowGeometry.dispose();
      if (glowMaterial) glowMaterial.dispose();

      renderer.dispose();
    };
  }, [planet, autoRotate, editedParams, customDrawing, uploadedImage]);

  // คาสั่งสกรอลเลื่อนหัวโครงสร้างข้อมูลในแท็บวารสาร
  const handleScrollToSection = (id: string) => {
    const section = document.getElementById(id);
    if (section && scrollRef.current) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-slate-950/85 backdrop-blur-md overflow-hidden">
      
      {/* กรอบหน้าต่างพรีเมียมแบบความทันสมัยลึก (Glassmorphism Frame Window) */}
      <div className="relative w-full max-w-5xl h-[92vh] md:h-[85vh] bg-slate-900/95 border border-slate-700/65 rounded-3xl shadow-2xl flex flex-col md:flex-row overflow-hidden animate-in fade-in zoom-in duration-350">
        
        {/* ฝั่งซ้าย: แถบพรีวิวหลักโมเดล 3D และเข็มทิศพิกัดควบคุม */}
        <div className="relative w-full md:w-[45%] h-[40%] md:h-full bg-slate-950/70 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col justify-between p-6">
          
          {/* หัวจ่าแถวลอยเหนือวรกรรม */}
          <div className="z-20 bg-slate-900/50 p-4 rounded-2xl border border-slate-800/80 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest font-mono text-cyan-400 font-bold bg-cyan-950/50 px-2 py-0.5 rounded-md">
                ประเภท: {planet.type === 'rocky' ? 'ดาวเคราะห์หิน' : planet.type === 'gas' ? 'ดาวเคราะห์แก๊สยักษ์' : planet.type === 'ice' ? 'ดาวเคราะห์น้ำแข็งยักษ์' : 'ดาวฤกษ์ (ดาวแม่)'}
              </span>
              {modalView === 'editor' && (
                <span className="text-[10px] font-mono font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-900/50 px-1.5 py-0.5 rounded animate-pulse">
                  📡 กำลังปรับแต่งสกินสด
                </span>
              )}
            </div>
            <h2 className="text-3xl md:text-4xl font-sans font-extrabold text-white mt-2 flex items-baseline gap-2">
              {planet.nameTh}
              <span className="text-base font-mono font-semibold text-slate-400">{planet.nameEn}</span>
            </h2>
            <p className="text-xs text-slate-300 mt-2 line-clamp-2 leading-relaxed">
              {planet.funFact}
            </p>
          </div>

          {/* 3D Canvas ช้้นเรนเดอร์เนื้อผิวลูกเหล็กพลาสาสเปซ */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-auto z-10">
            <canvas
              ref={canvasRef}
              className="w-full h-full cursor-grab active:cursor-grabbing"
              title="หมุนดูมุมมองแบบ 3D | หมุนสกรอลเมาส์ซูมเข้าออก"
            />
          </div>

          {/* ปุ่มควบคุมรอบการหมุนใต้พรีวิว */}
          <div className="z-25 flex items-center justify-between gap-3 bg-slate-900/70 p-2.5 rounded-xl border border-slate-800/90 backdrop-blur-sm mt-auto max-w-sm mx-auto w-full">
            <button
              onClick={() => setAutoRotate(!autoRotate)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-mono font-black transition-all cursor-pointer ${
                autoRotate
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              <RotateCw size={11} className={autoRotate ? 'animate-spin' : ''} />
              หมุนออโต้: {autoRotate ? 'เปิด' : 'ปิด'}
            </button>
            <span className="text-[10px] text-slate-400 font-sans hidden sm:inline">
              🖱️ ลากหมุนดวงดาว | เลื่อนซูมขยาย
            </span>
          </div>
        </div>

        {/* ฝั่งขวา: ศาลาความรู้ดั้งเดิม สลับกับ สรรพสไลเดอร์สตูดิโอ */}
        <div className="w-full md:w-[55%] h-[60%] md:h-full flex flex-col bg-slate-900/40">
          
          {/* ส่วนปิดและเล่นเสียงอ่านไทยด้านบนแปร */}
          <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/70 backdrop-blur-sm z-30">
            <div className="flex items-center gap-2">
              <button
                id="btn-play-voice"
                onClick={handleSpeakToggle}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  isSpeaking
                    ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/50 animate-pulse'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                }`}
                title="ฟังรายงานวิถีดาราพากษ์ไทย"
              >
                {isSpeaking ? <VolumeX size={13} /> : <Volume2 size={13} />}
                {isSpeaking ? 'หยุดการรายงาน' : 'เปิดเสียงบรรยาย (ไทย)'}
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 bg-slate-800 hover:bg-red-950 hover:text-red-400 border border-slate-700 rounded-full text-slate-400 transition-all cursor-pointer"
            >
              <X size={17} />
            </button>
          </div>

          {/* สวิตช์เมนูหลักระหว่าง ข้อมูล (Wiki Facts) และ สตูดิโอปรับแต่ง (Image Editor) */}
          <div className="flex border-b border-slate-800 bg-slate-950/40 p-2 gap-2 select-none z-20">
            <button
              onClick={() => setModalView('info')}
              className={`flex-1 py-2 text-center text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                modalView === 'info'
                  ? 'bg-slate-800 text-white border border-slate-700/60 font-extrabold'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              📖 แฟ้มดาราศาสตร์ (Facts)
            </button>
            
            <button
              onClick={() => setModalView('editor')}
              className={`flex-1 py-1.5 text-center text-xs font-black rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                modalView === 'editor'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/10'
                  : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/30'
              }`}
            >
              🎨 ตกแต่งภาพลักษณ์ดวงดาว (Design Lab)
            </button>
          </div>

          {/* เงื่อนไขแสดงผล: หน้าข้อมูลดั่งเดิม */}
          {modalView === 'info' ? (
            <>
              {/* รายการหมวดหมู่ย่อยด่วนเลื่อนเร็ว */}
              <div className="flex gap-2 p-2 px-4 bg-slate-950/25 border-b border-slate-800 text-[10px] font-bold overflow-x-auto whitespace-nowrap scrollbar-none z-10">
                <button onClick={() => handleScrollToSection('sec-stats')} className="px-2.5 py-1 text-cyan-400 bg-slate-850 hover:bg-slate-800 rounded-md">แกนดาราศาสตร์</button>
                <button onClick={() => handleScrollToSection('sec-env')} className="px-2.5 py-1 text-purple-400 bg-slate-850 hover:bg-slate-800 rounded-md">บรรยากาศและสาร</button>
                <button onClick={() => handleScrollToSection('sec-trivia')} className="px-2.5 py-1 text-amber-400 bg-slate-850 hover:bg-slate-800 rounded-md">เกร็ดประวัติศาสตร์</button>
                <button onClick={() => handleScrollToSection('sec-missions')} className="px-2.5 py-1 text-rose-400 bg-slate-850 hover:bg-slate-800 rounded-md">ภารกิจสังเกตการณ์</button>
              </div>

              {/* กล่องบรรจุข้อเขียน Wiki หมุดข้อมูลจริง */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth select-text bg-slate-900/30 z-10">
                
                {/* 1: Astronomical Core */}
                <section id="sec-stats" className="space-y-4">
                  <h4 className="text-xs font-mono font-bold text-cyan-400 tracking-wider flex items-center gap-2 uppercase">
                    <Globe size={14} /> แกนโครงสร้างดาราศาสตร์ (Astronomical Core)
                  </h4>
                  
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-850">
                      <div className="text-[10px] text-slate-400 font-sans">ระยะห่างจากสุริยะ</div>
                      <div className="text-xs font-semibold text-white mt-1">{planet.distanceFromSun}</div>
                    </div>
                    <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-850">
                      <div className="text-[10px] text-slate-400 font-sans">เส้นผ่านศูนย์กลาง</div>
                      <div className="text-xs font-semibold text-white mt-1">{planet.diameter}</div>
                    </div>
                    <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-850">
                      <div className="text-[10px] text-slate-400 font-sans">แรงโน้มถ่วง</div>
                      <div className="text-xs font-semibold text-cyan-300 mt-1">{planet.gravity}</div>
                    </div>
                    <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-850">
                      <div className="text-[10px] text-slate-400 font-sans">อุณหภูมิพื้นผิวเฉลี่ย</div>
                      <div className="text-xs font-semibold text-rose-400 mt-1">{planet.avgTemperature}</div>
                    </div>
                    <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-850">
                      <div className="text-[10px] text-slate-400 font-sans">ดวงจันทร์บริวาร</div>
                      <div className="text-xs font-bold text-amber-300 mt-1">{planet.moons} ดวง</div>
                    </div>
                    <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-850">
                      <div className="text-[10px] text-slate-400 font-sans">มวลวิเคราะห์</div>
                      <div className="text-xs font-semibold text-white mt-1 line-clamp-1">{planet.mass.split('(')[0]}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/40 p-4 rounded-2xl border border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-cyan-950/40 text-cyan-400 rounded-xl">
                        <Orbit size={18} />
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 font-sans">คาบเวลาโคจร (1 ปีดาว)</div>
                        <div className="text-xs font-bold text-white mt-0.5">{planet.orbitalPeriod}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-yellow-950/40 text-yellow-400 rounded-xl">
                        <RotateCw size={18} />
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 font-sans">คาบเวลาหมุนตัวเอง (1 วันดาว)</div>
                        <div className="text-xs font-bold text-white mt-0.5">{planet.rotationPeriod}</div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 2: Atmosphere & Minerals */}
                <section id="sec-env" className="space-y-4">
                  <h4 className="text-xs font-mono font-bold text-purple-400 tracking-wider flex items-center gap-2 uppercase">
                    <TrendingUp size={14} /> ชั้นบรรยากาศและแร่ธาตุ (Atmosphere & Materials)
                  </h4>
                  
                  <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-850 space-y-4">
                    <div>
                      <h5 className="text-[11px] font-bold text-slate-200 uppercase tracking-widest font-mono">ลักษณะบรรยากาศ:</h5>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed bg-slate-900/40 p-2.5 rounded-lg border border-slate-800/30">
                        {planet.atmosphere}
                      </p>
                    </div>

                    <div>
                      <h5 className="text-[11px] font-bold text-slate-200 uppercase tracking-widest font-mono">แร่องค์ประกอบสำคัญ:</h5>
                      <div className="flex flex-col gap-1.5 mt-2">
                        {planet.composition.map((comp, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                            <CheckCircle2 size={12} className="text-cyan-400 mt-0.5 flex-shrink-0" />
                            <span>{comp}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                {/* 3: Trivia */}
                <section id="sec-trivia" className="space-y-4">
                  <h4 className="text-xs font-mono font-bold text-amber-400 tracking-wider flex items-center gap-2 uppercase">
                    <Milestone size={14} /> เกร็ดดาราศาสตร์น่ารู้ (Astronomy Trivia)
                  </h4>
                  
                  <div className="bg-amber-950/20 p-5 rounded-2xl border border-amber-500/20 text-xs text-amber-200 leading-relaxed space-y-3 relative overflow-hidden">
                    <div className="absolute right-2 bottom-2 text-amber-500/10 pointer-events-none transform translate-y-3 translate-x-3">
                      <Globe size={110} />
                    </div>
                    <div className="font-bold text-sm text-amber-300">#คุณรู้หรือไม่?</div>
                    <p className="relative z-10 leading-relaxed">{planet.trivia}</p>
                  </div>
                </section>

                {/* 4: Space Missions */}
                <section id="sec-missions" className="space-y-4 pb-4">
                  <h4 className="text-xs font-mono font-bold text-rose-300 tracking-wider flex items-center gap-2 uppercase">
                    <CircleDot size={14} /> ภารกิจสำรวจประวัติศาสตร์ (Related Space Missions)
                  </h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {planet.missions.map((mission, idx) => (
                      <div key={idx} className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800/80 flex items-start gap-3">
                        <div className="p-1.5 rounded-lg bg-rose-950/30 text-rose-400 text-xs font-mono font-bold">
                          {(idx + 1).toString().padStart(2, '0')}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white font-sans">{mission.split(' (')[0]}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{mission.includes('(') ? mission.substring(mission.indexOf('(')) : ''}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

              </div>
            </>
          ) : (
            /* เงื่อนไขแสดงผล: หน้าต่างดีไซเนอร์ตกแต่งภาพลักษณ์ */
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950/20">
              
              {/* แถบหัวจ่าตัวนำแก้ไขสกิน */}
              <div className="bg-emerald-950/15 border border-emerald-900/40 p-4 rounded-2xl space-y-1 text-xs">
                <h5 className="font-extrabold text-emerald-400 flex items-center gap-2">
                  <Sliders size={14} /> ห้องทดลองแต่งสกินสไตล์ดาราศาสตร์จำลอง (Space Customizer Laboratory)
                </h5>
                <p className="text-emerald-100/70 leading-relaxed text-[11px]">
                  คุณสามารถแก้ไขภาพของดาวฤกษ์หรือเคราะห์นิ่งดวงนี้ด้วยระบบอัจฉริยะ ปรับตัวแปร สวมวงแหวน ระบายวาดลายสกินแบบ 2D หรือแม้กระทั่งอัปโหลดรูปภาพใบหน้า/ภาพฉากของคุณเองเพื่อใช้หุ้มดวงดาววิจิตรแบบ 3D ได้ทันที!
                </p>
              </div>

              {/* วัตถุดิบแก้สระดานปัดสี */}
              <PlanetImageEditor
                planetId={planet.id}
                defaultColor1={planet.textureParams.color1}
                defaultColor2={planet.textureParams.color2}
                defaultHasRings={!!planet.textureParams.hasRings}
                defaultRingColor={planet.textureParams.ringColor || '#ffffff'}
                defaultRingRadius={planet.textureParams.ringRadius || 1.8}
                initialSpotColor={planet.textureParams.spotColor || ''}
                initialStripeColors={planet.textureParams.stripeColors || []}
                
                onChangeParams={(params) => {
                  setEditedParams({
                    color1: params.color1,
                    color2: params.color2,
                    hasRings: params.hasRings,
                    ringColor: params.ringColor,
                    ringRadius: params.ringRadius,
                    spotColor: params.spotColor,
                    stripeColors: params.stripeColors,
                    rotationSpeed: params.rotationSpeed,
                    axialTilt: params.axialTilt,
                    cloudOpacity: params.cloudOpacity,
                  });
                }}
                
                onChangeDrawing={(base64) => setCustomDrawing(base64)}
                onChangeUploadedImage={(base64) => setUploadedImage(base64)}
              />

            </div>
          )}

        </div>
      </div>
    </div>
  );
}
