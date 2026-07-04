import { useState } from 'react';
import { EXTRA_KNOWLEDGE } from '../data/extraKnowledge';
import { Sparkles, Sun, Search, Moon, Radio, Star, Info, Layers, Wind, ShieldAlert } from 'lucide-react';

export default function ExtraKnowledgeSection() {
  const [selectedKnowledge, setSelectedKnowledge] = useState(EXTRA_KNOWLEDGE[0]);
  const [eclipseProgress, setEclipseProgress] = useState(0.5); // สไลเดอร์สำหรับการจำลองคั้น สุริยุปราคาเชิงโต้ตอบ

  return (
    <div id="extra-knowledge-section" className="w-full bg-slate-900/40 backdrop-blur-md rounded-3xl border border-slate-700/50 p-6 md:p-8 flex flex-col">
      
      {/* ส่วนหัวบทความศึกษาคลังความรู้ */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-5 mb-6">
        <div>
          <h3 className="font-sans font-bold text-2xl text-white flex items-center gap-2">
            <Layers className="text-purple-400" />
            คลังความรู้และนิทรรศการอวกาศ (Universe Digital Exhibition)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            สำรวจกำเนิดดวงดาว ปรากฏการณ์อาถรรพ์สุริยุปราคา และไขความลึกลับของเทหวัตถุปลายขอบสุริยา
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* เมนูเลือกหัวข้อด้านซ้าย (4/12 คอลัมน์) */}
        <div className="lg:col-span-4 space-y-2.5">
          <div className="text-[10px] text-purple-300 font-mono font-bold uppercase tracking-wider px-1">
            หัวข้อนิทรรศการย่อย (Exhibitions List)
          </div>
          <div className="flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0 scrollbar-none">
            {EXTRA_KNOWLEDGE.map((item) => {
              const isSelected = item.id === selectedKnowledge.id;
              
              return (
                <button
                  key={item.id}
                  id={`btn-knowledge-${item.id}`}
                  onClick={() => setSelectedKnowledge(item)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all text-xs flex items-center gap-3 flex-shrink-0 min-w-[200px] lg:min-w-0 cursor-pointer ${
                    isSelected
                      ? 'bg-purple-950/40 border-purple-500/50 text-white font-bold shadow-lg shadow-purple-500/5'
                      : 'bg-slate-950/20 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-purple-500/20 text-purple-300' : 'bg-slate-800 text-slate-500'}`}>
                    {item.id === 'sun' ? <Sun size={14} /> : <Sparkles size={14} />}
                  </div>
                  <div className="flex-1">
                    <div className="font-sans truncate">{item.title}</div>
                    <span className="text-[9px] font-mono opacity-60 font-medium block mt-0.5">{item.category}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* กระดานสรุปรายละเอียดของหัวข้อที่เลือกด้านขวา (8/12 คอลัมน์) */}
        <div className="lg:col-span-8 bg-slate-950/50 border border-slate-800 p-6 rounded-2xl space-y-6 flex flex-col justify-between">
          
          <div className="space-y-4">
            {/* ป้ายแท็กหัวเรื่อง */}
            <div className="flex items-center justify-between border-b border-slate-850 pb-3 flex-wrap gap-2">
              <span className="text-[10px] font-mono tracking-widest uppercase text-purple-400 font-bold bg-purple-950/30 px-2.5 py-1 rounded border border-purple-900/40">
                {selectedKnowledge.category}
              </span>
              <span className="text-[10px] text-slate-400 font-sans flex items-center gap-1">
                👁️ นิทรรศการปฏิสัมพันธ์
              </span>
            </div>

            {/* หัวข้อเรื่องใหญ่ */}
            <h4 className="text-2xl font-bold font-sans text-slate-100 leading-tight">
              {selectedKnowledge.title}
            </h4>

            {/* ย่อหน้าภาพรวม */}
            <p className="text-xs font-medium text-purple-300/90 leading-relaxed italic bg-purple-950/10 p-3.5 border-l-2 border-purple-500 rounded-r-xl">
              "{selectedKnowledge.summary}"
            </p>

            {/* เนื้อหาหลักคำอธิบาย */}
            <p className="text-xs text-slate-300 leading-relaxed font-sans font-light">
              {selectedKnowledge.content}
            </p>

            {/* รายละเอียดแว่นแก้วจุดเด่นศึกษา */}
            <div className="space-y-2 bg-slate-900/30 p-4 rounded-xl border border-slate-800">
              <div className="text-[10.5px] uppercase font-bold text-slate-400 tracking-wider font-mono">
                ข้อมูลน่าวิเคราะห์และเจาะประเด็น:
              </div>
              <ul className="space-y-2 list-none">
                {selectedKnowledge.details.map((detail, idx) => (
                  <li key={idx} className="text-xs text-slate-300 flex items-start gap-2 leading-relaxed">
                    <span className="inline-block w-1.5 h-1.5 bg-purple-400 rounded-full mt-1.5 flex-shrink-0" />
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* --- อินเตอร์แอคทีฟวิชวลจำลองพิเศษ! (Interactive Mini-Simulations) --- */}
          <div>
            {/* 1. สุริยุปราคาจำลองเชิงโต้ตอบ (Interactive Solar Eclipse Simulator) */}
            {selectedKnowledge.illustrationType === 'eclipse' && (
              <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl space-y-3.5">
                <div className="flex justify-between items-center flex-wrap gap-2">
                  <span className="text-[11px] font-bold text-slate-200">🌓 ตัวจำลองสุริยุปราคาปฏิสัมพันธ์ (Slide to eclipse)</span>
                  <span className="text-[10px] text-indigo-400 font-mono">บดบังดวงอาทิตย์: {(eclipseProgress * 100).toFixed(0)}%</span>
                </div>

                <div className="relative w-full h-32 bg-slate-950 rounded-lg overflow-hidden flex items-center justify-center">
                  
                  {/* ดวงอาทิตย์คงตัวตรงกลาง */}
                  <div
                    className="absolute w-16 h-16 rounded-full bg-amber-400"
                    style={{
                      boxShadow: '0 0 35px #f57f17',
                      left: '50%',
                      top: '50%',
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                  {/* แสงโคโรนาปะทุเมื่อมีเงารอมาร่วม */}
                  {Math.abs(eclipseProgress - 0.5) < 0.08 && (
                    <div className="absolute w-[72px] h-[72px] rounded-full border-[3px] border-dashed border-white opacity-80 animate-spin" style={{ animationDuration: '8s' }} />
                  )}

                  {/* ดวงจันทร์มืด เคลื่อนไหวตามสไลเดอร์ */}
                  <div
                    className="absolute w-16 h-16 rounded-full bg-slate-950 border border-slate-800/80"
                    style={{
                      left: `${30 + eclipseProgress * 40}%`,
                      top: '50%',
                      transform: 'translate(-50%, -50%)',
                      boxShadow: Math.abs(eclipseProgress - 0.5) < 0.1 ? '0 0 20px rgba(0,229,255,0.45)' : undefined,
                    }}
                  />

                  {/* แหล่งกำเนิดแสงโคโรสยบเงา */}
                  <div className="absolute bottom-1 left-2 text-[9px] text-slate-400 font-mono">
                    {Math.abs(eclipseProgress - 0.5) < 0.05 ? '🌑 คราสเต็มดวง (Totality)' : 'ดวงจันทร์โคจรผ่านข้าง'}
                  </div>
                </div>

                {/* สไลเดอร์บังคับเคลื่อนดวงจันทร์ */}
                <div className="space-y-1">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={eclipseProgress}
                    onChange={(e) => setEclipseProgress(parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-400"
                  />
                  <div className="flex justify-between text-[9px] text-slate-500 font-sans">
                    <span>ตระเริ่มเข้ามา</span>
                    <span>เรียงตรงเรียงตรง (0.50)</span>
                    <span>โคจรออกหาง</span>
                  </div>
                </div>
              </div>
            )}

            {/* 2. ผังโครงสร้างแสงร้อนดวงอาทิตย์ (Internal Core Diagram) */}
            {selectedKnowledge.illustrationType === 'sun' && (
              <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 flex items-center gap-4 flex-col sm:flex-row">
                <div className="w-16 h-16 rounded-full bg-amber-500 border-4 border-amber-300 animate-pulse flex-shrink-0 flex items-center justify-center font-mono font-bold text-slate-950 text-xs shadow-lg shadow-orange-500/20">
                  CORE
                </div>
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-slate-200">แกนปฏิกิริยานิวเคลียร์ฟิวชัน:</div>
                  <p className="text-[11.5px] text-slate-400 leading-relaxed">
                    ลึกลงไป 150,000 กิโลเมตรจากศูนย์กลาง เกิดแรงกดสมมูลบดเบียดนิวเคลียสของแก๊สไฮโดรเจน ปิโตเกิดแฮมเปิลมวลแก๊สสะสะปะปลิวเป็นความร้อนรังสีสว่างเจิดจ้า
                  </p>
                </div>
              </div>
            )}

            {/* 3. ผังแถบดาวเคราะห์น้อยแบบหมุนจำลองสัญญาน (Dynamic Asteroid Wave) */}
            {selectedKnowledge.illustrationType === 'belt' && (
              <div className="bg-slate-900/45 p-4 rounded-xl border border-slate-800 flex items-center gap-3">
                <div className="relative w-12 h-12 flex-shrink-0 overflow-hidden rounded bg-black/50 border border-slate-800 flex items-center justify-center text-slate-400">
                  <span className="w-2 h-2 bg-slate-400 rounded-full animate-ping absolute" />
                  🌌
                </div>
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-slate-200">ความปั่นป่วนของแรงกระแทกจากดาวพฤหัสฯ (Gravitational Resonances):</div>
                  <p className="text-[11.5px] text-slate-400 leading-relaxed">
                    แรงพ่นผลักโน้มถ่วงจากดาวยักษ์พฤหัสขยายอิทธิพลชักจูงเศษหินดาวเคราะห์น้อยอย่างฉกาจฉกรรจ์ ทำให้วงรังถูกดึงสะโพกดันพังไม่ก่อโครงร่างเป็นดวงดาวสำเร็จ
                  </p>
                </div>
              </div>
            )}

            {/* 4. ตัวจำลองเศษหินสะเก็ดดาวหางพัดละลาย (Meteors & Comets Dynamic Info) */}
            {selectedKnowledge.illustrationType === 'comet' && (
              <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="text-[11px] font-bold text-slate-200">☄️ คุณลักษณะชั้นหัวและหาง (The Anatomy of a Comet)</div>
                <div className="grid grid-cols-2 gap-3 text-[10.5px] text-slate-300 font-sans">
                  <div className="p-2 border border-slate-800/80 bg-slate-950/20 rounded">
                    <strong className="text-cyan-300">หางแก๊สประจุ (Ion Tail):</strong> ซูมห่างเป็นลำแสงสีฟ้า ต้านแรงลมสุริโย ชี้หนีหน้าดวงอาทิตย์อย่างเที่ยงตรงด้วยกระแสพัดพาของอนุภาคไฟฟ้า
                  </div>
                  <div className="p-2 border border-slate-800/80 bg-slate-950/20 rounded">
                    <strong className="text-yellow-300">หางฝุ่นแก๊ส (Dust Tail):</strong> คอสมอสทลทอดยอดพาดกว้างเป็นเฉดสีทอง ประกอบด้วยเศษแข็งผลงานการสึกหรอระเหิดน้ำแข็งเป็นไอสกปรก
                  </div>
                </div>
              </div>
            )}

            {/* 5. ถิ่นประเภทดาวเคราะห์หินและแก๊สเปรียบเทียบ */}
            {selectedKnowledge.illustrationType === 'types' && (
              <div className="grid grid-cols-2 gap-3.5">
                <div className="border border-slate-800 p-3 bg-slate-950/40 rounded-xl leading-relaxed text-xs">
                  <h5 className="font-bold text-cyan-400 flex items-center gap-1">🌑 ดาวเคราะห์หินชั้นใน</h5>
                  <p className="text-[11px] text-slate-400 mt-1 font-sans">
                    พุธ ศุกร์ โลก อังคาร ขนาดเล็ก แน่นด้วยซิลิเกตและโลหะ หมุนตัวช้า และไม่มีวงแหวนรอบตัว
                  </p>
                </div>
                <div className="border border-slate-800 p-3 bg-slate-950/40 rounded-xl leading-relaxed text-xs">
                  <h5 className="font-bold text-purple-400 flex items-center gap-1">🪐 ดาวแก๊ส/น้ำแข็งชั้นนอก</h5>
                  <p className="text-[11px] text-slate-400 mt-1 font-sans">
                    พฤหัส เสาร์ ยูเรนัส เนปจูน ขนาดพิกัดยักษ์ หนาตาด้วยแก๊สไฮโดรเจน มีวงแหวน และดวงจันทร์เกาะกุมบริวารร้อยกว่า
                  </p>
                </div>
              </div>
            )}

            {/* 6. ถิ่นจำเนียรกำเนิดระบบสุริยะ */}
            {selectedKnowledge.illustrationType === 'system' && (
              <div className="bg-slate-900/30 p-4 rounded-xl border border-slate-800/80 text-[11px] text-slate-400 text-center italic font-sans leading-relaxed">
                "ในความมืดที่ไร้พรมแดน แรงดึงดูดของเศษซากดวงดาวดวงก่อนหน้า ได้รวมใจจนกลายเป็นครอบครัวสุริยะที่มั่นคงมานานถึงสี่พันห้าร้อยล้านปี"
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
