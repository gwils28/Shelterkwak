"""Journal d'opérations : rejeu, entrées du moteur, historique dérivé.

Implémentation de référence ; `frontend/src/engine/replay.ts` doit produire exactement
le même résultat (vérifié par les cas de `fixtures/`).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, timedelta
from typing import Any

from . import engine as eng
from .catalog import Catalog

OP_TYPES = frozenset(
    {
        "household.set",
        "onboarding",
        "validation.set",
        "validation.delete",
        "stock.upsert",
        "stock.delete",
        "custom.upsert",
        "custom.delete",
        "notes.set",
        "item.set",
        "item.delete",
        "talent.set",
        "talent.delete",
        "reset",
    }
)


@dataclass(frozen=True)
class Op:
    id: str
    device: str
    at: str  # ISO 8601 UTC, ex. 2026-11-02T14:03:00.000Z
    type: str
    payload: dict[str, Any]

    @classmethod
    def from_dict(cls, d: dict[str, Any]) -> Op:
        return cls(d["id"], d["device"], d["at"], d["type"], dict(d.get("payload") or {}))


def sort_key(op: Op) -> tuple[str, str, str]:
    return (op.at, op.device, op.id)


@dataclass
class State:
    household: dict[str, Any] | None = None
    validations: dict[str, dict[str, Any]] = field(default_factory=dict)
    stock: dict[str, dict[str, Any]] = field(default_factory=dict)
    custom: dict[str, dict[str, Any]] = field(default_factory=dict)
    notes: dict[str, str] = field(default_factory=dict)  # fiches de l'écran Crise
    items: dict[str, dict[str, Any]] = field(default_factory=dict)  # cartes possédées, par id d'objet
    talents: dict[str, dict[str, Any]] = field(default_factory=dict)  # talents acquis, par id de talent
    onboarded_at: str | None = None
    # date (AAAA-MM-JJ) de la dernière déclaration : « item:<id> », « talent:<id> », « stock:<id> »
    declared: dict[str, str] = field(default_factory=dict)


def fmt_qty(x: float) -> str:
    if x == int(x):
        return str(int(x))
    return f"{x:.3f}".rstrip("0").rstrip(".")


def _title(catalog: Catalog, state: State, objective_id: str) -> str:
    if objective_id in state.custom:
        return str(state.custom[objective_id].get("title", objective_id))
    obj = catalog.objectives_by_id.get(objective_id)
    return obj.title if obj else objective_id


def _context_name(catalog: Catalog, ctx: str | None) -> str:
    return next((c.name for c in catalog.contexts if c.id == ctx), str(ctx))


def _item_label(catalog: Catalog, item_id: str, tier: str | None = None) -> str:
    name = next((i.name for i in catalog.items if i.id == item_id), item_id)
    tier_name = next((t.name for t in catalog.item_tiers if t.id == tier), None)
    return f"{name} ({tier_name.lower()})" if tier_name else name


def _talent_name(catalog: Catalog, talent_id: str) -> str:
    return next((t.name for t in catalog.talents if t.id == talent_id), talent_id)


def apply(catalog: Catalog, state: State, op: Op) -> tuple[str, str]:
    """Applique une opération ; renvoie (message du journal, cause d'un éventuel changement de niveau)."""
    p = op.payload
    t = op.type
    if t == "reset":
        state.household, state.onboarded_at = None, None
        state.validations.clear()
        state.stock.clear()
        state.custom.clear()
        state.notes.clear()
        state.items.clear()
        state.talents.clear()
        state.declared.clear()
        return "Remise à zéro du foyer", "remise à zéro"
    if t == "onboarding":
        state.household = dict(p["household"])
        state.onboarded_at = op.at
        for v in p.get("validations", []):
            state.validations[v["objective_id"]] = dict(v)
        for s in p.get("stock", []):
            state.stock[s["id"]] = dict(s)
            state.declared[f"stock:{s['id']}"] = op.at[:10]
        n_val, n_stock = len(p.get("validations", [])), len(p.get("stock", []))
        return (
            f"Interview terminée : {n_val} objectif(s) déjà acquis, {n_stock} stock(s) estimé(s)",
            "interview initiale",
        )
    if t == "household.set":
        old = state.household
        state.household = dict(p)
        if old is None:
            return f"Foyer créé : {p.get('name', '')}", "création du foyer"
        if old.get("context") != p.get("context"):
            a, b = _context_name(catalog, old.get("context")), _context_name(catalog, p.get("context"))
            return f"Changement de lieu de vie : {a} → {b}", "changement de lieu de vie"
        n_old, n_new = len(old.get("members", [])), len(p.get("members", []))
        if n_old != n_new:
            return f"Le foyer passe de {n_old} à {n_new} membre(s)", "changement de composition du foyer"
        return "Foyer mis à jour", "mise à jour du foyer"
    if t == "validation.set":
        oid = p["objective_id"]
        verb = "revalidé" if oid in state.validations else "validé"
        state.validations[oid] = dict(p)
        title = _title(catalog, state, oid)
        return f"Objectif {verb} : {title}", f"objectif {verb} « {title} »"
    if t == "validation.delete":
        oid = p["objective_id"]
        state.validations.pop(oid, None)
        title = _title(catalog, state, oid)
        return f"Objectif décoché : {title}", f"objectif décoché « {title} »"
    if t == "stock.upsert":
        existed = p["id"] in state.stock
        state.stock[p["id"]] = dict(p)
        state.declared[f"stock:{p['id']}"] = op.at[:10]
        if existed:
            return f"Stock modifié : {p['name']}", f"modification du stock « {p['name']} »"
        return (
            f"Stock ajouté : {fmt_qty(float(p['quantity']))} × {p['name']}",
            f"ajout de stock « {p['name']} »",
        )
    if t == "stock.delete":
        item = state.stock.pop(p["id"], None)
        state.declared.pop(f"stock:{p['id']}", None)
        name = item["name"] if item else p["id"]
        return f"Stock retiré : {name}", f"retrait du stock « {name} »"
    if t == "custom.upsert":
        existed = p["id"] in state.custom
        state.custom[p["id"]] = dict(p)
        verb = "modifié" if existed else "créé"
        return f"Objectif perso {verb} : {p['title']}", f"objectif perso {verb} « {p['title']} »"
    if t == "custom.delete":
        item = state.custom.pop(p["id"], None)
        state.validations.pop(p["id"], None)
        title = item["title"] if item else p["id"]
        return f"Objectif perso supprimé : {title}", f"objectif perso supprimé « {title} »"
    if t == "notes.set":
        state.notes[p["key"]] = str(p.get("text", ""))
        name = next((n.name for n in catalog.crisis_notes if n.id == p["key"]), p["key"])
        return f"Fiche de crise mise à jour : {name}", f"fiche de crise « {name} »"
    if t == "item.set":
        prefix = "Inventaire mis à jour" if p["item_id"] in state.items else "Ajouté à l'inventaire"
        state.items[p["item_id"]] = dict(p)
        state.declared[f"item:{p['item_id']}"] = op.at[:10]
        label = _item_label(catalog, p["item_id"], p.get("tier"))
        return f"{prefix} : {label}", f"inventaire « {label} »"
    if t == "item.delete":
        state.items.pop(p["item_id"], None)
        state.declared.pop(f"item:{p['item_id']}", None)
        label = _item_label(catalog, p["item_id"])
        return f"Retiré de l'inventaire : {label}", f"inventaire « {label} » retiré"
    if t == "talent.set":
        prefix = "Talent mis à jour" if p["talent_id"] in state.talents else "Talent acquis"
        state.talents[p["talent_id"]] = dict(p)
        state.declared[f"talent:{p['talent_id']}"] = op.at[:10]
        name = _talent_name(catalog, p["talent_id"])
        return f"{prefix} : {name}", f"talent « {name} »"
    if t == "talent.delete":
        state.talents.pop(p["talent_id"], None)
        state.declared.pop(f"talent:{p['talent_id']}", None)
        name = _talent_name(catalog, p["talent_id"])
        return f"Talent retiré : {name}", f"talent « {name} » retiré"
    raise ValueError(f"type d'opération inconnu : {t}")


def replay(catalog: Catalog, ops: list[Op]) -> State:
    state = State()
    for op in sorted(ops, key=sort_key):
        apply(catalog, state, op)
    return state


@dataclass(frozen=True)
class Proof:
    """Objectif validé par un objet possédé ou un talent acquis (lien `proves` du catalogue)."""

    objective_id: str
    kind: str  # "item" | "talent"
    source_id: str
    tier: str | None  # niveau de l'objet qui porte le lien (None : l'objet à tout niveau, ou un talent)
    on: date  # date de la preuve, qui tient lieu de date de validation


def proofs(catalog: Catalog, state: State) -> list[Proof]:
    """Preuves tirées de l'inventaire et des talents, dans l'ordre du catalogue.

    Un objet prouve les objectifs de son niveau et des niveaux inférieurs, à la date de sa dernière
    déclaration ; si sa « prochaine vérification » (`expires_on`) tombe avant la revalidation de
    l'objectif, la preuve est antidatée pour expirer avec elle. Une réserve prouve dès qu'un article
    de sa catégorie est en stock. Un talent prouve à sa date d'acquisition, sinon de déclaration.
    """
    by_id = catalog.objectives_by_id
    rank = {t.id: i for i, t in enumerate(catalog.item_tiers)}
    out: list[Proof] = []
    for item in catalog.items:
        if item.kind == "reserve":
            lines = [s for s in state.stock.values() if s["category"] == item.category and float(s["quantity"]) > 0]
            if lines and item.proves:
                on = max(date.fromisoformat(state.declared[f"stock:{s['id']}"]) for s in lines)
                out.extend(Proof(oid, "item", item.id, None, on) for oid in item.proves)
            continue
        data = state.items.get(item.id)
        if data is None:
            continue
        declared = date.fromisoformat(state.declared[f"item:{item.id}"])
        check = date.fromisoformat(data["expires_on"]) if data.get("expires_on") else None
        owned = rank.get(data.get("tier") or "", -1)
        links: list[tuple[str, str | None]] = [(oid, None) for oid in item.proves]
        links += [(oid, t.tier) for t in item.tiers if rank[t.tier] <= owned for oid in t.proves]
        for oid, tier in links:
            obj = by_id.get(oid)
            on = declared
            if obj and obj.revalidate_days and check:
                on = min(on, check - timedelta(days=obj.revalidate_days))
            out.append(Proof(oid, "item", item.id, tier, on))
    members = (state.household or {}).get("members", [])
    adults = max(1, sum(1 for m in members if m.get("type") in catalog.adult_member_types))
    for talent in catalog.talents:
        tdata = state.talents.get(talent.id)
        if tdata is None:
            continue
        on = date.fromisoformat(tdata.get("acquired_on") or state.declared[f"talent:{talent.id}"])
        for oid in talent.proves:
            obj = by_id.get(oid)
            if obj and obj.every_adult and holders(tdata) < adults:
                continue
            out.append(Proof(oid, "talent", talent.id, None, on))
    out.extend(_redundancy_proofs(catalog, state))
    return out


def holders(tdata: dict[str, Any]) -> int:
    """Personnes du foyer qui maîtrisent le talent (`holders` de talent.set, 1 par défaut)."""
    return max(1, int(tdata.get("holders") or 1))


def _redundancy_proofs(catalog: Catalog, state: State) -> list[Proof]:
    """Objectifs `redundancy` : les talents critiques visés (du lieu de vie) sont tous acquis, à deux personnes.

    `redundancy: true` vise tous les talents critiques du lieu de vie, une liste ne vise que ces talents.
    Un talent visé et pas encore acquis bloque la preuve : le foyer ne choisit pas ce qu'il double.
    Une preuve par talent visé, datée de sa dernière déclaration (celle qui a fixé le compteur) :
    la plus récente l'emporte.
    """
    context = (state.household or {}).get("context")
    out: list[Proof] = []
    for obj in catalog.objectives:
        if not obj.redundancy:
            continue
        wanted = obj.redundancy if isinstance(obj.redundancy, list) else None
        targets = [
            t
            for t in catalog.talents
            if t.critical and (wanted is None or t.id in wanted) and (not context or context in t.contexts)
        ]
        if not targets or any(t.id not in state.talents or holders(state.talents[t.id]) < 2 for t in targets):
            continue
        out.extend(
            Proof(obj.id, "talent", t.id, None, date.fromisoformat(state.declared[f"talent:{t.id}"])) for t in targets
        )
    return out


def effective_validations(catalog: Catalog, state: State) -> dict[str, date]:
    """Validations manuelles et preuves réunies : la plus récente date l'emporte."""
    out = {oid: date.fromisoformat(v["validated_at"]) for oid, v in state.validations.items()}
    for p in proofs(catalog, state):
        if p.objective_id not in out or p.on > out[p.objective_id]:
            out[p.objective_id] = p.on
    return out


@dataclass
class Inputs:
    catalog: Catalog
    household: eng.HouseholdState
    validations: list[eng.Validation]
    stock: list[eng.StockLine]


def inputs(catalog: Catalog, state: State) -> Inputs | None:
    h = state.household
    if h is None:
        return None
    full = catalog.with_custom(list(state.custom.values()))
    household = eng.HouseholdState(
        context=h["context"],
        members=[eng.Member.from_dict(m) for m in h.get("members", [])],
        declared_tags=set(h.get("tags", [])),
        target_context=h.get("target_context"),
        priority_axes=list(h.get("priority_axes", [])),
        goal_level=h.get("goal_level"),
    )
    validations = [eng.Validation(oid, on) for oid, on in effective_validations(catalog, state).items()]
    stock = [
        eng.StockLine(
            s["id"],
            s["name"],
            s["category"],
            float(s["quantity"]) * float(s["amount_per_unit"]),
            date.fromisoformat(s["expires_on"]) if s.get("expires_on") else None,
        )
        for s in state.stock.values()
    ]
    return Inputs(full, household, validations, stock)


def evaluate(catalog: Catalog, state: State, today: date) -> eng.Evaluation | None:
    inp = inputs(catalog, state)
    if inp is None:
        return None
    return eng.evaluate(inp.catalog, inp.household, inp.validations, inp.stock, today)


def _expirations(catalog: Catalog, state: State, after: date, until: date) -> list[tuple[date, str]]:
    """Dates (after, until] où une validation ou un stock cesse de compter, avec la cause."""
    full = catalog.with_custom(list(state.custom.values()))
    by_id = full.objectives_by_id
    found: dict[date, list[str]] = {}
    for oid, on in effective_validations(catalog, state).items():
        obj = by_id.get(oid)
        expiry = eng.validation_expiry(obj, on) if obj else None
        if obj and expiry:
            d = expiry + timedelta(days=eng.GRACE_DAYS)  # le tambour tombe à la fin du sursis
            if after < d <= until:
                found.setdefault(d, []).append(f"revalidation dépassée « {obj.title} »")
    for s in state.stock.values():
        if s.get("expires_on"):
            d = date.fromisoformat(s["expires_on"]) + timedelta(days=1)
            if after < d <= until:
                found.setdefault(d, []).append(f"péremption « {s['name']} »")
    return [(d, ", ".join(sorted(causes))) for d, causes in sorted(found.items())]


@dataclass
class History:
    snapshots: list[dict[str, Any]]  # {at, level, cause}
    journal: list[dict[str, Any]]  # {at, type, message, op_id}


def history(catalog: Catalog, ops: list[Op], today: date) -> History:
    state = State()
    snapshots: list[dict[str, Any]] = []
    journal: list[dict[str, Any]] = []
    last: list[int | None] = [None]

    def check(at: str, day: date, cause: str) -> None:
        ev = evaluate(catalog, state, day)
        level = ev.level if ev else None
        if level is None:
            last[0] = None
            return
        if level != last[0]:
            snapshots.append({"at": at, "level": level, "cause": cause})
            if last[0] is not None:
                direction = "monte" if level > last[0] else "descend"
                name = catalog.level(level).name
                journal.append(
                    {
                        "at": at,
                        "type": "level_changed",
                        "message": f"Le foyer {direction} au niveau {level} ({name}) : {cause}",
                        "op_id": None,
                    }
                )
            last[0] = level

    def expirations(after: date | None, until: date) -> None:
        if after is None or state.household is None:
            return
        for d, cause in _expirations(catalog, state, after, until):
            check(f"{d.isoformat()}T00:00:00.000Z", d, cause)

    prev: date | None = None
    for op in sorted(ops, key=sort_key):
        day = date.fromisoformat(op.at[:10])
        expirations(prev, day)
        message, cause = apply(catalog, state, op)
        journal.append({"at": op.at, "type": op.type, "message": message, "op_id": op.id})
        check(op.at, day, cause)
        prev = day
    expirations(prev, today)
    return History(snapshots, journal)
