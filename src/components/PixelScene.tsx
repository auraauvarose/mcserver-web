import { useEffect, useRef } from 'react';
import styles from './PixelScene.module.css';

/**
 * Latar pixel-art untuk banner: aurora, bulan, pegunungan, pohon, dan kabin
 * di atas grid blok 8 px. Digambar sekali, tanpa animasi agar tidak memakan CPU.
 */
export function PixelScene() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const BLOCK = 8;
    const W = canvas.width / BLOCK;
    const H = canvas.height / BLOCK;
    let seed = 20261214;
    const random = (range: number) => {
      seed = (seed * 16807) % 2147483647;
      return Math.floor((seed / 2147483647) * range);
    };
    const rect = (x: number, y: number, w: number, h: number, color: string | CanvasGradient) => {
      ctx.fillStyle = color;
      ctx.fillRect(x * BLOCK, y * BLOCK, w * BLOCK, h * BLOCK);
    };

    const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, '#0a1220');
    sky.addColorStop(0.45, '#122239');
    sky.addColorStop(0.75, '#1d3b46');
    sky.addColorStop(1, '#24483f');
    rect(0, 0, W, H, sky);

    for (let x = 0; x < W; x += 1) {
      const top = 14 + 7 * Math.sin(x * 0.35) + 4 * Math.sin(x * 0.11 + 1);
      const beam = ctx.createLinearGradient(0, top * BLOCK - 90, 0, top * BLOCK + 20);
      beam.addColorStop(0, 'rgba(60,220,200,0)');
      beam.addColorStop(0.82, 'rgba(70,235,180,0.30)');
      beam.addColorStop(1, 'rgba(90,255,205,0.05)');
      rect(x, Math.max(0, top - 20), 1, 34, beam);
    }

    for (let i = 0; i < 90; i += 1) {
      const x = random(W);
      const y = random(Math.floor(H * 0.55));
      rect(x, y, 1, 1, i % 5 === 0 ? '#bff4ff' : 'rgba(220,240,255,0.5)');
    }

    for (const radius of [3, 2]) {
      rect(W - 12 - radius, 6 - radius, radius * 2, radius * 2, 'rgba(255,252,214,0.10)');
    }
    rect(W - 15, 6, 3, 3, '#efe9c4');
    rect(W - 14, 5, 2, 2, '#fffce6');

    const ridges: Array<[number, number, string, string]> = [
      [0, 34, '#42607f', '#2c4358'],
      [0, 46, '#33506c', '#22384f'],
      [8, 58, '#26405a', '#182c40'],
    ];
    for (const [offset, baseY, light, dark] of ridges) {
      for (let x = offset; x < W; x += 1) {
        const y = Math.floor(baseY + 5 * Math.sin(x * 0.21 + offset) + 3 * Math.sin(x * 0.53));
        rect(x, y, 1, 1, random(2) ? light : dark);
        for (let depth = 1; depth < 5; depth += 1) {
          rect(x, y + depth, 1, 1, depth < 3 ? dark : 'rgba(10,20,32,0.55)');
        }
      }
    }

    const trees: Array<[number, number, number]> = [
      [4, 44, 10], [12, 45, 14], [22, 43, 9], [31, 45, 16], [40, 44, 11], [49, 45, 13],
    ];
    for (const [x, baseY, height] of trees) {
      rect(x, baseY - height, 1, height, '#20303d');
      for (let layer = 0; layer < Math.floor(height / 3); layer += 1) {
        const width = 4 - layer;
        if (width <= 0) break;
        rect(x - width + 1, baseY - height + layer * 3, width * 2 - 1, 3, layer % 2 ? '#1b3b33' : '#22503f');
      }
    }

    const grassY = 46;
    rect(0, grassY, W, H - grassY, '#2b2620');
    for (let x = 0; x < W; x += 1) {
      rect(x, grassY, 1, 2, random(3) ? '#5f9440' : '#3f6a2f');
      rect(x, grassY + 2, 1, 1, '#7cb754');
      for (let y = grassY + 3; y < H; y += 1) {
        rect(x, y, 1, 1, random(4) % 2 ? '#3a3129' : '#2a241d');
      }
    }

    const cabinX = W - 30;
    const cabinY = grassY - 9;
    rect(cabinX, cabinY, 13, 9, '#4a3126');
    for (let y = cabinY; y < grassY; y += 2) {
      rect(cabinX, y, 13, 1, '#2f1f18');
      rect(cabinX, y + 1, 13, 1, '#6b4630');
    }
    for (let step = 0; step < 5; step += 1) {
      rect(cabinX - step + 2, cabinY - step * 2 - 2, 13 + step * 2, 2, step % 2 ? '#4b3226' : '#63422e');
    }
    rect(cabinX + 4, cabinY + 5, 4, 4, '#3a2219');
    rect(cabinX + 5, cabinY + 6, 2, 2, '#ffc257');
    rect(cabinX + 4, cabinY + 4, 4, 1, '#20140f');
    for (const [wx, wy] of [[cabinX + 1, cabinY + 3], [cabinX + 10, cabinY + 3]]) {
      rect(wx - 1, wy - 1, 3, 3, '#4a3126');
      rect(wx, wy, 1, 1, '#ffcb63');
    }
    rect(cabinX + 7, cabinY - 5, 3, 5, '#37272f');
    rect(cabinX + 7, cabinY - 6, 3, 1, 'rgba(200,220,240,0.25)');
    for (let puff = 0; puff < 4; puff += 1) {
      rect(cabinX + 7 + Math.floor(puff * puff * 0.4), cabinY - 8 - puff * 3, 4 + puff, 3, 'rgba(190,215,235,0.14)');
    }

    for (const [lx, ly] of [[4, grassY + 5], [14, grassY + 9], [26, grassY + 4], [41, grassY + 11]]) {
      rect(lx - 2, ly - 2, 3, 3, 'rgba(255,220,150,0.20)');
      rect(lx - 1, ly - 1, 1, 1, '#ffbb52');
      rect(lx, ly, 1, 1, '#ffe08a');
    }

    for (let i = 0; i < 22; i += 1) {
      const x = random(W);
      const y = grassY + 2 + random(H - grassY - 3);
      rect(x, y, 1, 1, 'rgba(255,220,150,0.35)');
    }
  }, []);

  return (
    <canvas
      ref={ref}
      className={styles.scene}
      width={480}
      height={256}
      aria-hidden="true"
    />
  );
}
