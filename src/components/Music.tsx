import { useState } from 'react';
import { Icon } from './Icons';
import shared from '../styles/shared.module.css';
import styles from './Music.module.css';

const ALBUMS = [
  {
    id: 'alpha',
    title: 'Minecraft — Volume Alpha',
    year: '2011',
    note: 'Key · Door · Subwoofer Lullaby · Living Mice · Mice on Venus · Sweden · Wet Hands.',
    set: 'https://soundcloud.com/c418/sets/minecraft-volume-alpha-4',
    colour: 'a8ec78',
  },
  {
    id: 'beta',
    title: 'Minecraft — Volume Beta',
    year: '2013',
    note: 'Ki · Aria Math · Taswell · Dreiton · Beginning 2 · The End · Chirp.',
    set: 'https://soundcloud.com/c418/sets/minecraft-volume-beta-2',
    colour: '83cafa',
  },
] as const;

const ELSEWHERE = [
  { label: 'Spotify — Volume Alpha', href: 'https://open.spotify.com/album/1TtdtRpeNYliHviOnhWdL7' },
  { label: 'Spotify — Volume Beta', href: 'https://open.spotify.com/album/0cJydohrKIIwzRLJqZUfxK' },
  { label: 'Apple Music — Volume Alpha', href: 'https://music.apple.com/id/album/minecraft-volume-alpha/1867885113' },
  { label: 'Bandcamp milik C418', href: 'https://c418.bandcamp.com/album/minecraft-volume-alpha' },
];

/**
 * Pemutar resmi C418. Tidak ada berkas audio di repo: widget SoundCloud memutar
 * daftar album yang diunggah pemilik hak cipta, jadi kredit tetap di sana.
 */
export function Music() {
  const [album, setAlbum] = useState<(typeof ALBUMS)[number]>(ALBUMS[0]);
  const src = `https://w.soundcloud.com/player/?url=${encodeURIComponent(album.set)}&color=%23${album.colour}&auto_play=false&hide_related=true&show_comments=false&show_teaser=false&visual=false`;

  return (
    <section className={styles.music} aria-labelledby="music-title">
      <div className={styles.head}>
        <div>
          <h2 id="music-title"><Icon name="music" />Musik Minecraft</h2>
          <p>Lagu asli C418 dari akun resminya. Pemutar dimuat dari SoundCloud saat kamu menekan putar.</p>
        </div>
        <span className={shared.tag}>C418</span>
      </div>

      <div className={styles.albums} role="group" aria-label="Pilih album">
        {ALBUMS.map(item => (
          <button key={item.id} type="button" aria-pressed={item.id === album.id}
            className={item.id === album.id ? styles.on : undefined} onClick={() => setAlbum(item)}>
            {item.title}<span>{item.year}</span>
          </button>
        ))}
      </div>

      <p className={styles.note}>{album.note}</p>

      <div className={styles.frame}>
        <iframe
          key={src}
          title={`Pemutar SoundCloud ${album.title} oleh C418`}
          src={src}
          height={400}
          loading="lazy"
          allow="autoplay"
        />
      </div>

      <div className={styles.footer}>
        <a href={album.set} target="_blank" rel="noreferrer noopener">Buka album penuh di SoundCloud <Icon name="next" /></a>
      </div>
      <ul className={styles.links}>
        {ELSEWHERE.map(link => (
          <li key={link.href}><a href={link.href} target="_blank" rel="noreferrer noopener">{link.label}</a></li>
        ))}
      </ul>
      <p className={styles.credit}>Musik © C418. Situs ini hanya menanam pemutar resmi dan tidak menyimpan salinan audio.</p>
    </section>
  );
}
