type GtagWindow = Window & { dataLayer?: unknown[] };

/**
 * gtag("event", ...) without the @next/third-parties dependency.
 * gtag.js reads queued `arguments` objects, so this must push `arguments`.
 */
export function sendGAEvent(..._args: unknown[]): void {
  if (typeof window === "undefined") return;
  const w = window as GtagWindow;
  w.dataLayer = w.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  w.dataLayer.push(arguments);
}
