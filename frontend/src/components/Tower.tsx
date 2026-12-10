import { type CSSProperties, type KeyboardEvent, useId } from "react";
import { MAX_LEVEL } from "../engine/types";
import {
  COURSE_ART,
  CX,
  crackAt,
  DEFAULT_TOWER_COLOR,
  halfAt,
  PLAQUE_H,
  plaqueY,
  romanNumeral,
  type TowerColor,
  VIEW,
} from "../lib/tower";
import type { Tier } from "../model";

interface Props {
  tiers: Tier[];
  level: number;
  goalLevel?: number | null;
  onSelect?: (n: number) => void;
  color?: TowerColor;
}

/** La tour du foyer : une assise par palier. Acquise en couleur, en cours en gris qui se remplit d'or, à venir esquissée. */
export function Tower({ tiers, level, goalLevel, onSelect, color = DEFAULT_TOWER_COLOR }: Props) {
  const uid = `t${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const style = {
    "--brick-1": color.bricks[0],
    "--brick-2": color.bricks[1],
    "--brick-3": color.bricks[2],
  } as CSSProperties;

  return (
    <svg
      className="tower-svg"
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={`La tour : niveau ${level} sur ${MAX_LEVEL}`}
      style={style}
    >
      <defs>
        <linearGradient id={`${uid}-cyl`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="0.28" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.8" stopColor="#1a120c" stopOpacity="0.18" />
          <stop offset="1" stopColor="#1a120c" stopOpacity="0.38" />
        </linearGradient>
        {COURSE_ART.map((c) => (
          <clipPath key={c.n} id={`${uid}-c${c.n}`}>
            <path d={c.clip} />
          </clipPath>
        ))}
      </defs>
      <ellipse className="tower-shadow" cx={CX} cy={454} rx={124} ry={7} />
      {COURSE_ART.map((c) => {
        const t = tiers.find((x) => x.n === c.n);
        const state = t?.state ?? "future";
        const [bx, by, bw, bh] = c.box;
        const mid = by + bh / 2;
        const select = onSelect ? () => onSelect(c.n) : undefined;
        const onKey = (e: KeyboardEvent) => {
          if (!select || (e.key !== "Enter" && e.key !== " ")) return;
          e.preventDefault();
          select();
        };
        return (
          <g
            key={c.n}
            className={`course ${state}${onSelect ? " clickable" : ""}`}
            data-n={c.n}
            onClick={select}
            onKeyDown={onKey}
            role={onSelect ? "button" : undefined}
            tabIndex={onSelect ? 0 : undefined}
            aria-label={t ? `Niveau ${c.n} ${t.name}` : undefined}
          >
            {t && (
              <title>
                {`Niveau ${c.n}, ${t.name} : ${t.required_done}/${t.required_total} objectifs requis${t.cracked ? ". Des validations expirent bientôt." : ""}`}
              </title>
            )}
            {c.shapes
              .filter((s) => s.part === "m")
              .map((s, i) => (
                <path key={`m${i}`} className="p-m" d={s.d} />
              ))}
            {c.rects.map((r, i) => (
              <rect key={i} className={`p-${r.part}`} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.rx} />
            ))}
            {c.shapes
              .filter((s) => s.part !== "m")
              .map((s, i) => (
                <path key={`s${i}`} className={`p-${s.part}`} d={s.d} />
              ))}
            <path d={c.clip} fill={`url(#${uid}-cyl)`} />
            {state === "current" && t && t.progress > 0 && (
              <rect className="tower-progress" clipPath={`url(#${uid}-c${c.n})`} x={bx} y={by} width={bw * t.progress} height={bh} />
            )}
            {t?.cracked && <path className="tower-crack" clipPath={`url(#${uid}-c${c.n})`} d={crackAt(c.n)} />}
            <rect
              className="tower-plaque"
              x={CX - plaqueWidth(c.n) / 2}
              y={plaqueY(c.n) - PLAQUE_H / 2}
              width={plaqueWidth(c.n)}
              height={PLAQUE_H}
              rx={2}
            />
            <text className="tower-numeral" x={CX} y={plaqueY(c.n)} textAnchor="middle" dominantBaseline="central">
              {romanNumeral(c.n)}
            </text>
            {goalLevel === c.n && <circle className="tower-goal" cx={CX + halfAt(c.n, mid) + 13} cy={mid} r={6} />}
          </g>
        );
      })}
    </svg>
  );
}

function plaqueWidth(n: number): number {
  return 6 + 5 * romanNumeral(n).length;
}
