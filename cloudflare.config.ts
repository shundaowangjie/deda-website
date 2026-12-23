import { bindings, defineConfig, defineWorker } from "cf/config";

// The existing pilot KV namespace must be supplied by its authorized owner.
// An unbound KV declaration is allowed ONLY for an explicit local build;
// never let a CI deployment implicitly provision a new namespace.
const localOnly = process.env.VINEXT_LOCAL_BUILD === "1";
const kvId = process.env.VINEXT_KV_NAMESPACE_ID?.trim();
if (localOnly && process.env.CI) {
  throw new Error("VINEXT_LOCAL_BUILD is for local builds only.");
}
if (!localOnly && !/^[0-9a-f]{32}$/i.test(kvId ?? "")) {
  throw new Error("VINEXT_KV_NAMESPACE_ID must be the verified existing pilot KV namespace ID.");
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
      VINEXT_KV_CACHE: localOnly ? bindings.kv() : bindings.kv({ id: kvId! }),
    },
  }),
});
