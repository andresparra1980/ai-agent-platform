"use client";

import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { Authenticated, Unauthenticated } from "convex/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Home() {
  const router = useRouter();

  return (
    <>
      <Authenticated>
        <AuthenticatedHome router={router} />
      </Authenticated>
      <Unauthenticated>
        <UnauthenticatedHome />
      </Unauthenticated>
    </>
  );
}

function AuthenticatedHome({ router }: { router: any }) {
  useEffect(() => {
    // Redirect authenticated users to agents page
    router.push("/agents");
  }, [router]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
        <p className="mt-4 text-gray-600">Redirecting to dashboard...</p>
      </div>
    </main>
  );
}

function UnauthenticatedHome() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            AI Agent Platform
          </h1>
          <p className="text-gray-600 mb-8">
            Create and deploy AI agents for customer support, sales, and more
          </p>

          <div className="space-y-4">
            <SignInButton mode="modal">
              <button className="block w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
                Sign In
              </button>
            </SignInButton>

            <SignUpButton mode="modal">
              <button className="block w-full px-6 py-3 bg-white text-blue-600 border-2 border-blue-600 rounded-lg hover:bg-blue-50 transition-colors font-medium">
                Sign Up
              </button>
            </SignUpButton>
          </div>
        </div>

        <div className="pt-8 border-t text-center text-sm text-gray-500">
          <p>Multi-tenant AI agent platform with Telegram integration</p>
          <p className="mt-2 text-xs">Powered by Clerk & Convex</p>
        </div>
      </div>
    </main>
  );
}
