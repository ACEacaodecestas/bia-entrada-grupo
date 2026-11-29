import { db } from "hatchable";
export const access = "public";
export const methods = ["POST", "PUT"];

export default async function (req, res) {
  res.setHeader("Cache-Control", "no-store");
  const token = req.headers["x-bia-key"];
  const enqueue = req.method === "PUT";
  if (typeof token !== "string" || !token || token.length > 512) return res.status(401).json({error:"Chave inválida."});
  const authorization = await db.query("SELECT 1 FROM bridge_keys WHERE purpose = $1 AND token = $2", [enqueue ? "read" : "send", token]);
  if (!authorization.rows.length) return res.status(401).json({error:"Chave inválida."});
  if (enqueue) {
    const message = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!message || message.length > 4000) return res.status(400).json({error:"Texto inválido."});
    await db.transaction([
      {sql:"DELETE FROM bia_whatsapp_outbox WHERE created_at <= now() - interval '10 minutes'",params:[]},
      {sql:"INSERT INTO bia_whatsapp_outbox (message) VALUES ($1)",params:[message]}
    ]);
    return res.status(202).json({queued:true});
  }
  const { rows } = await db.query(`
    DELETE FROM bia_whatsapp_outbox WHERE id = (
      SELECT id FROM bia_whatsapp_outbox
      WHERE created_at > now() - interval '10 minutes'
      ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED
    ) RETURNING message
  `);
  return res.status(200).json({mensagem:rows[0]?.message ?? null});
}