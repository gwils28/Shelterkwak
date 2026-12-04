# Réunion du conseil, 4 décembre 2026 : la voiture prise par l'eau

Participants :
- le **Pisteur** (autonomie en milieu naturel et rural) ;
- le **Tacticien** (crise urbaine et logistique) ;
- la **Sentinelle** (santé, publics vulnérables, psychologie).

Demande du mainteneur : des éléments (objectifs, inventaire, compétences) contre le risque de mourir
piégé dans sa voiture lors d'inondations, de fortes pluies ou de débordements de cours d'eau, sans
plus que nécessaire (exemple donné : un brise-vitre). Question annexe : faut-il un outil de découpe du
verre feuilleté, conseillé au mainteneur pour le cas où toutes les vitres le sont ?

Chaque expert a analysé seul, à partir du même brief et des propositions de départ de l'agent
principal, avec vérification en ligne. L'agent principal a mené le débat et la synthèse. Le
mainteneur a validé le plan, puis le placement du talent dans une branche « Route » du Protecteur.

## État initial

- `securite.crue` (palier 3) : « ne jamais traverser une zone inondée », seulement pour les foyers
  `risque_inondation`, comme la question de l'interview et la fiche de crise `inondation` (« 30 cm
  d'eau suffisent à emporter une voiture »).
- `kit_vehicule` : rien pour sortir d'un véhicule. `physique.nageur` et `securite.alertes`
  (Vigicrues, vigilance) existent.
- Rien sur ce qu'on fait une fois dans la voiture qui part, ni pour les foyers motorisés hors zone
  inondable.

## Le chiffre de départ

« Une personne par semaine » n'est confirmé par aucune source trouvée. La mission IGA/IGEDD de 2023
(rapport 22029-R) compte 649 morts ou disparus dus aux inondations de 1973 à 2022, environ 13 par
an, toutes circonstances confondues. Le véhicule y est l'une des grandes circonstances et une
priorité : franchissement de ponts et de gués, excès de confiance, motif du trajet (aller chercher
les enfants). La part exacte des véhicules n'a pas pu être lue (PDF du ministère en erreur). Le
chiffre du mainteneur additionne peut-être toutes les immersions de véhicules (étude BEA-TT, sorties
de route dans les canaux et plans d'eau comprises). **Décision : aucun chiffre dans l'app.**

## Points de débat marquants

- **Unanimité : la prévention prime sur l'évacuation.** On meurt d'abord en décidant de passer. Les
  trois experts veulent la règle « eau sur la route : demi-tour » pour tous les foyers motorisés.
  Pisteur et Tacticien : repérer radiers, gués et points bas de ses trajets habituels. La Sentinelle :
  « L'école garde les enfants : on n'y va pas sous l'orage. »
- **Outil de découpe du verre feuilleté : rejet unanime.** Au test de l'AAA (2019), aucun des six
  brise-vitres n'a traversé le feuilleté. Une découpe prend 20 à 30 s à sec et au calme, pour environ
  une minute disponible, et l'outil donne une fausse assurance qui peut pousser à s'engager. La parade
  est gratuite : ouvrir la vitre tout de suite (au test du TCS, les lève-vitres marchaient encore
  après 10 minutes, sans garantie) et savoir laquelle est trempée.
- **Quelle vitre briser** : le Tacticien proposait la lunette arrière ; Pisteur et Sentinelle
  (et le TCS) la jugent trop loin. Retenu : la vitre latérale trempée repérée à l'avance.
- **Le toit** : le Tacticien voulait y monter et attendre, le Pisteur seulement si la rive est hors
  d'atteinte. Retenu : rive proche et eau calme, sinon toit ; jamais nager dans le courant.
- **Qui sait faire** : la Sentinelle veut chaque adulte, pas seulement le conducteur, qui peut être
  sonné ; le Tacticien un brise-vitre côté passager. Retenu : deux brise-vitres, « les adultes qui
  prennent la route ». Pas de `every_adult` : il compterait un senior dépendant (refusé le 03/12).
- **Ordre des gestes** (protocole Giesbrecht, repris par la GRC en 2025) : ceinture, vitre, enfants
  du plus grand au plus petit, sortir ; pas de téléphone avant d'être dehors ; ne jamais attendre que
  l'habitacle se remplisse.
- **Personnes âgées ou à mobilité réduite** (Sentinelle) : elles ne sortiront souvent pas par une
  vitre ; pour elles, la seule protection est de ne pas partir. Le texte le dit.
- **Refusés** : gilet ou bouée dans la voiture, objectif « nager tout habillé », nouvelle carte
  d'inventaire, talent critique (un talent ne filtre pas par tag et s'imposerait aux foyers sans
  voiture).

