import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const KEY_PREFIX = "scroll:";

const getKey = (loc: { pathname: string; search: string }) =>
  `${KEY_PREFIX}${loc.pathname}${loc.search}`;

const getScrollY = () =>
  window.scrollY ||
  document.documentElement.scrollTop ||
  document.body.scrollTop ||
  0;

const setScrollY = (y: number) => {
  window.scrollTo(0, y);
  document.documentElement.scrollTop = y;
  document.body.scrollTop = y;
};

const ScrollToTop = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const lastSavedKeyRef = useRef<string>("");

  // Disable browser native restoration once
  useEffect(() => {
    const prev = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => {
      window.history.scrollRestoration = prev;
    };
  }, []);

  // Save scroll continuously + on click anywhere (captures pre-navigation position)
  useEffect(() => {
    const key = getKey(location);
    lastSavedKeyRef.current = key;

    const save = () => {
      sessionStorage.setItem(lastSavedKeyRef.current, String(getScrollY()));
    };

    const onScroll = () => save();
    // Capture-phase click: fires BEFORE react-router navigates, so we save
    // the exact position the user was at when they clicked a product link.
    const onClick = () => save();
    // Also save on visibility change / pagehide as defensive fallback
    const onHide = () => save();

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick, true);
    window.addEventListener("pagehide", onHide);

    return () => {
      save();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("pagehide", onHide);
    };
  }, [location.pathname, location.search]);

  // Restore (POP) or reset (PUSH/REPLACE) on route change
  const lastPathRef = useRef<string>(location.pathname);
  useEffect(() => {
    const key = getKey(location);
    const pathChanged = lastPathRef.current !== location.pathname;
    lastPathRef.current = location.pathname;

    if (navigationType !== "POP") {
      // Only reset scroll when the pathname actually changes.
      // Pure query-string updates (filters/sorts) must not jump to top.
      if (pathChanged) setScrollY(0);
      return;
    }

    // If a product card scroll-to is queued (handled by Index), skip pixel restore.
    if (sessionStorage.getItem("lastProductClickId")) return;

    const saved = parseInt(sessionStorage.getItem(key) || "0", 10);
    if (saved <= 0) return;

    const TIMEOUT = 5000;
    const start = Date.now();
    let cancelled = false;
    let raf = 0;

    const apply = () => {
      if (cancelled) return;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      const target = Math.min(saved, Math.max(0, maxScroll));
      if (Math.abs(getScrollY() - target) > 2) {
        setScrollY(target);
      }
    };

    // Continuously try to align scroll while layout stabilizes
    const tick = () => {
      if (cancelled) return;
      apply();
      if (Date.now() - start < TIMEOUT) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);

    // React to DOM growth (products hydrating, images loading)
    const mo = new MutationObserver(apply);
    mo.observe(document.body, { childList: true, subtree: true });

    const ro = new ResizeObserver(apply);
    ro.observe(document.documentElement);

    // Reapply on image loads (common cause of layout shift)
    const onLoad = (e: Event) => {
      const t = e.target as HTMLElement | null;
      if (t && t.tagName === "IMG") apply();
    };
    document.addEventListener("load", onLoad, true);

    const stopTimer = window.setTimeout(() => {
      cancelled = true;
      cancelAnimationFrame(raf);
      mo.disconnect();
      ro.disconnect();
      document.removeEventListener("load", onLoad, true);
    }, TIMEOUT);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      mo.disconnect();
      ro.disconnect();
      document.removeEventListener("load", onLoad, true);
      window.clearTimeout(stopTimer);
    };
  }, [location.pathname, location.search, navigationType]);

  return null;
};

export default ScrollToTop;
