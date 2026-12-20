export const BRAND_EMBLEM_VIEWBOX = '0 0 48 48';

interface LogoMarkProps {
  className?: string;
  strokeColor?: string;
}

export function LogoMark({ className = 'w-7 h-7', strokeColor = '#C5A46D' }: LogoMarkProps) {
  return (
    <svg
      viewBox={BRAND_EMBLEM_VIEWBOX}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M14 40c0-7.6 1.8-13.2 5.4-17.8 2.2-2.7 3.7-5.6 4.5-8.7l1.9 1.9c.9.9 2.2 1.3 3.5 1l2.8-.6c1.2-.2 2.4.4 2.7 1.6.4 1.2-.2 2.4-1.3 3l-3.9 2c-1.5.8-2.4 2.5-2 4.2l1 4.9c.5 2.7 2.2 5 4.5 6.4L36 39v1H14Z"
        stroke={strokeColor}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.2 19.5c-1.3 2.5-2.1 5.6-2.2 9.4"
        stroke={strokeColor}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.7"
      />
      <circle cx="29.2" cy="18.6" r="1.1" fill={strokeColor} />
    </svg>
  );
}
