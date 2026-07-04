import { useState, useEffect } from 'react';
import { QUIZ_QUESTIONS, MATCHING_CARDS } from '../data/questions';
import { PLANET_ORDER_IDS } from '../data/timeline';
import { PLANETS } from '../data/planets';
import { Award, CheckCircle2, RotateCw, Sparkles, XCircle, ChevronUp, ChevronDown, Check, HelpCircle, Gamepad2, Layers } from 'lucide-react';
import confetti from 'canvas-confetti';

// 1. ตัวช่วยเล่นเสียงบี๊บเชิงอินเตอร์แอคทีฟโดยใช้ Web Audio API โดยไม่ต้องพึ่งไฟล์ภายนอก
const playSynthesizerTone = (type: 'correct' | 'wrong' | 'complete') => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'correct') {
      // โทนเสียงสวรรค์ สำเร็จสดใส
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.12); // E5
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } else if (type === 'wrong') {
      // โทนเสียงตอบผิด
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime); // A3
      osc.frequency.setValueAtTime(164.81, ctx.currentTime + 0.15); // E3
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } else if (type === 'complete') {
      // เพลงชัยชนะจบเกม
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2); // G5
      osc.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.3); // C6
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
      osc.start();
      osc.stop(ctx.currentTime + 0.65);
    }
  } catch (err) {
    // ป้องกันกรณีเว็บบล็อคออดิโอคอนเทกซ์
  }
};

