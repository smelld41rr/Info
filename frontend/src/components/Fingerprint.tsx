// Decorative ridges and a deterministic field of hexadecimal characters.
export function Fingerprint() {
  return (
    <svg className="fingerprint" viewBox="0 0 500 240" aria-hidden="true" fill="none">
      <g fontSize="10" fontFamily="monospace" fill="currentColor">
        {Array.from({ length: 32 }, (_, i) => (
          <text key={i} x={i * 16} y={-70 + i * 37 % 70}
            writingMode="vertical-rl" letterSpacing="5" opacity={0.09 + (i * 13 % 5) / 18}>
            {Math.imul(0x3a49f, i + 91).toString(16).repeat(4)}
          </text>
        ))}
      </g>
      <g stroke="currentColor" transform="translate(270 120)">
        <path d="M-93 -66v-24h24m138 0h24v24m0 132v24h-24m-138 0h-24v-24" strokeWidth="2"/>
        <path d="M-106 0H106M0 -104v9M0 95v9" opacity=".6"/>
        <clipPath id="print"><ellipse rx="70" ry="80" /></clipPath>
        <g clipPath="url(#print)" strokeWidth="2.6" strokeLinecap="round" transform="rotate(15)">
          {Array.from({ length: 15 }, (_, i) => {
            const r = 5 + i * 5.6;
            return (
              <path key={i} strokeDasharray={`${38 + i * 14} 5 ${90 + i * 7} 7`}
                d={`M${-r-37} 87 Q${-r+2} 55 ${-r} 0 a${r} ${r*1.12} 0 0 1 ${2*r} 0 Q${r+2} 65 ${r-30} 102`} />
            );
          })}
          <path d="M0 -1 Q3 60 -23 89"/>
        </g>
        <path className="scan" strokeWidth="2" d="M-115 0h230"/>
      </g>
    </svg>
  );
}
