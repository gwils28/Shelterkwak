# Shelterkwak

Suivi de la préparation et de l'autonomie d'un foyer face aux crises civiles (coupures,
intempéries, pandémie, évacuation, ruptures d'approvisionnement). Le niveau du foyer est
représenté par une **tour de 9 assises** (une tour d'échecs dont on choisit la couleur des
briques), du socle (débutant) à la couronne (anti-fragile), sur 14 axes : eau, alimentation,
énergie, santé, habitat, sécurité, communication, mobilité, compétences, finances, entraide,
moral, défense et cybersécurité.

- **Interview d'inscription** : foyer, lieu de vie actuel et visé, questionnaire adaptatif,
  objectifs. L'app estime le niveau de départ.
- **Paliers bloquants** : on ne pose l'assise N+1 que si tous les objectifs requis du
  niveau N+1 (et des niveaux inférieurs) sont validés, sur tous les axes.
- **Régression** : stocks périmés, validations et compétences à revalider (avec 30 jours de
  sursis où l'assise est fissurée), objectifs saisonniers, décochage, agrandissement du foyer.
- **Particularités des membres** : lunettes, traitement, mobilité réduite, allergie sévère…
  ajoutent les critères qu'elles impliquent, avec des variantes adaptées aux épreuves physiques.
- **Inventaire** : des cartes d'objets par catégorie, chacune avec cinq niveaux de qualité
  (rustique à légendaire) et des repères d'achat ; les réserves (eau, vivres, traitements,
  cuisson) en jours d'autonomie calculés pour les membres du foyer ; un état des lieux
  (maillon faible, projection sur 12 mois, prochains achats, échéances, emplacements).
- **Compétences** : trois domaines (Protéger, Tenir, S'organiser) de trois spécialités, chacune
  un arbre de talents en cinq rangs ; gestes vitaux signalés quand une seule personne les sait,
  talents à recycler.
- **Checklist** personnalisée, niveau par axe (maillon faible), historique du niveau et
  meilleur niveau atteint.
- **Écran Crise** : numéros d'urgence, fiches réflexes (premiers secours et situations) filtrées
  selon le foyer, fiches du foyer et emplacement du matériel, hors ligne et imprimables.

- **Hors ligne sur téléphone** : application installable (PWA) ; les données vivent sur
  l'appareil et se synchronisent avec le serveur du PC quand il est joignable (Tailscale).
- **Objectifs perso** : à toi de les ajouter, requis (bloquent leur palier) ou bonus.

Tout tourne en local, sans service tiers. Chaque appareil garde son journal d'opérations
(IndexedDB) ; le serveur en garde la copie partagée dans `data/shelterkwak.db`.
Installation sur Android : [docs/telephone.md](docs/telephone.md).
Version publiée sans serveur sur GitHub Pages, et synchronisation avec le PC du foyer :
[docs/hebergement.md](docs/hebergement.md).

## Démarrer

Prérequis : [uv](https://docs.astral.sh/uv/) et Node.js 22+.

```bash
make install
```

```bash
make run
```

Puis ouvrir http://127.0.0.1:8000. Pour développer avec rechargement à chaud
(API sur le port 8000, front Vite sur http://localhost:5173) :

```bash
make dev
```

Vérifications (lint, tests backend, parité des moteurs, typecheck, tests et build du front ;
`make check-fast` pour le backend seul) :

```bash
make check
```

## Organisation

| Dossier | Contenu |
|---|---|
| `catalog/` | Le référentiel en YAML : niveaux, axes, objectifs par axe (`objectives/`), besoins journaliers, interview, objets de l'inventaire (`items.yaml`), talents, fiches Crise, repères d'achat (`references.yaml`) |
| `backend/` | FastAPI + SQLite : sert la PWA, stocke le journal partagé (`/api/sync`) ; `engine.py`, `replay.py` et `interview.py` sont le moteur de référence |
| `frontend/` | PWA React + TypeScript + Vite ; moteur porté dans `src/engine/`, journal local dans `src/store/`, catalogue embarqué dans `src/generated/`, scénario de bout en bout dans `e2e/` |
| `fixtures/` | Cas calculés par le moteur Python et rejoués par le moteur TypeScript (parité) |
| `SPEC.md` | Spécification, tenue à jour |
| `docs/implementation-notes.md` | Écarts et choix faits pendant l'implémentation, datés |
| `docs/conseil/`, `docs/marche/` | Comptes rendus datés des réunions du conseil et des revues du marché (archives, non mis à jour) |
| `docs/telephone.md`, `docs/hebergement.md` | Installer l'app sur Android ; version GitHub Pages et synchronisation |

## Enrichir le catalogue

Ajouter un objectif = ajouter une entrée dans `catalog/objectives/<axe>.yaml` :

```yaml
  - id: eau.exemple
    level: 4                 # 1 à 9
    kind: check              # check | skill | stock
    required: true           # false = bonus, ne bloque pas le palier
    contexts: [periurbain, rural]   # défaut : tous
    requires_tags: [animaux] # facultatif
    revalidate_days: 365     # facultatif : expire et fait baisser le niveau
    title: …
    why: …
```

Puis régénérer le catalogue embarqué dans l'app et les cas de parité :

```bash
make generate
```

Le catalogue est validé au démarrage (références, niveaux, catégories) et par
`backend/tests/test_catalog.py` ; un test échoue si `make generate` a été oublié.

Scénario de bout en bout téléphone + PC avec passage en mode avion. Il démarre son propre
serveur sur un port libre avec une base jetable, sans toucher à `data/shelterkwak.db`
(`BASE_URL=…` pour viser un serveur existant, sur une base vide) :

```bash
cd frontend && npx playwright install chromium   # une fois
make e2e
```
