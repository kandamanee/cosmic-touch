import { useState } from 'react';
import GalaxyBackground from './components/GalaxyBackground';
import Orbits2D from './components/Orbits2D';
import Orbits3D from './components/Orbits3D';
import Planet3DModal from './components/Planet3DModal';
import ComparisonTable from './components/ComparisonTable';
import ExtraKnowledgeSection from './components/ExtraKnowledgeSection';
import SpaceMissions from './components/SpaceMissions';
import GamesSection from './components/GamesSection';
import { PLANETS } from './data/planets';
import { Planet } from './types';
import {
  Orbit,
  TableProperties,
  BookOpen,
  History,
  Gamepad,
  Sun,
  Search,
  ChevronRight,
  Sparkles,
  Heart,
  Mail,
  Home,
  MessageCircleOff,
} from 'lucide-react';

export default function App() {
  // เมนูเลือกแท็บระดับหลัก (Main Tabs)
  const [activeTab, setActiveTab] = useState<'orbits' | 'comparison' | 'knowledge' | 'missions' | 'games'>('orbits');
  
  // สวิตช์เลือกระหว่างระบบโคจร 3D หรือ 2D
  const [orbitDimension, setOrbitDimension] = useState<'2d' | '3d'>('3d');
  
  // ดาวเคราะห์ที่กำลังถูกสำรวจอยู่ในโมเดล 3D และข้อมูลเจาะลึก
  const [selectedPlanet, setSelectedPlanet] = useState<Planet | null>(null);
  
  // ค้นหาด่วนในเซกชั่นฮีโร่
  const [heroSearch, setHeroSearch] = useState('');

  // คัดกรองดาวเคราะห์ด่วนในส่วนฮีโร่
  const filteredHeroPlanets = PLANETS.filter(
    p =>
      p.nameTh.toLowerCase().includes(heroSearch.toLowerCase()) ||
      p.nameEn.toLowerCase().includes(heroSearch.toLowerCase())
  );

  return (
    <div className="relative min-h-screen text-slate-100 flex flex-col justify-between overflow-x-hidden font-sans select-none antialiased selection:bg-cyan-500 selection:text-slate-950">
      
      {/* 1. ม่านพื้นหลังดาวระยิบระยับเนบิวลาและดาวตกอัจฉริยะ */}
      <GalaxyBackground />

      {/* 2. หัวกระดาษเว็บบริการลอยแก้ว (Futuristic Glassmorphic Navigation Header) */}
      <header className="sticky top-0 z-40 bg-slate-950/70 border-b border-slate-800/80 backdrop-blur-xl transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          
          {/* ตราผู้จัดทำ & โลโก้แบรนด์ตระการตา */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('orbits')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-cyan-500/10 animate-pulse">
              <Sun size={20} className="text-white" />
            </div>
            <div>
              <h1 className="font-sans font-black text-sm sm:text-base tracking-wide text-white flex items-end gap-1 leading-none">
                ระบบสุริยะจักรวาล
                <span className="text-[10px] font-mono text-cyan-400 font-bold hidden sm:inline">SOLAR SYSTEM</span>
              </h1>
              <p className="text-[9.5px] text-slate-400 font-sans tracking-wide mt-1">
                พิพิธภัณฑ์อวกาศดิจิทัล (Digital Interactive Space Exhibition)
              </p>
            </div>
          </div>

          {/* รายการเมนูด่วนนำทางเชิงเทคนิค (HUD Navbar) */}
          <nav className="hidden lg:flex items-center bg-slate-900/60 border border-slate-800 rounded-2xl p-1">
            <button
              id="nav-orbits"
              onClick={() => setActiveTab('orbits')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'orbits'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/10 font-black'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Orbit size={14} /> จำลองวงโคจร 3D / 2D
            </button>
            <button
              id="nav-comparison"
              onClick={() => setActiveTab('comparison')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'comparison'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/10 font-black'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <TableProperties size={14} /> แดชบอร์ดเปรียบเทียบ
            </button>
            <button
              id="nav-knowledge"
              onClick={() => setActiveTab('knowledge')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'knowledge'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/10 font-black'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen size={14} /> คลังนิทรรศการแก๊ส-หิน
            </button>
            <button
              id="nav-missions"
              onClick={() => setActiveTab('missions')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'missions'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/10 font-black'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <History size={14} /> เทคโนโลยี & ไทม์ไลน์
            </button>
            <button
              id="nav-games"
              onClick={() => setActiveTab('games')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'games'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/10 font-black'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Gamepad size={14} /> กิจกรรม ควิซ & เกม
            </button>
          </nav>

          {/* ป้ายบอกเวลาระหว่างการศึกษา */}
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] text-slate-400 font-mono tracking-wider hidden sm:block">
              EXHIBIT_ONLINE: UTC_2026
            </span>
          </div>

        </div>

        {/* แถบการเดินทางบนอุปกรณ์มือถือและแท็บเล็ต (Mobile Responsive Sub-Navigation) */}
        <div className="lg:hidden flex bg-slate-950 border-t border-slate-900 overflow-x-auto whitespace-nowrap p-1.5 scrollbar-none gap-1">
          <button
            onClick={() => setActiveTab('orbits')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10.5px] font-bold transition-all ${
              activeTab === 'orbits' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            <Orbit size={11} /> จำลอง 3D / 2D
          </button>
          <button
            onClick={() => setActiveTab('comparison')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10.5px] font-bold transition-all ${
              activeTab === 'comparison' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            <TableProperties size={11} /> เปรียบเทียบ
          </button>
          <button
            onClick={() => setActiveTab('knowledge')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10.5px] font-bold transition-all ${
              activeTab === 'knowledge' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            <BookOpen size={11} /> คลังนิทรรศการ
          </button>
          <button
            onClick={() => setActiveTab('missions')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10.5px] font-bold transition-all ${
              activeTab === 'missions' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            <History size={11} /> ไทม์ไลน์
          </button>
          <button
            onClick={() => setActiveTab('games')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10.5px] font-bold transition-all ${
              activeTab === 'games' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            <Gamepad size={11} /> ควิซ & เกม
          </button>
        </div>
      </header>

      {/* 3. ส่วนหลักเนื้อหา (Main Contents Wrapper) */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        
        {/* ส่วนที่ 3.1: ฮีโร่แบนเนอร์ (Hero Section - ค้นหาและเปรียบเทียบด่วน) */}
        {activeTab === 'orbits' && (
          <section className="relative rounded-3xl bg-slate-900/35 border border-slate-800 p-6 md:p-8 flex flex-col md:flex-row justify-between items-center gap-8 overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-80 h-80 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />
            
            <div className="space-y-4 max-w-xl text-center md:text-left z-10">
              <span className="text-[10px] font-mono tracking-widest uppercase text-cyan-400 font-bold bg-cyan-950/40 px-3 py-1 border border-cyan-800/40 rounded-full inline-block">
                🛸 ร่วมสำรวจพรมแดนสุริยจักรวาล (Interact of planets)
              </span>
              
              <h2 className="text-3xl md:text-5xl font-sans font-black tracking-tight text-white leading-tight">
                ห้องเรียนดาราศาสตร์สากล <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400">
                  แบบอินเตอร์แอคทีฟ
                </span>
              </h2>

              <p className="text-xs md:text-sm text-slate-300 leading-relaxed font-sans">
                สัมผัสความรู้ของโลกจำลอง โคจรรอบดวงอาทิตย์เปรียบเทียบความแตกต่าง หมุนเจาะลึกดาวเคราะห์ 3D ด้วย Three.js แฟลชความงดงาม และทดสอบประลองปัญญากับแบบทดสอบ 10 ข้อ!
              </p>

              {/* ค้นหาดวงดาวแถบด่วน (Hero Quick Search widget) */}
              <div className="pt-2">
                <div className="relative max-w-md mx-auto md:mx-0">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Search size={14} />
                  </div>
                  <input
                    id="hero-quick-search-input"
                    type="text"
                    placeholder="ค้นหาชื่อดวงดาวด้วยคีย์เวิร์ดด่วน (เช่น โลก, ดาวเสาร์)..."
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-950/80 border border-slate-800 focus:border-cyan-400/50 text-slate-200 placeholder-slate-500 rounded-xl text-xs transition-all outline-none"
                  />
                </div>

                {/* แถบดลของผลค้นหาด่วน */}
                {heroSearch.trim() !== '' && (
                  <div className="absolute z-20 mt-2 bg-slate-950/95 border border-slate-850 rounded-2xl p-2 max-w-md w-full shadow-2xl space-y-1 max-h-48 overflow-y-auto">
                    {filteredHeroPlanets.length > 0 ? (
                      filteredHeroPlanets.map(planet => (
                        <button
                          key={planet.id}
                          id={`hero-search-res-${planet.id}`}
                          onClick={() => {
                            setSelectedPlanet(planet);
                            setHeroSearch('');
                          }}
                          className="flex items-center justify-between w-full p-2 hover:bg-slate-900 rounded-xl text-xs font-sans text-slate-300 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: planet.color }} />
                            <strong className="text-white">{planet.nameTh}</strong>
                            <span className="text-xs text-slate-500 font-mono">({planet.nameEn})</span>
                          </div>
                          <span className="text-[10px] text-cyan-400 font-bold flex items-center">
                            หมุน 3D <ChevronRight size={12} />
                          </span>
                        </button>
                      ))
                    ) : (
                        <div className="text-[11px] text-slate-500 text-center py-3">
                          ไม่พบประตูดาวดวงที่คุณต้องการ
                        </div>
                      )}
                  </div>
                )}
              </div>

              {/* ปุ่มด่วนนำทัศน์ไปลานกิจกรรม */}
              <div className="flex flex-wrap gap-3 pt-2 justify-center md:justify-start">
                <button
                  id="btn-hero-learn-more"
                  onClick={() => handleScrollToExhibit()}
                  className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold font-sans rounded-xl tracking-wider transition-all flex items-center gap-1.5 shadow-md shadow-cyan-500/10 active:scale-95 cursor-pointer"
                >
                  <Sparkles size={13} /> แวะชมลานกิจกรรม &rarr;
                </button>
                <div className="flex -space-x-1.5 items-center bg-slate-950/40 px-3 py-2 rounded-xl border border-slate-800">
                  {PLANETS.slice(0, 4).map(p => (
                    <span
                      key={p.id}
                      className="w-4 h-4 rounded-full border border-slate-950 hover:scale-125 transition-transform"
                      style={{ backgroundColor: p.color }}
                      title={p.nameTh}
                      onClick={() => setSelectedPlanet(p)}
                    />
                  ))}
                  <span className="text-[10px] text-slate-400 pl-2 font-mono font-bold">+8 ดาราสุริยา</span>
                </div>
              </div>
            </div>

            {/* ส่วนด้านขวา: ลิงก์ลัดดาวเคราะห์ทั้ง 8 เปิดเป็นแผงควบคุมสเปซเรือกลไฟ */}
            <div className="w-full md:w-auto grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-3 z-10">
              {PLANETS.map((planet) => {
                return (
                  <button
                    key={planet.id}
                    id={`hero-card-planet-${planet.id}`}
                    onClick={() => setSelectedPlanet(planet)}
                    className="text-left bg-slate-950/70 hover:bg-slate-900 border border-slate-850 hover:border-slate-700 p-3.5 rounded-2xl transition-all flex flex-col justify-between h-24 w-full md:w-40 cursor-pointer shadow-lg hover:shadow-slate-900/50"
                  >
                    <div className="flex items-center justify-between">
                      <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: planet.color, boxShadow: `0 0 10px ${planet.color}` }} />
                      <span className="text-[9px] text-slate-500 font-mono font-bold uppercase">{planet.type}</span>
                    </div>
                    <div className="space-y-0.5 mt-2">
                      <div className="text-xs font-black text-slate-100">{planet.nameTh}</div>
                      <div className="text-[9.5px] text-slate-400 font-mono">({planet.nameEn})</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ส่วนที่ 3.2: สวิตช์เนื้อหาตามแถบนำทางหลัก (Main Tabs Container) */}
        <div className="space-y-12">
          {activeTab === 'orbits' && (
            <div className="space-y-6">
              {/* แถบสวิตช์มิติสำหรับเลือก 2D / 3D */}
              <div className="flex justify-center bg-slate-900/60 p-1 rounded-2xl border border-slate-800/80 max-w-sm mx-auto shadow-inner">
                <button
                  onClick={() => setOrbitDimension('3d')}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    orbitDimension === '3d'
                      ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-lg shadow-cyan-900/40 font-extrabold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="สลับไปยังโลกจำลองเสมือนจริง 3 มิติ โคจรอบทิศทาง 360"
                >
                  🚀 แบบจำลอง 3D สมจริง
                </button>
                <button
                  onClick={() => setOrbitDimension('2d')}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    orbitDimension === '2d'
                      ? 'bg-cyan-500 text-slate-950 shadow-md font-extrabold shadow-cyan-600/10'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="สลับไปยังเครื่องจำลองวงโคจร 2 มิติทางราบมองเห็นคลื่นดาวได้สบายตา"
                >
                  📊 แบบจำลอง 2D ทางราบ
                </button>
              </div>

              {orbitDimension === '3d' ? (
                <Orbits3D onSelectPlanet={setSelectedPlanet} />
              ) : (
                <Orbits2D onSelectPlanet={setSelectedPlanet} />
              )}
            </div>
          )}
          {activeTab === 'comparison' && <ComparisonTable onSelectPlanet={setSelectedPlanet} />}
          {activeTab === 'knowledge' && <ExtraKnowledgeSection />}
          {activeTab === 'missions' && <SpaceMissions />}
          {activeTab === 'games' && <GamesSection />}
        </div>
        
      </main>

      {/* 4. ส่วนปิดโมเดิล 3D (Planet 3D Popup Drawer Container) */}
      {selectedPlanet && (
        <Planet3DModal
          planet={selectedPlanet}
          onClose={() => setSelectedPlanet(null)}
        />
      )}

      {/* 5. ส่วนท้ายเว็บไซต์กิตติคุณ (Standard Educational Footer) */}
      <footer className="bg-slate-950 border-t border-slate-900/80 mt-16 py-12 select-text text-xs text-slate-400 leading-relaxed font-sans z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* กล่องที่ 5.1: ข้อมูลวัตถุประสงค์สถาบันดาราศาสตร์ */}
            <div className="space-y-3.5">
              <h4 className="text-sm font-sans font-bold text-white uppercase tracking-wider">
                วัตถุประสงค์และการอ้างอิงศึกษา (Data References)
              </h4>
              <p className="font-light pr-2">
                เว็บไซต์นี้เป็นสื่อวิทยาศาสตร์เชิงศึกษาจำลองเสมือนจริงแบบดิจิทัลเพื่อใช้ศึกษาดาราศาสตร์และวิเคราะห์เปรียบเทียบขนาด คุณลักษณะ ตลาดแร่รวม คลื่นบรรยากาศ และประวัติเทคโนโลยียานในอวกาศ
              </p>
              <div className="flex flex-col gap-1.5 text-xs text-cyan-400 font-semibold font-mono">
                <a href="https://www.nasa.gov" target="_blank" rel="noopener noreferrer" className="hover:underline flex items-center gap-1">🌐 NASA Official Portal</a>
                <a href="http://www.esa.int" target="_blank" rel="noopener noreferrer" className="hover:underline flex items-center gap-1">🌐 ESA European Space Agency</a>
              </div>
            </div>

            {/* กล่องที่ 5.2: แสรล่งลิ้งค์ระบบอเมริกาและยุโรป */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-white uppercase tracking-wider">
                เมนูด่วนการสำรวจ (Quick Sitemaps)
              </h4>
              <div className="grid grid-cols-2 gap-2 text-slate-400">
                <button onClick={() => setActiveTab('orbits')} className="text-left hover:text-cyan-300 transition-colors cursor-pointer">🪐 วงจำลองโคจร</button>
                <button onClick={() => setActiveTab('comparison')} className="text-left hover:text-cyan-300 transition-colors cursor-pointer">📊 แดชบอร์ดเปรียบเทียบ</button>
                <button onClick={() => setActiveTab('knowledge')} className="text-left hover:text-cyan-300 transition-colors cursor-pointer">📚 คลังนิทรรศการ</button>
                <button onClick={() => setActiveTab('missions')} className="text-left hover:text-cyan-300 transition-colors cursor-pointer">🚀 ยานอวกาศ & Timeline</button>
                <button onClick={() => setActiveTab('games')} className="text-left hover:text-cyan-300 transition-colors cursor-pointer">🎮 กิจกรรม & ควิซ</button>
              </div>
            </div>

            {/* กล่องที่ 5.3: เครดิตผู้จัดทำร่วมทางวิศวกรรม */}
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-white uppercase tracking-wider">
                พัฒนาโดยผู้จัดทำ (Developer Credit Portfolio)
              </h4>
              <div className="space-y-2 bg-slate-900/40 p-4 rounded-xl border border-slate-800">
                <div className="font-bold text-slate-100 flex items-center gap-1.5">
                  <Heart className="text-rose-400 animate-pulse fill-rose-500" size={13} />
                  คณะผู้จัดทำยุวชนดาราพินิจสากล
                </div>
                <p className="text-[11px] text-slate-400 leading-normal font-sans">
                  นักเรียนและบุคคลทั่วไปผู้หลงใหลความลับดวงดาวและการเขียนโปรแกรมเว็บบอร์ดล้ำสมัย
                </p>
                <div className="text-[10.5px] text-indigo-400 font-mono font-bold flex items-center gap-1.5 mt-1">
                  <Mail size={12} className="text-slate-400" />
                  34817@sappha.ac.th
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-900 pt-6 flex flex-col sm:flex-row justify-between items-center text-[10.5px] text-slate-500 font-mono gap-4">
            <div>
              &copy; 2026 Solar System Digital Interactive Sandbox. All Rights Reserved.
            </div>
            <div>
              Crafted with Excellence using React & Three.js
            </div>
          </div>

        </div>
      </footer>
    </div>
  );

  // ไปที่กิจกรรมเกม
  function handleScrollToExhibit() {
    setActiveTab('games');
    setTimeout(() => {
      const el = document.getElementById('games-and-quizzes-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }
}
