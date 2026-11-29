import {db} from "hatchable";
export const access="admin";
export const methods=["GET"];
export default async function(req,res){
  res.setHeader("Cache-Control","no-store");
  const result=await db.query("SELECT token FROM bridge_keys WHERE purpose='send'");
  return res.json({endereco:"https://bia-entrada-grupo.hatchable.site/api/notifications",cabecalho:"X-Bia-Key",chave:result.rows[0]?.token || null});
}