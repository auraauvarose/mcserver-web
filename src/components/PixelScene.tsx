import { memo, useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { Icon } from './Icons';
import { useT } from '../lib/useT';
import styles from './PixelScene.module.css';

function landscape(ctx: CanvasRenderingContext2D) {
  let seed = 127;
  const rand = (n: number) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed / 2147483647) * n);
  };
  function rect(x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  }
  const sky=ctx.createLinearGradient(0,0,0,84);
  ['#0e1837','#163369','#28799b','#82ccbf','#ffca99'].forEach((v,i)=>sky.addColorStop(i/4,v));
  rect(0,0,528,112,sky);
  for(let x=0;x<528;x+=2){
    const y=26+13*Math.sin(x*.035)+8*Math.sin(x*.068+1);
    const light=ctx.createLinearGradient(0,y-30-rand(13),0,y+5);
    light.addColorStop(0,'#41dcce00');light.addColorStop(.84,'#37eead78');light.addColorStop(1,'#56ffc902');
    rect(x,0,2,65,light);
  }
  for(let i=0;i<180;i++){const x=rand(528),y=rand(51);rect(x,y,1,1,['#c3f3ff','#ffffff88','#e3f4ff55'][rand(3)]);if(i%19===0){rect(x-1,y,3,1,'#c2ffff80');rect(x,y-1,1,3,'#c2ffff80')}}
  for(const r of [14,10,7])rect(350-r,23-r,r*2,r*2,r===7?'#fffdd8':'#c1f8ff19');
  rect(344,25,3,2,'#ecedc8');rect(347,27,2,2,'#ecedc8');rect(353,19,2,2,'#ecedc8');
  for(let i=0;i<22;i++){const x=rand(528),y=30+rand(30);rect(x,y,10+rand(46),2,'#e4eaff35');rect(x+5,y-2,10+rand(19),2,'#e4eaff26')}
  function ridge(points: number[][], base: string, shade: string, snow: boolean) {
    for(let j=1;j<points.length;j++){
      const [a,b]=points[j-1], [end,top]=points[j];
      for(let x=a;x<end;x+=3){const y=Math.floor((b+(top-b)*(x-a)/(end-a))/3)*3+rand(2)*2;
        rect(x,y,3,88-y,b>top?base:shade);if(y<43 && snow)rect(x,y,3,2+rand(6),b>top?'#c0d9e9':'#7899ba');
        if(rand(2))rect(x,y+4+rand(10),3,3+rand(10),'#14234529');
      }
    }
  }
  ridge([[0,50],[159,26],[240,58],[285,23],[309,47],[324,40],[360,66],[396,30],[420,50],[465,21],[528,53]],'#577fa3','#405988',true);
  ridge([[0,52],[216,65],[252,41],[309,68],[327,56],[366,73],[420,51],[450,51],[510,37],[528,41]],'#32597c','#233e66',false);
  function spruce(x: number, y: number, h: number, dark: string, leaf: string) {
    rect(x-1,y-h,2,h,dark);
    for(let i=2;i<h-3;i+=3){const w=Math.floor(i*.25)-(i%4===0?1:0);rect(x-w,y-h+i,w*2+1,3,dark);rect(x-w,y-h+i,w+1,1,leaf)}
  }
  for(let x=0;x<528;x+=4){const h=6+rand(13);spruce(x,76+rand(4),h,'#19364d','#24546a')}
  rect(0,76,528,36,'#246482');rect(0,79,528,33,'#235173');rect(0,89,528,23,'#1b3f59');
  for(let i=0;i<180;i++)rect(230+rand(208),76+rand(36),2+rand(18),1,['#4899a880','#82c3bd75','#11294c80'][rand(3)]);
  for(let i=0;i<18;i++)rect(343+rand(12)-rand(i),77+rand(26),2+rand(10),1,'#a4edcfbb');
  for(let x=0;x<528;x+=7){if(x>293 && x<381)continue;const y=76+rand(6);spruce(x,y,13+rand(25),'#11293b','#215066')}
  function grass(x: number, y: number, w: number) {
    rect(x,y,w,112-y,'#372d36');
    for(let i=0;i<w*2;i++)rect(x+rand(w),y+rand(112-y),2+rand(4),2+rand(3),['#533b38','#282531','#664737','#191f2a'][rand(4)]);
    rect(x,y,w,4,'#326642');rect(x,y,w,2,'#78b94f');
    for(let i=0;i<w;i++){const a=x+rand(w);rect(a,y+rand(4),2,1+rand(3),['#509643','#214b38','#518842'][rand(3)]);if(!rand(6))rect(a,y-rand(4),1,4,'#72b84e')}
  }
  grass(367,88,161);grass(386,82,142);grass(416,78,112);
  for(const [x,h] of [[462,60],[478,47],[500,75],[387,48],[398,34]])spruce(x,78,h,'#10242e','#21533f');
  rect(398,54,50,26,'#583223');rect(427,53,24,25,'#342429');
  for(let y=57;y<79;y+=4){rect(398,y,31,2,'#9f5930');rect(430,y,21,2,'#603725')}
  for(const x of [398,425,448]){rect(x,55,4,25,'#342024');rect(x,55,1,25,'#845739')}
  rect(439,32,6,16,'#4f4150');rect(438,32,8,2,'#997a70');
  for(let i=0;i<9;i++){
    const x=392+i*2,y=55-2*i;
    rect(x,y,44-4*i,3,'#814325');rect(x+40-i*4,y,23+i*2,3,'#372938');
    rect(x+40-i*4,y,22+i*2,1,'#79513c');rect(x,y,5,4,'#362432');rect(x,y,4,1,'#d8934a');
    rect(x+36-i*4,y,5,4,'#362432');rect(x+36-i*4,y,4,1,'#a46635');
  }
  function windowAt(x: number, y: number) {
    rect(x-3,y-3,13,13,'#ffb62a29');
    rect(x-1,y-1,9,9,'#542b1b');
    rect(x,y,7,7,'#ffba42');
    rect(x,y,7,3,'#ffe395');
    rect(x+3,y,1,7,'#b25a23');
    rect(x,y+3,7,1,'#9d4e23');
  }
  windowAt(410,48);windowAt(404,63);windowAt(436,62);rect(415,62,8,18,'#341e1d');rect(416,63,6,16,'#a76533');rect(417,64,4,5,'#ffcd5c');rect(420,72,1,1,'#ffe58c');
  for(let i=0;i<4;i++)rect(414-i*4,79+i*2,10,2,i%2?'#a9855e':'#e3b35e');
  for(const x of [385,454,476]){rect(x,75,2,11,'#623d2f');rect(x-4,69,10,10,'#ffc44327');rect(x-1,72,4,5,'#fa8d27');rect(x,72,2,3,'#ffed82')}
  grass(456,87,72);grass(482,91,46);grass(0,83,285);grass(0,91,305);grass(0,99,324);grass(358,104,170);
  for(const [x,h] of [[237,93],[245,53],[271,60],[259,74],[281,38],[516,91],[493,67],[476,43]])spruce(x,95,h,'#091f28','#174134');
  for(let i=0;i<24;i++){const x=368+rand(160),y=98+rand(6);rect(x,y,1,105-y,'#519448');rect(x-1,y,3,2,['#ef9271','#f6d769','#cfec8c'][rand(3)])}
}

