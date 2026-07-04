import { useState } from 'react';
import { SPACE_MISSIONS } from '../data/missions';
import { TIMELINE_EVENTS } from '../data/timeline';
import { Rocket, Milestone, Target, Cpu, Compass, CheckCircle2, Star, Calendar } from 'lucide-react';

export default function SpaceMissions() {
  const [selectedMission, setSelectedMission] = useState(SPACE_MISSIONS[0]);
  const [timelineFilter, setTimelineFilter] = useState<'all' | 'discovery' | 'mission' | 'milestone'>('all');

  // ตัวกรองเหตุการณ์ไทม์ไลน์
  const filteredTimeline = TIMELINE_EVENTS.filter(
    event => timelineFilter === 'all' || event.type === timelineFilter
  );

  return (
    <div id="space-missions-timeline-section" className="w-full bg-slate-900/40 backdrop-blur-md rounded-3xl border border-slate-700/50 p-6 md:p-8 flex flex-col">
      
      {/* ส่วนหัวหน้าของ เทคโนโลยีและพิกัดประวัติศาสตร์ */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-5 mb-8">
        <div>
          <h3 className="font-sans font-bold text-2xl text-white flex items-center gap-2">
            <Rocket className="text-red-400" />
            พรมแดนเทคโนโลยีอวกาศและประวัติศาสตร์สำรวจ (Space Missions & Timeline)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            ย้อนอดีตกาลเวลาดาราศาสตร์ผ่านไทม์ไลน์ประวัติศาสตร์โลก และติดตามยานสำรวจดาวเคราะห์ยอดเยี่ยมระดับตำนาน
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* ฝั่งซ้าย (5/12 คอลัมน์): ไทม์ไลน์ประวัติศาสตร์ดาราศาสตร์พาดภาพยาว */}
        <div className="lg:col-span-5 space-y-6">
          <div className="flex justify-between items-center bg-slate-950/40 p-3 rounded-2xl border border-slate-800">
            <h4 className="text-xs font-mono font-bold text-slate-300 flex items-center gap-2">
              <Calendar size={14} className="text-indigo-400" />
              เหตุการณ์สำคัญทางประวัติศาสตร์ดาราศาสตร์
            </h4>
            
            {/* ดักกรองไทม์ไลน์ */}
            <select
              id="select-timeline-filter"
              value={timelineFilter}
              onChange={(e) => setTimelineFilter(e.target.value as any)}
              className="bg-slate-900 border border-slate-800 rounded-lg text-[10px] px-2 py-1 text-slate-300 outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">ทั้งหมด</option>
              <option value="discovery">การค้นพบดาว</option>
              <option value="mission">ภารกิจระดับโลก</option>
              <option value="milestone">ก้าวประวัติศาสตร์</option>
            </select>
          </div>

          {/* ตารางเลื่อนยาวเส้นไทม์ไลน์ */}
          <div className="relative pl-6 space-y-6 max-h-[500px] overflow-y-auto pr-2 scrollbar-thin select-text">
            {/* เส้นเรืองแกนกลางตั้งของไทม์ไลน์ */}
            <div className="absolute left-2.5 top-2.5 bottom-2 w-0.5 bg-indigo-500/20" />

            {filteredTimeline.map((evt, idx) => {
              const ringColorClass =
                evt.type === 'discovery'
                  ? 'border-cyan-400 bg-cyan-950/20'
                  : evt.type === 'mission'
                  ? 'border-rose-400 bg-rose-950/20'
                  : 'border-yellow-400 bg-yellow-950/20';

              return (
                <div key={idx} className="relative group/time animate-in fade-in duration-300">
                  {/* จุดแกนข้อเหวี่ยง */}
                  <div className={`absolute -left-6 transform -translate-x-[5.5px] w-3 h-3 rounded-full border-2 ${ringColorClass} z-10 transition-transform duration-200 group-hover/time:scale-125`} />
                  
                  <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl group-hover/time:border-indigo-500/30 transition-all">
                    <span className="text-[10px] font-mono font-black text-indigo-400 bg-indigo-950/30 px-2 py-0.5 rounded border border-indigo-900/40">{evt.year}</span>
                    <h5 className="text-xs font-bold font-sans text-slate-100 mt-2">{evt.title}</h5>
                    <p className="text-[11px] text-slate-400 leading-relaxed mt-1 font-sans">{evt.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ฝั่งขวา (7/12 คอลัมน์): บอร์ดยานสำรวจระดับเทพ (Spacecraft Grid & Detailed Viewer) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="text-xs font-mono font-bold text-slate-300 uppercase tracking-widest pl-1">
            🚀 7 ภารกิจอวกาศผู้เขย่าปรีชาญาณ (Key Space Missions)
          </div>

          {/* รายการชื่อยานสำรวจหลัก */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {SPACE_MISSIONS.map((mission) => {
              const isSelected = mission.id === selectedMission.id;
              
              return (
                <button
                  key={mission.id}
                  id={`btn-mission-${mission.id}`}
                  onClick={() => setSelectedMission(mission)}
                  className={`p-3 text-center rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-red-950/45 border-red-500/50 text-white font-bold scale-[1.02] shadow-lg shadow-red-500/5'
                      : 'bg-slate-950/30 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <div className="font-sans">{mission.name}</div>
                  <span className="text-[9px] font-mono font-medium opacity-60 block mt-1">ปี {mission.year}</span>
                </button>
              );
            })}
          </div>

          {/* บานกระจกสรุปรายสะเอียดยานที่เลือก (Interactive Mission Panel) */}
          <div className="bg-slate-950/60 border border-slate-800 p-6 rounded-2xl space-y-5 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              
              {/* แถบหัวประเด็น */}
              <div className="flex justify-between items-center border-b border-slate-850 pb-3 flex-wrap gap-2">
                <div className="flex items-center gap-1.5 text-[10.5px] font-mono text-slate-300">
                  <Target size={12} className="text-red-400" />
                  เป้าหมาย: <strong className="text-white font-sans">{selectedMission.target}</strong>
                </div>
                
                <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-950/35 text-emerald-300 border border-emerald-900/40">
                  สถานะ: Active ในอวกาศ
                </span>
              </div>

              {/* รายการพิกัดหน่วยงาน */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-slate-900/30 p-3 rounded-xl border border-slate-800">
                <div>
                  <div className="text-[9px] text-slate-400 font-sans">หน่วยงานวิจัย</div>
                  <div className="text-xs font-bold text-slate-200 font-sans">{selectedMission.agency}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400 font-sans">ปีเดินทางฟาดฟ้า</div>
                  <div className="text-xs font-mono font-bold text-slate-200">{selectedMission.year}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400 font-sans">ประเภทกลวิถี</div>
                  <div className="text-xs font-bold text-rose-300 font-sans">ดักจับศึกษาอวกาศ</div>
                </div>
              </div>

              {/* ข้อความอธิบายอย่างเป็นทางการ */}
              <div className="space-y-1.5">
                <h5 className="text-[11px] uppercase font-bold text-slate-400 tracking-wider font-mono">โครงร่างภารกิจโดยย่อ:</h5>
                <p className="text-xs text-slate-300 leading-relaxed font-sans font-light select-text">
                  {selectedMission.description}
                </p>
              </div>

              {/* จุดปะทุเด่นลือเลื่อง (Scientific Highlights) */}
              <div className="space-y-2 pt-1 border-t border-slate-850">
                <h5 className="text-[11px] font-bold text-red-300 flex items-center gap-1.5 font-mono uppercase tracking-wide">
                  <Cpu size={12} /> ข้อมูลค้นพบและผลงานประวัติศาสตร์ (Highlights):
                </h5>
                <div className="flex flex-col gap-2.5">
                  {selectedMission.highlights.map((hlt, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                      <CheckCircle2 size={13} className="text-rose-400 mt-0.5 flex-shrink-0" />
                      <span className="leading-relaxed select-text font-sans">{hlt}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            <div className="pt-4 border-t border-slate-850 flex items-center justify-between text-[10.5px] text-slate-500 font-mono">
              <span>* ศึกษาเพิ่มเติมได้จากข้อมูลหอจดหมายเหตุอวกาศสากล</span>
              <span>ยานสำรวจรหัสคู่ขนาน: {selectedMission.id}</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
