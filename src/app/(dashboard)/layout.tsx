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

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const navigation = [
    { name: "Agents", href: "/agents", icon: "🤖" },
    { name: "Conversations", href: "/conversations", icon: "💬" },
    { name: "Settings", href: "/settings", icon: "⚙️" },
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

function UnauthenticatedRedirect({ router }: { router: any }) {
  useEffect(() => {
    router.push("/");
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <p className="text-gray-600">Redirecting to login...</p>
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
  navigation: Array<{ name: string; href: string; icon: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-white border-r border-gray-200">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center h-16 px-6 border-b border-gray-200">
            <h1 className="text-xl font-bold text-gray-900">
              AI Agent Platform
            </h1>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-1">
            {navigation.map((item) => {
              const isActive = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`
                    flex items-center px-4 py-2 text-sm font-medium rounded-md
                    ${
                      isActive
                        ? "bg-blue-50 text-blue-700"
                        : "text-gray-700 hover:bg-gray-50"
                    }
                  `}
                >
                  <span className="mr-3 text-lg">{item.icon}</span>
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User section with Clerk UserButton */}
          <div className="p-4 border-t border-gray-200">
            <div className="flex items-center px-4 py-2">
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "w-10 h-10",
                  },
                }}
              />
              <span className="ml-3 text-sm font-medium text-gray-700">
                Account
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="pl-64">
        <main className="py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
