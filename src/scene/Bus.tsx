import { useRef } from "react";
import { horn } from "../horn";

const BODY = "M22 58q0-32 32-32h390q20 0 29 18l29 68q8 14 8 32v54q0 14-14 14H36q-14 0-14-14z";
const SEATS = [44, 112, 180, 248, 316];

function Wheel({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 216)`}>
      <circle r="34" fill="url(#tyre)" />
      <g data-part="wheel" className="wheel">
        <circle r="22" fill="#d9d6e8" />
        <path d="M0-20v40M-20 0h40M-14-14l28 28M14-14l-28 28" stroke="#6b6688" strokeWidth="4.5" />
        <circle r="7" fill="#ffc400" />
      </g>
    </g>
  );
}

export function Bus({ board }: { board: string }) {
  const hop = useRef<HTMLButtonElement>(null);
  const honk = () => {
    horn();
    hop.current?.dispatchEvent(new Event("honk", { bubbles: true }));
    hop.current?.animate(
      [{ translate: "0 0" }, { translate: "0 -7%" }, { translate: "0 0" }, { translate: "0 -3%" }, { translate: "0 0" }],
      { duration: 620, easing: "ease-out" },
    );
    hop.current?.querySelector(".beam")?.animate([{ opacity: 0.9 }, { opacity: 0.1 }, { opacity: 0.9 }, { opacity: "" }], { duration: 700 });
  };

  return (
    <div className="bus" data-part="bus" data-sky="lights">
      <button ref={hop} type="button" onClick={honk} aria-label="Sound the bus horn">
        <svg viewBox="0 0 540 260" role="presentation">
          <defs>
            <clipPath id="body"><path d={BODY} /></clipPath>
            <linearGradient id="beam"><stop stopColor="#fff3c4" stopOpacity=".85" /><stop offset="1" stopColor="#fff3c4" stopOpacity="0" /></linearGradient>
            <linearGradient id="sheen" x2="0" y2="1">
              <stop stopColor="#fff" stopOpacity=".5" />
              <stop offset=".1" stopColor="#fff" stopOpacity="0" />
              <stop offset=".55" stopColor="#0d0a22" stopOpacity="0" />
              <stop offset="1" stopColor="#0d0a22" stopOpacity=".5" />
            </linearGradient>
            <linearGradient id="pane" x2=".6" y2="1">
              <stop stopColor="#9cc4e4" />
              <stop offset=".45" stopColor="#3d4478" />
              <stop offset="1" stopColor="#1d1b3d" />
            </linearGradient>
            <radialGradient id="tyre"><stop offset=".62" stopColor="#0c0918" /><stop offset=".8" stopColor="#3a3454" /><stop offset="1" stopColor="#120e22" /></radialGradient>
            <radialGradient id="glow"><stop stopColor="#19e3d0" stopOpacity=".9" /><stop offset="1" stopColor="#19e3d0" stopOpacity="0" /></radialGradient>
          </defs>
          <ellipse cx="266" cy="246" rx="262" ry="11" fill="#0d0a22" opacity=".35" />
          <ellipse cx="266" cy="236" rx="290" ry="30" fill="url(#glow)" opacity="var(--lights)" />
          <path className="beam" d="M506 160l380-50v150L506 182z" fill="url(#beam)" opacity="var(--lights)" />
          <g data-part="body" className="chassis">
            <path d="M84 26V12h230v14M140 12v14M200 12v14M258 12v14" fill="none" stroke="#1e1353" strokeWidth="5" />
            <path d="M98 12V0h52v12zM206 12V-6h64v18z" fill="#19c2b8" />
            <path d="M156 12V-10h42v22z" fill="#8a66df" />
            <path d={BODY} fill="#f4442e" />
            <g clipPath="url(#body)">
              <path d="M22 122h138l-64 92H22z" fill="#3b1fa3" />
              <path d="M160 122h26l-64 92H96zM200 122h14l-64 92h-14z" fill="#19c2b8" />
              <path d="M372 214l70-92h86v92z" fill="#3b1fa3" />
              <path d="M352 214l70-92h12l-70 92z" fill="#19c2b8" />
              <path d="M22 118h500v15H22z" fill="#ffc400" />
              <path d="M22 26h500v5H22z" fill="#fff" opacity=".35" />
            </g>
            <g fill="#f4442e"><circle cx="120" cy="216" r="43" fill="#17132b" /><circle cx="410" cy="216" r="43" fill="#17132b" /></g>
            <path d={BODY} fill="url(#sheen)" />
            <text x="265" y="190" textAnchor="middle" className="graffiti">FRANK</text>
            {SEATS.map((x, i) => (
              <g key={x}>
                <rect x={x} y="60" width="60" height="50" rx="7" fill="url(#pane)" stroke="#17132b" strokeWidth="2.5" />
                <rect x={x} y="60" width="60" height="50" rx="7" fill="#ffd56e" opacity="var(--lights)" />
                {i !== 1 && <path d={`M${x + 12} 110q0-18 14-20a11 11 0 1 1 12 0q14 2 14 20z`} fill="#120e2b" opacity=".8" />}
                <path d={`M${x + 8} 66h16l-14 38h-6z`} fill="#fff" opacity=".16" />
              </g>
            ))}
            <path d="M386 60h52q8 0 11 8l20 42h-83z" fill="url(#pane)" stroke="#17132b" strokeWidth="2.5" />
            <path d="M400 110q0-18 14-20a11 11 0 1 1 12 0q14 2 14 20z" fill="#120e2b" opacity=".85" />
            <path d="M456 60q7 0 10 7l22 45h-12z" fill="#bfeaff" opacity=".85" />
            <rect x="44" y="33" width="286" height="22" rx="4" fill="#120e2b" />
            <text key={board} x="187" y="50.5" textAnchor="middle" className="led">{board}</text>
            <path d="M466 196h48q4 0 4 5t-4 5h-48z" fill="#17132b" />
            <ellipse cx="502" cy="170" rx="7" ry="12" fill="#fff3c4" />
            <path d="M22 158h7v24h-7z" fill="#ffb3a6" />
            <path d="M482 92l12-6v22l-8 2z" fill="#17132b" />
          </g>
          <Wheel x={120} />
          <Wheel x={410} />
        </svg>
      </button>
    </div>
  );
}
