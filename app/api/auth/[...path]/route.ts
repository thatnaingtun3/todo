import { neonAuth } from "@/lib/neon-auth";

// Proxies Managed Better Auth endpoints (sign-up/email, sign-in/email,
// get-session, sign-out, ...) through this app's origin.
export const { GET, POST, PUT, PATCH, DELETE } = neonAuth.handler();
