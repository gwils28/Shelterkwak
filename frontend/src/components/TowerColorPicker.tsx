import { TOWER_COLORS, type TowerColor } from "../lib/tower";

/** Choix de la couleur des briques de la tour : une pastille par teinte. */
export function TowerColorPicker({ value, onChange }: { value: TowerColor; onChange: (c: TowerColor) => void }) {
  return (
    <div className="tower-colors">
      <div className="tower-swatches" role="radiogroup" aria-label="Couleur des briques">
        {TOWER_COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={value.id === c.id}
            aria-label={c.name}
            title={c.name}
            className={`tower-swatch${value.id === c.id ? " selected" : ""}`}
            onClick={() => onChange(c)}
          >
            <span style={{ background: c.bricks[0] }} />
          </button>
        ))}
      </div>
      <p className="hint">
        Teinte choisie : <strong>{value.name}</strong>
        {value.id === TOWER_COLORS[0].id ? " (par défaut)" : ""}
      </p>
    </div>
  );
}
