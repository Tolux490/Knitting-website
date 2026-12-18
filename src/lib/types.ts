/** Shared product types. Public pages and admin both use these. */

export type ProductType = "hat" | "scarf" | "set";
export type ProductStatus = "available" | "custom" | "sold" | "hidden";
/** Statuses the public can ever see. Hidden never leaves the database for anon. */
export type PublicProductStatus = Exclude<ProductStatus, "hidden">;

export type ProductImage = {
  id: string;
  /** Full public URL, or null for a placeholder (demo products). */
  url: string | null;
  alt: string;
  sortOrder: number;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  type: ProductType;
  /** Price in grosze (integer). Never a float. */
  priceGrosze: number;
  vintedUrl: string;
  status: ProductStatus;
  yarn: string | null;
  size: string | null;
  hours: number | null;
  colour: string | null;
  description: string | null;
  sortOrder: number;
  soldAt: string | null;
  createdAt: string;
  images: ProductImage[];
  /** true for demo/example data: every price, yarn, size, hours shows "przykład". */
  isExample: boolean;
};

export type PublicProduct = Product & { status: PublicProductStatus };

export const productTypeLabel: Record<ProductType, string> = {
  hat: "Czapka",
  scarf: "Szalik",
  set: "Zestaw",
};

/** Filter labels on the public grid (plural). */
export const productTypeFilterLabel: Record<ProductType, string> = {
  hat: "Czapki",
  scarf: "Szaliki",
  set: "Zestawy",
};

/** Handwritten status labels (public). */
export const publicStatusLabel: Record<PublicProductStatus, string> = {
  available: "gotowe od ręki",
  custom: "na zamówienie",
  sold: "sprzedane",
};

/** Status labels in mum's admin list. */
export const adminStatusLabel: Record<ProductStatus, string> = {
  available: "na stronie",
  custom: "na stronie, na zamówienie",
  sold: "sprzedane",
  hidden: "ukryte",
};
