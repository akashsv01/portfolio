// Abstract sectional views of the project pipelines, with no simulated performance data.
export default function Plot({ kind }: { kind: string }) {
  const fusion = kind === "phishing",
    recipe = kind === "biteright";
  return (
    <svg className={"plot " + kind} viewBox="0 0 600 400" aria-hidden="true">
      <g fill="none" stroke="currentColor">
        {Array.from({ length: 52 }, (_, i) => {
          const a = i / 51;
          if (fusion)
            return (
              <path
                key={i}
                opacity={0.4 + 0.5 * a}
                d={`M-10 ${40 + a * 310} C210 ${10 + a * 390} 140 ${330 - a * 260} 290 200 S470 ${10 + a * 390} 610 ${55 + a * 290}`}
              />
            );
          if (recipe)
            return (
              <ellipse
                key={i}
                cx={250 + 100 * a}
                cy={155 + 90 * a}
                rx={150 - 95 * a}
                ry={110 - 70 * a}
                transform={`rotate(${i * 3.46} 300 200)`}
              />
            );
          return (
            <path
              key={i}
              d={`M ${-200 + i * 16} 400 l120 -100 v${-20 - 126 * (1 + Math.sin(i * 0.39)) * 0.5 - 50 * Math.cos(i * 0.22)} l220 -180`}
            />
          );
        })}
      </g>
      <g fill="currentColor">
        {Array.from({ length: 21 }, (_, i) => (
          <circle key={i} cx={50 + i * 25} cy={350} r={i % 5 ? 1 : 2} />
        ))}
      </g>
    </svg>
  );
}
