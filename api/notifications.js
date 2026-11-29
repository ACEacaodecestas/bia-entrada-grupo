import { db } from "hatchable";
export const access = "public";
export const methods = ["GET", "POST"];
export default async function(req, res) {
  const write = req.method === "POST";
  res.setHeader("Cache-Control","no-store");
  const token = req.headers["x-bia-key"];
  if (typeof token !== "string" || token.length !== 64) return res.status(401).json({error:"Chave necessária"});
  const match = await db.query("SELECT purpose FROM bridge_keys WHERE purpose=$1 AND token=$2", [write ? "send" : "read",token]);
  if (!match.rows.length) return res.status(403).json({error:"Chave inválida"});
  if (write) {
    const {grupo, mensagem, evento} = req.body || {};
    if (grupo !== "Grupo teste IA" || typeof mensagem !== "string" || !mensagem.trim() || mensagem.length > 4096 ||
       (evento != null && (typeof evento !== "string" || evento.length > 160))) return res.status(400).json({error:"Confira grupo e mensagem"});
    await db.transaction([
      {sql:"INSERT INTO group_notifications(message,event_id) VALUES ($1,$2) ON CONFLICT (event_id) DO NOTHING",params:[mensagem,evento || null]},
      {sql:"DELETE FROM group_notifications WHERE id IN (SELECT id FROM group_notifications ORDER BY id DESC OFFSET 100)",params:[]}
    ]);
    return res.json({recebido:true});
  }
  const result = await db.query("SELECT message AS text, to_char(received_at AT TIME ZONE 'America/Fortaleza','HH24:MI') AS time FROM (SELECT * FROM group_notifications ORDER BY id DESC LIMIT 10) recent ORDER BY id");
  return res.json({connected:true,entries:result.rows});
}