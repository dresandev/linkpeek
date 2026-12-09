import type { NextAuthConfig } from "next-auth"
import Github from "next-auth/providers/github"

// clientId y clientSecret se leen automáticamente de AUTH_GITHUB_ID y AUTH_GITHUB_SECRET
export default {
  providers: [Github],
} satisfies NextAuthConfig
