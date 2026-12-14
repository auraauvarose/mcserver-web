import type { SVGProps } from 'react';

/**
 * Ikon ditulis sendiri dengan bentuk tebal dan sudut tajam supaya sejalan
 * dengan tema blok, bukan set ikon garis tipis bawaan.
 */
const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'square' as const,
  strokeLinejoin: 'miter' as const,
  'aria-hidden': true,
  focusable: false,
};

type IconProps = SVGProps<SVGSVGElement>;

export function IconCube(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3 21 7.5v9L12 21 3 16.5v-9z" />
      <path d="M3 7.5 12 12l9-4.5M12 12v9" />
    </svg>
  );
}

export function IconUsers(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 20v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2" />
      <path d="M9 7.5a3.2 3.2 0 1 0 6.4 0 3.2 3.2 0 0 0-6.4 0z" />
    </svg>
  );
}

export function IconBan(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3.5 20.5 12 12 20.5 3.5 12z" />
      <path d="m7 7 10 10" />
    </svg>
  );
}

export function IconConsole(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M3 5h18v14H3z" />
      <path d="m7 9 3 3-3 3M13 15h5" />
    </svg>
  );
}

export function IconCpu(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M6 6h12v12H6z" />
      <path d="M10 10h4v4h-4zM9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3" />
    </svg>
  );
}

export function IconDisk(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 5h16v14H4z" />
      <path d="M4 12h16M8 16h2M16 8h2" />
    </svg>
  );
}

export function IconNetwork(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 21V9" />
      <path d="m6 14 6-6 6 6" />
      <path d="M5 4h14" />
    </svg>
  );
}

export function IconClock(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z" />
      <path d="M12 7v5.5l4 2" />
    </svg>
  );
}

export function IconCopy(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M9 9h11v11H9z" />
      <path d="M15 5H4v11h2" />
    </svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="m4 12.5 5.5 5.5L20 6" />
    </svg>
  );
}

export function IconSearch(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z" />
      <path d="m15.5 15.5 4.5 4.5" />
    </svg>
  );
}

export function IconAlert(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3.5 21 20H3z" />
      <path d="M12 10v4.5M12 17.5v.5" />
    </svg>
  );
}

export function IconSpin(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 4.5a7.5 7.5 0 1 1-6.6 3.9" />
      <path d="M4 4v4.5h4.5" />
    </svg>
  );
}

export function IconLink(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M10 14a4 4 0 0 1 0-5.6l2.4-2.4a4 4 0 0 1 5.6 5.6L16.5 13" />
      <path d="M14 10a4 4 0 0 1 0 5.6L11.6 18A4 4 0 0 1 6 12.4L7.5 11" />
    </svg>
  );
}

export function IconShield(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3 19 6v6c0 4-3 7.4-7 9-4-1.6-7-5-7-9V6z" />
      <path d="m9 12 2.2 2.2L15 10.5" />
    </svg>
  );
}

export function IconServer(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 5h16v6H4zM4 13h16v6H4z" />
      <path d="M8 8h.5M8 16h.5M12 8h6M12 16h6" />
    </svg>
  );
}
