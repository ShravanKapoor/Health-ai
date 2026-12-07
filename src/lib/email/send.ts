import "server-only";

/** Sends one email with Brevo (free, 300/day, verified single sender) or Resend (needs a verified domain). */
export async function sendEmail(m: { to: string; subject: string; html: string; text: string; unsubscribe?: string }) {
  const from = process.env.EMAIL_FROM; // e.g. "Health.AI <you@gmail.com>" (Brevo) or "Health.AI <reports@yourdomain.com>" (Resend)
  if (!from) throw new Error("EMAIL_FROM is not set.");
  const headers = m.unsubscribe ? { "List-Unsubscribe": `<${m.unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : undefined;
  const match = from.match(/^(.*)<(.+)>$/);
  const name = match ? match[1].trim() : "Health.AI";
  const email = match ? match[2].trim() : from.trim();

  if (process.env.BREVO_API_KEY) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({ sender: { name, email }, to: [{ email: m.to }], subject: m.subject, htmlContent: m.html, textContent: m.text, headers }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Brevo ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return;
  }
  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [m.to], subject: m.subject, html: m.html, text: m.text, headers }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return;
  }
  throw new Error("No email provider key (BREVO_API_KEY or RESEND_API_KEY) is set.");
}
