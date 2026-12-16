import { useId } from "react";

/**
 * Illustration vectorielle stylisée d'un macaron (élément graphique, et non une
 * photographie de produit). Utilisée tant qu'aucune photo officielle n'est fournie.
 */
export function MacaronArt({
  shell = "#E9C4C4",
  filling = "#FFFDF9",
  className,
  title,
}: {
  shell?: string;
  filling?: string;
  className?: string;
  title?: string;
}) {
  const id = useId().replace(/:/g, "");
  const foot = Array.from({ length: 22 }, (_, i) => {
    const x = 22 + i * 7.4;
    return `M${x} 0 q1.8 5 3.7 0`;
  }).join(" ");
  return (
    <svg viewBox="0 0 200 150" className={className} role={title ? "img" : "presentation"} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <defs>
        <radialGradient id={`sh-${id}`} cx="38%" cy="28%" r="80%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.38" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="138" rx="78" ry="7" fill="#3B2621" opacity="0.08" />
      {/* coque inférieure */}
      <path d="M18 98 C18 86 40 82 100 82 C160 82 182 86 182 98 C182 118 150 128 100 128 C50 128 18 118 18 98Z" fill={shell} />
      <path d="M18 98 C18 86 40 82 100 82 C160 82 182 86 182 98 C182 118 150 128 100 128 C50 128 18 118 18 98Z" fill="#3B2621" opacity="0.07" />
      <g transform="translate(0 84)" stroke={shell} strokeWidth="5" fill="none" strokeLinecap="round">
        <path d={foot} />
      </g>
      {/* garniture */}
      <path d="M24 78 C24 70 46 66 100 66 C154 66 176 70 176 78 C176 88 154 90 100 90 C46 90 24 88 24 78Z" fill={filling} />
      {/* pied de la coque supérieure */}
      <g transform="translate(0 64)" stroke={shell} strokeWidth="6" fill="none" strokeLinecap="round">
        <path d={foot} />
      </g>
      {/* coque supérieure */}
      <path d="M16 62 C16 30 52 16 100 16 C148 16 184 30 184 62 C184 70 160 72 100 72 C40 72 16 70 16 62Z" fill={shell} />
      <path d="M16 62 C16 30 52 16 100 16 C148 16 184 30 184 62 C184 70 160 72 100 72 C40 72 16 70 16 62Z" fill={`url(#sh-${id})`} />
    </svg>
  );
}
