import { memo, useLayoutEffect, useRef } from 'react';

const pixels: Record<string, string[]> = {
  A:['011110','110011','110011','111111','110011','110011','110011'],U:['110011','110011','110011','110011','110011','110011','011110'],R:['111110','110011','110011','111110','111100','110110','110011'],
  M:['1100011','1110111','1111111','1101011','1100011','1100011','1100011'],i:['11','00','11','11','11','11','11'],n:['00000','00000','11110','11011','11011','11011','11011'],e:['00000','00000','01110','11011','11111','11000','01111'],c:['00000','00000','01111','11000','11000','11000','01111'],r:['00000','00000','11011','11111','11000','11000','11000'],a:['00000','00000','01110','00011','01111','11011','01111'],f:['00111','01100','11111','01100','01100','01100','01100'],t:['01100','01100','11111','01100','01100','01100','00111'],u:['00000','00000','11011','11011','11011','11011','01111'],
  b:['11000','11000','11110','11011','11011','11011','11110'],C:['011110','110011','110000','110000','110000','110011','011110']
};

/** Lebar kanvas mengikuti glyph supaya teks apa pun tetap rapat. */
function width(text: string): number {
  let total = 0;
  for (const letter of text) total += letter === ' ' ? 4 : (pixels[letter]?.[0].length ?? 0) + 1;
  return Math.max(total - 1, 1);
}

export const PixelText = memo(function PixelText({ text }: { text: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    let x = 0;
    let green = false;
    for (const letter of text) {
      if (letter === ' ') {
        green = true;
        x += 4;
        continue;
      }
      const glyph = pixels[letter];
      if (!glyph) continue;
      for (const offset of [1, 0]) {
        ctx.fillStyle = offset ? (green ? '#458340' : '#8796ad') : (green ? '#adf683' : '#f8fbff');
        glyph.forEach((row, y) => {
          for (let col = 0; col < row.length; col++) {
            if (row[col] === '1') ctx.fillRect(x + col, y + offset, 1, 1);
          }
        });
      }
      x += glyph[0].length + 1;
    }
  }, [text]);
  return <canvas ref={canvas} width={width(text)} height={8} aria-hidden="true" />;
});

