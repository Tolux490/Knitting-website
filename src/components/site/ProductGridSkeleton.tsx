import { ProductSectionShell } from "./ProductSectionShell";
import styles from "./ProductTag.module.css";

/**
 * Suspense fallback for the product grid: three empty paper tags with a stitch
 * line creeping slowly round them, like work still on the needles.
 * Same shape language as ProductTag. Reduced motion: static.
 */
export function ProductGridSkeleton() {
  return (
    <ProductSectionShell busy>
      <p className="sr-only" role="status">
        Ładuję rzeczy…
      </p>
      {/* filter row placeholder keeps the grid from jumping */}
      <div aria-hidden="true" className="mt-6 flex gap-4 py-1.5 lg:mt-8">
        {[64, 52, 56, 62].map((w, i) => (
          <span key={i} className="flex min-h-12 items-center px-1.5">
            <svg width={w} height="6" viewBox={`0 0 ${w} 6`} fill="none">
              <path
                d={`M1 3.2 C ${w * 0.3} 2.2, ${w * 0.6} 4, ${w - 1} 2.8`}
                stroke="var(--kraft-line)"
                strokeWidth="2"
                strokeDasharray="5 4"
                strokeLinecap="round"
              />
            </svg>
          </span>
        ))}
      </div>
      <ul
        aria-hidden="true"
        className="mt-4 grid list-none grid-cols-1 gap-x-[var(--grid-gap)] gap-y-[var(--grid-gap)] p-0 sm:grid-cols-2 lg:mt-6 lg:grid-cols-3"
      >
        {[0, 1, 2].map((i) => (
          <li
            key={i}
            className={`pt-[76px] ${i === 1 ? "hidden sm:block" : ""} ${i === 2 ? "hidden lg:block" : ""}`}
          >
            <TagSilhouette />
          </li>
        ))}
      </ul>
    </ProductSectionShell>
  );
}

/* viewBox units ≈ px of a typical tag; aspect ratio is fixed so corners stay true. */
const W = 320;
const H = 640;
const C = 26;

function TagSilhouette() {
  const stitchPath = `M${C + 3} 8 L${W - C - 3} 8 L${W - 8} ${C + 3} L${W - 8} ${H - 8} L8 ${H - 8} L8 ${C + 3} Z`;
  return (
    <div className={`${styles.tag} w-full`} style={{ aspectRatio: `${W} / ${H}` }}>
      <div className={styles.silhouette} />
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="absolute inset-0 h-full w-full overflow-visible"
        fill="none"
        strokeLinecap="round"
      >
        {/* resting thread loop, pale */}
        <path d={`M${W / 2 - 1} 27 C ${W / 2 - 3} 11, ${W / 2 - 18} -5, ${W / 2 - 13} -28 C ${W / 2 - 10} -41, ${W / 2 - 5} -50, ${W / 2 - 1} -54`} stroke="var(--sea-soft)" strokeWidth="2.6" />
        <path d={`M${W / 2 + 1} 27 C ${W / 2 + 3} 12, ${W / 2 + 18} -4, ${W / 2 + 14} -26 C ${W / 2 + 12} -40, ${W / 2 + 5} -50, ${W / 2 + 1} -54`} stroke="var(--sea-soft)" strokeWidth="2.6" />
        <circle cx={W / 2} cy={30} r={7} stroke="var(--kraft-line)" strokeWidth="1.2" />
        {/* creeping stitch round the edge */}
        <path className={styles.stitch} d={stitchPath} stroke="var(--kraft-line)" strokeWidth="1.6" strokeDasharray="7 5" />
        {/* photo frame + text lines, drawn as stitches, not grey bars */}
        <rect x="18" y="52" width={W - 36} height={(W - 36) * 1.25} stroke="var(--kraft-line)" strokeWidth="1.4" strokeDasharray="4 5" />
        <path
          className={styles.stitch}
          d={`M18 ${430} h96 M18 ${462} h190 M18 ${494} h70 M18 ${540} h${W - 36} M18 ${572} h${W - 36}`}
          stroke="var(--kraft-line)"
          strokeWidth="2.4"
          strokeDasharray="6 5"
        />
      </svg>
    </div>
  );
}
