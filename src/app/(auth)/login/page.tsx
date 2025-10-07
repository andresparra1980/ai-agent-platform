/**
 * T025: Login Page
 *
 * User login page using WorkOS authentication.
 * Redirects to WorkOS hosted UI for login flow.
 */

"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Card, CardBody, CardHeader, Loading } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectUrl = searchParams.get("redirect") || "/dashboard";

  const handleLogin = async () => {
    setLoading(true);
    setError(null);

    try {
      // Call API route to get WorkOS authorization URL
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ redirectUrl }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to initiate login");
      }

      const { authUrl } = await response.json();

      // Redirect to WorkOS hosted UI
      window.location.href = authUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
      setLoading(false);
    }
  };

  const handleSignupRedirect = () => {
    const params = new URLSearchParams();
    if (redirectUrl !== "/dashboard") {
      params.set("redirect", redirectUrl);
    }
    router.push(`/signup?${params.toString()}`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader>
            <div className="text-center">
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome back
              </h1>
              <p className="mt-2 text-sm text-gray-600">
                Log in to manage your AI agents
              </p>
            </div>
          </CardHeader>
          <CardBody>
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            <Button
              onClick={handleLogin}
              disabled={loading}
              loading={loading}
              className="w-full"
              size="lg"
            >
              Log in with WorkOS
            </Button>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                Don't have an account?{" "}
                <button
                  onClick={handleSignupRedirect}
                  className="font-medium text-blue-600 hover:text-blue-500"
                >
                  Sign up
                </button>
              </p>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
