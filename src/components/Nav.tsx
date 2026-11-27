"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu } from "pixelarticons/react";
import { gsap, useGSAP, EASE } from "@/lib/gsap";
import styles from "./Nav.module.css";

/** Nav modelled on clou.ch: logo · frosted link pill · round menu button → full-screen menu */
const LINKS = [
  { label: "Work", href: "/work" },
  { label: "About us", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Contact", href: "/contact" },
];

/** `current`: the page the visitor is on, as one of the links' hrefs (e.g. "/work" on /work and
 *  its case pages). The nav only marks where you are — home has no link, so nothing is marked
 *  there. Passed as a prop: reading the URL here would make every prerendered route dynamic
 *  under cacheComponents. */
export default function Nav({ current }: { current?: string } = {}) {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [onDark, setOnDark] = useState(false);
  const tl = useRef<gsap.core.Timeline | null>(null);

  // Full-screen menu: circle wipe out of the menu button, then the big links rise in
  useGSAP(
    () => {
      const q = gsap.utils.selector(root);

      // Wordmark turns white while it sits over a [data-nav-theme="dark"] section. Checked live on
      // scroll from the sections' real positions: precomputed ScrollTrigger ranges went stale while
      // the preloader and the pinned showcase changed the page height, leaving it white on the hero.
      const LINE = 56;
      let raf = 0;
      const check = () => {
        raf = 0;
        // document-wide on purpose: selector strings inside useGSAP are scoped to the header
        const dark = [...document.querySelectorAll<HTMLElement>('[data-nav-theme="dark"]')].some((el) => {
          const r = el.getBoundingClientRect();
          return r.top <= LINE && r.bottom > LINE;
        });
        setOnDark(dark);
      };
      const queue = () => void (raf ||= requestAnimationFrame(check));
      window.addEventListener("scroll", queue, { passive: true });
      window.addEventListener("resize", queue);
      check();

      tl.current = gsap
        .timeline({ paused: true })
        .set(q("[data-overlay]"), { visibility: "visible" })
        // clip-path reads --wipe; the circle's centre sits on the menu button (set in CSS)
        .fromTo(q("[data-overlay]"), { "--wipe": "0%" }, { "--wipe": "150%", duration: 0.8, ease: "power3.inOut" })
        .from(q("[data-item-text]"), { yPercent: 110, duration: 0.9, stagger: 0.07, ease: EASE.outExpo }, 0.35)
        .from(q("[data-item-line]"), { scaleX: 0, duration: 0.9, stagger: 0.07, ease: EASE.outExpo }, 0.35)
        .from(q("[data-overlay-foot]"), { opacity: 0, y: 20, duration: 0.6, ease: "power2.out" }, 0.6);

      return () => {
        window.removeEventListener("scroll", queue);
        window.removeEventListener("resize", queue);
        cancelAnimationFrame(raf);
      };
    },
    { scope: root },
  );

  useEffect(() => {
    const t = tl.current;
    if (!t) return;
    if (open) t.timeScale(1).play();
    else t.timeScale(1.6).reverse();
    // lock page scroll behind the menu
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header ref={root} className={`${styles.nav} ${open ? styles.isOpen : ""} ${onDark ? styles.onDark : ""}`}>
      <Link href="/" className={styles.logo} aria-label="Discofrog home" onClick={() => setOpen(false)}>
        <Image src="/figma/logo.png" alt="Discofrog" width={151} height={46} className={styles.logoMark} priority />
      </Link>

      <nav className={styles.panel} aria-label="Primary">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`${styles.link} ${current === l.href ? styles.active : ""}`}
            aria-current={current === l.href ? "page" : undefined}
          >
            <span className={styles.dot} aria-hidden />
            <span>{l.label}</span>
          </Link>
        ))}
      </nav>

      <button
        className={styles.menuButton}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="site-menu"
        aria-label={open ? "Close menu" : "Open menu"}
      >
        {/* the button itself is a pixel circle: 12 × 12 cells of 4px, like the frogs' grid */}
        <svg className={styles.menuShape} viewBox="0 0 48 48" shapeRendering="crispEdges" aria-hidden>
          <path d="M16 0h16v4h8v4h4v8h4v16h-4v8h-4v4h-8v4H16v-4H8v-4H4v-8H0V16h4V8h4V4h8z" />
        </svg>
        <Menu className={styles.iconMenu} width={24} height={24} aria-hidden />
        {/* drawn on the disc's own 48-unit grid so the X sits dead centre */}
        <svg className={styles.iconClose} viewBox="0 0 48 48" width={48} height={48} shapeRendering="crispEdges" fill="currentColor" aria-hidden>
          <path d="M17 17h2v2h-2zM29 17h2v2h-2zM19 19h2v2h-2zM27 19h2v2h-2zM21 21h2v2h-2zM25 21h2v2h-2zM23 23h2v2h-2zM25 25h2v2h-2zM21 25h2v2h-2zM27 27h2v2h-2zM19 27h2v2h-2zM29 29h2v2h-2zM17 29h2v2h-2z" />
        </svg>
      </button>

      <div id="site-menu" className={styles.overlay} data-overlay aria-hidden={!open} inert={!open}>
        <ul className={styles.items}>
          {LINKS.map((l) => (
            <li key={l.href} className={styles.item}>
              <span className={styles.itemLine} data-item-line />
              <Link
                href={l.href}
                className={styles.itemLink}
                aria-current={current === l.href ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                <span className={styles.itemFill} aria-hidden />
                <span className={styles.itemMask}>
                  <span className={styles.itemText} data-item-text>
                    {l.label}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className={styles.overlayFoot} data-overlay-foot>
          <p>
            Discofrog Studio
            <br />
            Jakarta & Melbourne
          </p>
          <p>
            <a className="tap" href="mailto:discofrogstudio@gmail.com">discofrogstudio@gmail.com</a>
            <br />
            <a className="tap" href="#">WhatsApp</a>
          </p>
          <p>
            <a className="tap" href="#">Instagram</a>
            <br />
            <a className="tap" href="#">LinkedIn</a>
          </p>
        </div>
      </div>
    </header>
  );
}
