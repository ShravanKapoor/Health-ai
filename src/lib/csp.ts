/** Content Security Policy for every page. Scripts only run with this request's nonce. */
export function buildCsp(nonce: string, supabaseUrl: string, dev = process.env.NODE_ENV === "development") {
  let supa = "";
  let supaWs = "";
  try {
    const u = new URL(supabaseUrl);
    supa = u.origin;
    supaWs = `wss://${u.host}`;
  } catch {}
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // Motion and React set inline styles; style injection can't run code.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    `connect-src 'self' ${supa} ${supaWs}`.trim(),
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    `form-action 'self' ${supa} https://accounts.google.com`.trim(),
    "frame-ancestors 'none'",
  ].join("; ");
}
