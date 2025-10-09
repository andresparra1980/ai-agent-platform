/**
 * T027: Dashboard Layout
 *
 * Protected layout for authenticated users.
 * Includes navigation sidebar and header.
 */

"use client";

import { UserButton } from "@clerk/nextjs";
import { Authenticated, Unauthenticated } from "convex/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Bot, MessageSquare, Settings, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const navigation = [
    { name: "Agents", href: "/agents", icon: Bot },
    { name: "Conversations", href: "/conversations", icon: MessageSquare },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <>
      <Authenticated>
        <DashboardContent pathname={pathname} navigation={navigation}>
          {children}
        </DashboardContent>
      </Authenticated>
      <Unauthenticated>
        <UnauthenticatedRedirect router={router} />
      </Unauthenticated>
    </>
  );
}

function UnauthenticatedRedirect({ router }: { router: ReturnType<typeof useRouter> }) {
  useEffect(() => {
    router.push("/");
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
        <p className="text-muted-foreground">Redirecting to login...</p>
      </div>
    </div>
  );
}

function DashboardContent({
  pathname,
  navigation,
  children,
}: {
  pathname: string | null;
  navigation: Array<{ name: string; href: string; icon: React.ElementType }>;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 border-r bg-card">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center h-16 px-6 border-b">
            <Bot className="h-6 w-6 text-primary mr-3" />
            <h1 className="text-xl font-bold">
              AI Agent Platform
            </h1>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-1">
            {navigation.map((item) => {
              const isActive = pathname?.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  <Icon className="mr-3 h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User section with Clerk UserButton */}
          <div className="p-4 border-t">
            <div className="flex items-center px-4 py-2">
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "w-10 h-10",
                  },
                }}
              />
              <span className="ml-3 text-sm font-medium">
                Account
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="pl-64">
        <main className="py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
