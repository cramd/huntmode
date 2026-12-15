"use client";

import { useCallback, useEffect, useState } from "react";
import { Bot, Loader2, Unplug } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

type ConnectedAppRow = {
  connectedAppId: string;
  name: string;
  description: string;
  scopesGranted: string;
  clientType: string;
};

export function McpConnectionsCard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [apps, setApps] = useState<ConnectedAppRow[]>([]);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const loadApps = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/mcp/connected-apps", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 503) {
        setApps([]);
        return;
      }
      const data = (await res.json()) as {
        connectedApps?: ConnectedAppRow[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to load connections");
      }
      setApps(data.connectedApps ?? []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadApps();
  }, [loadApps]);

  const handleRevoke = async (connectedAppId: string) => {
    if (!user) return;
    setRevokingId(connectedAppId);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/mcp/connected-apps", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ connectedAppId }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Revoke failed");
      toast.success("ChatGPT / MCP access revoked.");
      await loadApps();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Revoke failed";
      toast.error(msg);
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Bot className="h-5 w-5" />
          ChatGPT & MCP access
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Connections that can read your HuntMode data via the Model Context Protocol.
          Revoking here invalidates active tokens for that client.
        </p>
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading connections…
          </div>
        ) : apps.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active MCP connections.</p>
        ) : (
          <ul className="space-y-3">
            {apps.map((app) => (
              <li
                key={app.connectedAppId}
                className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium">{app.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Scopes: {app.scopesGranted || "huntmode.read"}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={revokingId === app.connectedAppId}
                  onClick={() => handleRevoke(app.connectedAppId)}
                >
                  {revokingId === app.connectedAppId ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Unplug className="mr-1 h-4 w-4" />
                  )}
                  Revoke
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}