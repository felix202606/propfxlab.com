import { bindings, defineConfig, defineWorker } from "cf/config";
import { createWorkersResponseStoreSelfContainedConfig } from "@vinext/cloudflare/cache/config";

const cache = await createWorkersResponseStoreSelfContainedConfig({
  worker: "propfxlab",
  bucket: "propfxlab-response-store-cache-bodies",
});

export default defineConfig({
  worker: defineWorker({
    ...cache,
    name: "propfxlab",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-14",
    compatibilityFlags: ["nodejs_compat"],
    domains: ["www.propfxlab.com", "propfxlab.com"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ...cache.env,
      ASSETS: bindings.assets(),
      SANITY_READ_TOKEN: bindings.secret(),
      SANITY_REVALIDATE_SECRET: bindings.secret(),
      RESEND_API_KEY: bindings.secret(),
    },
  }),
});
