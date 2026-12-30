import { useEffect } from "react";
import { useLocation } from "react-router";

/** True when the pathname is inside the authenticated app shell (`/app` and children). */
export function isAppRoute(pathname: string): boolean {
  return pathname === "/app" || pathname.startsWith("/app/");
}

/**
 * Resets `window` scroll when the user navigates between app routes. Client-side
 * routing keeps `scrollY`; without this, a tall fund version page leaves the
 * viewport mid-page when opening a ticker's confidence view.
 */
export function useScrollToTop(): void {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!isAppRoute(pathname)) {
      return;
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
}
