import type { CSSProperties, ReactNode } from 'react';
const paths = {
  sprout: 'M12 21v-7C12 8 16 4 22 4c0 6-4 10-10 10M12 17C12 11 8 8 2 8c0 6 4 9 10 9',
  list: 'M3 6h18M3 12h18M3 18h18',
  moon: 'M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  account: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0',
  camera:
    'M3 6h4l2-3h6l2 3h4q1 0 1 2v11q0 2-2 2H4q-2 0-2-2V8q0-2 1-2ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  Home: 'M3 10 12 3l9 7v9q0 2-2 2h-4v-7H9v7H5q-2 0-2-2z',
  Goals: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.01',
  Vision: 'M12 2Q13.5 10.5 22 12Q13.5 13.5 12 22Q10.5 13.5 2 12Q10.5 10.5 12 2ZM19 2v5M16.5 4.5h5',
  pin: 'M15 3l6 6-3 1-5 5v4l-8-8h4l5-5zM9 15l-6 6',
  chain:
    'M10 13a4.5 4.5 0 0 0 6.5 0l4-4a4.5 4.5 0 0 0-6.5-6.2L12 5M14 11a4.5 4.5 0 0 0-6.5 0l-4 4a4.5 4.5 0 0 0 6.5 6.2l2-2.2',
  arrange: 'M4 4h6v8H4zM14 4h6v4h-6zM4 16h6v4H4zM14 12h6v8h-6z',
  Memories: 'M6 3h12q2 0 2 2v14q0 2-2 2H6q-2 0-2-2V5q0-2 2-2M8 9h8m-8 5h5',
  Progress: 'M4 20v-6m5 6V8m5 12V4m5 16V10',
  custom:
    'M3 6h4m4 0h10M3 18h10m4 0h4M7 6a2 2 0 1 0 4 0 2 2 0 0 0-4 0m6 12a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  add: 'M12 5v14M5 12h14',
  check: 'M4 12l5 5L20 6',
  close: 'M5 5l14 14M5 19 19 5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  pencil: 'M4 15 16 3q2-2 5 4L9 19l-6 2 1-6ZM14 5l5 5M4 15l5 4',
  drop: 'M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13Z',
  save: 'M6 3h12q1 0 1 1v17l-7-5-7 5V4q0-1 1-1Z',
  up: 'M5 15l7-7 7 7',
  down: 'M5 9l7 7 7-7',
  arrow: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  play: 'M7 4l12 8-12 8z',
  stop: 'M6 6h12v12H6z',
  sound: 'M4 10v4m4-8v12m4-15v18m4-14v10m4-7v4',
  pause: 'M8 5v14M16 5v14',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
};

export function Icon({ name, size = 21 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth={name === 'Progress' ? 3.3 : 2.2}
      fill="none"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Art({ icon: i }: { icon: number }) {
  return (
    <span
      className={'clay icon-' + i}
      aria-hidden
      style={{ '--x': ((i % 4) * 100) / 3 + '%', '--y': Math.floor(i / 4) * 50 + '%' } as CSSProperties}
    />
  );
}
export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="head">
      <h2>{title}</h2>
      <div className="row">{children}</div>
    </div>
  );
}
