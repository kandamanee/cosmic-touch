import React, { useState, useRef, useEffect } from 'react';
import { PLANETS } from '../data/planets';
import {
  Trash2,
  Paintbrush,
  RotateCcw,
  Upload,
  Sparkles,
  Sliders,
  Compass,
  Check,
  ToggleLeft,
  ToggleRight,
  Sun,
  Eye,
  Eraser,
  HelpCircle,
} from 'lucide-react';

interface PlanetImageEditorProps {
  planetId: string;
  defaultColor1: string;
  defaultColor2: string;
  defaultHasRings: boolean;
  defaultRingColor: string;
  defaultRingRadius: number;
  initialSpotColor?: string;
  initialStripeColors?: string[];
  
  // Callbacks ส่งค่ากลับไปยัง 3D Scene
  onChangeParams: (params: {
    color1: string;
    color2: string;
    hasRings: boolean;
    ringColor: string;
    ringRadius: number;
    spotColor: string;
    stripeColors: string[];
    rotationSpeed: number;
    axialTilt: number;
    cloudOpacity: number;
  }) => void;
  
  onChangeDrawing: (drawingBase64: string | null) => void;
  onChangeUploadedImage: (imageBase64: string | null) => void;
}

export default function PlanetImageEditor({
  planetId,
  defaultColor1,
  defaultColor2,
  defaultHasRings,
  defaultRingColor,
  defaultRingRadius,
  initialSpotColor = '',
  initialStripeColors = [],
  onChangeParams,
  onChangeDrawing,
  onChangeUploadedImage,
}: PlanetImageEditorProps) {
  // สวิตช์แถบควบคุมรองภายในโมดูลแก้ไข (Sub-tabs: Sliders, Draw Paint, Upload Image, Presets)
  const [editorSubTab, setEditorSubTab] = useState<'sliders' | 'paint' | 'upload' | 'presets'>('sliders');

  // สเตตพารามิเตอร์พื้นฐาน (Procedural States)
  const [color1, setColor1] = useState(defaultColor1);
  const [color2, setColor2] = useState(defaultColor2);
  const [hasRings, setHasRings] = useState(defaultHasRings);
  const [ringColor, setRingColor] = useState(defaultRingColor);
  const [ringRadius, setRingRadius] = useState(defaultRingRadius);
  const [spotColor, setSpotColor] = useState(initialSpotColor);
  const [customStripes, setCustomStripes] = useState<string[]>(initialStripeColors);
  
  // สเตตคุณลักษณะพลศาสตร์พาสเวิด (Dynamics States)
  const [rotationSpeed, setRotationSpeed] = useState(() => {
    const p = PLANETS.find(x => x.id === planetId);
    return (p?.textureParams?.rotationSpeed !== undefined) ? p.textureParams.rotationSpeed : 0.0035;
  });
  const [axialTilt, setAxialTilt] = useState(() => {
    const p = PLANETS.find(x => x.id === planetId);
    return (p?.textureParams?.axialTilt !== undefined) ? p.textureParams.axialTilt : 23.5;
  });
  const [cloudOpacity, setCloudOpacity] = useState(() => {
    const p = PLANETS.find(x => x.id === planetId);
    return (p?.textureParams?.cloudOpacity !== undefined) ? p.textureParams.cloudOpacity : 0;
  });

  // สเตตระบายสี 2D Paint Board
  const paintCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [brushColor, setBrushColor] = useState('#26C6DA'); // ค่าตั้งต้นสีฟ้าไซอัน
  const [brushSize, setBrushSize] = useState(8);
  const [isDrawing, setIsDrawing] = useState(false);
  const [toolMode, setToolMode] = useState<'paint' | 'erase'>('paint');
  const [isCanvasDirty, setIsCanvasDirty] = useState(false);

  // ตัวแปรเก็บประวัติพาธเพื่อใช้เคลียร์
  const lastX = useRef(0);
  const lastY = useRef(0);

  // สเตตอัปโหลดภาพไฟล์ภาพ
  const [uploadError, setUploadError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');

  // 1. ชาร์จพารามิเตอร์กลับขึ้นด้านบนเมื่อมีการขยับเปลี่ยนแปลง (Sync to parent)
  useEffect(() => {
    onChangeParams({
      color1,
      color2,
      hasRings,
      ringColor,
      ringRadius,
      spotColor,
      stripeColors: customStripes,
      rotationSpeed,
      axialTilt,
      cloudOpacity,
    });
  }, [
    color1,
    color2,
    hasRings,
    ringColor,
    ringRadius,
    spotColor,
    customStripes,
    rotationSpeed,
    axialTilt,
    cloudOpacity,
  ]);

  // ซิงค์ค่าดั้งเดิมเมื่อเปลี่ยนประเภทและดวงดาวในหน้าจอ
  useEffect(() => {
    setColor1(defaultColor1);
    setColor2(defaultColor2);
    setHasRings(defaultHasRings);
    setRingColor(defaultRingColor);
    setRingRadius(defaultRingRadius);
    setSpotColor(initialSpotColor);
    setCustomStripes(initialStripeColors);
    
    const p = PLANETS.find(x => x.id === planetId);
    setRotationSpeed((p?.textureParams?.rotationSpeed !== undefined) ? p.textureParams.rotationSpeed : 0.0035);
    setAxialTilt((p?.textureParams?.axialTilt !== undefined) ? p.textureParams.axialTilt : 23.5);
    setCloudOpacity((p?.textureParams?.cloudOpacity !== undefined) ? p.textureParams.cloudOpacity : 0);

    // เคลียร์กระดานวาดเมื่อย้ายโค้ดย้ายดาวดวงใหม่
    clearPaintBoard();
    onChangeUploadedImage(null);
    setUploadedFileName('');
  }, [planetId]);

  // 2. จัดแจงระบบวาดลายกระดานวาด (Paint logic)
  useEffect(() => {
    // กำหนดการเริ่มต้นกระดานวาดเมื่อสลับไปหน้า Paint หรือเริ่มต้นดวงดาว
    if (editorSubTab === 'paint' && paintCanvasRef.current) {
      const canvas = paintCanvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx && !isCanvasDirty) {
        // วาดฉากหลังโปร่งแสงเพื่อให้วาดทับเงาบนสกินดาวได้งดงาม
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  }, [editorSubTab]);

  // พาสพิกัดการลากแปรง
  const getCanvasCoordinates = (e: any) => {
    const canvas = paintCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    // รองรับสัมผัสสมาร์ตโฟน (Touch Screen) vs คลิกเมาส์
    if (e.touches && e.touches.length > 0) {
      return {
        x: ((e.touches[0].clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.touches[0].clientY - rect.top) / rect.height) * canvas.height,
      };
    }
    
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleStartDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = paintCanvasRef.current;
    if (!canvas) return;
    setIsDrawing(true);
    setIsCanvasDirty(true);
    
    const coords = getCanvasCoordinates(e);
    lastX.current = coords.x;
    lastY.current = coords.y;

    // วาดจุดแรกพิกัดเดี่ยว
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.arc(coords.x, coords.y, brushSize / 2, 0, Math.PI * 2);
      ctx.fillStyle = toolMode === 'erase' ? 'rgba(0,0,0,0)' : brushColor;
      
      if (toolMode === 'erase') {
        ctx.globalCompositeOperation = 'destination-out';
      } else {
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.fill();
    }
  };

  const handleDrawMove = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = paintCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coords = getCanvasCoordinates(e);

    ctx.beginPath();
    ctx.moveTo(lastX.current, lastY.current);
    ctx.lineTo(coords.x, coords.y);
    
    ctx.strokeStyle = toolMode === 'erase' ? 'rgba(0,0,0,0)' : brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (toolMode === 'erase') {
      ctx.globalCompositeOperation = 'destination-out';
    } else {
      ctx.globalCompositeOperation = 'source-over';
    }
    
    ctx.stroke();

    lastX.current = coords.x;
    lastY.current = coords.y;
  };

  const handleEndDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false);
      // ส่งรูปภาพที่ระบายทาสีเสร็จแล้ว (Transparent layer) ขึ้นไปโอเวอร์เลย์บน Three.js
      syncDrawingToParent();
    }
  };

  const syncDrawingToParent = () => {
    const canvas = paintCanvasRef.current;
    if (!canvas) return;
    // แปลงลายเส้นเป็น base64
    const dataUrl = canvas.toDataURL('image/png');
    onChangeDrawing(dataUrl);
  };

  const clearPaintBoard = () => {
    const canvas = paintCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    setIsCanvasDirty(false);
    onChangeDrawing(null);
  };

  // 3. ระบบลากวางไฟล์ภาพสกิน (File Upload Skin logic)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processUploadFile(files[0]);
    }
  };

  const processUploadFile = (file: File) => {
    setUploadError('');
    if (!file.type.startsWith('image/')) {
      setUploadError('กรุณาอัปโหลดไฟล์ชนิดรูปภาพเท่านั้น (PNG, JPG, WebP)');
      return;
    }
    
    if (file.size > 2.5 * 1024 * 1024) {
      setUploadError('ขนาดรูปภาพใหญ่เกิน 2.5 MB กรุณาเลือกรูปขนาดเล็กลงเพื่อประมวลผลด่วน');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target && typeof event.target.result === 'string') {
        const base64Image = event.target.result;
        onChangeUploadedImage(base64Image);
        setUploadedFileName(file.name);
      }
    };
    reader.onerror = () => {
      setUploadError('เกิดข้อผิดพลาดในการโหลดรูปภาพ');
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processUploadFile(files[0]);
    }
  };

  const triggerBrowse = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const removeUploadedImage = () => {
    onChangeUploadedImage(null);
    setUploadedFileName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // 4. ตั้งค่าระดับยอดนิยมในแบบแผนผิวสำเร็จรูป (Preset Themes Creator)
  const applyPresetTheme = (preset: 'magma' | 'cyber' | 'ocean' | 'glacier' | 'purpleStorm') => {
    // ยุติการอัปโหลดไฟล์ภาพอื่นเพื่อให้แสดงสกินคัดสรรได้แม่นยำ
    removeUploadedImage();
    clearPaintBoard();

    switch (preset) {
      case 'magma':
        setColor1('#e65100');
        setColor2('#3e2723');
        setSpotColor('#ffab00');
        setCustomStripes(['#3e2723', '#bf360c', '#dd2c00', '#212121']);
        setCloudOpacity(0);
        setRotationSpeed(0.007);
        break;
      case 'cyber':
        setColor1('#1a1a1a');
        setColor2('#0d2319');
        setSpotColor('#00e676');
        setCustomStripes(['#212121', '#0a0a0a', '#121212', '#004d40']);
        setCloudOpacity(0);
        setRotationSpeed(0.002);
        // วาดลายวงจรอัตโนมัติบนผืนวาดเพนท์
        setTimeout(() => {
          generateCyberGridOnCanvas();
        }, 100);
        break;
      case 'ocean':
        setColor1('#01579b');
        setColor2('#006064');
        setSpotColor('#81c784');
        setCustomStripes(['#0091ea', '#4caf50', '#03a9f4', '#81c784']);
        setCloudOpacity(0.65);
        setRotationSpeed(0.0035);
        break;
      case 'glacier':
        setColor1('#e0f7fa');
        setColor2('#006064');
        setSpotColor('#ffffff');
        setCustomStripes(['#80deea', '#e0f7fa', '#ffffff', '#0097a7']);
        setCloudOpacity(0.15);
        setRotationSpeed(0.001);
        break;
      case 'purpleStorm':
        setColor1('#4a148c');
        setColor2('#1a237e');
        setSpotColor('#ea80fc');
        setCustomStripes(['#7b1fa2', '#283593', '#311b92', '#8e24aa']);
        setCloudOpacity(0.45);
        setRotationSpeed(0.005);
        break;
    }
  };

  const generateCyberGridOnCanvas = () => {
    const canvas = paintCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#00e676';
    ctx.lineWidth = 1.5;
    
    // วาดกริด
    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath();
    for (let x = 0; x < canvas.width; x += 32) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
    }
    for (let y = 0; y < canvas.height; y += 32) {
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
    }
    ctx.stroke();

    // วาดจุดวงจรเท่ๆ
    ctx.fillStyle = '#00e676';
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      const px = Math.floor(Math.random() * 8) * 32;
      const py = Math.floor(Math.random() * 4) * 32;
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    
    setIsCanvasDirty(true);
    syncDrawingToParent();
  };

  // รีเซ็ตความเปลี่ยนแปลงทั้งหมดให้กลับคืนสู่สารบบข้อมูล NASA ดั้งเดิมของดวงดาว
  const handleResetToDefault = () => {
    setColor1(defaultColor1);
    setColor2(defaultColor2);
    setHasRings(defaultHasRings);
    setRingColor(defaultRingColor);
    setRingRadius(defaultRingRadius);
    setSpotColor(initialSpotColor);
    setCustomStripes(initialStripeColors);
    setRotationSpeed(0.0035);
    setAxialTilt(planetId === 'uranus' ? 98 : 23.5);
    setCloudOpacity(planetId === 'earth' ? 0.55 : 0);
    clearPaintBoard();
    removeUploadedImage();
  };

  return (
    <div className="w-full bg-slate-950/40 rounded-2xl border border-slate-800 p-4 space-y-5 animate-in fade-in duration-350">
      
      {/* 4.1: เมนูแถบย่อยสตูดิโอ (Studio Tabs Navigation) */}
      <div className="flex bg-slate-950/80 p-1 rounded-xl border border-slate-850 gap-1 overflow-x-auto select-none">
        <button
          onClick={() => setEditorSubTab('sliders')}
          className={`flex-1 py-2 text-center text-[10.5px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap px-3 ${
            editorSubTab === 'sliders'
              ? 'bg-cyan-500 text-slate-950 font-black shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sliders size={12} /> ย้อมสีดวงดาว
        </button>
        <button
          onClick={() => setEditorSubTab('paint')}
          className={`flex-1 py-2 text-center text-[10.5px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap px-3 ${
            editorSubTab === 'paint'
              ? 'bg-cyan-500 text-slate-950 font-black shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Paintbrush size={12} /> วาดลายสกิน (2D)
        </button>
        <button
          onClick={() => setEditorSubTab('upload')}
          className={`flex-1 py-2 text-center text-[10.5px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap px-3 ${
            editorSubTab === 'upload'
              ? 'bg-cyan-500 text-slate-950 font-black shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Upload size={12} /> อัปโหลดรูปร่าง
        </button>
        <button
          onClick={() => setEditorSubTab('presets')}
          className={`flex-1 py-2 text-center text-[10.5px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap px-3 ${
            editorSubTab === 'presets'
              ? 'bg-cyan-500 text-slate-950 font-black shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles size={12} /> ธีมจักรวาล
        </button>
      </div>

      {/* 4.2: เนื้อหาแถบ sliders (ย้อมสีพื้นสีเปลือก & กำนันคุณสมบัติ) */}
      {editorSubTab === 'sliders' && (
        <div className="space-y-4 text-xs animate-in fade-in duration-200">
          <div className="grid grid-cols-2 gap-4">
            {/* พาโนรามาสีหลัก 1 */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono tracking-wider text-slate-400 uppercase font-bold">สีแกนดาวหลัก 1 (Core Base 1):</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={color1}
                  onChange={(e) => setColor1(e.target.value)}
                  className="w-10 h-8 rounded-lg bg-transparent border border-slate-700 cursor-pointer p-0.5 outline-none"
                />
                <span className="font-mono text-[10px] uppercase">{color1}</span>
              </div>
            </div>

            {/* พาโนรามาสีหลัก 2 */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono tracking-wider text-slate-400 uppercase font-bold">สีแกนดาวหลัก 2 (Core Base 2):</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={color2}
                  onChange={(e) => setColor2(e.target.value)}
                  className="w-10 h-8 rounded-lg bg-transparent border border-slate-700 cursor-pointer p-0.5 outline-none"
                />
                <span className="font-mono text-[10px] uppercase">{color2}</span>
              </div>
            </div>
          </div>

          {/* ปรับโหมพายุแกสม้วนหมุน */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-mono tracking-wider text-slate-400 uppercase font-bold flex justify-between">
              <span>พายุหมุนอายุปรากฏ (Cyclone Spot Color):</span>
              {spotColor ? (
                <button onClick={() => setSpotColor('')} className="text-[9px] text-red-400 underline lowercase hover:text-red-300">ลบพายุจุดแดง</button>
              ) : (
                <span className="text-[9px] text-slate-500">ไม่มีจุดพายุตั้งต้น</span>
              )}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={spotColor || '#ff0000'}
                onChange={(e) => setSpotColor(e.target.value)}
                className="w-10 h-8 rounded-lg bg-transparent border border-slate-700 cursor-pointer p-0.5 outline-none"
              />
              <span className="font-mono text-[10px] uppercase">{spotColor || 'คลิกตั้งค่าสีจุดพายุ'}</span>
            </div>
          </div>

          {/* ดีไซเนอร์วงแหวนดาวคู่ใจ */}
          <div className="border-t border-slate-850 pt-4 space-y-3">
            <div className="flex justify-between items-center bg-slate-900/30 p-2.5 rounded-xl border border-slate-800">
              <span className="text-[11px] font-bold text-slate-200">ติดแผงวงแหวนรอบดวงดาว (Celestial Rings)</span>
              <button
                onClick={() => setHasRings(!hasRings)}
                className="text-slate-200 focus:outline-none cursor-pointer"
              >
                {hasRings ? (
                  <ToggleRight size={32} className="text-cyan-400" />
                ) : (
                  <ToggleLeft size={32} className="text-slate-600" />
                )}
              </button>
            </div>

            {hasRings && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-900/10 p-3 rounded-xl border border-slate-850 animate-in slide-in-from-top-2 duration-200">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono tracking-wider text-slate-400 uppercase">สีย้อมวงแหวน:</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={ringColor}
                      onChange={(e) => setRingColor(e.target.value)}
                      className="w-8 h-7 rounded bg-transparent border border-slate-700 cursor-pointer p-0.5"
                    />
                    <span className="font-mono text-[10px] uppercase text-slate-300">{ringColor}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono tracking-wider text-slate-400 uppercase">
                    <span>รัศมีขยายกว้าง (Radius):</span>
                    <span className="text-cyan-300 font-bold">{ringRadius.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="1.2"
                    max="2.5"
                    step="0.1"
                    value={ringRadius}
                    onChange={(e) => setRingRadius(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />
                </div>
              </div>
            )}
          </div>

          {/* ปรับสเกลแอนิเมชัน พลศาสตร์ความเร็ว */}
          <div className="border-t border-slate-850 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 pb-2">
            
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] font-mono text-slate-400 uppercase">
                <span>ความเร็วหมุนเดี่ยว (Spin Speed):</span>
                <span className="text-yellow-400 font-bold">{(rotationSpeed * 1000).toFixed(0)} rad</span>
              </div>
              <input
                type="range"
                min="0"
                max="0.015"
                step="0.0005"
                value={rotationSpeed}
                onChange={(e) => setRotationSpeed(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] font-mono text-slate-400 uppercase">
                <span>แกนเอียงแนวร่อง (Axial Tilt):</span>
                <span className="text-purple-300 font-bold">{axialTilt.toFixed(1)} องศา</span>
              </div>
              <input
                type="range"
                min="0"
                max="180"
                step="1"
                value={axialTilt}
                onChange={(e) => setAxialTilt(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>
            
            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex justify-between text-[10px] font-mono text-slate-400 uppercase">
                <span>ความทึบของก้อนชั้นเมฆ (Clouds Overlay):</span>
                <span className="text-white font-bold">{(cloudOpacity * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1.0"
                step="0.05"
                value={cloudOpacity}
                onChange={(e) => setCloudOpacity(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

          </div>

        </div>
      )}

      {/* 4.3: อุปกรณ์วาดภาพระบายแปรง (2D Equirectangular Paint canvas brush model) */}
      {editorSubTab === 'paint' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          
          <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-850 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setToolMode('paint')}
                className={`p-1.5 rounded-lg border transition-all ${
                  toolMode === 'paint'
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
                title="พู่กันวาดสีอวกาศ"
              >
                <Paintbrush size={13} />
              </button>
              <button
                onClick={() => setToolMode('erase')}
                className={`p-1.5 rounded-lg border transition-all ${
                  toolMode === 'erase'
                    ? 'bg-red-500 text-slate-950 border-red-400 font-bold'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
                title="ยางลบพิกเซลชั้นสกิน"
              >
                <Eraser size={13} />
              </button>
              
              <span className="text-[10px] text-slate-400 font-mono">
                {toolMode === 'paint' ? 'ระบายทับสี' : 'ลบร่องรอย'}
              </span>
            </div>

            {/* แบลตเลือกสียอดนิยม */}
            {toolMode === 'paint' && (
              <div className="flex items-center gap-1 bg-slate-950/20 p-1 border border-slate-800 rounded-lg overflow-x-auto">
                {['#FFFFFF', '#EF5350', '#FFCA28', '#26C6DA', '#66BB6A', '#AB47BC', '#FE00F2', '#FF6D00', '#00E676'].map((col) => (
                  <button
                    key={col}
                    onClick={() => setBrushColor(col)}
                    className="w-5 h-5 rounded-full border border-slate-950 scale-100 hover:scale-125 transition-transform cursor-pointer relative"
                    style={{ backgroundColor: col }}
                  >
                    {brushColor === col && (
                      <span className="absolute inset-0 flex items-center justify-center text-[8px] text-shadow font-bold text-slate-950">✓</span>
                    )}
                  </button>
                ))}
                
                {/* อินพุตสีละเอียด */}
                <input
                  type="color"
                  value={brushColor}
                  onChange={(e) => setBrushColor(e.target.value)}
                  className="w-5 h-5 rounded border-0 cursor-pointer bg-transparent p-0"
                  title="เลือกสีกำเนิดเอง"
                />
              </div>
            )}

            <button
              onClick={clearPaintBoard}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-red-950 hover:text-red-300 text-slate-400 rounded-lg border border-slate-700 text-[10px] transition-all cursor-pointer font-bold ml-auto"
            >
              <Trash2 size={11} /> ล้างลายเส้น
            </button>
          </div>

          {/* ปรับขนาดหัวระบาย */}
          <div className="flex items-center gap-4 text-[10px] font-mono text-slate-400">
            <span className="whitespace-nowrap uppercase">ขนาดแปรง (Brush Size): {brushSize}px</span>
            <input
              type="range"
              min="2"
              max="35"
              step="1"
              value={brushSize}
              onChange={(e) => setBrushSize(parseInt(e.target.value))}
              className="w-full h-1.5 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          {/* กระดานผื้นภาพจริงฉลึกวาด (Paint Box Frame) */}
          <div className="space-y-1">
            <div className="text-[9px] text-slate-500 font-mono uppercase flex justify-between pr-1">
              <span>* เขตผืนผ้าใบสยบโต้ตอบ (Equirectangular Map)</span>
              <span>ลายเส้นทับซ้อนจะไปหุ้มรอบลูกกลม 3D ทันที!</span>
            </div>
            
            <div className="relative border border-slate-700 bg-slate-950/80 rounded-xl overflow-hidden aspect-[2/1] max-w-lg mx-auto shadow-inner">
              {/* ตารางนูนเสมือนแนวตารางขั้วโลกคอยบดเบี้ยวเพื่อจัดแนวตา */}
              <div className="absolute inset-0 grid grid-cols-8 grid-rows-4 pointer-events-none opacity-[0.035]">
                {Array.from({ length: 32 }).map((_, idx) => (
                  <div key={idx} className="border border-slate-300" />
                ))}
              </div>

              <canvas
                ref={paintCanvasRef}
                width={512}
                height={256}
                onMouseDown={handleStartDrawing}
                onMouseMove={handleDrawMove}
                onMouseUp={handleEndDrawing}
                onMouseLeave={handleEndDrawing}
                onTouchStart={handleStartDrawing}
                onTouchMove={handleDrawMove}
                onTouchEnd={handleEndDrawing}
                className="w-full h-full relative cursor-crosshair z-10 block"
              />
            </div>
          </div>

        </div>
      )}

      {/* 4.4: แถบดึงรูปภาพของบุคคลเข้ามาหุ้มดวงดาว (File Drag Drop upload) */}
      {editorSubTab === 'upload' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-200">หุ้มดาวเคราะห์ด้วยภาพภายนอกร้อยล้านพิกเซล:</div>
            <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
              สกินดวงดาวสามารถแปลงเป็นภาพถ่ายครอบครัว ภาพถ่ายห้องทดลอง ตราโรงเรียน หรือไฟล์แผนที่พื้นผิวที่ดาวน์โหลดมาจาก NASA (ไฟล์ชนิด JPG/PNG จะห่อหุ้มลูกลื่น 3D ทรงกลมอย่างแนบเนียน!)
            </p>
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={triggerBrowse}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-2.5 ${
              isDragging
                ? 'border-cyan-400 bg-cyan-950/20 shadow-lg'
                : 'border-slate-800 hover:border-slate-700 bg-slate-950/40 hover:bg-slate-900/40'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
            
            <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-850 flex items-center justify-center text-cyan-400">
              <Upload size={22} className="animate-bounce" />
            </div>

            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-100">ลากและวางรูปภาพของคุณตรงนี้ หรือคลิกเพื่อค้นหา</div>
              <p className="text-[10px] text-slate-500">รองรับชนิดไฟล์ PNG, JPG, JPEG, WEBP ขนาดไม่เกิน 2.5 MB</p>
            </div>
          </div>

          {uploadError && (
            <div className="text-xs text-red-400 bg-red-950/25 border border-red-900/50 p-2.5 rounded-lg leading-relaxed">
              ⚠️ {uploadError}
            </div>
          )}

          {uploadedFileName && (
            <div className="flex items-center justify-between bg-emerald-950/25 border border-emerald-900/50 p-2.5 rounded-lg text-xs">
              <span className="text-emerald-300 font-mono truncate max-w-[280px]">
                ✓ ตรึงภาพสำเร็จ: {uploadedFileName}
              </span>
              <button
                onClick={removeUploadedImage}
                className="text-[10.5px] text-red-400 hover:underline hover:text-red-300 font-bold lowercase focus:outline-none"
              >
                ปลดภาพออก
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4.5: ธีมพาราไดซ์ลวดลายธรรมชาติของความมืดลึก (Preset cosmic templates) */}
      {editorSubTab === 'presets' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="space-y-1 bg-slate-900/30 p-2.5 rounded-xl border border-slate-850">
            <h5 className="text-[10.5px] font-bold text-cyan-400 flex items-center gap-1">
              <Sparkles size={11} /> อู่สกินสำเร็จรูปพรมแดนพลังจักรวาล:
            </h5>
            <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
              คลิกธีมด้านล่างเพื่อแปลงโฉมและลวดลายของพาร์ทเนอร์ดวงดาวเป็นสภาพแวดล้อมจำลองเชิงวิทยาศาสตร์ต่างขั้วในทันที!
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Presets Grid */}
            <button
              onClick={() => applyPresetTheme('magma')}
              className="p-3 bg-gradient-to-r from-red-950/60 to-orange-950/60 hover:from-red-900/60 hover:to-orange-900/60 border border-red-800/20 hover:border-red-500/30 rounded-xl text-left text-xs transition-all flex flex-col justify-between h-20 cursor-pointer"
            >
              <strong className="text-orange-400">🔥 ลาวาลุกคุกรุ่น (Magma Flow)</strong>
              <span className="text-[9.5px] text-orange-200/60 leading-normal">แร่ไฟเดือด, มีเส้นแนวพายุลาวาพุ่งซ่าน, หมุนเร็วเดือดจัด</span>
            </button>

            <button
              onClick={() => applyPresetTheme('cyber')}
              className="p-3 bg-gradient-to-r from-slate-950/80 to-emerald-950/40 hover:from-slate-900/80 hover:to-emerald-900/50 border border-emerald-900/20 hover:border-emerald-500/30 rounded-xl text-left text-xs transition-all flex flex-col justify-between h-20 cursor-pointer"
            >
              <strong className="text-emerald-400">🤖 ไดโอดไอออนิค (Cyber Grid)</strong>
              <span className="text-[9.5px] text-emerald-200/60 leading-normal">โครงข่ายคอมพิวเตอร์สเปซกรุ่นสีเขียว เปลือกสีนิกเกิลเข้ม</span>
            </button>

            <button
              onClick={() => applyPresetTheme('ocean')}
              className="p-3 bg-gradient-to-r from-blue-950/60 to-teal-950/60 hover:from-blue-900/60 hover:to-teal-900/60 border border-blue-800/20 hover:border-blue-500/30 rounded-xl text-left text-xs transition-all flex flex-col justify-between h-20 cursor-pointer"
            >
              <strong className="text-cyan-300">🌊 สมุทรดินแดนศักดิ์ (Deep Ocean)</strong>
              <span className="text-[9.5px] text-cyan-200/60 leading-normal">ทอนสีระนาบน้ำลึกเกาะแก่งเขียว มีไอชั้นเมฆขาวคลุมประปราย</span>
            </button>

            <button
              onClick={() => applyPresetTheme('glacier')}
              className="p-3 bg-gradient-to-r from-cyan-950/30 to-slate-900/60 hover:from-cyan-900/30 hover:to-slate-800/60 border border-cyan-900/20 hover:border-cyan-500/30 rounded-xl text-left text-xs transition-all flex flex-col justify-between h-20 cursor-pointer"
            >
              <strong className="text-blue-200">❄️ น้ำแข็งยะเยือกขวาง (Glacial Ice)</strong>
              <span className="text-[9.5px] text-blue-100/60 leading-normal">เย็นลึกขอบเนจูรอน สีหิมะสีขาววาวระยับ โคจรลอยนิ่งๆ</span>
            </button>

            <button
              onClick={() => applyPresetTheme('purpleStorm')}
              className="p-3 bg-gradient-to-r from-purple-950/60 to-indigo-950/60 hover:from-purple-900/60 hover:to-indigo-900/60 border border-purple-800/20 hover:border-purple-500/30 rounded-xl text-left text-xs transition-all flex flex-col justify-between h-20 sm:col-span-2 cursor-pointer"
            >
              <strong className="text-purple-300">🌀 แก๊สมหัศจรรย์อเมทิสต์ (Royal Gas Storm)</strong>
              <span className="text-[9.5px] text-purple-200/60 leading-normal">แถบพายุสีม่วงเข้มสลับกับสีรังสีออโรร่าสีเหลืองสว่าง พร้อมคลื่นลมปั่นป่วนวุ่นวาย</span>
            </button>
          </div>
        </div>
      )}

      {/* 4.6: การคืนข้อมูลแถบรองส่วนล่าง (Reset Control Line) */}
      <div className="flex items-center justify-between border-t border-slate-850 pt-4 text-[10px] text-slate-500">
        <span>* ข้อมูลต้นแบบวิจิตรสังเคราะห์ประยุกต์ร่วม</span>
        <button
          onClick={handleResetToDefault}
          className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-850 text-slate-400 hover:text-white rounded-lg border border-slate-800 transition-all cursor-pointer font-bold font-mono"
        >
          <RotateCcw size={10} /> คืนค่าเริ่มต้น (Reset NASA)
        </button>
      </div>

    </div>
  );
}
