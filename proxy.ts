import { neonAuth } from "@/lib/neon-auth";

// Runs on the home page. Completes the OAuth session verifier exchange
// (/?neon_auth_session_verifier=...) and sends signed-out users to /auth.
// API routes keep their own session checks, so they stay outside this matcher.
export default neonAuth.middleware({
  loginUrl: "/auth",
  // The home page keeps its own /api/auth/me check, so local-only accounts
  // still work. OAuth verifier exchange still runs before the public check.
  publicRoutes: ["/"],
});

export const config = {
  matcher: ["/"],
};
