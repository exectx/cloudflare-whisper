import { getEvent } from "@tanstack/react-start/server";
import type { PlatformProxy } from "wrangler";

export type WorkersContext = {
  cf: PlatformProxy["cf"];
  ctx: PlatformProxy["ctx"];
  env: Env;
  caches: PlatformProxy["caches"];
};

let c: WorkersContext | null = null;

const initDevContext = async () => {
  const { getPlatformProxy } = await import("wrangler");
  const proxy = await getPlatformProxy();
  c = {
    cf: proxy.cf,
    ctx: proxy.ctx,
    env: proxy.env as unknown as Env,
    caches: proxy.caches,
  };
};

if (import.meta.env.DEV) {
  await initDevContext();
}

export function getWorkersContext(): WorkersContext {
  if (import.meta.env.DEV) {
    if (!c) {
      throw new Error("Workers context not initialized yet.");
    }
    return c;
  }
  const ev = getEvent();
  c = {
    env: process.env as unknown as Env,
    cf: ev.context.cf,
    ctx: ev.context.cloudflare.context,
    caches: globalThis.caches as unknown as PlatformProxy["caches"],
  };
  return c;
}
