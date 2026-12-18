// Nairobi's skyline: the Ngong Hills behind KICC, Times Tower, UAP and Britam.
type Block = [x: number, width: number, height: number];

const FAR: Block[] = [[0, 70, 130], [84, 54, 190], [150, 90, 110], [262, 60, 210], [336, 84, 150], [470, 58, 180], [540, 96, 120], [700, 66, 200], [780, 60, 140], [968, 90, 170], [1090, 70, 225], [1172, 64, 130], [1290, 84, 185], [1388, 60, 120], [1500, 92, 205], [1610, 62, 150], [1690, 96, 175]];
const NEAR: Block[] = [[20, 92, 96], [128, 70, 150], [216, 104, 84], [340, 66, 172], [424, 96, 104], [760, 82, 128], [1104, 80, 110], [1310, 78, 140], [1526, 84, 92], [1626, 70, 158], [1712, 88, 78]];
const GROUND = 420;

const boxes = (blocks: Block[]) => blocks.map(([x, w, h]) => `M${x} ${GROUND}v${-h}h${w}v${h}z`).join("");

// Same "random" windows on every visit.
function windows(blocks: Block[], share: number, seed: number) {
  let s = seed;
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let d = "";
  for (const [x, w, h] of blocks)
    for (let wx = x + 9; wx < x + w - 12; wx += 15)
      for (let wy = GROUND - h + 12; wy < GROUND - 14; wy += 18) if (next() < share) d += `M${wx} ${wy}h7v9h-7z`;
  return d;
}

const LANDMARKS: Block[] = [[590, 60, 270], [866, 72, 290], [1016, 62, 270], [1212, 44, 250], [1424, 70, 235]];
const PANES = windows([...NEAR, ...LANDMARKS], 1, 3);
const LIT = windows([...NEAR, ...LANDMARKS], 0.46, 11);
const LIT_FAR = windows(FAR, 0.3, 29);

export function Skyline() {
  return (
    <svg viewBox="0 0 1800 420" role="presentation">
      <path d={boxes(FAR)} fill="var(--city-far)" />
      <path d={LIT_FAR} fill="#ffc86b" opacity="calc(var(--lights) * .5)" />
      <g fill="var(--city-near)">
        <path d={boxes(NEAR)} />
        <path d="M584 420V132h72v288zM562 104h116l-12 28h-92zM586 104v-14h68v14zM617 90V52h6v38z" />
        <path d="M690 420q-8-70 28-104 36 34 28 104z" />
        <path d="M858 420V118q44-44 88 0v302zM950 420V156h16v264z" />
        <path d="M1008 420V134l78-42v328z" />
        <path d="M1204 420l8-292 54-70v362zM1250 78V14h4v60zM1258 70V4h4v60z" />
        <path d="M1416 420V176h22v-30h42v30h22v244zM1457 146V92h5v54z" />
      </g>
      <path d="M598 140v280M612 140v280M628 140v280M642 140v280" stroke="var(--city-far)" strokeWidth="2" opacity=".55" />
      <path d={PANES} fill="#fff" opacity=".13" />
      <path d={LIT} fill="#ffdc8c" opacity="var(--lights)" />
      <g fill="#ff5a4a" opacity="var(--lights)">
        <circle cx="620" cy="50" r="4" className="blink" />
        <circle cx="1260" cy="4" r="4" className="blink" />
        <circle cx="1459.5" cy="90" r="4" className="blink" />
      </g>
    </svg>
  );
}

export function Hills() {
  return (
    <svg viewBox="0 0 2400 260" role="presentation">
      <path fill="var(--hill-far)" d="M0 260V172C110 150 180 92 262 90c62-2 84 40 134 38 52-2 74-62 150-64 70-2 96 54 156 52 58-2 88-40 156-38 82 2 104 62 206 74 236 26 436-30 636-18 200 14 400 54 700 38v88z" />
      <path fill="var(--hill-near)" d="M0 260v-52c200-40 380-34 560-10s360 20 540-12 380-40 600-8 420 44 700 30v52z" />
    </svg>
  );
}

export function Cloud({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 240 80" className={`cloud ${className}`} role="presentation">
      <path fill="#fff" d="M30 72a26 26 0 0 1 2-52 44 44 0 0 1 78-8 34 34 0 0 1 56 14 24 24 0 0 1 44 12 18 18 0 0 1-2 34z" />
    </svg>
  );
}
