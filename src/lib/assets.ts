import manifest from "@/generated/asset-manifest.json";

/**
 * Build-time asset manifest (see scripts/generate-asset-manifest.mjs).
 * Each value is the public path of the real file, or null → render a placeholder.
 */
export type HatLineData = {
  viewBox: string;
  paths: string[];
  looseEnd: { x: number; y: number } | null;
};

export type AssetManifest = {
  sister: {
    logo: string | null;
    hatLine: string | null;
    hatLineData: HatLineData | null;
    soldStamp: string | null;
    stitchDivider: string | null;
    icons: { hat: string | null; scarf: string | null; yarn: string | null; parcel: string | null };
  };
  photos: {
    heroHands: string | null;
    mumAtTable: string | null;
    yarnColours: string | null;
    yarnCloseup: string | null;
    parcel: string | null;
    ogImage: string | null;
  };
};

export const assets = manifest as AssetManifest;
export type SisterIconName = keyof AssetManifest["sister"]["icons"];
export type PhotoName = keyof AssetManifest["photos"];
