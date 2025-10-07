# WorkOS Setup Guide

## Issue: Invalid Redirect URI

**Error**: "Invalid redirect URI - Make sure that the app uses the correct redirect URI"

**Cause**: The redirect URI in your code doesn't match what's configured in WorkOS dashboard.

## ✅ Solution: Configure Redirect URI in WorkOS

### Step 1: Go to WorkOS Dashboard

1. Open **https://dashboard.workos.com**
2. Log in with your account
3. Select your project

### Step 2: Configure Redirect URIs

**Option A: Using WorkOS Dashboard UI**

1. Click **Redirects** in the left sidebar
2. Or go to **Configuration** → **Redirect URIs**
3. Click **Add Redirect URI** button
4. Add the following URIs:

**For Local Development:**
```
http://localhost:3000/auth/callback
```

**For Production (add later):**
```
https://your-domain.com/auth/callback
```

5. Click **Save** or **Add**

### Step 3: Verify Configuration

Your WorkOS dashboard should now show:
- ✅ `http://localhost:3000/auth/callback` (Allowed)

### Step 4: Restart Your App

After saving in WorkOS dashboard:

```bash
# Stop your dev server (Ctrl+C)
# Restart it
bun dev
```

Then try logging in again!

## 🔍 Where to Find Redirect Settings

### In WorkOS Dashboard:

**Location 1: Redirects Tab**
- Left sidebar → **Redirects**
- Lists all allowed redirect URIs
- Can add/remove URIs here

**Location 2: Configuration**
- Left sidebar → **Configuration**
- Scroll to **Redirect URIs** section
- Same functionality as Redirects tab

## ✅ What Should Be Configured

Your WorkOS project should have:

1. **Client ID**: `client_01JVMF7S5GKDP0DJ4GA7H7TK14` ✅ (Already in `.env.local`)
2. **API Key**: `sk_test_...` ✅ (Already in `.env.local`)
3. **Redirect URIs**:
   - `http://localhost:3000/auth/callback` ← **Add this!**

## 🧪 Test After Setup

1. Go to `http://localhost:3000/login`
2. Click login button
3. WorkOS login page should appear
4. After login, should redirect to `http://localhost:3000/auth/callback`
5. Then redirect to your app's dashboard

## 🆘 Still Getting Errors?

### Check 1: Exact Match Required

The redirect URI must **exactly match**:
- Protocol: `http://` (not `https://` for localhost)
- Port: `:3000` (include the port number)
- Path: `/auth/callback` (exact case)

❌ Wrong: `http://localhost/auth/callback` (missing port)
❌ Wrong: `https://localhost:3000/auth/callback` (wrong protocol)
❌ Wrong: `http://localhost:3000/callback` (wrong path)
✅ Correct: `http://localhost:3000/auth/callback`

### Check 2: Multiple URIs

You can have multiple redirect URIs configured:
- `http://localhost:3000/auth/callback` (development)
- `http://localhost:3001/auth/callback` (alternative port)
- `https://your-app.vercel.app/auth/callback` (production)

### Check 3: Environment Variable

Verify your `.env.local`:
```bash
WORKOS_REDIRECT_URI=http://localhost:3000/auth/callback
```

No trailing slash, exact match!

## 📸 WorkOS Dashboard Screenshots Guide

### Where to Add Redirect URI:

1. **Dashboard Home** → Click your project
2. **Left Sidebar** → Click "Redirects" or "Configuration"
3. **Redirect URIs Section** → Click "Add Redirect URI"
4. **Input Field** → Enter: `http://localhost:3000/auth/callback`
5. **Click Save**

### Visual Indicators:

- ✅ Green checkmark = URI is saved
- ⚠️ Warning icon = URI format issue
- 🗑️ Trash icon = Click to remove URI

## 🎯 Expected Result

After configuration, you should see in WorkOS dashboard:

```
Redirect URIs
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ http://localhost:3000/auth/callback
   Added: Today
   Last used: Never (or timestamp)
```

## 🔗 Useful Links

- **WorkOS Docs - Redirect URIs**: https://workos.com/docs/user-management/redirect-uris
- **WorkOS Dashboard**: https://dashboard.workos.com
- **Your Project**: https://dashboard.workos.com/projects/[your-project-id]

## ✅ Checklist

Before testing login:

- [ ] Added `http://localhost:3000/auth/callback` to WorkOS dashboard
- [ ] Saved the redirect URI in WorkOS
- [ ] Verified `.env.local` has `WORKOS_REDIRECT_URI=http://localhost:3000/auth/callback`
- [ ] Restarted Next.js dev server
- [ ] Tested login flow

Once all checked ✅, login should work!
