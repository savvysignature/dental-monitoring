import { placedTeeth, type PlacedTooth, type ToothRecord } from "@/lib/teeth";

export function Tooth({ tooth, status }: { tooth: PlacedTooth; status: string }) {
  const { width: w, depth: d, fdi } = tooth;
  const n = fdi % 10;
  return (
    <g className={`tooth ${status}`} transform={`translate(${tooth.x} ${tooth.y}) rotate(${tooth.angle})`}>
      <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={n > 5 ? 8 : Math.min(w, d) * 0.42} />
      {/* Biting surface: a fissure on back teeth, an edge on front teeth. */}
      <path d={n > 5 ? `M${-w * 0.28} 0H${w * 0.28}M0 ${-d * 0.25}V${d * 0.25}` : `M${-w * 0.24} 0H${w * 0.24}`} />
    </g>
  );
}

/** Small picture of both arches. Decorative: the same facts are always written beside it. */
export function ArchGlyph({ teeth }: { teeth: Record<number, ToothRecord> }) {
  return (
    <svg className="arch-glyph" viewBox="20 18 310 394" aria-hidden="true">
      {placedTeeth.map((t) => <Tooth key={t.fdi} tooth={t} status={teeth[t.fdi]?.status ?? "healthy"} />)}
    </svg>
  );
}
