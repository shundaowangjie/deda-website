import { execFileSync } from "node:child_process";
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

// Only a separately approved production build may bind the three production IDs.
function tradeBindings(isPreview: boolean) {
  if (isPreview || localOnly) return {}
  const ids = ['WRITER','BILL','READER'].map(role => process.env['TRADE_PROD_' + role + '_HD_ID']?.trim() || '')
  if (new Set(ids).size !== 3 || ids.some(id => !/^[0-9a-f]{32}$/.test(id))) {
    throw new Error('Production requires three distinct approved Hyperdrive IDs')
  }
  return {
    TRADE_WRITER_HD: bindings.hyperdrive({ id: ids[0] }),
    TRADE_BILL_HD: bindings.hyperdrive({ id: ids[1] }),
    TRADE_READER_HD: bindings.hyperdrive({ id: ids[2] }),
  }
}

// cf deploy treats declared plain-text bindings as the source of truth.
// Mirror the existing Dashboard runtime email via the production build variable.
// Do not deploy with an absent or malformed value; previews/local builds need no recipient.
function inquiryNotifyBindings(isPreview: boolean) {
  if (isPreview || localOnly) return {};
  const email = process.env.INQUIRY_NOTIFY_EMAIL;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Production requires the existing INQUIRY_NOTIFY_EMAIL build variable.");
  }
  return { INQUIRY_NOTIFY_EMAIL: bindings.text(email) };
}

// Generate public assets before vinext snapshots public/. Never query the catalog on a request.
if (!localOnly && !process.argv.includes("--prebuilt")) {
  execFileSync(process.execPath, ["scripts/static-sitemaps.mjs"], { stdio: "inherit" });
}

export default defineConfig(({ isPreview }) => ({
  worker: defineWorker({
    name: "deda-website-pilot",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-23",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*", "!/sitemap.xml", "!/sitemap-*", "!/robots.txt"],
    },
    env: {
      ASSETS: bindings.assets(),
      VINEXT_KV_CACHE: bindings.kv({ id: kvId }),
      ...tradeBindings(isPreview),
      ...inquiryNotifyBindings(isPreview),
      ...(isPreview ? {} : { TRADE_FLOW_ENABLED: bindings.text("1") }),
      ...(isPreview ? previewEnv : {}),
    },
  }),
}));
