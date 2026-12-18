# Sister's drawings

Drop files with exactly these names. Rebuild (or restart `npm run dev`) and the
site swaps the placeholder for the real drawing automatically. SVG preferred
(PNG/WebP also accepted with the same base name).

| File | Used for | Placeholder until then |
| --- | --- | --- |
| logo.svg | Header, footer, admin, favicon source | dashed circle + shop name |
| hat-line.svg | Hero hat that draws itself | temporary hat drawn in code |
| sold-stamp.svg | "SPRZEDANE" stamp on sold tags | brown circular stamp in code |
| stitch-divider.svg | Section dividers | running stitch drawn in code |
| icons/hat.svg, icons/scarf.svg, icons/yarn.svg, icons/parcel.svg | Trust strip, empty states | line icons drawn in code |

hat-line.svg must be stroke paths (no fills), traced as ONE continuous line from
the brim to the pompom. Optionally add `<circle id="loose-end" cx=".." cy=".." r="1"/>`
where the yarn leaves the hat: the page thread starts there.
