import React, { useState, useEffect, useRef } from 'react';
import { Planet } from '../types';
import { PLANETS } from '../data/planets';
import { Play, Pause, RefreshCw, Zap, Info } from 'lucide-react';

interface Orbits2DProps {
  onSelectPlanet: (planet: Planet) => void;
}

export default function Orbits2D({ onSelectPlanet }: Orbits2DProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [showOrbitLines, setShowOrbitLines] = useState(true);
  const [speedMode, setSpeedMode] = useState<'visual' | 'physics'>('visual');
  const [hoveredPlanet, setHoveredPlanet] = useState<Planet | null>(null);
  const [hoverPos, setHoverPos] = useState({ x: 0, y: 0 });

  // จัดพิกัดองศาสำหรับการโคจรดวงดาวแต่ละดวง
  const [angles, setAngles] = useState<Record<string, number>>({
    mercury: Math.random() * 360,
    venus: Math.random() * 360,
    earth: Math.random() * 360,
    mars: Math.random() * 360,
    jupiter: Math.random() * 360,
    saturn: Math.random() * 360,
    uranus: Math.random() * 360,
    neptune: Math.random() * 360,
  });

  const requestRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  // สเปกตรัมความขนานและสวรรค์จำลอง (รัศมีโคจร และขนาดสัมพัทธ์ใน SVG)
  const orbitConfigs: Record<
    string,
    { radius: number; size: number; speed: number; label: string }
  > = {
    mercury: { radius: 55, size: 7, speed: 1.5, label: 'ดาวพุธ' },
    venus: { radius: 82, size: 10, speed: 1.1, label: 'ดาวศุกร์' },
    earth: { radius: 112, size: 11, speed: 0.9, label: 'โลก' },
    mars: { radius: 142, size: 9, speed: 0.75, label: 'ดาวอังคาร' },
    jupiter: { radius: 190, size: 21, speed: 0.4, label: 'ดาวพฤหัสบดี' },
    saturn: { radius: 240, size: 18, speed: 0.3, label: 'ดาวเสาร์' },
    uranus: { radius: 285, size: 14, speed: 0.2, label: 'ดาวยูเรนัส' },
    neptune: { radius: 325, size: 13, speed: 0.12, label: 'ดาวเนปจูน' },
  };

  // หมุนวงโคจร
  useEffect(() => {
    const updateAngles = (time: number) => {
      if (lastTimeRef.current !== 0 && isPlaying) {
        const delta = (time - lastTimeRef.current) * 0.05 * speedMultiplier;
        setAngles((prev) => {
          const nextAngles = { ...prev };
          Object.keys(nextAngles).forEach((key) => {
            const config = orbitConfigs[key] || { speed: 1 };
            
            // อัตราความเร็วเชิงฟิสิกส์สัมพันธ์จริง (Real Physics Relative Speed scale)
            let calculatedSpeed = config.speed;
            if (speedMode === 'physics') {
              if (key === 'mercury') calculatedSpeed = 3.73;
              else if (key === 'venus') calculatedSpeed = 1.46;
              else if (key === 'earth') calculatedSpeed = 0.9;
              else if (key === 'mars') calculatedSpeed = 0.48;
              else if (key === 'jupiter') calculatedSpeed = 0.076;
              else if (key === 'saturn') calculatedSpeed = 0.03;
              else if (key === 'uranus') calculatedSpeed = 0.011;
              else if (key === 'neptune') calculatedSpeed = 0.0055;
            }
            
            nextAngles[key] = (nextAngles[key] + calculatedSpeed * delta) % 360;
          });
          return nextAngles;
        });
      }
      lastTimeRef.current = time;
      requestRef.current = requestAnimationFrame(updateAngles);
    };

    requestRef.current = requestAnimationFrame(updateAngles);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isPlaying, speedMultiplier, speedMode]);

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoverPos({
      x: e.clientX - rect.left + 15,
      y: e.clientY - rect.top + 15,
    });
  };

  const handleResetOrbits = () => {
    setAngles({
      mercury: 0,
      venus: 45,
      earth: 90,
      mars: 135,
      jupiter: 180,
      saturn: 225,
      uranus: 270,
      neptune: 315,
    });
  };

  return (
    <div id="orbits-2d-section" className="relative w-full overflow-hidden bg-slate-900/40 backdrop-blur-md rounded-3xl border border-slate-700/50 p-6 md:p-8 flex flex-col items-center">
      
      {/* ส่วนควบคุมความเร็ว / หมุนเพลย์ */}
      <div className="w-full flex flex-wrap justify-between items-center gap-4 border-b border-slate-700/30 pb-4 mb-6 z-10">
        <div>
          <h3 className="font-sans font-semibold text-lg text-white flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            ระบบจำลองย่อส่วน 2D (Interactive 2D Sandbox)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            สัมผัสคลื่นระนาบจำลองการปฏิวัติวงโคจรรอบดวงอาทิตย์ | วางเมาส์เพื่อชี้ดาวเคราะห์ คลิกเพื่อเจาะลึก
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* สลับสเกลจำลองแบบดาราศาสตร์ฟิสิกส์ */}
          <div className="flex bg-slate-950/80 p-1 rounded-xl border border-slate-800/80">
            <button
              onClick={() => setSpeedMode('visual')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                speedMode === 'visual'
                  ? 'bg-cyan-500 text-slate-950 shadow-inner font-extrabold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="สเกลความเร็วที่ออกแบบเพื่อให้รับชมเห็นพฤติกรรมวงโคจรพร้อมกันง่ายขึ้น"
            >
              โหมดทัศนภาพ
            </button>
            <button
              onClick={() => setSpeedMode('physics')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                speedMode === 'physics'
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-900/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="ความเร็วโคจรเปรียบเทียบจากโลกตามกฎของเคปเลอร์แท้จริง"
            >
              ฟิสิกส์จริง 🌌
            </button>
          </div>

          <button
            id="btn-play-pause"
            onClick={() => setIsPlaying(!isPlaying)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
              isPlaying
                ? 'bg-slate-800 text-cyan-400 border-cyan-500/30 hover:bg-slate-700'
                : 'bg-cyan-500 text-slate-950 border-cyan-400 hover:bg-cyan-400 font-bold'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause size={14} /> หยุดเวลา
              </>
            ) : (
                <>
                  <Play size={14} /> เดินเวลา
                </>
              )}
          </button>

          <button
            id="btn-reset-orbits"
            onClick={handleResetOrbits}
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 rounded-xl text-xs font-semibold transition-all"
            title="รีเซ็ตตำแหน่งดาวให้เรียงแถว"
          >
            <RefreshCw size={14} /> รีเซ็ตมุม
          </button>

          <button
            id="btn-toggle-orbits"
            onClick={() => setShowOrbitLines(!showOrbitLines)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
              showOrbitLines
                ? 'bg-purple-950/40 text-purple-300 border-purple-500/30 hover:bg-purple-900/40'
                : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
            }`}
          >
            {showOrbitLines ? 'ซ่อนเส้นโคจร' : 'แสดงเส้นโคจร'}
          </button>

          {/* ปรับสเกลความไว */}
          <div className="flex items-center gap-2 bg-slate-950/50 px-3 py-1.5 rounded-xl border border-slate-850">
            <Zap size={12} className="text-amber-400" />
            <span className="text-[10px] text-slate-400 font-mono">ความเร็ว:</span>
            <input
              type="range"
              min="0.1"
              max="4.0"
              step="0.1"
              value={speedMultiplier}
              onChange={(e) => setSpeedMultiplier(parseFloat(e.target.value))}
              className="w-16 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
            <span className="text-[10px] font-mono font-bold text-cyan-400 w-8">{speedMultiplier.toFixed(1)}x</span>
          </div>
        </div>
      </div>

      {/* บอร์ดจำลอง SVG */}
      <div
        className="relative w-full aspect-square max-w-[620px] rounded-2xl bg-black/40 border border-slate-800/80 overflow-hidden flex items-center justify-center cursor-crosshair group"
        onMouseMove={handleMouseMove}
      >
        <svg
          viewBox="-350 -350 700 700"
          className="w-full h-full select-none"
        >
          <defs>
            {/* สีเรืองอาทิตย์ */}
            <radialGradient id="sun-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffde7" />
              <stop offset="20%" stopColor="#ffee58" />
              <stop offset="50%" stopColor="#f57f17" />
              <stop offset="100%" stopColor="#ff3d00" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="sun-core" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="60%" stopColor="#ffb300" />
              <stop offset="100%" stopColor="#e65100" />
            </radialGradient>
            
            {/* ฟิลเตอร์กระจายแสงเรืองกอสมิก (Glow Effects) */}
            <filter id="glow-filter" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="glow-soft" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* 1. วาดม่านรังสีดวงอาทิตย์ชั้นนอก */}
          <circle cx="0" cy="0" r="100" fill="url(#sun-glow)" className="animate-pulse" />
          
          {/* 2. เส้นศูนย์สูตรขอบนอกสุริยจักรวาลแกนนำสายตา */}
          <line x1="-350" y1="0" x2="350" y2="0" stroke="rgba(255,255,255,0.02)" strokeDasharray="5,5" />
          <line x1="0" y1="-350" x2="0" y2="350" stroke="rgba(255,255,255,0.02)" strokeDasharray="5,5" />

          {/* 3. วาดเส้นวงโคจรของดาวทั้งหมด */}
          {showOrbitLines &&
            Object.keys(orbitConfigs).map((key) => (
              <circle
                key={`orbit-${key}`}
                cx="0"
                cy="0"
                r={orbitConfigs[key].radius}
                fill="none"
                stroke="rgba(128, 222, 234, 0.08)"
                strokeWidth={hoveredPlanet?.id === key ? '1.5' : '0.8'}
                className="transition-all duration-300"
                strokeDasharray={hoveredPlanet?.id === key ? '2,2' : undefined}
              />
            ))}

          {/* 4. วาดดวงอาทิตย์เด่นตระการตาตรงใจกลาง */}
          <g className="cursor-pointer" onClick={() => {
            const sun = PLANETS.find(p => p.id === 'sun');
            if (sun) onSelectPlanet(sun);
          }} title="ดวงอาทิตย์">
            <circle cx="0" cy="0" r="28" fill="url(#sun-core)" filter="url(#glow-filter)" />
            <circle cx="0" cy="0" r="18" fill="#fff" opacity="0.3" filter="url(#glow-soft)" />
          </g>

          {/* 5. วาดดาวเคราะห์ทั้ง 8 ดวงที่โคจรรถถัง */}
          {PLANETS.map((planet) => {
            const config = orbitConfigs[planet.id];
            if (!config) return null;

            const angleRad = (angles[planet.id] * Math.PI) / 180;
            const planetX = config.radius * Math.cos(angleRad);
            const planetY = config.radius * Math.sin(angleRad);

            const isHovered = hoveredPlanet?.id === planet.id;

            return (
              <g
                key={`planet-g-${planet.id}`}
                className="cursor-pointer group/planet"
                onClick={() => onSelectPlanet(planet)}
                onMouseEnter={() => setHoveredPlanet(planet)}
                onMouseLeave={() => setHoveredPlanet(null)}
              >
                {/* 1. หางริ้วความเคลื่อนพัดเสมือนดิจิตอลเรขาคณิต (Cosmic Telemetry Trails) */}
                {[6, 12, 18, 24, 30].map((offsetAngle, dotIdx) => {
                  const trailAngleRad = ((angles[planet.id] - offsetAngle) * Math.PI) / 180;
                  const trailX = config.radius * Math.cos(trailAngleRad);
                  const trailY = config.radius * Math.sin(trailAngleRad);
                  const sizeMultiplier = (5 - dotIdx) / 5;
                  const opacityMultiplier = ((5 - dotIdx) / 5) * (isHovered ? 0.35 : 0.15);
                  
                  return (
                    <circle
                      key={`trail-${planet.id}-${dotIdx}`}
                      cx={trailX}
                      cy={trailY}
                      r={config.size * 0.7 * sizeMultiplier}
                      fill={planet.color}
                      opacity={opacityMultiplier}
                      className="pointer-events-none transition-all duration-350"
                    />
                  );
                })}

                {/* ออร่าเรืองแสงเวลาโฮเวอร์ */}
                <circle
                  cx={planetX}
                  cy={planetY}
                  r={config.size + (isHovered ? 8 : 4)}
                  fill={planet.color}
                  opacity={isHovered ? 0.35 : 0}
                  className="transition-all duration-300"
                  filter="url(#glow-soft)"
                />

                {/* ตัวดวงดาวหลัก */}
                <circle
                  cx={planetX}
                  cy={planetY}
                  r={config.size}
                  fill={planet.color}
                  stroke="#ffffff"
                  strokeWidth="0.5"
                  className="transition-all transform hover:scale-125"
                  filter={planet.id === 'venus' || planet.id === 'mercury' ? undefined : 'url(#glow-soft)'}
                />

                {/* เงาดำทึบบนดาวฝั่งขวา (สะท้อนทิศทางแสงอาทิตย์จากตรงกลาง) */}
                <path
                  d={`M ${planetX} ${planetY - config.size} 
                      A ${config.size} ${config.size} 0 0 1 ${planetX} ${planetY + config.size} 
                      A ${config.size / 2} ${config.size} 0 0 1 ${planetX} ${planetY - config.size}`}
                  fill="rgba(0,0,0,0.55)"
                  transform={`rotate(${angles[planet.id]}, ${planetX}, ${planetY})`}
                  className="pointer-events-none"
                />

                {/* วาดวงแหวานเสริม (ดาวเสาร์ ดาวยูเรนัส) */}
                {planet.id === 'saturn' && (
                  <ellipse
                    cx={planetX}
                    cy={planetY}
                    rx={config.size * 1.8}
                    ry={config.size * 0.45}
                    fill="none"
                    stroke={planet.color}
                    opacity="0.75"
                    strokeWidth="2.5"
                    transform={`rotate(20, ${planetX}, ${planetY})`}
                    className="pointer-events-none"
                  />
                )}
                {planet.id === 'uranus' && (
                  <ellipse
                    cx={planetX}
                    cy={planetY}
                    rx={config.size * 1.5}
                    ry={config.size * 0.25}
                    fill="none"
                    stroke="rgba(0, 172, 193, 0.4)"
                    strokeWidth="1"
                    transform={`rotate(78, ${planetX}, ${planetY})`}
                    className="pointer-events-none"
                  />
                )}

                {/* ชื่อป้ายฉลากย่อยแบบเรขาคณิต (แสดงตลอดเมื่อจอใหญ่ หรือโฮเวอร์) */}
                <text
                  x={planetX}
                  y={planetY - config.size - 6}
                  textAnchor="middle"
                  fill="#90a4ae"
                  fontSize="7.5"
                  fontWeight="bold"
                  className={`pointer-events-none transition-all font-mono tracking-wider ${
                    isHovered ? 'fill-cyan-300 scale-110 font-bold' : 'opacity-60 hidden md:block'
                  }`}
                >
                  {planet.nameTh}
                </text>
              </g>
            );
          })}
        </svg>

        {/* 6. กล่องข้อความแนะแนวเกยลอยลอย (Floating Glassmorphism Tooltip) */}
        {hoveredPlanet && (
          <div
            className="absolute z-30 pointer-events-none bg-slate-950/85 backdrop-blur-md rounded-xl p-3 border border-slate-700/80 shadow-2xl transition-all duration-100 flex flex-col gap-1 w-44"
            style={{ left: `${hoverPos.x}px`, top: `${hoverPos.y}px` }}
          >
            <div className="flex justify-between items-center bg-slate-900/50 px-1 py-0.5 rounded">
              <span className="font-sans font-bold text-slate-100 text-sm">{hoveredPlanet.nameTh}</span>
              <span className="font-mono text-[9px] text-cyan-400 font-bold">{hoveredPlanet.nameEn}</span>
            </div>
            
            <div className="text-[10px] space-y-0.5 mt-1 text-slate-300 font-sans">
              <div><span className="text-slate-400">ห่างสุริยะ: </span>{hoveredPlanet.distanceFromSun.split(' ')[0]} ล้าน กม.</div>
              <div>
                <span className="text-slate-400">ประเภท: </span>
                {hoveredPlanet.type === 'rocky'
                  ? 'ดาวเคราะห์หิน'
                  : hoveredPlanet.type === 'gas'
                  ? 'แก๊สยักษ์'
                  : 'น้ำแข็งยักษ์'}
              </div>
              <div className="text-amber-300 font-bold text-[9px] mt-1.5 flex items-center gap-1">
                <Info size={10} /> คลิกตรวจรายละเอียดเชิงลึก
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="w-full flex items-center justify-center gap-2 bg-slate-950/40 border border-slate-800 rounded-2xl py-3 px-4 max-w-[620px] mt-4">
        <p className="text-[11px] text-slate-400 text-center leading-relaxed">
          💡 <strong className="text-slate-200">เกร็ดน่ารู้:</strong> ดาวเคราะห์ชั้นใน (พุธ ศุกร์ โลก อังคาร) เป็นยอดดาวเคราะห์หินขนาดกะทัดรัด ขณะที่ชั้นนอก (พฤหัสฯ เสาร์ ยูเรนัส เนปจูน) คือดาวเคราะห์ลมยักษ์ที่มีบริวารหนาตาและวงแหวนงดงามตรึงใจ!
        </p>
      </div>
    </div>
  );
}
