/** Line icons, drawn here so the UI carries no emoji and no icon font. */

interface IconProps {
  size?: number;
}

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export function IconCamera({ size = 20 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M3 8.5h3.2L8 6h8l1.8 2.5H21v10.5H3z" />
      <circle cx="12" cy="13.5" r="3.4" />
    </svg>
  );
}

export function IconSquare({ size = 20 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M4 4h6v16H4zM14 4h6v16h-6z" />
    </svg>
  );
}

export function IconDroplet({ size = 20 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M12 3.5 6.8 10a7 7 0 1 0 10.4 0z" />
    </svg>
  );
}

export function IconLayers({ size = 20 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M12 3.5 3.5 8l8.5 4.5L20.5 8z" />
      <path d="M4 12.5 12 17l8-4.5M4 17 12 21.5 20 17" />
    </svg>
  );
}

export function IconSliders({ size = 20 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M4 7h9M17 7h3M4 17h4M12 17h8" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </svg>
  );
}

export function IconHelp({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .9-1 1.6v.4" />
      <path d="M12 17.2h.01" />
    </svg>
  );
}

export function IconClose({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
