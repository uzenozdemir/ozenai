// ─────────────────────────────────────────────────────────────────────────────
//  OzScan AI — Brand Logo Component
//  Used in: Navbar (guests), Sidebar (authenticated), Auth screens
// ─────────────────────────────────────────────────────────────────────────────

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export function Logo({ size = 'md', showText = true, className = '' }: LogoProps) {
  const iconSize = size === 'sm' ? 28 : size === 'md' ? 36 : 48;
  const textSize = size === 'sm' ? 'text-base' : size === 'md' ? 'text-lg' : 'text-2xl';
  const subSize  = size === 'sm' ? 'text-[9px]' : 'text-[10px]';

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Visual mark — premium SVG logo */}
      <div className="relative flex-shrink-0">
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Background */}
          <rect width="36" height="36" rx="10" fill="#0a0a0a" />
          {/* Outer scan ring */}
          <circle cx="18" cy="18" r="12" stroke="#00d980" strokeWidth="1.5" strokeOpacity="0.4" />
          {/* Mid scan ring */}
          <circle cx="18" cy="18" r="7" stroke="#00d980" strokeWidth="1.5" strokeOpacity="0.7" />
          {/* Center target */}
          <circle cx="18" cy="18" r="3" fill="#00d980" />
          {/* Crosshair lines */}
          <line x1="18" y1="3"  x2="18" y2="8"  stroke="#00d980" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="18" y1="28" x2="18" y2="33" stroke="#00d980" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="3"  y1="18" x2="8"  y2="18" stroke="#00d980" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="28" y1="18" x2="33" y2="18" stroke="#00d980" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        {/* Live pulse indicator */}
        <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-green-400 rounded-full animate-pulse" />
      </div>

      {/* Text */}
      {showText && (
        <div className="flex flex-col leading-none">
          <span className={`font-bold tracking-tight text-white ${textSize}`}>
            OzScan<span className="text-green-400">AI</span>
          </span>
          <span className={`text-zinc-500 font-medium tracking-widest uppercase ${subSize} mt-0.5`}>
            Intelligence
          </span>
        </div>
      )}
    </div>
  );
}
