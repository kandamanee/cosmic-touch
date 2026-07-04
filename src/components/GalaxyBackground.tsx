import { useEffect, useRef } from 'react';

export default function GalaxyBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // ดาวระยิบระยับ
    interface Star {
      x: number;
      y: number;
      radius: number;
      alpha: number;
      speed: number;
      twinkle: boolean;
    }

    const stars: Star[] = [];
    const starCount = Math.min(Math.floor((width * height) / 4000), 180);

    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.5,
        alpha: Math.random(),
        speed: 0.005 + Math.random() * 0.015,
        twinkle: Math.random() > 0.3,
      });
    }

    // ดาวตก (Shooting stars)
    interface ShootingStar {
      x: number;
      y: number;
      length: number;
      speed: number;
      angle: number;
      alpha: number;
      active: boolean;
    }

    const shootingStars: ShootingStar[] = [];
    const maxShootingStars = 2;

    const createShootingStar = (): ShootingStar => {
      return {
        x: Math.random() * width * 0.8,
        y: Math.random() * height * 0.4,
        length: 80 + Math.random() * 120,
        speed: 8 + Math.random() * 12,
        angle: (Math.PI / 6) + Math.random() * (Math.PI / 12), // 30 to 45 degrees
        alpha: 1,
        active: true,
      };
    };

    // นานๆ แว่บขึ้นมาดวงนึง
    let lastShootingStarTime = Date.now();

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    // วาดเฟรมแอนิเมชัน
    const render = () => {
      // เคลียร์พื้นหลังด้วยไล่เฉดสีเนบิวลาล้ำลึก
      ctx.fillStyle = '#03020c';
      ctx.fillRect(0, 0, width, height);

      // สร้างเอฟเฟกต์แสงเรืองเนบิวลาขนาดใหญ่ด้านหลัง (Nebula Glows)
      const grad1 = ctx.createRadialGradient(width * 0.2, height * 0.3, 0, width * 0.2, height * 0.3, Math.max(width, height) * 0.4);
      grad1.addColorStop(0, 'rgba(81, 45, 168, 0.15)'); // ม่วงเข้ม
      grad1.addColorStop(1, 'rgba(3, 2, 12, 0)');
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, width, height);

      const grad2 = ctx.createRadialGradient(width * 0.8, height * 0.7, 0, width * 0.8, height * 0.7, Math.max(width, height) * 0.5);
      grad2.addColorStop(0, 'rgba(21, 101, 192, 0.12)'); // น้ำเงินคอสมิค
      grad2.addColorStop(1, 'rgba(3, 2, 12, 0)');
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, width, height);

      // วาดดาวระยิบระยับ
      stars.forEach((star) => {
        if (star.twinkle) {
          star.alpha += star.speed;
          if (star.alpha > 1 || star.alpha < 0.1) {
            star.speed = -star.speed;
          }
        }
        // ตรวจสอบความสว่างป้องกันเกินขอบเขต
        const finalAlpha = Math.max(0.1, Math.min(1, star.alpha));
        ctx.fillStyle = `rgba(255, 255, 255, ${finalAlpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      // จัดการและวาดดาวตก
      if (Date.now() - lastShootingStarTime > 6000 && shootingStars.length < maxShootingStars && Math.random() < 0.008) {
        shootingStars.push(createShootingStar());
        lastShootingStarTime = Date.now();
      }

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const ss = shootingStars[i];
        if (!ss.active) {
          shootingStars.splice(i, 1);
          continue;
        }

        // อัปเดตตำแหน่ง
        const dx = Math.cos(ss.angle) * ss.speed;
        const dy = Math.sin(ss.angle) * ss.speed;
        ss.x += dx;
        ss.y += dy;
        ss.alpha -= 0.015;

        if (ss.alpha <= 0 || ss.x > width || ss.y > height) {
          ss.active = false;
          continue;
        }

        // วาดหางดาวตกไล่ลมเฉด
        const grad = ctx.createLinearGradient(ss.x, ss.y, ss.x - dx * 8, ss.y - dy * 8);
        grad.addColorStop(0, `rgba(128, 222, 234, ${ss.alpha})`); // ฟ้าเรืองแสง
        grad.addColorStop(0.2, `rgba(186, 104, 200, ${ss.alpha * 0.7})`); // ม่วง
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(ss.x - dx * 8, ss.y - dy * 8);
        ctx.stroke();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      id="galaxy-background-canvas"
      ref={canvasRef}
      className="fixed inset-0 -z-50 pointer-events-none"
    />
  );
}
