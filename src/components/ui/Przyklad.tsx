/**
 * "przykład" badge. Every example value (price, yarn, size, hours, story,
 * colour) carries one until mum confirms the real fact.
 */
export function Przyklad({ className = "" }: { className?: string }) {
  return (
    <span className={`example-badge ${className}`} title="Przykład. Prawdziwa wartość pojawi się, gdy mama ją potwierdzi.">
      przykład
    </span>
  );
}

/** Wraps a value and appends the badge only when `example` is true. */
export function MaybeExample({ example, children }: { example: boolean; children: React.ReactNode }) {
  return (
    <>
      {children}
      {example ? (
        <>
          {" "}
          <Przyklad />
        </>
      ) : null}
    </>
  );
}