const lanterns = [385, 454, 476];
const lights = [[410,48], [404,63], [436,62]];

function atmosphere(ctx: CanvasRenderingContext2D, t: number) {
  ctx.clearRect(0, 0, 528, 112);
  for (let i = 0; i < 6; i++) {
    const p = (i + t * 1.28) % 6;
    ctx.fillStyle = `rgba(215, 239, 255, ${0.34 * (1 - p / 6)})`;
    ctx.fillRect(440 + Math.floor(p * p / 3), 28 - Math.floor(p * 4), 3 + Math.floor(p), 3);
  }
  for (let x = 220; x < 524; x += 2) {
    const y = 21 + 10 * Math.sin(x * .035 + t * .34) + 6 * Math.sin(x * .068 + t * .5);
    const intensity = 0.07 + 0.05 * Math.sin(x / 23 + t * .67);
    ctx.fillStyle = `rgba(81, 255, 199, ${intensity})`;
    ctx.fillRect(x, Math.round(y) - 15, 2, 15);
    ctx.fillRect(x, Math.round(y) - 6, 2, 6);
  }
  for (let i = 0; i < 30; i++) {
    const x = 220 + (i * 83) % 295;
    const y = 2 + (i * 13) % 22;
    ctx.fillStyle = `rgba(229, 253, 255, ${Math.max(0, Math.sin(t * 1.7 + i * 17)) * .9})`;
    ctx.fillRect(x, y, 1, 1);
  }
  for (let i = 0; i < 16; i++) {
    const wave = t * 1.9 + i * 13;
    ctx.fillStyle = `rgba(171, 244, 224, ${.22 + .2 * Math.sin(wave)})`;
    ctx.fillRect(324 + (i * 17) % 30 + Math.round(5 * Math.sin(wave)), 77 + (i * 7) % 26, 2 + i % 8, 1);
  }
  ctx.fillStyle = `rgba(255, 224, 122, ${.17 + .08 * Math.sin(t * 3.5)})`;
  for (const [x, y] of lights) ctx.fillRect(x - 2, y - 2, 11, 11);
  for (const x of lanterns) {
    const flicker = Math.round(Math.sin(t * 5 + x));
    ctx.fillRect(x - 3, 68 + flicker, 8, 10);
    ctx.fillRect(x, 70 + flicker, 2, 4);
  }
}

export const PixelScene = memo(function PixelScene() {
  const t = useT();
  const world = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);
  const inView = useInView(world);
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const ctx = world.current?.getContext('2d');
    if (ctx) landscape(ctx);
  }, []);

  useEffect(() => {
    const ctx = overlay.current?.getContext('2d');
    if (!ctx) return;
    atmosphere(ctx, elapsed.current);
    if (!inView || paused || reduce) return;
    let last = performance.now();
    let frame = requestAnimationFrame(draw);
    function draw(now: number) {
      if (ctx && now - last >= 1000 / 15) {
        elapsed.current += Math.min(now - last, 100) / 1000;
        last = now;
        atmosphere(ctx, elapsed.current);
      }
      frame = requestAnimationFrame(draw);
    }
    return () => cancelAnimationFrame(frame);
  }, [inView, paused, reduce]);

  const label = paused ? t('resumeAnim') : t('pauseAnim');
  return (
    <>
      <div className={styles.scene} aria-hidden="true">
        <canvas ref={world} width={528} height={112} />
        <canvas ref={overlay} width={528} height={112} />
      </div>
      {!reduce && (
        <button type="button" className={styles.toggle} aria-label={label} title={label} onClick={() => setPaused(!paused)}>
          <Icon name={paused ? 'play' : 'pause'} />
        </button>
      )}
    </>
  );
});
