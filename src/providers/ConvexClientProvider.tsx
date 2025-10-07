"use client";

import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithAuth } from "convex/react";
import { ReactNode, useMemo, useEffect, useState } from "react";

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const convex = useMemo(
    () => new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!),
    []
  );

  return (
    <ConvexProviderWithAuth client={convex} useAuth={useWorkOSAuth}>
      {children}
    </ConvexProviderWithAuth>
  );
}

// Custom auth hook that provides WorkOS session to Convex
function useWorkOSAuth() {
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    // Fetch the WorkOS session and extract the access token
    async function fetchToken() {
      try {
        // Call an API route to get the current session token
        const response = await fetch("/api/auth/session");
        if (response.ok) {
          const data = await response.json();
          setToken(data.accessToken);
        } else {
          setToken(null);
        }
      } catch (error) {
        console.error("Failed to fetch auth token:", error);
        setToken(null);
      } finally {
        setIsLoading(false);
      }
    }

    fetchToken();
  }, []);

  return useMemo(
    () => ({
      isLoading,
      isAuthenticated: !!token,
      fetchAccessToken: async () => {
        return token || null;
      },
    }),
    [isLoading, token]
  );
}
