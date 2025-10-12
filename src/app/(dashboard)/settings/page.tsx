"use client";

import { useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loading } from "@/components/ui/loading";
import { CheckCircle2, XCircle, AlertCircle, RefreshCw, Settings } from "lucide-react";
import { useState, useEffect } from "react";

export default function SettingsPage() {
  const checkStatus = useAction(api.agents.checkTelegramStatus);
  const setupWebhook = useAction(api.agents.setupTelegramWebhook);
  const removeWebhook = useAction(api.agents.removeTelegramWebhook);

  const [telegramStatus, setTelegramStatus] = useState<any>(undefined);
  const [statusLoading, setStatusLoading] = useState(true);

  // Load status on mount
  useEffect(() => {
    loadStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadStatus = async () => {
    setStatusLoading(true);
    try {
      const status = await checkStatus();
      setTelegramStatus(status);
    } catch (err) {
      console.error("Failed to load Telegram status:", err);
      setTelegramStatus({
        configured: false,
        error: err instanceof Error ? err.message : "Failed to load status",
      });
    } finally {
      setStatusLoading(false);
    }
  };

  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookLoading, setWebhookLoading] = useState(false);
  const [webhookError, setWebhookError] = useState<string | null>(null);
  const [webhookSuccess, setWebhookSuccess] = useState<string | null>(null);

  const handleSetupWebhook = async () => {
    if (!webhookUrl) {
      setWebhookError("Please enter a webhook URL");
      return;
    }

    setWebhookLoading(true);
    setWebhookError(null);
    setWebhookSuccess(null);

    try {
      const result = await setupWebhook({ webhookUrl });
      setWebhookSuccess(result.message);
      setWebhookUrl("");
      // Reload status after setting webhook
      await loadStatus();
    } catch (err) {
      setWebhookError(err instanceof Error ? err.message : "Failed to setup webhook");
    } finally {
      setWebhookLoading(false);
    }
  };

  const handleRemoveWebhook = async () => {
    if (!confirm("Are you sure you want to remove the webhook?")) {
      return;
    }

    setWebhookLoading(true);
    setWebhookError(null);
    setWebhookSuccess(null);

    try {
      const result = await removeWebhook();
      setWebhookSuccess(result.message);
      // Reload status after removing webhook
      await loadStatus();
    } catch (err) {
      setWebhookError(err instanceof Error ? err.message : "Failed to remove webhook");
    } finally {
      setWebhookLoading(false);
    }
  };

  if (statusLoading || telegramStatus === undefined) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loading size="lg" text="Loading settings..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="mt-2 text-muted-foreground">
          Manage your platform configuration and integrations
        </p>
      </div>

      {/* Telegram Integration Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Telegram Integration</CardTitle>
              <CardDescription>Bot configuration and webhook status</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={loadStatus}
              disabled={statusLoading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${statusLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Bot Token Status */}
          <div className="flex items-start justify-between p-4 border rounded-lg">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Settings className="h-5 w-5 text-muted-foreground" />
                <h3 className="font-semibold">Bot Token</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                {telegramStatus.configured
                  ? "Environment variable configured"
                  : "Not configured in environment variables"}
              </p>
            </div>
            <div>
              {telegramStatus.configured ? (
                telegramStatus.botTokenValid ? (
                  <Badge className="bg-green-500">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Valid
                  </Badge>
                ) : (
                  <Badge variant="destructive">
                    <XCircle className="h-3 w-3 mr-1" />
                    Invalid
                  </Badge>
                )
              ) : (
                <Badge variant="outline">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Not Set
                </Badge>
              )}
            </div>
          </div>

          {/* Bot Info */}
          {telegramStatus.botInfo && (
            <div className="p-4 border rounded-lg bg-muted/50">
              <h3 className="font-semibold mb-3">Bot Information</h3>
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Username</dt>
                  <dd className="font-medium mt-1">@{telegramStatus.botInfo.username}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Bot ID</dt>
                  <dd className="font-medium mt-1">{telegramStatus.botInfo.id}</dd>
                </div>
              </dl>
            </div>
          )}

          {/* Webhook Status */}
          <div className="flex items-start justify-between p-4 border rounded-lg">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Settings className="h-5 w-5 text-muted-foreground" />
                <h3 className="font-semibold">Webhook</h3>
              </div>
              {telegramStatus.webhookInfo ? (
                <div className="space-y-1">
                  <p className="text-sm">
                    <span className="text-muted-foreground">URL: </span>
                    <code className="text-xs bg-muted px-2 py-1 rounded">
                      {telegramStatus.webhookInfo.url}
                    </code>
                  </p>
                  {telegramStatus.webhookInfo.pendingUpdates > 0 && (
                    <p className="text-sm text-muted-foreground">
                      Pending updates: {telegramStatus.webhookInfo.pendingUpdates}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {telegramStatus.webhookError || "Status unknown"}
                </p>
              )}
            </div>
            <div>
              {telegramStatus.webhookInfo?.isConfigured ? (
                <Badge className="bg-green-500">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Active
                </Badge>
              ) : (
                <Badge variant="outline">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Not Set
                </Badge>
              )}
            </div>
          </div>

          {/* Error Display */}
          {telegramStatus.error && (
            <div className="p-4 border border-destructive/50 bg-destructive/10 rounded-lg">
              <p className="text-sm text-destructive">{telegramStatus.error}</p>
            </div>
          )}

          {/* Webhook Setup */}
          {telegramStatus.configured && telegramStatus.botTokenValid && (
            <div className="pt-6 border-t space-y-4">
              <div>
                <h3 className="font-semibold mb-3">Webhook Configuration</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Configure the webhook URL where Telegram will send incoming messages.
                  Your webhook URL should be: <code className="text-xs bg-muted px-2 py-1 rounded">https://YOUR-DEPLOYMENT.convex.site/telegram/webhook</code>
                </p>
                <div className="flex gap-2">
                  <Input
                    placeholder="https://xxxxx.convex.site/telegram/webhook"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    disabled={webhookLoading}
                  />
                  <Button
                    onClick={handleSetupWebhook}
                    disabled={webhookLoading}
                    loading={webhookLoading}
                  >
                    Set Webhook
                  </Button>
                  {telegramStatus.webhookInfo?.isConfigured && (
                    <Button
                      variant="outline"
                      onClick={handleRemoveWebhook}
                      disabled={webhookLoading}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>

              {webhookError && (
                <div className="p-3 border border-destructive/50 bg-destructive/10 rounded-lg">
                  <p className="text-sm text-destructive">{webhookError}</p>
                </div>
              )}

              {webhookSuccess && (
                <div className="p-3 border border-green-500/50 bg-green-500/10 rounded-lg">
                  <p className="text-sm text-green-700 dark:text-green-400">{webhookSuccess}</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Setup Instructions */}
      {!telegramStatus.configured && (
        <Card>
          <CardHeader>
            <CardTitle>Setup Instructions</CardTitle>
            <CardDescription>Get started with Telegram integration</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal list-inside space-y-3 text-sm">
              <li>
                Open Telegram and search for{" "}
                <a
                  href="https://t.me/BotFather"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline"
                >
                  @BotFather
                </a>
              </li>
              <li>Send <code className="bg-muted px-2 py-1 rounded">/newbot</code> and follow the prompts</li>
              <li>Copy the bot token (format: <code className="bg-muted px-2 py-1 rounded">123456:ABC-DEF...</code>)</li>
              <li>
                Set the environment variable:
                <pre className="mt-2 p-3 bg-muted rounded-lg overflow-x-auto">
                  <code>npx convex env set TELEGRAM_BOT_TOKEN "your-token-here"</code>
                </pre>
              </li>
              <li>Refresh this page to verify the connection</li>
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
