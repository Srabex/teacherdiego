// Envío de correos con Resend (remitente en var REMITENTE; llave en el Secret RESEND_API_KEY).
export async function enviarCorreo(env, { para, asunto, html, texto }) {
  if (!env.RESEND_API_KEY) return { ok: false, motivo: "sin_resend" };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.REMITENTE || "Teacher Diego <teacherdiego@asesorsebas.com>",
      to: [para], subject: asunto, html, text: texto,
      ...(env.RESPONDER_A ? { reply_to: env.RESPONDER_A } : {}),
    }),
  });
  if (!res.ok) {
    console.error("resend", res.status, await res.text().catch(() => ""));
    return { ok: false, motivo: "resend_error" };
  }
  return { ok: true };
}
