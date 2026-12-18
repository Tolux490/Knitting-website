"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { LogoMark } from "./LogoMark";
import { RunningStitch } from "./RunningStitch";
import { navLinks, vintedProfileLink } from "./nav";
import styles from "./MobileMenu.module.css";

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Mobile / tablet menu (below 1024px).
 * - "Menu" button → full-screen warm paper panel that grows out of the button.
 * - Focus moves to "Zamknij", Tab is trapped inside, Escape closes,
 *   focus returns to "Menu". Page scroll is locked while open.
 * - Tapping a link closes the panel, then scrolls to the section.
 */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  /** Set when a link was tapped: after closing we scroll there instead of refocusing "Menu". */
  const pendingTarget = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);

  const openMenu = () => {
    const btn = buttonRef.current;
    const panel = panelRef.current;
    if (btn && panel) {
      const r = btn.getBoundingClientRect();
      panel.style.setProperty("--mx", `${r.left + r.width / 2}px`);
      panel.style.setProperty("--my", `${r.top + r.height / 2}px`);
    }
    setOpen(true);
  };
  const close = useCallback(() => setOpen(false), []);

  // Open: lock scroll, focus "Zamknij", trap Tab, Escape closes.
  useEffect(() => {
    if (!open) return;
    wasOpen.current = true;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => closeRef.current?.focus());

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !panelRef.current.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panelRef.current.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);

    // Rotating a tablet to desktop width: the panel is not needed any more.
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onMq);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onMq);
      html.style.overflow = prevOverflow;
    };
  }, [open]);

  // After closing: go to the tapped section, or give focus back to "Menu".
  useEffect(() => {
    if (open || !wasOpen.current) return;
    wasOpen.current = false;
    const target = pendingTarget.current;
    pendingTarget.current = null;
    if (target) {
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    } else {
      buttonRef.current?.focus();
    }
  }, [open]);

  const onLinkClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    const hash = href.split("#")[1];
    const target = hash && window.location.pathname === "/" ? document.getElementById(hash) : null;
    if (target) {
      e.preventDefault();
      pendingTarget.current = target;
      window.history.pushState(null, "", `#${hash}`);
    }
    setOpen(false);
  };

  const vinted = vintedProfileLink();

  return (
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        onClick={openMenu}
        aria-expanded={open}
        aria-controls="menu-mobilne"
        className={`${styles.menuButton} -mr-2 inline-flex min-h-12 min-w-12 items-center gap-2.5 rounded-sm px-2 font-medium text-ink`}
      >
        <span>Menu</span>
        <svg
          className={styles.burger}
          width="26"
          height="20"
          viewBox="0 0 26 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M2 4.2c6.8-.9 14.3-1 22 .1" />
          <path d="M3.4 10.1c5.9-.5 12.1-.4 19.3.3" />
          <path d="M2 16c7.2-.7 14.7-.6 22-.1" />
        </svg>
      </button>

      <div
        ref={panelRef}
        id="menu-mobilne"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        data-open={open}
        inert={!open}
        className={styles.panel}
      >
        <div className="page-container flex h-[var(--header-h)] shrink-0 items-center justify-between gap-6">
          <LogoMark size={44} />
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className="-mr-2 inline-flex min-h-12 min-w-12 items-center gap-2.5 rounded-sm px-2 font-medium text-ink"
          >
            <span>Zamknij</span>
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
              <path d="M4.2 3.8c4.6 4.5 9.2 9.3 13.7 14.3" />
              <path d="M18 4.1c-4.8 4.3-9.4 8.9-14 14" />
            </svg>
          </button>
        </div>
        <div className="page-container shrink-0">
          <RunningStitch tone="bark" opacity={0.6} />
        </div>

        <nav aria-label="Menu" className="page-container flex flex-1 flex-col pt-6 pb-10">
          <p className={`${styles.item} t-hand mb-2`} style={{ "--i": 0 } as CSSProperties}>
            ręcznie, w Polsce
          </p>
          <ul>
            {navLinks.map((l, i) => (
              <li key={l.href} className={styles.item} style={{ "--i": i + 1 } as CSSProperties}>
                <a
                  href={l.href}
                  onClick={(e) => onLinkClick(e, l.href)}
                  className="group flex min-h-16 items-center justify-between gap-4 border-b border-dashed border-kraft-line py-2 font-serif text-[1.75rem] leading-tight font-semibold text-ink"
                >
                  {l.label}
                  <svg
                    width="28"
                    height="16"
                    viewBox="0 0 28 16"
                    fill="none"
                    stroke="var(--sea-deep)"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                  >
                    <path d="M2 8.6c7.6-.8 15.4-.9 23-.3" />
                    <path d="M19.2 3.1c2.1 1.9 4 3.6 5.9 5.3-2 1.6-3.9 3.2-5.6 5" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
          <div className={`${styles.item} mt-auto pt-10`} style={{ "--i": navLinks.length + 1 } as CSSProperties}>
            <a
              href={vinted.href}
              title={vinted.title}
              onClick={(e) => (vinted.external ? close() : onLinkClick(e, vinted.href))}
              className="btn btn-secondary btn-block"
              {...(vinted.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              Zobacz na Vinted
              {vinted.external ? <span className="sr-only"> (otwiera się w nowej karcie)</span> : null}
            </a>
          </div>
        </nav>
      </div>
    </div>
  );
}
