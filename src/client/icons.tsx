import React, { type ElementType } from 'react'

interface IconProps {
  name?: string
  size?: number
  strokeWidth?: number
  className?: string
}

const ICONS: Record<string, Array<[string, Record<string, unknown>]>> = {
  transfer: [
    [
      'path',
      {
        d: 'M4 9h15',
      },
    ],
    [
      'path',
      {
        d: 'm15 5 4 4-4 4',
      },
    ],
    [
      'path',
      {
        d: 'M20 15H5',
      },
    ],
    [
      'path',
      {
        d: 'm9 11-4 4 4 4',
      },
    ],
  ],
  send: [
    [
      'path',
      {
        d: 'm22 2-7 20-4-9-9-4Z',
      },
    ],
    [
      'path',
      {
        d: 'M22 2 11 13',
      },
    ],
  ],
  text: [
    [
      'path',
      {
        d: 'M4 7V5h16v2',
      },
    ],
    [
      'path',
      {
        d: 'M9 19h6',
      },
    ],
    [
      'path',
      {
        d: 'M12 5v14',
      },
    ],
  ],
  file: [
    [
      'path',
      {
        d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z',
      },
    ],
    [
      'path',
      {
        d: 'M14 2v6h6',
      },
    ],
  ],
  upload: [
    [
      'path',
      {
        d: 'M12 16V4',
      },
    ],
    [
      'path',
      {
        d: 'm7 9 5-5 5 5',
      },
    ],
    [
      'path',
      {
        d: 'M20 16v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3',
      },
    ],
  ],
  download: [
    [
      'path',
      {
        d: 'M12 4v12',
      },
    ],
    [
      'path',
      {
        d: 'm7 11 5 5 5-5',
      },
    ],
    [
      'path',
      {
        d: 'M5 20h14',
      },
    ],
  ],
  inbox: [
    [
      'rect',
      {
        x: 3,
        y: 4,
        width: 18,
        height: 16,
        rx: 3,
      },
    ],
    [
      'path',
      {
        d: 'M3 13h5l1.5 3h5L16 13h5',
      },
    ],
  ],
  refresh: [
    [
      'path',
      {
        d: 'M21 12a9 9 0 1 1-2.6-6.4',
      },
    ],
    [
      'path',
      {
        d: 'M21 3v6h-6',
      },
    ],
  ],
  check: [
    [
      'path',
      {
        d: 'm5 12 4 4L19 6',
      },
    ],
  ],
  x: [
    [
      'path',
      {
        d: 'm6 6 12 12M18 6 6 18',
      },
    ],
  ],
  edit: [
    [
      'path',
      {
        d: 'M12 20h9',
      },
    ],
    [
      'path',
      {
        d: 'M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z',
      },
    ],
  ],
  copy: [
    [
      'rect',
      {
        x: 9,
        y: 9,
        width: 11,
        height: 11,
        rx: 2,
      },
    ],
    [
      'path',
      {
        d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
      },
    ],
  ],
  lock: [
    [
      'rect',
      {
        x: 4,
        y: 11,
        width: 16,
        height: 10,
        rx: 2,
      },
    ],
    [
      'path',
      {
        d: 'M8 11V7a4 4 0 0 1 8 0v4',
      },
    ],
  ],
  alert: [
    [
      'path',
      {
        d: 'M12 9v4',
      },
    ],
    [
      'path',
      {
        d: 'M12 17h.01',
      },
    ],
    [
      'path',
      {
        d: 'M10.3 3.7 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z',
      },
    ],
  ],
  folder: [
    [
      'path',
      {
        d: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
      },
    ],
  ],
  smile: [
    [
      'circle',
      {
        cx: 12,
        cy: 12,
        r: 9,
      },
    ],
    [
      'path',
      {
        d: 'M9 10h.01',
      },
    ],
    [
      'path',
      {
        d: 'M15 10h.01',
      },
    ],
    [
      'path',
      {
        d: 'M8.5 14.5a4.5 4.5 0 0 0 7 0',
      },
    ],
  ],
}
export function Icon(props: IconProps) {
  const name = props.name || 'alert'
  const size = props.size || 18
  const shapes = ICONS[name] || ICONS.alert
  return (
    <svg
      className={'ld-icon' + (props.className ? ' ' + props.className : '')}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={props.strokeWidth || 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
    >
      {shapes.map((shape, index) =>
        React.createElement(shape[0] as ElementType, {
          key: index,
          ...shape[1],
        }),
      )}
    </svg>
  )
}
export function RadarArt() {
  return (
    <svg className="ld-radar" viewBox="0 0 120 88" aria-hidden>
      <circle cx={60} cy={44} r={35} fill="none" stroke="currentColor" strokeOpacity={0.16} />
      <circle cx={60} cy={44} r={24} fill="none" stroke="currentColor" strokeOpacity={0.25} />
      <circle cx={60} cy={44} r={13} fill="none" stroke="currentColor" strokeOpacity={0.38} />
      <path
        d="M60 44 86 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeOpacity={0.55}
      />
      <circle cx={83} cy={26} r={3.2} fill="currentColor" />
      <rect
        x={49}
        y={34}
        width={22}
        height={20}
        rx={5}
        fill="var(--dsw-alias-bg-layer-1)"
        stroke="currentColor"
        strokeWidth={2}
      />
      <path d="M54 42h12M54 47h7" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    </svg>
  )
}
