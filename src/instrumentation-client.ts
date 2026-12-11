import posthog from "posthog-js";
import { hasAnalyticsConsent } from "@/lib/consent";

const projectToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

if (!projectToken || !host) {
  if (process.env.NODE_ENV === "development") {
    const missingVariable = projectToken
      ? "NEXT_PUBLIC_POSTHOG_HOST"
      : "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN";
    console.warn(`[posthog] ${missingVariable} non configurée : suivi client désactivé en local.`);
  }
} else {
  posthog.init(projectToken, {
    api_host: host,
    defaults: "2026-01-30",
    capture_exceptions: true,
    // Conformité RGPD / Loi CI 2013-450 : aucune capture avant consentement explicite.
    opt_out_capturing_by_default: true,
    loaded: (ph) => {
      if (hasAnalyticsConsent()) {
        ph.opt_in_capturing();
      }
    },
    debug: process.env.NODE_ENV === "development",
  });
}