## Décisions retenues

1. Objectif `mobilite.voiture_eau`, palier 3, tag `vehicule` : « Route inondée : demi-tour ;
   vigilance orange ou rouge pluie-inondation : trajet reporté ; les adultes qui prennent la route
   savent sortir d'une voiture dans l'eau ». Le `why` porte les radiers, l'école et les personnes
   qui ne peuvent pas sortir.
2. `kit_vehicule`, palier rustique : deux brise-vitres coupe-ceinture à ressort, fixés à portée du
   conducteur et du passager avant ; mise en garde sur le verre feuilleté et le marquage des vitres.
3. Talent `protecteur.voiture_eau` « Voiture dans l'eau », nouvelle branche « Route » du Protecteur,
   rang 1, non critique, à entretenir chaque année, avec exercice à sec (marquage lu, brise-vitre
   atteint ceinture bouclée, harnais du siège auto détaché les yeux fermés). Il prouve l'objectif.
4. Fiche de crise `voiture_eau` (tag `vehicule`), cinq lignes, la prévention en premier.

Effet sur les paliers : un foyer motorisé déjà au palier 3 ou plus redescend au palier 2 tant qu'il
n'a pas validé l'objectif.

## Prochaines étapes

- Fait le jour même : références de brise-vitres à ressort vérifiées par le Fourrier pour `kit_vehicule`
  (`catalog/references.yaml`, `docs/marche/2026-12-04.md`).
- Plus tard, si besoin : aligner « 30 cm » de la fiche `inondation` sur la campagne gouvernementale
  2026 (« quelques centimètres d'eau suffisent »).
- La branche « Route » peut accueillir d'autres gestes de la route.

## Sources citées par les experts

- Mission IGA/IGEDD 2023, résumé IRMa : https://www.irma-grenoble.com/PDF/risques_infos/N47/47article10.pdf
- Rapport 22029-R : https://interieur.gouv.fr/content/download/136381/1079699/file/22029R%20-%20D%C3%A9c%C3%A8s-inondations.pdf (inaccessible le 04/12)
- MIIAM-Cerema, victimologie : https://www.dre.paca.developpement-durable.gouv.fr/IMG/pdf/cr_atelier_web_miiam_-_victimologie_2020-10-22_vf.pdf
- BEA-TT, immersions de véhicules : https://www.bea-tt.developpement-durable.gouv.fr/IMG/pdf/beatt_etude-immersion_rapport_final.pdf
- BEA-TT, réponse de la DGEC sur les brise-vitres : https://www.bea-tt.developpement-durable.gouv.fr/IMG/pdf/etude_immersions_reponse_dgec.pdf
- Campagne pluies-inondations 2026 : https://www.ecologie.gouv.fr/sites/default/files/documents/20260911_DP_Campagne_Pluies_Inondations.pdf
- Consignes gouvernementales : https://www.info.gouv.fr/actualite/orages-et-inondations-adoptez-les-bons-reflexes
- AAA, test des brise-vitres : https://newsroom.aaa.com/2019/07/vehicle-escape-tools-testing
- TCS, voiture dans l'eau : https://www.tcs.ch/fr/tests-conseils/conseils/tous-les-themes/voiture-dans-eau.php
- GRC 2025 : https://rcmp.ca/en/saskatchewan/news/2025/09/dont-panic-saskatchewan-rcmps-underwater-recover-team-urt-shares-vehicle-submersion-survival-tips
- Giesbrecht (NPR) : https://www.npr.org/2024/03/26/1241003930/car-submerged-underwater-escape
- L'Argus, vitrage latéral feuilleté : https://www.largus.fr/actualite-automobile/le-vitrage-lateral-feuillete-arrive-48860.html
