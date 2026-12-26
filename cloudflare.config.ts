import { bindings, defineConfig, defineWorker } from "cf/config";

// Existing pilot KV namespace, verified and supplied by Bill.
// Pin the same namespace in every build; never provision or substitute a KV.
const localOnly = process.env.VINEXT_LOCAL_BUILD === "1";
const kvId = "c14023b35e374228ae241248c73bfbe9";
const configuredKvId = process.env.VINEXT_KV_NAMESPACE_ID?.trim();
if (localOnly && process.env.CI) {
  throw new Error("VINEXT_LOCAL_BUILD is for local builds only.");
}
if (!/^[0-9a-f]{32}$/i.test(kvId) || (configuredKvId && configuredKvId !== kvId)) {
  throw new Error("VINEXT_KV_CACHE must use the verified existing pilot KV namespace ID; overrides are not allowed.");
}
if (!localOnly && process.env.VINEXT_DEPLOY_APPROVED !== "1") {
  throw new Error("Deployment is blocked until separately approved by Bill.");
}

// Worker Previews do not inherit production vars. Mirror the production
// public variables in previews, reading values from the build environment
// (Workers Builds preview variables) so no secret values live in the repo.
// Production is unchanged: its vars/secrets stay in the dashboard.
const previewEnv = {
  NEXT_PUBLIC_SUPABASE_URL: bindings.text(process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: bindings.text(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""),
};

export default defineConfig(({ isPreview }) => ({
  worker: defineWorker({
    name: "deda-website-pilot",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-23",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      VINEXT_KV_CACHE: bindings.kv({ id: kvId }),
      ...(isPreview ? previewEnv : {}),
    },
  }),
}));
