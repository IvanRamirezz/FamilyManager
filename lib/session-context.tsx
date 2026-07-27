"use client";

import { createContext, useContext, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

import type { SessionUser } from "@/lib/auth";

const SessionContext = createContext<SessionUser | null>(null);

export function SessionProvider({
  user,
  children,
}: {
  user: SessionUser | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isFirstRender = useRef(true);

  // The root layout (and this provider's `user`) is a shared segment that
  // Next.js's client-side router keeps across <Link> navigations instead of
  // re-fetching — so if the session cookie expires/changes while browsing,
  // the nav can keep showing a stale logged-in state even after a protected
  // page's own fresh getSession() check correctly redirects to /ingresar.
  // Re-validating on every navigation keeps the two in sync.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    router.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return <SessionContext.Provider value={user}>{children}</SessionContext.Provider>;
}

export function useSessionUser(): SessionUser | null {
  return useContext(SessionContext);
}