export const Sprite = memo(function Sprite() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs>
        <symbol id="block" viewBox="0 0 20 22"><path fill="#93623c" d="M0 5 10 0l10 5v12l-10 5-10-5z"/><path fill="#623c2c" d="M10 10 20 5v12l-10 5z"/><path fill="#c08855" d="M1 11h2v2H1zm3 4h2v2H4zm3-2h2v2H7zm0 5h2v1H7z"/><path fill="#422a23" d="M15 15h2v2h-2zm-4-1h3v2h-3zm7-3h2v2h-2z"/><path fill="#559734" d="M0 5 10 9v5l-2-1v-2H6v2H4v-3H2v1H0z"/><path fill="#356b34" d="m10 10 10-5v5h-2V9h-2v3h-2v-1h-2v3h-2z"/><path fill="#98db59" d="M0 5 10 0l10 5-10 5z"/><path fill="#70b345" d="M4 4h3v1H4zm6-2h2v2h-2zm-1 4h4v2H9zm6-1h2v1h-2z"/><path fill="#c6f87f" d="M1 5h2v1H1zm6-3h2v1H7zm0 4h2v1H7z"/></symbol>
        <symbol id="face" viewBox="0 0 16 16"><path fill="#2f7467" d="M0 0h16v16H0z"/><path fill="#88db9c" d="M0 0h16v2H0zm0 2h2v12H0z"/><path fill="#4a2d25" d="M2 2h12v12H2z"/><path fill="#ad6742" d="M2 6h12v8H2z"/><path fill="#f4b779" d="M2 6h11v6H2z"/><path fill="#78422b" d="M2 3h5v2h2v2H6V6H4v1H2zm9 1h3v4h-2V6h-1z"/><path fill="#fff8ec" d="M2 8h4v2H2zm8 0h4v2h-4z"/><path fill="#304053" d="M4 8h2v2H4zm6 0h2v2h-2z"/><path fill="#c87852" d="M7 10h2v2H7z"/><path fill="#633a32" d="M6 12h4v1H6z"/><path fill="#56a87f" d="M2 14h12v2H2z"/></symbol>
        <symbol id="stop" viewBox="0 0 16 16"><path fill="#9c353a" d="M4 0h8v2h2v2h2v8h-2v2h-2v2H4v-2H2v-2H0V4h2V2h2z"/><path fill="#ff7773" d="M4 0h8v2h2v2h1v7h-2v2h-2v1H4v-1H2v-2H0V4h2V2h2z"/><path fill="#ffb19f" d="M4 0h8v1H4zM2 2h2v2H2zM0 4h2v7H0z"/><path fill="#bd3c42" d="M3 7h10v4H3z"/><path fill="#fff4e9" d="M3 6h10v3H3z"/></symbol>
        <symbol id="book" viewBox="0 0 16 16"><path fill="#24668a" d="M1 4h2V3h2V2h2V1h2V0h2v2h2v2h2v2h1v5h-2v1h-2v1h-2v1H8v1H6v1H4v-2H2v-2H0V5h1z"/><path fill="#deebdf" d="M1 8h2v1h2v2h2v-1h2V9h2V8h2V7h2v3h-2v1h-2v1H9v1H7v1H5v-1H3v-2H1z"/><path fill="#68caed" d="M0 5h2V4h2V3h2V2h2V1h2V0h1v2h2v2h2v2h-2v1h-2v1H9v1H7v1H5V9H3V7H0z"/><path fill="#b7f5ff" d="M2 5h2V4h2V3h2V2h2v1H8v1H6v1H4v1H2z"/><path fill="#e89b50" d="M10 9h2v6h-1v-1h-1z"/></symbol>
        <symbol id="clock" viewBox="0 0 16 16"><path fill="#b77533" d="M4 0h8v2h2v2h2v8h-2v2h-2v2H4v-2H2v-2H0V4h2V2h2z"/><path fill="#ffce58" d="M4 0h8v2h2v2h2v6h-2v2h-2v2H4v-1H2v-2H0V4h2V2h2z"/><path fill="#ffefab" d="M4 0h8v1H4zM2 2h2v2H2zM0 4h1v6H0z"/><path fill="#37445d" d="M5 2h6v2h2v2h1v4h-2v2h-2v1H6v-1H4v-2H2V5h2V4h1z"/><path fill="#98c7fc" d="M4 5h2V4h5v1h2v3H3V5z"/><path fill="#fff6db" d="M7 3h2v4h3v2H7z"/></symbol>
        <symbol id="grid" viewBox="0 0 24 24"><path d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z"/></symbol>
        <symbol id="users" viewBox="0 0 24 24"><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M16 4a4 4 0 0 1 0 7m2 3q4 1 4 6"/></symbol>
        <symbol id="ban" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/></symbol>
        <symbol id="terminal" viewBox="0 0 24 24"><path d="m4 5 7 7-7 7m9-1h8"/></symbol>
        <symbol id="upload" viewBox="0 0 24 24"><path d="M12 15V3m-5 5 5-5 5 5M3 15v5h18v-5"/></symbol>
        <symbol id="copy" viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="13" rx="1"/><path d="M15 5V3H3v12h2"/></symbol>
        <symbol id="chip" viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="1"/><path d="M9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/></symbol>
        <symbol id="next" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></symbol>
        <symbol id="pin" viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.7"/></symbol>
        <symbol id="signal" viewBox="0 0 18 16"><path fill="currentColor" stroke="none" d="M0 12h3v4H0zm5-4h3v8H5zm5-4h3v12h-3zm5-4h3v16h-3z"/></symbol>
        <symbol id="refresh" viewBox="0 0 24 24"><path d="M21 10a9 9 0 1 0-1.8 7M21 4v6h-6"/></symbol>
        <symbol id="check" viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"/></symbol>
        <symbol id="close" viewBox="0 0 24 24"><path d="m5 5 14 14M5 19 19 5"/></symbol>
        <symbol id="menu" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></symbol>
        <symbol id="alert" viewBox="0 0 24 24"><path d="M12 3 1 21h22zM12 10v4m0 3v.3"/></symbol>
        <symbol id="ram" viewBox="0 0 24 24"><path d="M2 6h20v11H2zM6 10v3m4-3v3m4-3v3m4-3v3M5 17v2m5-2v2m4-2v2m5-2v2"/></symbol>
        <symbol id="disk" viewBox="0 0 24 24"><path d="m2 13 4-9h12l4 9v7H2zm0 0h20M6 16.5h1m4 0h1"/></symbol>
        <symbol id="music" viewBox="0 0 24 24"><path d="M8 17V5l12-2v12M8 9l12-2"/><ellipse cx="5" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/></symbol>
        <symbol id="pause" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M5 4h5v16H5zm9 0h5v16h-5z"/></symbol>
        <symbol id="play" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M6 3v18l14-9z"/></symbol>
        <symbol id="lock" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></symbol>
      </defs>
    </svg>
  );
});

type IconName = 'block' | 'face' | 'stop' | 'book' | 'clock' | 'grid' | 'users' | 'ban' | 'terminal'
  | 'upload' | 'copy' | 'chip' | 'next' | 'pin' | 'signal' | 'refresh' | 'check' | 'close' | 'alert'
  | 'ram' | 'disk' | 'music' | 'pause' | 'play' | 'lock' | 'menu';

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={className} width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor"
      strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round">
      <use href={`#${name}`} />
    </svg>
  );
}
