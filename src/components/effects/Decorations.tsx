/** Hand-drawn SVG birthday decorations: cake, balloons, roses and fairy lights. */
export function Cake({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 220" className={className} role="img" aria-label="Birthday cake with glowing candles">
      <defs>
        <linearGradient id="tier" x1="0" x2="1"><stop offset="0" stopColor="#5b0b1f" /><stop offset=".45" stopColor="#b01d3c" /><stop offset="1" stopColor="#4a0818" /></linearGradient>
        <linearGradient id="icing" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fffaf0" /><stop offset="1" stopColor="#f0d9b0" /></linearGradient>
        <radialGradient id="halo"><stop offset="0" stopColor="#ffd98a" stopOpacity=".9" /><stop offset="1" stopColor="#ffb347" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="120" cy="206" rx="112" ry="10" fill="#e8c37a" opacity=".8" />
      <rect x="32" y="140" width="176" height="64" rx="10" fill="url(#tier)" />
      <path d="M32 150q0-10 10-10h156q10 0 10 10v8q-11 16-22 0-11 14-22 0-11 18-22 0-11 12-22 0-11 17-22 0-11 13-22 0-11 16-22 0-11 12-22 0z" fill="url(#icing)" />
      <rect x="62" y="90" width="116" height="52" rx="9" fill="url(#tier)" />
      <path d="M62 100q0-10 10-10h96q10 0 10 10v6q-10 15-19 0-10 13-20 0-9 16-19 0-10 12-19 0-10 15-20 0-9 12-19 0z" fill="url(#icing)" />
      {[46, 74, 102, 130, 158, 186].map((x) => <circle key={x} cx={x + 4} cy="184" r="3.4" fill="#e8c37a" />)}
      {[88, 120, 152].map((x, i) => (
        <g key={x}>
          <rect x={x - 3} y="56" width="6" height="35" rx="2" fill="#fbe7b8" />
          <path d={`M${x - 3} 66l6-5M${x - 3} 78l6-5`} stroke="#b01d3c" strokeWidth="2" />
          <circle cx={x} cy="42" r="22" fill="url(#halo)" className="flame-halo" />
          <path d={`M${x} 26c9 12 8 24 0 26-8-2-9-14 0-26z`} fill="#ffc55c" className="flame" style={{ animationDelay: `${i * 0.23}s` }} />
          <path d={`M${x} 38c4 6 3 11 0 12-3-1-4-6 0-12z`} fill="#fff4d6" />
        </g>
      ))}
    </svg>
  );
}

export function Rose({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <path d="M14 76C30 74 40 66 46 58 40 80 28 86 14 76zM88 74C72 74 62 68 55 58 60 82 74 86 88 74z" fill="#2f5136" />
      <circle cx="50" cy="45" r="30" fill="#7d0a22" />
      <path d="M22 40c6-22 36-30 52-12-14-6-32-2-38 10zM78 46c0 24-28 38-48 22 16 4 34-2 40-16zM30 56c-6-18 8-32 24-30-12 6-16 16-12 28z" fill="#b5142f" />
      <path d="M66 36c8 14-4 30-20 28 10-4 16-12 14-22zM40 42c2-10 18-13 22-2-8-3-14 0-15 8z" fill="#d62d48" />
      <path d="M44 47c1-7 12-8 13 0-1 7-10 8-12 3 3 2 7 0 6-3-1-3-5-3-7 0z" fill="#5c0517" />
    </svg>
  );
}

export function RoseCorner({ flip }: { flip?: boolean }) {
  return (
    <div className={`pointer-events-none absolute bottom-0 h-28 w-40 opacity-80 md:h-44 md:w-64 ${flip ? "right-0 -scale-x-100" : "left-0"}`} aria-hidden>
      <Rose className="absolute -bottom-6 -left-6 w-3/5" />
      <Rose className="absolute -bottom-8 left-1/3 w-2/5 rotate-45" />
      <Rose className="absolute bottom-1/4 -left-5 w-1/3 -rotate-12" />
    </div>
  );
}

/** colour, position, then the length in seconds of each balloon's own sway, rise and tilt, so no two move alike */
const BALLOONS = [["#a3112f", 28, 52, 7.9, 5.3, 6.7], ["#e8c37a", 78, 30, 9.7, 6.4, 8.3], ["#f3b6bd", 124, 62, 8.6, 4.7, 7.4]] as const;

export function Balloons({ className }: { className?: string }) {
  const timing = (seconds: number, i: number) => ({ animationDuration: `${seconds}s`, animationDelay: `${-seconds * (0.2 + i * 0.33)}s` });
  return (
    // the margin around the drawing is the room they drift in, so they are never clipped
    <svg viewBox="-14 -12 180 232" className={`pointer-events-none ${className ?? ""}`} aria-hidden>
      {BALLOONS.map(([c, x, y, sway, rise, tilt], i) => {
        const knot = { transformOrigin: `${x}px ${y + 33}px` };
        return (
          <g key={c} className="balloon-sway" style={timing(sway, i)}>
            <g className="balloon-rise" style={timing(rise, i)}>
              <g className="balloon-tilt" style={{ ...knot, ...timing(tilt, i) }}>
                {/* the string trails behind the balloon, swinging a beat later */}
                <path className="balloon-string" style={{ ...knot, ...timing(tilt * 0.8, i + 1) }} d={`M${x} ${y + 33}q-12 34 4 62t-6 62`} stroke="#fbe7b8" strokeOpacity=".55" fill="none" />
                <ellipse cx={x} cy={y} rx="24" ry="30" fill={c} opacity=".92" />
                <ellipse cx={x - 8} cy={y - 11} rx="5" ry="10" fill="#fff" opacity=".35" transform={`rotate(24 ${x - 8} ${y - 11})`} />
                <path d={`M${x} ${y + 29}l-4 6h8z`} fill={c} />
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

export function FairyLights() {
  return (
    <svg viewBox="0 0 1200 90" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 h-16 w-full md:h-20" aria-hidden>
      <path d="M0 6Q150 70 300 16T600 16T900 16T1200 6" stroke="#8a6a3a" strokeWidth="1.5" fill="none" />
      {Array.from({ length: 23 }, (_, i) => {
        const x = 25 + i * 52, u = (x % 300) / 300, y = 14 + Math.sin(u * Math.PI) * 32;
        return <g key={i} className="bulb" style={{ animationDelay: `${(i % 5) * 0.37}s` }}><circle cx={x} cy={y + 7} r="11" fill="#ffd98a" opacity=".18" /><circle cx={x} cy={y + 7} r="3.5" fill="#ffeabf" /></g>;
      })}
    </svg>
  );
}
