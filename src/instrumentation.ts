import type { Instrumentation } from "next";

export function register() {}

/** Every server error (pages, route handlers, server actions, proxy) goes to the error reporter. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportError } = await import("@/lib/report-error");
  const e = err instanceof Error ? err : new Error(String(err));
  await reportError({
    source: "server",
    type: e.name,
    message: e.message,
    stack: e.stack,
    path: request.path,
    digest: typeof err === "object" && err && "digest" in err ? String((err as { digest: unknown }).digest) : undefined,
    tags: { route: context.routePath, kind: context.routeType },
  });
};
