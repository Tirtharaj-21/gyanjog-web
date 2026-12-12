"use client";

import NextLink from "next/link";
import { usePathname, useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

// Compatibility adapter keeps the existing `to` prop while using Next.js routing.
export function Link({ to, href, ...props }) {
  return <NextLink href={href ?? to ?? "/"} {...props} />;
}

export function useNavigate() {
  const router = useRouter();
  return useCallback((href, options) => router.push(href, options), [router]);
}

export function useLocation() {
  const pathname = usePathname();
  const [hash, setHash] = useState("");
  useEffect(() => {
    const syncHash = () => setHash(window.location.hash);
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);
  return { pathname, hash };
}

export { useParams };
