import { trpc } from "@/lib/trpc";
import { supabaseLogout } from "@/lib/supabaseAuth";
import { useCallback, useEffect, useMemo } from "react";

type UseAuthOptions = { redirectOnUnauthenticated?: boolean; redirectPath?: string };

export function useAuth(options?: UseAuthOptions) {
  const { redirectOnUnauthenticated = false, redirectPath } = options ?? {};
  const utils = trpc.useUtils();
  const meQuery = trpc.auth.me.useQuery(undefined, { retry: false, refetchOnWindowFocus: false });

  const logout = useCallback(async () => {
    try { await supabaseLogout(); }
    finally {
      utils.auth.me.setData(undefined, null);
      await utils.auth.me.invalidate();
    }
  }, [utils]);

  const state = useMemo(() => ({
    user: meQuery.data ?? null,
    loading: meQuery.isLoading,
    error: meQuery.error ?? null,
    isAuthenticated: Boolean(meQuery.data),
  }), [meQuery.data, meQuery.error, meQuery.isLoading]);

  useEffect(() => {
    if (!redirectOnUnauthenticated || meQuery.isLoading || state.user) return;
    const returnTo = `${window.location.pathname}${window.location.search}`;
    window.location.assign(redirectPath ?? `/login?returnTo=${encodeURIComponent(returnTo)}`);
  }, [redirectOnUnauthenticated, redirectPath, meQuery.isLoading, state.user]);

  return { ...state, refresh: () => meQuery.refetch(), logout };
}
