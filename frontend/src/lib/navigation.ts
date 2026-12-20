"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";

export const Link = NextLink;

export function useLocation(): [string, (path: string) => void] {
  const pathname = usePathname();
  const router = useRouter();
  return [pathname, (path) => router.push(path)];
}
