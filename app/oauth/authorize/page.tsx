"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  IdentityProvider,
  StytchProvider,
  createStytchClient,
} from "@stytch/nextjs";
import { useAuth } from "@/context/AuthContext";
import { HuntModeBrand } from "@/components/HuntModeBrand";
import { Loader2 } from "lucide-react";

const publicToken = process.env.NEXT_PUBLIC_STYTCH_PUBLIC_TOKEN ?? "";
const tokenProfileId = process.env.NEXT_PUBLIC_STYTCH_TAT_PROFILE_ID ?? "";

function OAuthAuthorizeInner() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [trustedAuthToken, setTrustedAuthToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      const returnPath =
        window.location.pathname + window.location.search;
      router.replace(`/?redirect=${encodeURIComponent(returnPath)}`);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const idToken = await user.getIdToken();
        const res = await fetch("/api/mcp/attestation", {
          method: "POST",
          headers: { Authorization: `Bearer ${idToken}` },
        });
        const data = (await res.json()) as {
          trustedAuthToken?: string;
          error?: string;
        };
        if (!res.ok || !data.trustedAuthToken) {
          if (!cancelled) {
            setError(data.error ?? "Could not start MCP authorization.");
          }
          return;
        }
        if (!cancelled) setTrustedAuthToken(data.trustedAuthToken);
      } catch {
        if (!cancelled) setError("Could not reach HuntMode attestation service.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, loading, router]);

  const authTokenParams = useMemo(
    () =>
      trustedAuthToken && tokenProfileId
        ? {
            trustedAuthToken,
            tokenProfileID: tokenProfileId,
          }
        : undefined,
    [trustedAuthToken]
  );

  if (!publicToken || !tokenProfileId) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-4 p-6 text-center">
        <HuntModeBrand />
        <p className="text-sm text-muted-foreground">
          MCP OAuth is not configured on this server.
        </p>
      </main>
    );
  }

  if (loading || (!trustedAuthToken && !error)) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-4 p-6">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Preparing authorization…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-4 p-6 text-center">
        <HuntModeBrand />
        <p className="text-sm text-destructive">{error}</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col gap-6 p-6">
      <HuntModeBrand />
      <p className="text-sm text-muted-foreground">
        Approve access so ChatGPT can read your HuntMode job search data. HuntMode
        stays in control of your account; only the permissions you grant are shared.
      </p>
      {authTokenParams ? (
        <IdentityProvider authTokenParams={authTokenParams} />
      ) : null}
    </main>
  );
}

const stytchClient = publicToken ? createStytchClient(publicToken) : null;

export default function OAuthAuthorizePage() {
  if (!stytchClient) {
    return <OAuthAuthorizeInner />;
  }
  return (
    <StytchProvider stytch={stytchClient}>
      <OAuthAuthorizeInner />
    </StytchProvider>
  );
}