export default function GamesSection() {
  const [activeTab, setActiveTab] = useState<'quiz' | 'match' | 'sort'>('quiz');

  // --- STATE FOR 10-QUESTION QUIZ ---
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelectedOption, setQuizSelectedOption] = useState<number | null>(null);
  const [quizIsAnswered, setQuizIsAnswered] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [quizShowSummary, setQuizShowSummary] = useState(false);

  // --- STATE FOR PAIR MATCHING GAME ---
  const [cards, setCards] = useState<any[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchTries, setMatchTries] = useState(0);
  const [matchCompleted, setMatchCompleted] = useState(false);

  // --- STATE FOR PLANET SORTER GAME ---
  const [scrambledPlanets, setScrambledPlanets] = useState<any[]>([]);
  const [sortValidated, setSortValidated] = useState(false);
  const [sortSuccess, setSortSuccess] = useState(false);
  const [correctlyPlacedIds, setCorrectlyPlacedIds] = useState<string[]>([]);

  // 1. โหลดการ์ดบอร์ดจับคู่แบบสุ่มเมื่อเริ่มเกม
  const initMatchingGame = () => {
    // โคลนและสับสเปกตรัมขวางสุ่มแบบสวยงาม
    const shuffled = [...MATCHING_CARDS].sort(() => Math.random() - 0.5);
    setCards(shuffled);
    setSelectedCardId(null);
    setMatchedIds([]);
    setMatchTries(0);
    setMatchCompleted(false);
  };

  // 2. โหลดบอร์ดจัดระเบียบดาวเคราะห์แบบสับปั่นป่วน
  const initSorterGame = () => {
    // หยิบดาวทั้ง 8 ดวงมาเรียงสเปกตรัมที่สับกระจาย
    const planetsCopy = PLANETS.filter(p => p.id !== 'sun').map(p => ({ id: p.id, nameTh: p.nameTh, color: p.color }));
    let scrambled = [...planetsCopy].sort(() => Math.random() - 0.5);
    
    // ตรวจจับเผื่อกรณีสับซุ่มแล้วดันตรงเป๊ะ ให้ขยับใหม่
    while (JSON.stringify(scrambled.map(p => p.id)) === JSON.stringify(PLANET_ORDER_IDS)) {
      scrambled = [...planetsCopy].sort(() => Math.random() - 0.5);
    }
    
    setScrambledPlanets(scrambled);
    setSortValidated(false);
    setSortSuccess(false);
    setCorrectlyPlacedIds([]);
  };

  useEffect(() => {
    initMatchingGame();
    initSorterGame();
  }, []);

  // --- HANDLERS FOR QUIZ GAME ---
  const handleQuizOptionClick = (idx: number) => {
    if (quizIsAnswered) return;
    setQuizSelectedOption(idx);
  };

  const handleQuizSubmit = () => {
    if (quizSelectedOption === null || quizIsAnswered) return;
    setQuizIsAnswered(true);

    const isCorrect = quizSelectedOption === QUIZ_QUESTIONS[quizIndex].correctAnswer;
    if (isCorrect) {
      setQuizScore(prev => prev + 1);
      playSynthesizerTone('correct');
    } else {
      playSynthesizerTone('wrong');
    }
  };

  const handleQuizNext = () => {
    if (quizIndex < QUIZ_QUESTIONS.length - 1) {
      setQuizIndex(prev => prev + 1);
      setQuizSelectedOption(null);
      setQuizIsAnswered(false);
    } else {
      setQuizShowSummary(true);
      playSynthesizerTone('complete');
      // ยิงพลุดอกไม้ตกแต่งตระการตา
      confetti({
        particleCount: 150,
        spread: 90,
        origin: { y: 0.6 }
      });
    }
  };

  const handleQuizReset = () => {
    setQuizIndex(0);
    setQuizSelectedOption(null);
    setQuizIsAnswered(false);
    setQuizScore(0);
    setQuizShowSummary(false);
  };

  // --- HANDLERS FOR PAIR MATCHING GAME ---
  const handleCardClick = (clickedCard: any) => {
    if (matchedIds.includes(clickedCard.id) || matchCompleted) return;

    if (!selectedCardId) {
      setSelectedCardId(clickedCard.id);
      return;
    }

    // มีการเลือกการ์ดก่อนหน้าอยู่แล้ว
    const previousCard = cards.find(c => c.id === selectedCardId);
    if (!previousCard) {
      setSelectedCardId(clickedCard.id);
      return;
    }

    // ป้องกันคลิกซ้ำดวงเดิม
    if (previousCard.id === clickedCard.id) {
      setSelectedCardId(null);
      return;
    }

    setMatchTries(prev => prev + 1);

    // ตรวจสอบความถูกต้องของการจับคู่ (คู่กันเมื่อ matchId ตรงกับไอดี และประเภทต้องต่างกันเพื่อคู่ดาวกับข้อมูลของมัน)
    const isMatch = previousCard.matchId === clickedCard.id || clickedCard.matchId === previousCard.id;

    if (isMatch) {
      // จับคู่ถูกต้อง
      const nextMatched = [...matchedIds, previousCard.id, clickedCard.id];
      setMatchedIds(nextMatched);
      setSelectedCardId(null);
      playSynthesizerTone('correct');

      if (nextMatched.length === cards.length) {
        setMatchCompleted(true);
        playSynthesizerTone('complete');
        confetti({
          particleCount: 120,
          spread: 80,
          colors: ['#80deea', '#0097a7', '#ffee58']
        });
      }
    } else {
      // จับคู่ผิด ให้ปิดตาเลือกใหม่
      playSynthesizerTone('wrong');
      // ไร้แอนิเมชันถ่วงเพื่อให้นั่งเดาใหม่ได้ทันที แค่ล้างไฮไลท์ออก
      setSelectedCardId(clickedCard.id);
    }
  };

  // --- HANDLERS FOR PLANET SORTER GAME ---
  const movePlanet = (index: number, direction: 'up' | 'down') => {
    if (sortSuccess) return;
    const nextArr = [...scrambledPlanets];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    
    if (targetIdx < 0 || targetIdx >= nextArr.length) return;
    
    // สลับตาตาราง
    const temp = nextArr[index];
    nextArr[index] = nextArr[targetIdx];
    nextArr[targetIdx] = temp;
    
    setScrambledPlanets(nextArr);
    // รีเซ็ตการตรวจทันทีที่มีการเปลี่ยนแปลงตำแหน่ง
    setSortValidated(false);
  };

  const validateSortedOrder = () => {
    const currentOrder = scrambledPlanets.map(p => p.id);
    const correctOrder = PLANET_ORDER_IDS;

    const matchedIndices: string[] = [];
    currentOrder.forEach((id, idx) => {
      if (id === correctOrder[idx]) {
        matchedIndices.push(id);
      }
    });

    setCorrectlyPlacedIds(matchedIndices);
    setSortValidated(true);

    if (matchedIndices.length === correctOrder.length) {
      setSortSuccess(true);
      playSynthesizerTone('complete');
      confetti({
        particleCount: 140,
        spread: 100,
        colors: ['#00acc1', '#ab47bc', '#e65100']
      });
    } else {
      playSynthesizerTone('wrong');
    }
  };

  return (
    <div id="games-and-quizzes-section" className="w-full bg-slate-900/40 backdrop-blur-md rounded-3xl border border-slate-700/50 p-6 md:p-8 flex flex-col">
      
      {/* แท็บจั่วเปลี่ยนโหมดเกม */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-5 mb-6">
        <div>
          <h3 className="font-sans font-bold text-2xl text-white flex items-center gap-2">
            <Gamepad2 className="text-cyan-400" />
            ลานกิจกรรมดาราศาสตร์และเกมนันทนาการ (Cosmic Game Zone)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            ท้าทายสติสัมปชัญญะ แข่งขันเรียงลำดับ จับคู่คำสำคัญ และตอบคำถามสะสมยศขุนพลอวกาศ
          </p>
        </div>

        <div className="flex bg-slate-950/70 p-1.5 rounded-2xl border border-slate-800/80 w-full md:w-auto overflow-x-auto whitespace-nowrap">
          <button
            id="tab-quiz"
            onClick={() => setActiveTab('quiz')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'quiz'
                ? 'bg-cyan-500 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ควิซ 10 ข้อ
          </button>
          
          <button
            id="tab-match"
            onClick={() => setActiveTab('match')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'match'
                ? 'bg-cyan-500 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            จับคู่คีย์เวิร์ด
          </button>

          <button
            id="tab-sort"
            onClick={() => {
              setActiveTab('sort');
              initSorterGame();
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'sort'
                ? 'bg-cyan-500 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            เกมจัดเรียงวงจำลอง
          </button>
        </div>
      </div>

      {/* --- 1. หน้าตา ควิซ 10 ข้อยึดพิกัด --- */}
      {activeTab === 'quiz' && (
        <div className="space-y-6">
          {!quizShowSummary ? (
            <div className="space-y-4">
              {/* แถบหัวข้อมูลคำถาม */}
              <div className="flex justify-between items-center text-xs font-semibold text-slate-400">
                <span className="bg-slate-950/50 px-3 py-1.5 rounded-lg border border-slate-800">
                  ข้อที่ <strong className="text-cyan-400">{quizIndex + 1}</strong> จาก {QUIZ_QUESTIONS.length}
                </span>
                <span className="bg-slate-950/50 px-3 py-1.5 rounded-lg border border-slate-800">
                  คะแนนตอบถูก: <strong className="text-emerald-400">{quizScore}</strong>
                </span>
              </div>

              {/* คานเปอร์เซ็นความก้าวหน้ขวัญใจ */}
              <div className="w-full bg-slate-950/50 h-2 rounded-full overflow-hidden border border-slate-800/80">
                <div
                  className="bg-cyan-500 h-full transition-all duration-300"
                  style={{ width: `${((quizIndex + 1) / QUIZ_QUESTIONS.length) * 100}%` }}
                />
              </div>

              {/* ข้อความโจทย์คำถาม */}
              <div className="bg-slate-950/40 border border-slate-800 p-5 rounded-2xl">
                <h4 className="text-lg font-bold text-slate-100 font-sans leading-relaxed">
                  {QUIZ_QUESTIONS[quizIndex].question}
                </h4>
              </div>

              {/* ตัวเลือกข้อสอบ 4 ซอยชอยส์ */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {QUIZ_QUESTIONS[quizIndex].options.map((option, idx) => {
                  let borderClass = 'border-slate-800 bg-slate-900/20';
                  let bgClass = 'hover:bg-slate-800/50';
                  let iconElement = null;

                  if (quizIsAnswered) {
                    if (idx === QUIZ_QUESTIONS[quizIndex].correctAnswer) {
                      borderClass = 'border-emerald-500 bg-emerald-950/30 text-emerald-200 font-semibold';
                      iconElement = <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />;
                    } else if (idx === quizSelectedOption) {
                      borderClass = 'border-rose-500 bg-rose-950/30 text-rose-200';
                      iconElement = <XCircle size={16} className="text-rose-400 flex-shrink-0" />;
                    } else {
                      opacityClass: 'opacity-50';
                    }
                  } else if (idx === quizSelectedOption) {
                    borderClass = 'border-cyan-400 bg-cyan-950/20 text-cyan-200 font-semibold shadow-md shadow-cyan-505/5';
                  }

                  return (
                    <button
                      key={idx}
                      id={`quiz-option-${idx}`}
                      onClick={() => handleQuizOptionClick(idx)}
                      disabled={quizIsAnswered}
                      className={`flex items-center gap-3 w-full text-left p-4 rounded-2xl border text-xs text-slate-300 font-sans transition-all duration-200 ${borderClass} ${
                        !quizIsAnswered ? bgClass : 'cursor-default'
                      }`}
                    >
                      <span className="w-6 h-6 rounded-lg bg-slate-800 flex items-center justify-center text-[10px] font-mono font-bold text-slate-400 flex-shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="flex-1 leading-relaxed">{option}</span>
                      {iconElement}
                    </button>
                  );
                })}
              </div>

              {/* ปุ่มยอมรับและสไลด์ถัดไป */}
              <div className="flex justify-end gap-3 pt-3">
                {!quizIsAnswered ? (
                  <button
                    id="btn-quiz-submit"
                    onClick={handleQuizSubmit}
                    disabled={quizSelectedOption === null}
                    className={`px-6 py-3 rounded-2xl text-xs font-bold font-sans tracking-wider transition-all duration-200 ${
                      quizSelectedOption === null
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/30'
                        : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-bold active:scale-95 shadow-md shadow-cyan-500/10'
                    }`}
                  >
                    ส่งคำตอบที่พิจารณา
                  </button>
                ) : (
                    <button
                      id="btn-quiz-next"
                      onClick={handleQuizNext}
                      className="px-6 py-3 bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-bold rounded-2xl text-xs font-sans tracking-wide active:scale-95 flex items-center gap-2 transition-all shadow-md shadow-cyan-500/10"
                    >
                      {quizIndex === QUIZ_QUESTIONS.length - 1 ? 'เสร็จสิ้นการควิซ' : 'คำถามถัดไป'} &rarr;
                    </button>
                  )}
              </div>

              {/* ส่วนสลักชี้หลักเฉลยลึกซึ้ง */}
              {quizIsAnswered && (
                <div className="bg-slate-950/40 p-5 rounded-2xl border border-slate-800/80 animate-in fade-in duration-300">
                  <div className="flex items-start gap-3">
                    <HelpCircle className="text-cyan-400 flex-shrink-0 mt-0.5" size={18} />
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-slate-200 font-sans">คลังวิทยาศาสตร์อ้างอิง:</div>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">{QUIZ_QUESTIONS[quizIndex].explanation}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
              /* หน้าต่างเฉลิมฉลองรับรายงาน */
              <div className="bg-slate-950/60 p-8 rounded-3xl border border-slate-800 text-center space-y-6 max-w-lg mx-auto flex flex-col items-center animate-in zoom-in duration-350">
                <div className="p-4 bg-yellow-500/10 text-yellow-500 rounded-full">
                  <Award size={52} className="animate-bounce" />
                </div>

                <div className="space-y-1">
                  <h4 className="text-2xl font-bold font-sans text-white">รายงานผลสอบกิจกรรมดาราและจักรวาล</h4>
                  <p className="text-slate-400 text-xs">คุณตอบถูกทั้งหมดสัดส่วนทางกาลเวลา</p>
                </div>

                {/* สัดส่วนคะแนนที่น่าภูมิใจ */}
                <div className="bg-slate-900 border border-slate-800 py-4 px-8 rounded-2xl">
                  <div className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">คะแนนสะสมที่ได้รับ:</div>
                  <div className="text-5xl font-mono font-bold text-cyan-400 mt-2">
                    {quizScore} <span className="text-base text-slate-400">/ {QUIZ_QUESTIONS.length}</span>
                  </div>
                </div>

                {/* ถ้วยเกียรติยศอธิบายตัวคุณ */}
                <div className="text-xs text-slate-300 leading-relaxed font-sans bg-slate-900/50 p-4 rounded-xl border border-slate-800/40">
                  {quizScore === 10 ? (
                    <span>🏆 <strong className="text-amber-300 font-bold">"ผู้ปกป้องจักรวาลผู้รอบรู้" (Cosmic Paragon):</strong> คุณเชี่ยวชาญตำนานสุริยะระดับขุนแผนดาราศาสตร์ลึกซึ้ง ยอดเยี่ยมดั่งกวาดสายตาผ่านห้องวิทยาศาสตร์ NASA!</span>
                  ) : quizScore >= 7 ? (
                    <span>🏅 <strong className="text-cyan-300 font-bold">"นักสำรวจชั้นสูง" (Elite Navigator):</strong> ทราบบอร์ดความรู้สุริยวจักรวาลได้อย่างสมบูรณ์แบบ ขยันส่องดวงจันทร์และเกร็ดกาลเวลาสม่ำเสมอ!</span>
                  ) : quizScore >= 5 ? (
                    <span>🎗️ <strong className="text-purple-300 font-bold">"นักดาราศาสตร์ฝึกหัด" (Apprentice Stargazer):</strong> ความรู้จัดอยู่ในระดับสากล มีความรู้ดั่งผู้พิทักษ์ฝึกหัดที่พร้อมเดินทางสำรวจต่อ!</span>
                  ) : (
                    <span>☄️ <strong className="text-slate-400 font-bold">"ผู้แสวงหาพิกัดกอสมัส" (Curious Cosmologist):</strong> แนะนำให้ย้อนกลับมาอ่านบทความและตารางเปรียบเทียบในหน้าหลัก เพื่อกลับไปทำควิซเพื่อยึดยศใหม่ครั้งถัดไป!</span>
                  )}
                </div>

                <button
                  id="btn-quiz-reset"
                  onClick={handleQuizReset}
                  className="flex items-center gap-2 px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold font-sans text-xs rounded-2xl tracking-wide transition-all active:scale-95 shadow-md shadow-cyan-500/10 cursor-pointer"
                >
                  <RotateCw size={14} /> ทำควิซใหม่อีกครั้ง
                </button>
              </div>
            )}
        </div>
      )}

      {/* --- 2. หน้าตา เกมจับคู่ข้อมูลเชิงเดา (Keyword Matching) --- */}
      {activeTab === 'match' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h4 className="text-sm font-semibold text-white font-sans flex items-center gap-1.5">
                <Layers size={14} className="text-cyan-400" />
                จับคู่ดวงดาวกับคีย์เวิร์ดเฉลี่ย
              </h4>
              <p className="text-[11px] text-slate-400">
                คลิกที่ชื่อดวงดาว (สีฟ้า) แล้วคลิกเลือกคุณลักษณะหรือเกร็ดสัญลักษณ์ (สีเทา) ที่คู่กันอย่างสัมพันธ์ถูกต้อง
              </p>
            </div>
            
            <div className="flex items-center gap-3 select-none">
              <span className="text-[11px] text-slate-400 font-mono">จำนวนพยายามเดา: <strong className="text-white bg-slate-950/60 px-2.5 py-1 rounded-md border border-slate-800">{matchTries} ครั้ง</strong></span>
              <button
                id="btn-reset-matching"
                onClick={initMatchingGame}
                className="p-1 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-705 rounded-lg text-[10px] transition-all flex items-center gap-1 cursor-pointer"
              >
                <RotateCw size={10} /> สับจัดกระดานใหม่
              </button>
            </div>
          </div>

          {!matchCompleted ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {cards.map((card) => {
                const isMatched = matchedIds.includes(card.id);
                const isSelected = selectedCardId === card.id;

                let borderClass = 'border-slate-800/80 bg-slate-950/40 text-slate-300';
                if (isMatched) {
                  borderClass = 'border-emerald-500/40 bg-emerald-950/15 text-emerald-300/80 line-through opacity-45 cursor-not-allowed';
                } else if (isSelected) {
                  borderClass = card.type === 'planet' 
                    ? 'border-cyan-400 bg-cyan-950/30 text-cyan-200 ring-2 ring-cyan-500/20 shadow-md scale-[1.02]' 
                    : 'border-yellow-400 bg-yellow-950/30 text-yellow-200 ring-2 ring-yellow-500/20 shadow-md scale-[1.02]';
                } else {
                  borderClass += card.type === 'planet' 
                    ? ' hover:border-cyan-700 hover:bg-cyan-950/5' 
                    : ' hover:border-slate-600 hover:bg-slate-800/20';
                }

                return (
                  <button
                    key={card.id}
                    id={`card-${card.id}`}
                    onClick={() => handleCardClick(card)}
                    disabled={isMatched}
                    className={`p-4 rounded-2xl border text-center font-sans transition-all duration-150 flex flex-col justify-center items-center h-28 cursor-pointer select-none ${borderClass}`}
                  >
                    {card.type === 'planet' ? (
                      <div className="space-y-1.5 pointer-events-none">
                        <span className="text-[9px] uppercase tracking-wider text-cyan-400 font-mono font-bold border border-cyan-800/50 bg-cyan-950/50 px-1.5 py-0.5 rounded">ดาวเคราะห์แวดวง</span>
                        <div className="text-sm font-bold text-slate-100">{card.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono tracking-wide">{card.content}</div>
                      </div>
                    ) : (
                        <div className="space-y-1 pointer-events-none">
                          <span className="text-[9px] uppercase tracking-wider text-yellow-400 font-mono font-bold border border-yellow-800/50 bg-yellow-950/50 px-1.5 py-0.5 rounded">คุณสมบัติ / ฉายา</span>
                          <p className="text-[10.5px] font-medium leading-relaxed max-w-[150px] line-clamp-3 mt-1.5">{card.name}</p>
                        </div>
                      )}
                  </button>
                );
              })}
            </div>
          ) : (
              /* การจับคู่เสร็จสิ้น ยินดีด้วย */
              <div className="bg-slate-950/60 p-8 rounded-3xl border border-slate-850 text-center space-y-6 max-w-sm mx-auto flex flex-col items-center animate-in zoom-in duration-300">
                <div className="p-4 bg-emerald-500/10 text-emerald-400 rounded-full">
                  <Sparkles size={44} className="animate-spin" />
                </div>

                <div className="space-y-1">
                  <h4 className="text-xl font-bold font-sans text-white">จับคู่ความสัมพันธ์ดาวสำเร็จแล้ว!</h4>
                  <p className="text-slate-400 text-xs">คุณแยกแยะความต่างและฉายาของดาวเคราะห์ได้แม่นยำ</p>
                </div>

                <div className="bg-slate-900 border border-slate-800 py-3 px-6 rounded-xl">
                  <span className="text-[10px] text-slate-400 font-mono">สถิติความละเอียด:</span>
                  <div className="text-lg font-mono font-bold text-emerald-400 mt-1">ใช้ความพยายามเพียง {matchTries} ครั้ง!</div>
                </div>

                <button
                  id="btn-restart-matching"
                  onClick={initMatchingGame}
                  className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold font-sans text-xs rounded-xl tracking-wide transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw size={12} /> ท้าทายกระดานอีกครา
                </button>
              </div>
            )}
        </div>
      )}

      {/* --- 3. หน้าตา เกมสุ่มเรียงดาวจากดวงอาทิตย์ (Planet Sorter) --- */}
      {activeTab === 'sort' && (
        <div className="space-y-6">
          <div>
            <h4 className="text-sm font-semibold text-white font-sans flex items-center gap-1.5">
              <Layers size={14} className="text-cyan-400" />
              เรียงลำดับดาวเคราะห์ตามระยะกาลเวลา (Order the Planets)
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              กดลูกศรขึ้น <strong className="text-cyan-400"> ขึ้น </strong> หรือ <strong className="text-cyan-400"> ลง </strong> เพื่อย้ายลำดับรายดาวเคราะห์หินและแก๊สข้างใต้ ให้เรียงตัวจากใกล้ดวงอาทิตย์ที่สุดไปหาไกลที่สุด (ดวงที่ 1 ถึง 8)
            </p>
          </div>

          <div className="max-w-md mx-auto space-y-2">
            {scrambledPlanets.map((planet, index) => {
              const orderCorrect = PLANET_ORDER_IDS[index] === planet.id;
              
              let checkIndicator = null;
              if (sortValidated) {
                checkIndicator = orderCorrect ? (
                  <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30 flex items-center gap-0.5">
                    <Check size={10} /> แหน่งถูกต้อง (ดาวที่ #{index + 1})
                  </span>
                ) : (
                  <span className="text-[10px] text-rose-400 bg-rose-950/60 px-2 py-0.5 rounded border border-rose-500/30">
                    ❌ ตําแหน่งคาดเคลื่อน
                  </span>
                );
              }

              return (
                <div
                  key={planet.id}
                  className="flex items-center justify-between p-3.5 bg-slate-950/60 rounded-2xl border border-slate-800/80 hover:border-slate-700 transition-all gap-4"
                >
                  <div className="flex items-center gap-3">
                    {/* ขีดลำดับ */}
                    <span className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 font-mono text-xs font-bold text-slate-400 flex items-center justify-center">
                      {index + 1}
                    </span>
                    
                    {/* จุดสีดวงดาว */}
                    <span
                      className="inline-block w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: planet.color, boxShadow: `0 0 10px ${planet.color}` }}
                    />
                    
                    <span className="text-sm font-bold font-sans text-slate-200">{planet.nameTh}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    {checkIndicator}
                    
                    {/* ปุ่มลูกศรจัดลำดับ */}
                    {!sortSuccess && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => movePlanet(index, 'up')}
                          disabled={index === 0}
                          className={`p-1 bg-slate-800 border border-slate-700 rounded text-slate-300 hover:bg-slate-700 transition-all ${
                            index === 0 ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'
                          }`}
                        >
                          <ChevronUp size={14} />
                        </button>
                        <button
                          onClick={() => movePlanet(index, 'down')}
                          disabled={index === scrambledPlanets.length - 1}
                          className={`p-1 bg-slate-800 border border-slate-700 rounded text-slate-300 hover:bg-slate-700 transition-all ${
                            index === scrambledPlanets.length - 1 ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'
                          }`}
                        >
                          <ChevronDown size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-center gap-3 pt-3">
            <button
              onClick={initSorterGame}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
            >
              สลับมุมใหม่
            </button>
            
            {!sortSuccess && (
              <button
                id="btn-sort-validate"
                onClick={validateSortedOrder}
                className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md active:scale-95 cursor-pointer"
              >
                ตรวจสอบลำดับระยะโคจร
              </button>
            )}
          </div>

          {sortSuccess && (
            <div className="bg-emerald-950/30 p-5 rounded-2xl border border-emerald-500/20 text-center text-xs text-emerald-200 max-w-sm mx-auto leading-relaxed space-y-2 animate-in fade-in duration-300">
              <span className="text-base">🎉</span> <strong className="text-emerald-300 font-sans text-sm">เรียงดาวได้สมบูรณ์แบบไร้ที่ติ!</strong>
              <p className="leading-relaxed font-sans">
                คุณเรียงลำดับดวงดาว สุริยะ พุธ ศุกร์ โลก อังคาร พฤหัสบดี เสาร์ ยูเรนัส และดาวเนปจูน ได้ถูกต้องตามลำดับระยะทางได้อย่างแม่นยำดั่งผู้เชี่ยวชาญฟิสิกส์วิถีโคจร!
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
