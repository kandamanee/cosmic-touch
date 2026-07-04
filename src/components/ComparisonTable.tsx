import { useState, useMemo } from 'react';
import { PLANETS } from '../data/planets';
import { Planet } from '../types';
import { Search, ArrowUpDown, Filter, Sparkles, AlertCircle, Eye } from 'lucide-react';

interface ComparisonTableProps {
  onSelectPlanet: (planet: Planet) => void;
}

export default function ComparisonTable({ onSelectPlanet }: ComparisonTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'rocky' | 'gas' | 'ice' | 'star'>('all');
  const [sortField, setSortField] = useState<'distance' | 'diameter' | 'gravity' | 'moons' | 'temp'>('distance');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // ตระการตาจัดตัวช่วยในการพาสตัวเลขเพื่อเอื้ออำนวยให้จัดเรียงได้ถูกต้องแม้เป็นหน่วยสตริง Th
  const parseNumericValue = (planet: Planet, field: typeof sortField): number => {
    switch (field) {
      case 'distance':
        // ดึงค่าอย่าง "149.6" หรือ "57.9" เป็นต้นออก
        const distMatch = planet.distanceFromSun.match(/[\d.]+/);
        return distMatch ? parseFloat(distMatch[0]) : 0;
      case 'diameter':
        // ดึงค่าจาก "12,742" -> 12742
        return parseFloat(planet.diameter.replace(/,/g, ''));
      case 'gravity':
        // ดึง "9.81"
        return parseFloat(planet.gravity);
      case 'temp':
        // ค้นหาอุณหภูมิ เช่น "15" หรือ "462" หรือดึงค่าแรกสุดที่เจอมาวัดสเกล
        const tempMatch = planet.avgTemperature.match(/-?\d+/);
        return tempMatch ? parseFloat(tempMatch[0]) : 0;
      case 'moons':
        return planet.moons;
      default:
        return 0;
    }
  };

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // คัดกรอง ค้นหา และเรียงลำดับดาวเคราะห์
  const processedPlanets = useMemo(() => {
    let result = [...PLANETS];

    // 1. ค้นหาแบบอินเตอร์แอคทีฟ (ชื่อไทย ชื่ออังกฤษ ข้อมูลน่าสนใจ)
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        p =>
          p.nameTh.toLowerCase().includes(q) ||
          p.nameEn.toLowerCase().includes(q) ||
          p.funFact.toLowerCase().includes(q)
      );
    }

    // 2. กรองตามประเภทดาวเคราะห์หิน/แก๊ส/น้ำแข็ง
    if (typeFilter !== 'all') {
      result = result.filter(p => p.type === typeFilter);
    }

    // 3. เรียงลำดับสายตรง
    result.sort((pA, pB) => {
      const valA = parseNumericValue(pA, sortField);
      const valB = parseNumericValue(pB, sortField);

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [searchQuery, typeFilter, sortField, sortDirection]);

  return (
    <div id="comparison-analysis-section" className="w-full bg-slate-900/40 backdrop-blur-md rounded-3xl border border-slate-700/50 p-6 md:p-8 flex flex-col">
      
      {/* ส่วนหัวหน้าของ แดชบอร์ดวิเคราะห์เปรียบเทียบ */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-5 mb-6">
        <div>
          <h3 className="font-sans font-bold text-2xl text-white flex items-center gap-2">
            <Sparkles className="text-amber-400" />
            ระบบขุดค้นและบอร์ดเปรียบเทียบดาวเคราะห์ (Planets Comparative Board)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            กรอง ค้นหาดึงพิกัดดวงดาว และคลิกปุ่มหัวตารางเพื่อจัดเรียงระยะโคจร, ขนาด, ความร้อน หรือบริวาร เพื่อศึกษาเปรียบเทียบข้อมูลเชิงลึก
          </p>
        </div>
      </div>

      {/* แถบตัวกรอง (Search, Filter, Reset) */}
      <div className="flex flex-col md:flex-row gap-4 mb-6 z-10">
        
        {/* ช่องส่องค้นหา (Search) */}
        <div className="flex-1 relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search size={16} />
          </div>
          <input
            id="search-planet-input"
            type="text"
            placeholder="ค้นหาชื่อดวงดาว (เช่น ดาวอังคาร, คาบเปรียบเทียบ, Earth)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-950/60 border border-slate-800 focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/20 text-slate-200 placeholder-slate-500 rounded-xl text-xs transition-all outline-none"
          />
        </div>

        {/* ตัวกรองด่วนประเภท (Filter categories) */}
        <div className="flex items-center gap-2 bg-slate-950/40 p-1.5 rounded-xl border border-slate-800/80 overflow-x-auto whitespace-nowrap scrollbar-none">
          <Filter size={12} className="text-slate-400 ml-2 mr-1 hidden sm:inline" />
          
          <button
            id="filter-all"
            onClick={() => setTypeFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              typeFilter === 'all'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ทั้งหมด ({PLANETS.length} ดวง)
          </button>
          
          <button
            id="filter-star"
            onClick={() => setTypeFilter('star')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              typeFilter === 'star'
                ? 'bg-slate-800 text-amber-500 font-extrabold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ดาวฤกษ์ (Star)
          </button>
          
          <button
            id="filter-rocky"
            onClick={() => setTypeFilter('rocky')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              typeFilter === 'rocky'
                ? 'bg-slate-800 text-cyan-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ดาวเคราะห์หิน (Rocky)
          </button>
          
          <button
            id="filter-gas"
            onClick={() => setTypeFilter('gas')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              typeFilter === 'gas'
                ? 'bg-slate-800 text-purple-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ดาวเคราะห์แก๊ส (Gas)
          </button>
          
          <button
            id="filter-ice"
            onClick={() => setTypeFilter('ice')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              typeFilter === 'ice'
                ? 'bg-slate-800 text-blue-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ดาวเคราะห์น้ำแข็ง (Ice)
          </button>
        </div>
      </div>

      {/* บอร์ดตารางเปรียบเทียบแบบตอบสนองมือถือและทุกอุปกรณ์ */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/20 select-text scrollbar-thin">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/50 text-[10.5px] font-mono uppercase tracking-wider text-slate-400">
              <th className="p-4 pl-6 font-bold">ชื่อดวงดาว (ภาษาไทย/EN)</th>
              <th className="p-4 font-bold">ประเภทโครงสร้าง</th>
              
              <th className="p-4 cursor-pointer hover:text-cyan-300 font-bold" onClick={() => handleSort('distance')}>
                <div className="flex items-center gap-1">
                  ระยะห่างเฉลี่ย <ArrowUpDown size={12} />
                </div>
              </th>
              
              <th className="p-4 cursor-pointer hover:text-cyan-300 font-bold" onClick={() => handleSort('diameter')}>
                <div className="flex items-center gap-1">
                  เส้นผ่านศูนย์กลาง <ArrowUpDown size={12} />
                </div>
              </th>
              
              <th className="p-4 cursor-pointer hover:text-cyan-300 font-bold" onClick={() => handleSort('gravity')}>
                <div className="flex items-center gap-1">
                  แรงโน้มถ่วง <ArrowUpDown size={12} />
                </div>
              </th>
              
              <th className="p-4 cursor-pointer hover:text-cyan-300 font-bold" onClick={() => handleSort('temp')}>
                <div className="flex items-center gap-1">
                  อุณหภูมิเฉลี่ย <ArrowUpDown size={12} />
                </div>
              </th>
              
              <th className="p-4 cursor-pointer hover:text-cyan-300 font-bold" onClick={() => handleSort('moons')}>
                <div className="flex items-center gap-1">
                  ดวงจันทร์บริวาร <ArrowUpDown size={12} />
                </div>
              </th>
              
              <th className="p-4 text-center font-bold">พิกัดสำรวจ 3D</th>
            </tr>
          </thead>
          
          <tbody className="divide-y divide-slate-850/60 text-xs">
            {processedPlanets.length > 0 ? (
              processedPlanets.map((planet) => {
                return (
                  <tr
                    key={planet.id}
                    className="hover:bg-slate-900/40 transition-colors group cursor-pointer"
                    onClick={() => onSelectPlanet(planet)}
                  >
                    {/* ชื่อดาวมีป้ายเฉดสีข้างหน้า */}
                    <td className="p-4 pl-6 font-semibold text-slate-100 flex items-center gap-3">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: planet.color, boxShadow: `0 0 10px ${planet.color}` }}
                      />
                      <div>
                        <div className="font-sans group-hover:text-cyan-300 transition-colors font-bold text-sm">{planet.nameTh}</div>
                        <span className="text-[10px] text-slate-400 font-mono tracking-wide">{planet.nameEn}</span>
                      </div>
                    </td>

                    {/* ป้ายประดาวเคราะห์หิน/แก๊ส/ดาวฤกษ์ */}
                    <td className="p-4">
                      {planet.type === 'rocky' ? (
                        <span className="text-[9.5px] uppercase font-mono font-bold bg-cyan-950/40 text-cyan-400 px-2.5 py-1 rounded-md border border-cyan-800/20">
                          หินแข็ง (Rocky)
                        </span>
                      ) : planet.type === 'gas' ? (
                        <span className="text-[9.5px] uppercase font-mono font-bold bg-purple-950/40 text-purple-400 px-2.5 py-1 rounded-md border border-purple-800/20">
                          แก๊สยักษ์ (Gas)
                        </span>
                      ) : planet.type === 'ice' ? (
                        <span className="text-[9.5px] uppercase font-mono font-bold bg-blue-950/40 text-blue-300 px-2.5 py-1 rounded-md border border-blue-800/20">
                          น้ำแข็งยักษ์ (Ice)
                        </span>
                      ) : (
                        <span className="text-[9.5px] uppercase font-mono font-bold bg-amber-950/40 text-amber-500 px-2.5 py-1 rounded-md border border-amber-800/20 animate-pulse">
                          ดาวฤกษ์ (Star)
                        </span>
                      )}
                    </td>

                    {/* ระยะห่าง */}
                    <td className="p-4 text-slate-300 font-mono font-semibold">
                      {planet.distanceFromSun.split(' ')[0]} <span className="opacity-50 text-[10px]">ล้าน กม.</span>
                    </td>

                    {/* ขนาดบรรจุเส้นผ่านศูนย์กาง */}
                    <td className="p-4 text-slate-300 font-mono">
                      {planet.diameter}
                    </td>

                    {/* แรงโน้มถ่วง */}
                    <td className="p-4 text-cyan-300 font-mono font-bold">
                      {planet.gravity}
                    </td>

                    {/* อุณหภูมิสูงสุดเฉลี่ย */}
                    <td className="p-4">
                      <span className={`font-mono font-bold ${
                        planet.avgTemperature.includes('-') && !planet.avgTemperature.includes('ถึง')
                          ? 'text-blue-300'
                          : planet.avgTemperature.startsWith('-173')
                          ? 'text-purple-300'
                          : 'text-rose-400'
                      }`}>
                        {planet.avgTemperature.split(' (')[0]}
                      </span>
                    </td>

                    {/* ดวงจันทร์บริวาร */}
                    <td className="p-4 font-mono">
                      <strong className="text-amber-400 font-bold">{planet.moons}</strong> <span className="text-[10px] text-slate-500">ดวง</span>
                    </td>

                    {/* ปุ่มกลัดเปิดสำรวจ 3D ซูม */}
                    <td className="p-4 text-center">
                      <button
                        id={`btn-table-probe-${planet.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectPlanet(planet);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-900 hover:bg-cyan-500 hover:text-slate-950 border border-slate-800 text-slate-400 text-[10.5px] font-bold rounded-lg transition-all"
                      >
                        <Eye size={11} /> สำรวจเชิงลึก
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
                /* กรณีค้นหาแล้วไม่เจอข้อมูลดวงดาวเลย */
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-500 space-y-2">
                    <div className="flex justify-center text-slate-600">
                      <AlertCircle size={32} />
                    </div>
                    <p className="text-sm">ไม่พบลายแทงหรือข้อมูลของดวงดาวดวงนี้ในสารบบดาราศาสตร์</p>
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setTypeFilter('all');
                      }}
                      className="text-xs text-cyan-400 hover:underline cursor-pointer"
                    >
                      ล้างประวัติคำค้นหา / ย้อนดูทั้งหมด
                    </button>
                  </td>
                </tr>
              )}
          </tbody>
        </table>
      </div>

      {/* แถบอธิบายสายรัดล่างตารางสรุปเกียรติ */}
      <div className="mt-4 flex items-center justify-between text-[10.5px] text-slate-500 font-mono">
        <span>* ข้อมูลดาราศาสตร์ฟิสิกส์ได้รับการสอบเทียบระดับมาตราฐานสหพันธ์ดาราศาสตร์สากล (IAU) และ NASA</span>
        <span>แสดงดวงดาวสะสมทั้งหมด {processedPlanets.length} ดวง</span>
      </div>
    </div>
  );
}
