/**
 * Section heading with optional handwritten kicker ("czekają na nowy dom").
 * `data-thread-loop` tells ThreadLine to tie a small loop at this height.
 */
export function SectionHeading({
  id,
  kicker,
  children,
  className = "",
  as: Tag = "h2",
}: {
  id: string;
  kicker?: string;
  children: React.ReactNode;
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={className} data-thread-loop="">
      {kicker ? <p className="t-hand mb-1.5">{kicker}</p> : null}
      <Tag id={id} className="t-h2">
        {children}
      </Tag>
    </div>
  );
}
