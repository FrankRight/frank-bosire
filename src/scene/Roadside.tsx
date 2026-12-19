const CROWN: [number, number, number][] = [[-92, -176, 46], [-44, -222, 58], [22, -240, 62], [84, -204, 54], [112, -160, 38], [-12, -180, 64], [52, -166, 52], [-60, -152, 40]];
const SHINE: [number, number, number][] = [[-58, -238, 32], [6, -264, 36], [72, -224, 28], [-100, -188, 22], [24, -206, 26], [98, -172, 18]];

function Jacaranda({ x, size = 1 }: { x: number; size?: number }) {
  return (
    <g transform={`translate(${x} 400) scale(${size})`}>
      <ellipse cx="4" cy="3" rx="150" ry="9" fill="var(--bloom)" opacity=".75" />
      <path d="M-9 0c4-56 0-86-46-140M8 0c-6-70 10-104 62-150M0-60c-4-50-2-90 6-130" fill="none" stroke="var(--trunk)" strokeWidth="13" strokeLinecap="round" />
      <g className="sway">
        {CROWN.map(([cx, cy, r]) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={r} fill="var(--bloom)" />)}
        {SHINE.map(([cx, cy, r]) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={r} fill="var(--bloom-light)" />)}
      </g>
    </g>
  );
}

function Lamp({ x, stork = false }: { x: number; stork?: boolean }) {
  return (
    <g transform={`translate(${x} 400)`}>
      <path d="M0 0v-268q0-18 18-18h40" fill="none" stroke="var(--trunk)" strokeWidth="6" />
      <path d="M44-290h34l-4 9H48z" fill="var(--trunk)" />
      <path d="M48-280h26L128 0H-8z" fill="url(#lamplight)" opacity="var(--lights)" />
      {stork && (
        // A marabou stork, keeping an eye on the traffic.
        <g transform="translate(22 -288)">
          <path d="M-4 0v-24M5 0v-24" stroke="#d9cfc6" strokeWidth="2.5" />
          <path d="M-26-26q4-34 34-34 14 2 12 20-4 20-24 20z" fill="#3c3a52" />
          <path d="M8-32q12-6 12-24l-8-2q-10 8-8 26z" fill="#f4efea" />
          <g className="peck">
            <path d="M14-56q12-10 6-24" fill="none" stroke="#e9a08f" strokeWidth="6" strokeLinecap="round" />
            <circle cx="20" cy="-84" r="6.5" fill="#e9a08f" />
            <path d="M24-88l28 12-28 2z" fill="#d8c7a0" />
          </g>
        </g>
      )}
    </g>
  );
}

function Shop({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 400)`}>
      <path d="M0 0v-112h150V0z" fill="#17805a" />
      <path d="M14-18v-58h92v58z" fill="#10233a" />
      <path d="M14-18v-58h92v58z" fill="#ffd27a" opacity="var(--lights)" />
      <path d="M24-18v-20h12v20M44-18v-28h10v28M62-18v-16h16v16M86-18v-24h10v24" fill="#f4442e" />
      <path d="M118 0v-78h24V0z" fill="#0f5e42" />
      <path d="M-10-84l10-30h150l10 30z" fill="#fff" />
      {[0, 2, 4].map((i) => <path key={i} d={`M${-10 + i * 28.3}-84l${3.5 + 0}-30h25l3 30z`} fill="#f4442e" />)}
      <path d="M22-114v-26h106v26z" fill="#ffc400" />
      <text x="75" y="-120" textAnchor="middle" fontSize="20" fontWeight="800" fill="#1e1353">SHOP</text>
    </g>
  );
}

export function Roadside() {
  return (
    <svg viewBox="0 0 1900 420" role="presentation">
      <defs>
        <linearGradient id="lamplight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe6a3" stopOpacity=".65" />
          <stop offset="1" stopColor="#ffe6a3" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Small, so the B in the name can be read */}
      <Jacaranda x={190} size={0.45} />
      <Lamp x={480} stork />
      <Jacaranda x={760} size={0.78} />
      <Shop x={960} />
      <Jacaranda x={1330} size={1.12} />
      <Lamp x={1610} />
      <path d="M0 420v-20q60-10 120-4t130-2 150 4 170-4 160 4 190-4 180 2 200-2 190 4 170-4 240 6v20z" fill="var(--grass)" />
    </svg>
  );
}
