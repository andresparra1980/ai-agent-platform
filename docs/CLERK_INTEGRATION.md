# Clerk Integration Guide (STANDBY)

## Status: NOT ACTIVE

This document describes how to activate Clerk authentication when ready.

## Prerequisites

1. Create a Clerk account at https://dashboard.clerk.com
2. Create a new application
3. Get your API keys from the dashboard

## Setup Steps

### 1. Environment Variables

Uncomment and fill in the Clerk variables in `.env.local`:

```bash
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
CLERK_SECRET_KEY=sk_test_your_key_here
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/agents
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/agents
```

### 2. Update Middleware

Create `src/middleware.ts`:

```typescript
import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware();

export const config = {
  matcher: [
    // Skip Next.js internals and all static files
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
```

### 3. Update Root Layout

Replace `ConvexClientProvider` wrapper in `src/app/layout.tsx`:

```typescript
import { ClerkProvider } from '@clerk/nextjs'
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ConvexReactClient } from "convex/react";
import { useAuth } from "@clerk/nextjs";

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ClerkProvider>
          <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
            {children}
          </ConvexProviderWithClerk>
        </ClerkProvider>
      </body>
    </html>
  )
}
```

### 4. Update Convex Auth

Replace `convex/auth.ts` to use Clerk's built-in authentication:

```typescript
import { QueryCtx, MutationCtx } from "./_generated/server";

export interface AuthResult {
  userId: string;
  organizationId: string;
  email?: string;
  name?: string;
}

export async function requireAuth(
  ctx: QueryCtx | MutationCtx
): Promise<AuthResult> {
  const identity = await ctx.auth.getUserIdentity();

  if (!identity) {
    throw new Error("Unauthenticated: No valid session token");
  }

  // Get user from users table
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .first();

  if (!user) {
    throw new Error("User not found");
  }

  return {
    userId: identity.subject,
    organizationId: user.organizationId,
    email: identity.email,
    name: identity.name,
  };
}

export async function optionalAuth(
  ctx: QueryCtx | MutationCtx
): Promise<AuthResult | null> {
  try {
    return await requireAuth(ctx);
  } catch {
    return null;
  }
}
```

### 5. Update Schema

Add Clerk ID index to `convex/schema.ts`:

```typescript
users: defineTable({
  // ... existing fields
  clerkId: v.string(), // Add this field
})
  .index("by_user_id", ["userId"])
  .index("by_clerk_id", ["clerkId"]) // Add this index
  .index("by_org", ["organizationId"]),
```

### 6. Create Sign-In/Sign-Up Pages

Create `src/app/sign-in/[[...sign-in]]/page.tsx`:

```typescript
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <SignIn />
    </div>
  );
}
```

Create `src/app/sign-up/[[...sign-up]]/page.tsx`:

```typescript
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <SignUp />
    </div>
  );
}
```

### 7. Update Home Page

Replace auth logic in `src/app/page.tsx`:

```typescript
import { SignInButton } from "@clerk/nextjs";
import { Authenticated, Unauthenticated } from "convex/react";

// Use <Authenticated> and <Unauthenticated> from Convex
// Or use Clerk's <SignedIn> and <SignedOut> components
```

### 8. Remove Convex Auth Package (Optional)

Since Clerk handles auth, you can optionally remove `@convex-dev/auth`:

```bash
yarn remove @convex-dev/auth
```

## Benefits of Clerk

1. **Pre-built UI Components**: Sign-in, sign-up, user profile
2. **Multi-tenant Support**: Native organization support
3. **Security**: Industry-standard security practices
4. **Social Login**: Easy to add Google, GitHub, etc.
5. **User Management**: Dashboard for managing users
6. **Webhooks**: Sync user data automatically
7. **Free Tier**: Generous free tier for development

## Organization Mapping

Clerk has native organization support. To use it:

1. Enable organizations in Clerk dashboard
2. Use `organizationId` from Clerk's session
3. Sync organization data via webhooks

## Migration Notes

When activating Clerk:

1. Existing users with password auth will need to re-register
2. Or implement a migration strategy to link accounts
3. Update all auth-related code to use Clerk's patterns

## Resources

- Clerk Documentation: https://clerk.com/docs
- Convex + Clerk: https://docs.convex.dev/auth/clerk
- Next.js + Clerk: https://clerk.com/docs/quickstarts/nextjs
