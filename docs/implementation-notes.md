# Notes d'implémentation

Écarts et choix pris pendant l'implémentation, par rapport à `SPEC.md`. Les sections sont datées
et se lisent dans l'ordre : une section récente peut remplacer une décision plus ancienne (par
exemple, la tour de la section du 2026-12-05 remplace les monuments). `SPEC.md` décrit l'état
actuel.

## Moteur
- **Niveau 0 « Débutant »** : le niveau 1 a ses propres critères ; un foyer qui ne les valide
  pas tous est au niveau 0 (socle sans assise). `levels.yaml` décrit donc les niveaux 0 à 9,
  mais seuls les niveaux 1 à 9 ont des objectifs et des assises.
- **Palier sans objectif applicable** : il est considéré comme validé (par ex. certains
  objectifs de niveau 8 ne concernent pas un appartement). Chaque contexte garde au moins un
  objectif requis par palier (`test_every_context_can_reach_top_level_with_objectives`).
- **Fissure** : la spec parlait d'une validation expirée sur une assise bâtie, ce qui ne peut
  pas arriver avec des paliers bloquants (l'assise tomberait). La fissure signale donc ce
  qui *va* faire tomber l'assise : validation ou stock qui expire sous 30 jours, ou bonus
  expiré.
- **Stocks** : un objectif `stock` est « à revalider bientôt » quand l'autonomie retombe
  sous le seuil une fois retirés les articles qui périment sous 30 jours.
- **Niveau par axe** : même algorithme restreint à un axe ; le niveau global n'est pas le
  minimum des axes mais la montée palier par palier sur tous les axes (plus strict).
- **Instantanés** : le niveau est recalculé à chaque lecture du tableau de bord et à chaque
  écriture ; un instantané n'est enregistré que si le niveau change, avec sa cause.

## Interview
- `answered_validates` : répondre à la question « compétences » vaut bilan des compétences
  (`competences.bilan`), même sans rien cocher.
- Les réserves déclarées créent des articles « (estimation de l'interview) » sans date de
  péremption, à affiner dans l'inventaire. Les jours de nourriture sont convertis en kcal
  avec les besoins du foyer au moment de l'interview.
- Les validations issues de l'interview sont datées du jour de l'interview : une
  revalidation périodique les fera expirer comme les autres.

## v2 (hors ligne)
- **Onboarding = une seule opération** portant le foyer, les acquis et les stocks estimés,
  pour un journal lisible et un seul calcul de niveau (la spec prévoyait des opérations
  ordinaires suivies d'un marqueur).
- **Aperçu avant enregistrement** : l'écran de résultat de l'interview est calculé sans rien
  écrire ; l'opération est enregistrée au clic sur « Voir ma tour ».
- **Section passée sans réponse** : « Suivant » enregistre « rien » pour les questions à choix
  multiples de la section (sinon le bilan des compétences n'était jamais validé).
- **Date des opérations** : l'historique place une opération au jour de son horodatage UTC ;
  une action faite juste après minuit (heure de Paris) peut apparaître la veille.
- **Remise à zéro propagée** : `reset` est une opération ; elle efface le foyer sur tous les
  appareils synchronisés. Une sauvegarde JSON permet de revenir en arrière (import).
- **Base v1** : l'ancien schéma (tables foyer, validations…) n'est pas migré ; il est ignoré.
  Seule la table `op` est utilisée.
- **`npm audit`** signale des vulnérabilités modérées dans des dépendances de build de
  workbox (ejs, jake) : elles ne sont pas livrées dans l'application.

## Hors v1 / pistes
Notifications de revalidation, interview conversationnelle (LLM local), multi-foyers, backend Rust,
déploiement sur Raspberry Pi.

## Conseil du 2026-11-06 (voir `docs/conseil/2026-11-06.md`)
- **Sursis** : `GRACE_DAYS = 30` dans les deux moteurs. Une validation expirée passe en `grace`
  (compte encore, fissure l'assise) puis en `expired`. Les stocks ne bénéficient pas du sursis.
- **Saisons** : `due_month` est exclusif de `revalidate_days` (vérifié au chargement du catalogue).
- **Animaux** : un membre est un animal si `member_tags[type] == "animaux"` (`Catalog.is_animal`,
  `isAnimal`). Le type `animal` existant est gardé (« Autre animal ») car il est stocké.
- **Consommer** : le bouton −1 de l'inventaire émet un `stock.upsert` ordinaire, sans nouveau type
  d'opération.
- **Meilleur niveau atteint** : calculé côté app à partir de l'historique rejoué, non stocké.

## Conseil du 2026-11-07 (voir `docs/conseil/2026-11-07.md`)
- **Besoins par membre** : `per_member_tag` (catégorie `traitements`) compte 1 par jour pour chaque
  membre dont les particularités portent le tag ; `member_tags` / `memberTags` dans les deux moteurs.
  La cuisson passe en jours-personne (`daily_need`). Les stocks de cuisson saisis avant ce
  changement (en jours foyer) sont relus en jours-personne : l'autonomie affichée baisse pour les
  foyers de plusieurs personnes, ce qui est volontairement prudent.
- **Stocks de l'interview** : `expires_on` = jour de l'interview + 180 jours, posé par l'app
  (`buildOnboarding`). Les interviews déjà enregistrées ne changent pas (journal immuable).
- **Fiches Crise** : une étape est un texte ou `{text, tags_any}` (`ScenarioStep`), filtrée par
  `scenarioSteps` ; `group` vaut `secours` ou `situation`.
- **Accessibilité** : `prefers-reduced-motion: reduce` coupe aussi les transitions CSS ; les
  icônes d'axe sont masquées aux lecteurs d'écran (sauf dans les `<option>`, où une balise est
  interdite).


## Inventaire en cartes (2026-11-08)
- **Catalogue d'objets** : `catalog/items.yaml` (groupes, paliers, cartes). Un id d'objet est stocké
  dans le journal : il ne se renomme pas. Les paliers sont communs à tous les objets
  (`rustique` → `legendaire`), chaque objet n'en déclare que ceux qui ont un sens.
- **Opérations `item.set` / `item.delete`** : gérées par les deux moteurs, sans effet sur le niveau.
  Un appareil resté sur une ancienne version refuse ces opérations : mettre à jour serveur et app
  ensemble.
- **Pas de validation automatique** : un palier indique les objectifs qu'il remplit et propose de les
  valider (bouton « Valider »), mais posséder un objet ne valide rien tout seul.
- **Réserves** : quatre cartes `kind: reserve` liées aux catégories d'autonomie ; possédées dès qu'un
  article non périmé compte, palier déduit des jours d'autonomie (`min_days`). Les articles restent
  des `stock.upsert`.
- **Cartes affichées** : celles dont un objectif s'applique au foyer (ou sans objectif), et toujours
  celles qu'on possède ; les autres sont derrière « Voir aussi ».
- **Cinq niveaux partout** (2026-11-08, suite) : chaque objet déclare les cinq niveaux dans l'ordre
  (vérifié au chargement). `basis` dit ce qui fait monter le niveau (`qualite`, `options`,
  `quantite`, `contenu`, `autonomie`). Un contenant (`basis: contenu`) liste à chaque niveau
  `includes`, le contenu minimal **ajouté** au niveau précédent. Les objectifs d'un niveau
  s'ajoutent à ceux des niveaux inférieurs (plus de répétition dans le YAML). Un objet déclaré
  avant qu'il ait des niveaux garde `tier: null` et s'affiche « Niveau ? ».
- **État des lieux** : calculé côté app (`lib/inventory.ts`), rien de stocké. La projection
  d'autonomie suppose qu'on ne consomme ni ne rachète : elle ne baisse qu'aux péremptions.
  « Prochains achats » ne retient que les objectifs remplis par un niveau, pas ceux que l'objet
  aide seulement à remplir.
- **Couleurs** : celles des niveaux ne passent pas le test daltonisme (confirmé et épique se
  confondent) ; elles restent sur les cartes, toujours avec le nom du niveau écrit. Les graphiques
  utilisent une palette validée (une couleur fixe par catégorie d'autonomie), avec étiquettes
  directes et vue tableau.

## Conseil du 2026-11-08 (voir `docs/conseil/2026-11-08.md`)
- **Règles des niveaux d'objet**, vérifiées au chargement (`_tier_order_errors`) : un niveau ne
  porte pas de compétence (`kind: skill`), qui reste liée à l'objet seulement ; un niveau ne
  remplit pas d'objectif plus bas que ceux des niveaux précédents. Des objectifs propres à des
  contextes différents peuvent partager un niveau (balcon et solaire fixe).
- **Date sur les objets** : `expires_on` facultatif dans `item.set`. Les deux moteurs stockent la
  charge telle quelle ; seule l'app l'interprète (péremption pour un consommable, prochaine
  vérification pour un équipement). Un objet déclaré avant n'a pas le champ.
- **`crisis: true`** sur un objet : son emplacement s'affiche dans l'écran Crise.
- **`caution`** sur un objet : mise en garde (loi française, santé, sécurité) affichée en tête de
  la fiche, signalée par ⚠️ sur la carte. Utilisée pour les armes, les lames, l'alcool, le tabac,
  les métaux précieux et le compteur Geiger. Le groupe `defense` (« Défense et sécurité ») accueille
  la carte des armes, dont les niveaux mesurent la détention en règle, pas la puissance de feu.
- **Prochains achats** : une réserve y figure avec la quantité manquante pour son prochain niveau ;
  tri par palier de l'objectif, puis requis avant bonus.
- **Saison** : prochaine échéance = 1er du mois `due_month` à venir ; urgente sous 60 jours. Le
  panneau ne s'affiche pas si aucun objectif saisonnier ne concerne le foyer.
- **`thermometre` → `kit_canicule`** : renommé avant toute écriture dans un journal partagé.

## Compétences en arbres de talents (2026-11-08)
- **Catalogue** : `catalog/talents.yaml` (rangs, spécialités, talents). Un id de talent est stocké
  dans le journal : il ne se renomme pas. Vérifié au chargement : place unique (rang, branche),
  prérequis plus bas dans le même arbre, au moins un prérequis au-delà du rang 1, objectifs connus.
- **Opérations `talent.set` / `talent.delete`** : gérées par les deux moteurs, sans effet sur le
  niveau du foyer. Les talents sont ceux du foyer, pas d'un membre (comme l'inventaire).
- **Cocher en chaîne** : l'app émet une opération par talent, prérequis d'abord ; le retrait émet
  les talents dépendants du plus haut au plus bas. Le moteur ne contrôle pas les prérequis : un
  journal incohérent s'affiche tel quel (le talent reste acquis).
- **Objectifs liés** : un bouton « Valider » est proposé quand le talent est acquis, compétences
  comprises ; rien n'est validé automatiquement.
- **Navigation** : six onglets ; la spécialité choisie est gardée dans l'adresse (`?spe=`) et sur
  l'appareil, la fiche ouverte dans `?talent=`.

## Domaines de l'onglet Compétences (conseil du 26 novembre)
- **Catalogue** : `domains` dans `catalog/talents.yaml` (id, nom, icône, description, spécialités dans
  l'ordre d'affichage). Vérifié au chargement : chaque spécialité est dans un seul domaine.
- **Rien d'autre ne change** : ni id, ni `specialty`, ni rang, ni titre, ni prérequis ; aucun effet
  sur les moteurs ni sur le journal. Le domaine se déduit de la spécialité : `?spe=` et la valeur
  gardée sur l'appareil restent valables. Sans spécialité connue, le premier domaine s'ouvre.
- **« À ta portée »** (`buildDomains`, `lib/talents.ts`) : talents disponibles des arbres du domaine,
  critiques d'abord puis du rang le plus bas, six au plus. Un clic ouvre la fiche dans son arbre.
- Une fusion réelle en trois arbres était impossible : 3 × 20 cases pour 121 talents.

## Conseil du 9 novembre
- **Cartes à tag et cartes sur demande** : `requires_tags` sur un objet le réserve aux foyers qui
  portent l'un de ces tags (armes, risque industriel) ; `opt_in: true` le cache tant que le foyer
  ne le possède pas (armes blanches, bombe lacrymogène, alcool, tabac). Une carte cachée reste
  accessible par « Voir aussi… » et n'entre pas dans « Prochains achats ». Les tags du foyer
  viennent de `useFoyer()` (`tags`, calculés comme pour les objectifs).
- **Talents par lieu de vie** : `contexts` sur un talent (tous par défaut). `forContext()` retire
  les talents d'un autre lieu de vie et les prérequis qui pointaient vers eux : le maître reste
  atteignable en appartement (tronçonneuse, élevage).
- **Talent « à entretenir »** : affiché quand un objectif lié au talent acquis a expiré ou est en
  sursis ; le talent reste acquis, rien n'est retiré.
- **Liens qui sautent un rang** dans la même branche : tracés en arc pour contourner le talent
  intermédiaire. Le catalogue vérifie qu'aucune branche n'est vide (un nom de branche avec une
  virgule doit être entre guillemets en YAML).


## Repères d'achat et revue du marché (2026-11-09)
- **Catalogue** : `catalog/references.yaml`, une entrée par carte et palier : critères durables,
  2 à 5 modèles (au-delà de 3 : un par thème, comme les livres) (marque, modèle, fourchette de prix, `market` france/europe/usa, pourquoi), date
  `checked`. Le premier modèle est le « choix du Fourrier » (qualité d'abord, prix secondaire). Fichier séparé
  d'`items.yaml` : le marché vieillit plus vite que les paliers. Pas d'URL de boutique (liens
  cassants, app hors ligne) ; les sources sont dans `docs/marche/AAAA-MM-JJ.md`.
- **Périmètre** : seulement les cartes où le modèle compte (pas de réserve, de contenu de
  pharmacie ni d'arme). Vérifié au chargement : carte existante, pas de réserve, une entrée par palier.
- **Affichage** : section repliée « Repères d'achat » dans la fiche, un onglet par palier, ouvert
  sur le premier palier au-dessus de celui du foyer ; un bloc par modèle (marque, prix, où
  l'acheter) ; « à revérifier » au-delà d'un an.
- **Mise à jour** : « la revue du marché » (le Fourrier, expert indépendant hors conseil), tous les
  six mois ; `make stale-refs` liste les entrées vérifiées il y a plus d'un an. Données de
  catalogue, pas du journal : rien n'est stocké côté foyer.

## Panier type d'une réserve (2026-11-11)
- **Catalogue** : `basket` sur un palier de réserve (`reserve_vivres` / commun pour l'instant), une ligne
  par denrée : format, calories par unité, `share` (part du besoin du palier, en %, total 100 vérifié
  au chargement), conservation, note, précaution pour l'enfant (affichée si le foyer porte `enfants`
  ou `bebe`). `basket_notes` : les principes du panier. Contenu issu de l'avis des experts du
  10 novembre (lyophilisés retenus pour le repas salé).
- **Quantités** : calculées par l'app pour le foyer (part × besoin quotidien × jours du palier,
  arrondi à l'unité supérieure, au moins 1). Rien n'est stocké côté catalogue pour un foyer.
- **Cases cochées** : déduites des articles, pas d'une nouvelle opération. Un article porte
  facultativement `basket` (id de ligne) dans `stock.upsert` ; les deux moteurs stockent la charge
  telle quelle (comme `location`). Une ligne est complète quand ses articles non périmés atteignent
  la cible. « Ajouter » préremplit l'article (quantité manquante, date estimée à corriger avec
  l'emballage) ; « Modifier » relie un article existant. Un id de ligne ne se renomme pas.

## Preuves : objets et talents qui valident des objectifs (2026-11-11)

Voir `docs/conseil/2026-11-11.md` pour les principes et l'audit des liens.

- Catalogue : `proves` (l'objet, un niveau ou un talent valide l'objectif tout seul) à côté de
  `objectives` (il y contribue). Un objet ne prouve ni une compétence ni un stock ; un lien n'est
  jamais dans les deux listes. L'ordre des niveaux ignore un objectif déjà lié plus bas, qu'un
  niveau supérieur peut prouver (lait infantile : commun contribue, épique prouve).
- Les preuves ne sont pas des opérations : `proofs()` les recalcule à chaque rejeu. L'état garde
  la date de la dernière déclaration de chaque objet, talent et article (`declared`).
- Date d'une preuve : déclaration ou mise à jour de l'objet ; si `expires_on` (« prochaine
  vérification ») tombe avant la revalidation de l'objectif, la preuve est antidatée pour expirer
  avec lui. Talent : `acquired_on`, sinon la déclaration. Réserve : dernier article déclaré de la
  catégorie, tant qu'un article est en stock.
- Validation manuelle et preuve : la plus récente compte. Retirer l'objet fait retomber
  l'objectif, sauf validation manuelle. Les objets déjà déclarés valident leurs objectifs dès la
  mise à jour, historique compris.

## Qui sait faire quoi, recyclage, contenu du Soigneur (2026-11-11)

Voir `docs/conseil/2026-11-11-competences.md`.

- **`holders` dans `talent.set`** : nombre de personnes du foyer qui maîtrisent le talent (1 si
  absent : les anciennes opérations restent valides). Un compteur, pas d'identité : les membres
  n'ont ni id ni prénom. Le réseau proche ne compte pas (reporté).
- **Catalogue des talents** : `scope` (`personne` par défaut, `foyer` pour un bien commun : plans,
  contacts, réseau ; le compteur ne s'affiche que pour `personne`), `critical` (geste vital, talent
  de personne), `refresh_days`, `retired`.
- **`every_adult` sur un objectif** (amende le principe 4 du 11/11) : un talent ne le prouve que si
  `holders` ≥ nombre d'adultes (`adult_member_types` dans `axes.yaml` : adulte, senior). Un adulte
  de plus fait retomber la preuve. Un objet ne prouve jamais un tel objectif. Seul
  `sante.adrenaline_formation` le porte : l'ajouter aux objectifs « chaque adulte » déjà prouvés
  (légitime défense, critères de départ) ferait retomber des preuves existantes.
- **`redundancy` sur un objectif** : `true` vise tous les talents critiques du lieu de vie
  (`competences.redondance`, palier 8), une liste ne vise que ces talents critiques
  (`competences.relais_gestes`, palier 5). Prouvé quand chaque talent visé est **acquis** et a
  `holders` ≥ 2 : un talent visé non coché bloque la preuve (avant le 03/12, seuls les talents acquis
  comptaient, et « Alerter » à deux suffisait au palier 9). Une preuve par talent visé, datée de sa
  dernière déclaration (celle qui fixe le compteur), pas d'`acquired_on`. Ne se met dans aucun
  `proves`. Pour un adulte seul, un proche joignable en quelques minutes compte dans `holders` : seuls
  les titres et la fiche le disent, la règle ne change pas. Voir `docs/conseil/2026-12-03.md`.
- **`refresh_days`** : badge « à entretenir » quand `acquired_on` (sinon la déclaration) + délai est
  passé ; affichage seulement, ni retrait ni effet sur les preuves. Refusé au chargement si un
  objectif prouvé porte déjà `revalidate_days` ou `due_month`. « Recyclé aujourd'hui » émet un
  `talent.set` daté du jour, ce qui redate aussi les preuves.
- **`retired`** : le talent n'occupe plus de case et sort des compteurs de l'arbre ; coché, il
  s'affiche sous « Hors de la grille » et prouve toujours. Un talent actif ne peut pas en dépendre.
- **Quatre branches** : le Soigneur a une branche « Accidents et climat », le Protecteur une branche
  « Route » (2026-12-04). Sur téléphone, les titres de branche passent sur deux lignes.

## Front sur GitHub Pages, serveur facultatif (2026-11-26)
- **Serveur configurable** (`ServerConfig` dans `store.ts`, gardé dans IndexedDB `meta.server`) :
  `url` vaut `""` (celui qui sert l'app), une adresse https, ou `null` (aucun : pas d'appel réseau,
  statut « Sans serveur »). La version GitHub Pages (`VITE_STANDALONE=1`) démarre à `null`.
- **Changer de serveur** remet le curseur à zéro et marque tout le journal à renvoyer ; le serveur
  dédoublonne par id. Envoi par lots de 1000 opérations (le serveur en accepte 5000).
- **Jeton** : `SHELTERKWAK_TOKEN` côté serveur protège toutes les routes `/api`
  (`Authorization: Bearer`, comparaison à temps constant) ; 401 affiché « Jeton refusé ». Pas de
  comptes : un serveur, un foyer, et Tailscale filtre déjà les appareils.
- **CORS** : `SHELTERKWAK_CORS_ORIGINS` (origines séparées par des virgules), avec
  `Access-Control-Allow-Private-Network` pour une page publique qui appelle une adresse Tailscale.
- **Chemin de base** : `VITE_BASE` (Vite, manifeste, `BrowserRouter basename`) ; `404.html` copie
  `index.html` pour les adresses profondes sur Pages.
- **Sauvegarde** : date de la dernière sauvegarde préparée (`meta.lastExportAt`) ; rappel après
  30 jours quand il n'y a pas de serveur. Réglages et import aussi sur le premier écran de
  l'accueil, pour rejoindre un foyer existant sans refaire l'interview.

- **Partager l'application** (onglet Foyer, `ShareGuide.tsx`) : modes opératoires « ajouter un membre
  du foyer » (adresse du serveur lue sur l'appareil, avertissement si elle est locale ; sans serveur,
  passage par une sauvegarde) et « faire essayer à un autre foyer » (message d'invitation partagé ou
  copié, lien GitHub Pages). Ni adresse de serveur ni jeton dans le code : l'app est publique.

## Panier du Garde-manger : oléagineux au lieu du chocolat (2026-12-03)
- La ligne `chocolat` du panier type (palier commun) doublait la carte « Chocolat » du groupe
  Réconfort, qui reste. Elle est remplacée par `oleagineux` (amandes, noisettes ou noix de cajou,
  même part de 6 %). Un article ancien qui cite `chocolat` compte toujours ses calories dans la
  réserve, mais ne remplit plus de ligne du panier. L'id `chocolat` ne se réutilise pas.

## Voiture dans l'eau (2026-12-04)
- Objectif `mobilite.voiture_eau` (palier 3, requis, tag `vehicule`, `kind: skill`) : prévention
  (demi-tour, trajet reporté en vigilance orange ou rouge) et sortie d'une voiture dans l'eau. Pour
  tous les foyers motorisés, pas seulement `risque_inondation` : on se fait piéger loin de chez soi.
  Un foyer motorisé déjà au palier 3 ou plus redescend au palier 2 tant qu'il ne l'a pas validé.
- Pas d'`every_adult` : le moteur compterait les seniors dépendants, qui ne sortiront pas par une
  vitre, et bloquerait le palier 3 (même raison que le refus du 03/12). Le titre dit « les adultes
  qui prennent la route ».
- Prouvé par le talent `protecteur.voiture_eau` (nouvelle branche « Route », rang 1, non critique
  car un talent ne filtre pas par tag, `refresh_days: 365`, donc pas de `revalidate_days` sur
  l'objectif). Les rangs 1 à 4 des arbres concernés étaient pleins, le rang 5 est celui du maître.
- `kit_vehicule` : deux brise-vitres au palier rustique, mise en garde sur le verre feuilleté, lien
  `objectives` au niveau de la carte (un objectif compétence ne se lie pas à un palier).
- Fiche de crise `voiture_eau` (tag `vehicule`). Pas d'outil de découpe du verre feuilleté.
  Voir `docs/conseil/2026-12-04-voiture-eau.md`.


## La tour remplace les monuments (2026-12-05)
- Les 21 monuments au choix (colonne, pyramide, tornade…) et leurs animations GSAP sont retirés :
  ils n'avaient aucun lien entre eux ni avec l'app. Une seule tour d'échecs de 9 assises les
  remplace (`frontend/src/lib/tower.ts`, `components/Tower.tsx`), sans animation ni décor.
- Seule personnalisation : la couleur des briques, champ `tower_color` du foyer (dix teintes,
  `brique` par défaut ou pour une valeur inconnue). Le champ `monument` des opérations déjà
  écrites reste dans le journal et n'est plus lu. L'interrupteur d'animation (réglage local de
  l'appareil) disparaît avec elles, comme la dépendance `gsap`.
- Le vocabulaire suit : « tambour » devient « assise » dans l'interface et dans les messages des
  deux moteurs (fixtures régénérées). L'onglet d'accueil s'appelle « Tour ».
- Parcours de conception (logement en coupe, abri, dôme, forteresse, échelle sobre) dans
  `docs/conseil/2026-12-04-foyer.md`.
- Carte `ruban_adhesif` retirée (2026-12-05) : redondante avec le `kit_confinement` (ruban large
  pour calfeutrer) et la `caisse à outils` (ruban toilé pour réparer). Une déclaration déjà au
  journal reste et n'est plus lue.

## Sports de combat et cartes de défense visibles (2026-12-05)
- Arbre de talents `combattant` (« Sports de combat »), quatrième spécialité du domaine Protéger,
  trois branches : pieds-poings (boxe anglaise, kick-boxing, muay thaï), corps à corps et sol (judo,
  lutte, jiu-jitsu), self-défense réaliste (krav maga : frapper pour fuir, étranglements, arme
  blanche). Le maître (`combattant.maitre`, combat sous stress) prouve `defense.sparring`.
- Objectifs `defense.sport_frappe`, `defense.sport_prehension` (palier 6) et `defense.sparring`
  (palier 8) : facultatifs (bonus), ils ne bloquent aucun palier et ne changent aucun niveau.
- Carte `equipement_combat` (opt_in, groupe defense) : une compétence ne se prouve pas par un objet,
  la carte n'est donc liée à aucun objectif.
- Champ `show_defense_gear` du foyer, lu par le front seulement (comme `tower_color`) : l'inventaire
  affiche alors toutes les cartes du groupe `defense`, sans les compter dans l'avancement ni dans
  les prochains achats.

## Scénario de bout en bout sur un serveur jetable (2026-12-10)
- Sans `BASE_URL`, `frontend/e2e/offline-sync.cjs` démarre le serveur sur un port libre, avec une
  base SQLite temporaire et sans jeton, puis l'arrête et supprime la base. Il visait le port 8000,
  où peut tourner un serveur sur une vraie base. Playwright est une dépendance de dev du front.
