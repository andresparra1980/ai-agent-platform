/**
 * T024: Signup Page
 *
 * User registration page using WorkOS authentication.
 * Redirects to WorkOS hosted UI for signup flow.
 */

"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Card, CardBody, CardHeader, Loading } from "@/components/ui";

export default function SignupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectUrl = searchParams.get("redirect") || "/dashboard";

  const handleSignup = async () => {
    setLoading(true);
    setError(null);

    try {
      // Call API route to get WorkOS authorization URL
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ redirectUrl }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to initiate signup");
      }

      const { authUrl } = await response.json();

      // Redirect to WorkOS hosted UI
      window.location.href = authUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
      setLoading(false);
    }
  };

  const handleLoginRedirect = () => {
    const params = new URLSearchParams();
    if (redirectUrl !== "/dashboard") {
      params.set("redirect", redirectUrl);
    }
    router.push(`/login?${params.toString()}`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader>
            <div className="text-center">
              <h1 className="text-2xl font-bold text-gray-900">
                Create your account
              </h1>
              <p className="mt-2 text-sm text-gray-600">
                Start building AI agents for your business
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
              onClick={handleSignup}
              disabled={loading}
              loading={loading}
              className="w-full"
              size="lg"
            >
              Sign up with WorkOS
            </Button>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                Already have an account?{" "}
                <button
                  onClick={handleLoginRedirect}
                  className="font-medium text-blue-600 hover:text-blue-500"
                >
                  Log in
                </button>
              </p>
            </div>

            <div className="mt-6 text-center">
              <p className="text-xs text-gray-500">
                By signing up, you agree to our Terms of Service and Privacy
                Policy
              </p>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
