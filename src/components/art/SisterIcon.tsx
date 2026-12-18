import { assets, type SisterIconName } from "@/lib/assets";

/**
 * TEMPORARY line icons, drawn in code with one consistent pen (1.6 stroke,
 * round caps, slightly wobbly curves). NOT sister's artwork: as soon as her
 * file exists at public/assets/sister/icons/<name>.svg it replaces these.
 * No icon library is used on the public site, by design.
 */
const paths: Record<SisterIconName, React.ReactNode> = {
  hat: (
    <>
      <path d="M9.2 31.5c-.4-8.6 5.6-16.1 14.8-16.4 9.4-.3 15.7 7.1 15.2 16.6" />
      <path d="M7.6 31.8c10.8-1.3 21.9-1.4 33.1.1l-.3 5.8c-11.1-1.4-21.9-1.3-32.6.1z" />
      <path d="M13.3 32.1l.2 4.7M18.4 31.6l.1 4.9M23.8 31.4v5M29.3 31.5l-.1 4.9M34.6 31.9l-.2 4.8" />
      <path d="M24.2 15.1c-2.9-.3-4.9-2.6-4.6-5.4.3-2.9 2.8-4.8 5.6-4.5 2.8.3 4.6 2.8 4.3 5.4-.4 2.8-2.6 4.8-5.3 4.5z" />
      <path d="M21.9 8.4c1.4 1 2.6 2.4 3.3 4.1M26.8 7.2c-.6 1.6-.7 3.4-.2 5" />
    </>
  ),
  scarf: (
    <>
      <path d="M14.5 9.2c5.7 3 13.4 3.1 19.4-.2l1.6 6.1c-6.7 3.3-15.6 3.2-22.4-.3z" />
      <path d="M17.3 15.6c-.6 7.8-.4 15.4.6 22.7l6.1-.5c-.9-7.1-1-14.2-.5-21.3" />
      <path d="M26.4 16.4c1.8 6.3 3.6 12.9 4.5 19.6l5.9-1.3c-1.1-6.8-2.9-13.3-5-19.7" />
      <path d="M18.4 38.4l-.4 3.6M20.4 38.2v3.7M22.5 38l.2 3.6M31.5 36l.2 3.8M33.6 35.5l.5 3.7M35.6 35l.7 3.5" />
    </>
  ),
  yarn: (
    <>
      <path d="M24.1 38.6c-8.2.2-14.6-6.2-14.7-14.4-.1-8.2 6.4-14.6 14.5-14.7 8.2-.1 14.7 6.3 14.6 14.5-.1 8.1-6.3 14.4-14.4 14.6z" />
      <path d="M12.4 17.4c6.6 1.1 13.6 6.8 16.9 19.7M16.3 12.3c6.4 2.4 12.4 9.2 14.6 22.7M10.4 27.2c5.8-.7 12.6 2.6 15.2 11" />
      <path d="M36.9 18.2c-6.2 2.3-11.9 7.7-14.3 18.9" />
      <path d="M38.4 26.4c2.4 3.2 3.3 7.1 6.6 9.4" />
    </>
  ),
  parcel: (
    <>
      <path d="M8.6 17.2l15.5-6.6 15.6 6.4-.3 18.1-15.4 6.5-15.5-6.6z" />
      <path d="M8.8 17.4l15.3 6.5 15.4-6.6M24.1 23.9l.1 17.3" />
      <path d="M16.3 13.9l15.4 6.6.1 5.9" />
      <path d="M28.6 30.9c1.8-1.3 4.1-1.9 6.3-1.6" />
    </>
  ),
};

export function SisterIcon({
  name,
  size = 44,
  className = "",
  label,
}: {
  name: SisterIconName;
  size?: number;
  className?: string;
  /** Accessible label; omit when the icon is decorative next to text. */
  label?: string;
}) {
  const real = assets.sister.icons[name];
  if (real) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={real} alt={label ?? ""} width={size} height={size} className={className} />;
  }
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-placeholder="sister-icon"
    >
      {paths[name]}
    </svg>
  );
}
