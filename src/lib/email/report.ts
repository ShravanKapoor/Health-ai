/** The weekly report email: pure, so it is easy to test and preview. */
export type ReportData = {
  name: string; weekLabel: string; siteUrl: string; unsubscribeUrl: string;
  loggedDays: number; avgKcal: number; kcalTarget: number; avgProtein: number; proteinTarget: number;
  avgWater: number; waterTarget: number; weightChange: number | null; unit: string; streak: number; level: number; topTip: string;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const n = (v: number) => Math.round(v).toLocaleString("en-US");

export function renderReport(d: ReportData) {
  const kcalLine = d.loggedDays ? `${n(d.avgKcal)} kcal a day (target ${n(d.kcalTarget)})` : "No meals logged";
  const weight = d.weightChange === null ? "No change recorded" : `${d.weightChange > 0 ? "+" : d.weightChange < 0 ? "−" : ""}${Math.abs(d.weightChange).toFixed(1)} ${d.unit}`;
  const rows: [string, string][] = [
    ["Days logged", `${d.loggedDays} of 7`],
    ["Calories", kcalLine],
    ["Protein", d.loggedDays ? `${n(d.avgProtein)} g a day (target ${n(d.proteinTarget)} g)` : "—"],
    ["Water", d.avgWater ? `${n(d.avgWater)} ml a day (target ${n(d.waterTarget)} ml)` : "Not tracked"],
    ["Weight", weight],
    ["Streak", `${d.streak} day${d.streak === 1 ? "" : "s"} · Level ${d.level}`],
  ];
  const subject = d.loggedDays ? `Your week: ${d.loggedDays}/7 days logged, ${n(d.avgKcal)} kcal average` : "Your Health.AI week: let's get logging";
  const html = `<!doctype html><html><body style="margin:0;background:#061719;font-family:Inter,Segoe UI,Arial,sans-serif;color:#e9f7f2">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#061719;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#0d2a2a;border:1px solid #1f4744;border-radius:20px;padding:28px">
<tr><td style="font-size:20px;font-weight:700;color:#2fe6a8">Health.AI</td></tr>
<tr><td style="padding-top:16px;font-size:26px;font-weight:700;line-height:1.2">Hi ${esc(d.name || "there")}, here's your week</td></tr>
<tr><td style="padding:6px 0 18px;color:#a7c4bd;font-size:14px">${esc(d.weekLabel)}</td></tr>
${rows.map(([k, v]) => `<tr><td style="padding:10px 0;border-top:1px solid #1f4744;font-size:15px"><span style="color:#a7c4bd">${esc(k)}</span><br><b>${esc(v)}</b></td></tr>`).join("")}
<tr><td style="padding:18px 0;font-size:15px;border-top:1px solid #1f4744"><b style="color:#2fe6a8">Tip for this week:</b> ${esc(d.topTip)}</td></tr>
<tr><td align="center" style="padding-top:8px"><a href="${esc(d.siteUrl)}/dashboard" style="display:inline-block;background:#2fe6a8;color:#04211a;text-decoration:none;font-weight:700;padding:14px 28px;border-radius:999px">Open Health.AI</a></td></tr>
<tr><td style="padding-top:24px;color:#a7c4bd;font-size:12px;text-align:center">You get this because you turned on weekly reports. <a href="${esc(d.unsubscribeUrl)}" style="color:#a7c4bd">Unsubscribe</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = [`Hi ${d.name || "there"}, here's your Health.AI week (${d.weekLabel})`, "", ...rows.map(([k, v]) => `${k}: ${v}`), "", `Tip: ${d.topTip}`, "", `${d.siteUrl}/dashboard`, "", `Unsubscribe: ${d.unsubscribeUrl}`].join("\n");
  return { subject, html, text };
}
