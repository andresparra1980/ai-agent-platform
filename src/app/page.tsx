"use client";

import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { Authenticated, Unauthenticated } from "convex/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Bot, MessageSquare, Zap, Shield, Loader2 } from "lucide-react";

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

function AuthenticatedHome({ router }: { router: ReturnType<typeof useRouter> }) {
  useEffect(() => {
    // Redirect authenticated users to agents page
    router.push("/agents");
  }, [router]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
        <p className="mt-4 text-muted-foreground">Redirecting to dashboard...</p>
      </div>
    </main>
  );
}

function UnauthenticatedHome() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5">
      <div className="max-w-5xl w-full px-4 py-16">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center gap-3 mb-6">
            <Bot className="h-12 w-12 text-primary" />
            <h1 className="text-5xl font-bold tracking-tight">
              AI Agent Platform
            </h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Create and deploy intelligent AI agents for customer support, sales, and more.
            Built for scale with enterprise-grade security.
          </p>

          <div className="flex items-center justify-center gap-4">
            <SignInButton mode="modal">
              <Button size="lg">
                Sign In
              </Button>
            </SignInButton>

            <SignUpButton mode="modal">
              <Button size="lg" variant="outline">
                Get Started Free
              </Button>
            </SignUpButton>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <MessageSquare className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Multi-Channel Support</h3>
                <p className="text-sm text-muted-foreground">
                  Deploy agents across Telegram, WhatsApp, and more
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <Zap className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Lightning Fast</h3>
                <p className="text-sm text-muted-foreground">
                  Sub-3 second response times with LangChain orchestration
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Secure & Isolated</h3>
                <p className="text-sm text-muted-foreground">
                  Multi-tenant architecture with complete data isolation
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <div className="text-center pt-8 border-t">
          <p className="text-sm text-muted-foreground">
            Powered by <span className="font-semibold">Clerk</span>, <span className="font-semibold">Convex</span> & <span className="font-semibold">LangChain</span>
          </p>
        </div>
      </div>
    </main>
  );
}
