// Envío de correos con Resend (remitente en var REMITENTE; llave en el Secret RESEND_API_KEY).
export async function enviarCorreo(env, { para, asunto, html, texto, adjuntos }) {
  if (!env.RESEND_API_KEY) return { ok: false, motivo: "sin_resend" };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.REMITENTE || "Teacher Diego <teacherdiego@asesorsebas.com>",
      to: [para], subject: asunto, html, text: texto,
      ...(env.RESPONDER_A ? { reply_to: env.RESPONDER_A } : {}),
      ...(adjuntos?.length ? { attachments: adjuntos } : {}), // [{ filename, content (base64) }]
    }),
  });
  if (!res.ok) {
    console.error("resend", res.status, await res.text().catch(() => ""));
    return { ok: false, motivo: "resend_error" };
  }
  return { ok: true };
}

/** Muchos correos de un jalón (Resend batch, hasta 100 por llamada). Para avisos a todos los alumnos. */
export async function enviarLote(env, correos) {
  if (!env.RESEND_API_KEY || !correos.length) return { ok: false, enviados: 0 };
  let enviados = 0;
  for (let i = 0; i < correos.length; i += 100) {
    const parte = correos.slice(i, i + 100).map(({ para, asunto, html }) => ({
      from: env.REMITENTE || "Teacher Diego <teacherdiego@asesorsebas.com>", to: [para], subject: asunto, html,
      ...(env.RESPONDER_A ? { reply_to: env.RESPONDER_A } : {}),
    }));
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST", headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(parte),
    });
    if (res.ok) enviados += parte.length; else console.error("resend batch", res.status, await res.text().catch(() => ""));
  }
  return { ok: enviados > 0, enviados };
}
