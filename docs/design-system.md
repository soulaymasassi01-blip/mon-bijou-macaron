# Design system (provisoire)

> **Palette et typographies provisoires** : elles ne constituent pas la charte officielle de la marque. Les couleurs sont modifiables dans *Paramètres › Couleurs autorisées* ; la case « Palette validée » indique qu'elles sont devenues officielles.

## Principes
Élégance pâtissière, beaucoup d'air, contrastes doux, détails fins (filets champagne, arches). À éviter : emojis, dégradés artificiels, cartes très arrondies, couleurs agressives, codes « SaaS ». Rayons de 2 px maximum.

## Couleurs (jetons `--color-*`)
| Jeton | Valeur | Usage |
|---|---|---|
| cream | #FBF6EF | Fond principal |
| ivory | #FFFDF9 | Surfaces, cartes |
| powder | #E9C4C4 | Aplats doux, illustrations |
| rose | #B86F7C | Accents décoratifs |
| rose-deep | #8B4654 | Texte d'accent (contraste AA) |
| pistachio | #B9C7A1 | Accents secondaires |
| pistachio-deep | #5F6F45 | Messages de succès |
| cocoa | #3B2621 | Texte, boutons principaux |
| cocoa-soft | #6B5048 | Texte secondaire |
| champagne | #C9A86A | Filets, surtitres |
| champagne-deep | #8A6A2E | Surtitres sur fond clair (contraste AA) |
| line | #E8DCCB | Bordures |

Contraste mesuré sur crème (WCAG) : cacao 13,2:1 ; cacao-soft 6,8:1 ; rose-deep 6,3:1 ; pistachio-deep 5,1:1 ; champagne-deep 4,7:1 (AA). Le champagne clair (2,1:1) est réservé aux filets décoratifs et au texte sur fond cacao.

## Typographies (auto-hébergées, @fontsource)
- **Cormorant Garamond** — titres (`.display-xl/lg/md`), italique pour les accents.
- **Jost** (variable) — texte courant, surtitres en capitales espacées (`.eyebrow`), boutons.

## Composants (src/app/globals.css)
`.container-page`, `.eyebrow`, `.display-*`, `.lead`, `.btn` + `.btn-primary | .btn-outline | .btn-light`, `.link-underline`, `.facet-rule` (filet orné), `.field-label`, `.field`, `.prose-mbm`.

## Mouvement
Apparitions discrètes (`Reveal`, translation 12–16 px, 0,6–0,8 s, courbe `ease-soft`). `prefers-reduced-motion` désactive toutes les animations.

## Illustrations
Faute de photos officielles, les compositions de l'accueil sont des **illustrations SVG** (`MacaronArt`) clairement stylisées : elles ne représentent aucun produit réel et disparaissent dès qu'un visuel officiel est choisi.

## Accessibilité
Lien d'évitement, focus visibles, libellés sur tous les champs, messages d'erreur liés (`aria-describedby`), menus et lightbox au clavier (Échap, flèches), cibles tactiles ≥ 40 px, aucune information portée par la seule couleur.
