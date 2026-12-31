// Estrellas de recompensa (30 dic 2026, Diego): al final de su asesoría en vivo le da estrellitas a cada alumno desde su ficha,
// y el alumno ve su total arriba de los avisos. Después Diego las cambiará por regalitos. Se guarda cada movimiento (con motivo)
// para que se pueda deshacer un error; el total es la suma.
import { json, Publico, leerJson, limpiar, iso } from "./util.js";

export async function estrellasDe(env, alumnoId, cuantas = 15) {
  const [t, h] = await Promise.all([
    env.DB.prepare("SELECT COALESCE(SUM(cantidad), 0) AS total FROM estrellas WHERE alumno_id = ?").bind(alumnoId).first(),
    env.DB.prepare("SELECT id, cantidad, motivo, creado FROM estrellas WHERE alumno_id = ? ORDER BY id DESC LIMIT ?").bind(alumnoId, cuantas).all(),
  ]);
  return { total: Math.max(0, t?.total || 0), historial: h.results };
}

/** POST /api/admin/alumnos/:id/estrellas { cantidad, motivo } · DELETE /api/admin/estrellas/:id (deshacer uno). */
export async function rutasEstrellasAdmin(env, request, pathname, m) {
  let mm;
  if ((mm = /^\/api\/admin\/alumnos\/(\d+)\/estrellas$/.exec(pathname)) && m === "POST") {
    const b = await leerJson(request);
    const cantidad = Math.trunc(Number(b.cantidad));
    if (!cantidad || Math.abs(cantidad) > 100) throw new Publico("Pon cuántas estrellas (de 1 a 100; con menos para quitar).");
    const a = await env.DB.prepare("SELECT id FROM alumnos WHERE id = ?").bind(mm[1]).first();
    if (!a) throw new Publico("No encontré a ese alumno.", 404);
    if (cantidad < 0) {
      const { total } = await estrellasDe(env, a.id, 0);
      if (total + cantidad < 0) throw new Publico(`Solo tiene ${total} estrella${total === 1 ? "" : "s"}.`);
    }
    await env.DB.prepare("INSERT INTO estrellas (alumno_id, cantidad, motivo, creado) VALUES (?, ?, ?, ?)")
      .bind(a.id, cantidad, limpiar(b.motivo, 80) || null, iso()).run();
    return json({ ok: true, estrellas: await estrellasDe(env, a.id) });
  }
  if ((mm = /^\/api\/admin\/estrellas\/(\d+)$/.exec(pathname)) && m === "DELETE") {
    const e = await env.DB.prepare("SELECT alumno_id FROM estrellas WHERE id = ?").bind(mm[1]).first();
    if (!e) throw new Publico("Ese movimiento ya no existe.", 404);
    await env.DB.prepare("DELETE FROM estrellas WHERE id = ?").bind(mm[1]).run();
    return json({ ok: true, estrellas: await estrellasDe(env, e.alumno_id) });
  }
  return null;
}
