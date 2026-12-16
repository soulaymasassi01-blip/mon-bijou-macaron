# Design system — style « boutique au store rayé »

> **Origine** : palette, typographies et motifs repris de la maquette fournie par la propriétaire (décembre 2026) : encre prune, rose framboise, bleu aqua, store rayé bleu et blanc des boutiques, étiquette festonnée du logo. Tant qu'elle n'a pas été confirmée comme charte officielle, la case « Palette validée » reste décochée dans *Paramètres › Couleurs autorisées*, où les couleurs restent modifiables.

## Principes
Une boutique de quartier soignée : fonds blancs et aqua, store rayé sous l'en-tête, boutons carrés, texte en casse normale, photos des créations mises en avant. À éviter : emojis, dégradés artificiels, cartes très arrondies, codes « SaaS ».

## Couleurs (jetons `--color-*`)
Les noms historiques des jetons sont conservés pour ne pas toucher aux composants.

| Jeton | Valeur | Usage |
|---|---|---|
| cream / ivory | #FFFFFF | Fond, surfaces |
| powder | #FBDBE5 | Rose pâle : aplats, sections |
| rose | #C22D66 | Framboise : boutons principaux |
| rose-deep | #A02152 | Survol des boutons, texte d'accent, surtitres |
| pistachio | #D1EBF1 | Aqua : bannière, sections |
| pistachio-deep | #1F6B78 | Messages de succès, texte sur aqua |
| cocoa | #43264D | Encre prune : texte, pied de page |
| cocoa-soft | #6F5578 | Texte secondaire |
| champagne | #8CCFDB | Bleu du store : rayures, filets, texte sur fond prune |
| champagne-deep | #1F6B78 | Texte bleu sur fond clair |
| line | #E6DBE9 | Bordures |
| sky | #DBE8FA | Fond bleu pâle (événements) |

Contraste mesuré (WCAG) — sur blanc : prune 12,9:1 ; prune-soft 6,5:1 ; framboise 5,4:1 (texte blanc sur bouton framboise : 5,4:1) ; rose-deep 7,4:1 ; bleu foncé 6,1:1. Sur aqua : prune 10,4:1 ; rose-deep 6,0:1 ; bleu foncé 4,9:1. Le bleu du store (1,7:1 sur blanc) est réservé aux rayures, aux filets et au texte sur fond prune.

## Typographies (auto-hébergées, @fontsource)
- **Gilda Display** — titres (`.display-xl/lg/md`).
- **Jost** (variable) — texte courant (17 px), surtitres (`.eyebrow`), boutons, en casse normale.

## Composants (src/app/globals.css)
`.awning` (store rayé), `.scallop` (pastille festonnée), `.container-page`, `.eyebrow`, `.display-*`, `.lead`, `.btn` + `.btn-primary | .btn-outline | .btn-light`, `.link-underline`, `.facet-rule` (filet orné), `.field-label`, `.field`, `.prose-mbm`.

## Mouvement
Apparitions discrètes (`Reveal`, translation 12–16 px, 0,6–0,8 s, courbe `ease-soft`). `prefers-reduced-motion` désactive toutes les animations.

## Illustrations
Faute de photos officielles, les compositions de l'accueil sont des **illustrations SVG** (`MacaronArt`) clairement stylisées : elles ne représentent aucun produit réel et disparaissent dès qu'un visuel officiel est choisi.

## Accessibilité
Lien d'évitement, focus visibles, libellés sur tous les champs, messages d'erreur liés (`aria-describedby`), menus et lightbox au clavier (Échap, flèches), cibles tactiles ≥ 40 px, aucune information portée par la seule couleur.
