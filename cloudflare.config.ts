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

export default defineConfig({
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
    },
  }),
});
