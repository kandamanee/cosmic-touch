export interface Planet {
  id: string;
  nameTh: string;
  nameEn: string;
  type: 'rocky' | 'gas' | 'ice' | 'star'; // ประเภท: ดาวเคราะห์หิน, ดาวเคราะห์แก๊สยักษ์, ดาวเคราะห์น้ำแข็งยักษ์, ดาวฤกษ์
  distanceFromSun: string; // ระยะห่างจากดวงอาทิตย์ (AU หรือ ล้าน กม.)
  diameter: string; // เส้นผ่านศูนย์กลาง (กิโลเมตร)
  mass: string; // มวล (เปรียบเทียบกับโลก หรือ กิโลกรัม)
  gravity: string; // แรงโน้มถ่วง (m/s²)
  avgTemperature: string; // อุณหภูมิเฉลี่ย (°C)
  moons: number; // จำนวนดวงจันทร์บริวาร
  orbitalPeriod: string; // ระยะเวลาโคจรรอบดวงอาทิตย์
  rotationPeriod: string; // ระยะเวลาหมุนรอบตัวเอง
  atmosphere: string; // ชั้นบรรยากาศ
  composition: string[]; // องค์ประกอบสำคัญ
  funFact: string; // ข้อมูลน่าสนใจ
  trivia: string; // เกรดความรู้
  missions: string[]; // ภารกิจสำรวจที่เกี่ยวข้อง
  color: string; // สีสำหรับ UI (Tailwind class or Hex)
  secondaryColor: string; // สีที่สองสำหรับไล่เฉดสี
  textureParams: {
    color1: string;
    color2: string;
    stripeColors?: string[];
    hasRings?: boolean;
    ringColor?: string;
    ringRadius?: number;
    spotColor?: string;
    rotationSpeed?: number;
    axialTilt?: number;
    cloudOpacity?: number;
  }; // พารามิเตอร์สำหรับวาดลวดลายดวงดาวใน Three.js แบบ Procedural
}

export interface ExtraKnowledge {
  id: string;
  title: string;
  category: string;
  iconName: string;
  summary: string;
  content: string;
  details: string[];
  illustrationType: 'sun' | 'system' | 'types' | 'belt' | 'comet' | 'eclipse' | 'moon';
}

export interface SpaceMission {
  id: string;
  name: string;
  year: string;
  agency: string;
  target: string;
  status: 'active' | 'completed' | 'failed';
  description: string;
  highlights: string[];
}

export interface TimelineEvent {
  year: string;
  title: string;
  description: string;
  type: 'discovery' | 'mission' | 'milestone';
}

export interface Question {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}
