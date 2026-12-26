function json(data,status=200){
 return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
}
function fechaBrasil(){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const values=Object.fromEntries(parts.map(p=>[p.type,p.value]));
 return values.year+"-"+values.month+"-"+values.day;
}
async function hashIp(ip,secret){
 const bytes=new TextEncoder().encode(secret+":"+ip);
 const digest=await crypto.subtle.digest("SHA-256",bytes);
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
}
function numerosAleatorios(){
 const values=[];
 const limit=4294967200;
 while(values.length<5){
  const random=new Uint32Array(1);
  crypto.getRandomValues(random);
  if(random[0]>=limit) continue;
  values.push(random[0]%100);
 }
 return values.map(n=>String(n).padStart(2,"0"));
}
async function crearTabla(db){
 await db.prepare(`
  CREATE TABLE IF NOT EXISTS raspa_jugadas(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   fecha_local TEXT NOT NULL,
   ip_hash TEXT NOT NULL,
   numeros TEXT NOT NULL,
   ganador INTEGER NOT NULL DEFAULT 0,
   creado_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
   UNIQUE(fecha_local,ip_hash)
  )
 `).run();
}
export async function onRequestPost({request,env}){
 try{
  if(!env.DB) return json({ok:false,error:"El juego todavía no está conectado a la base de datos D1."},503);
  const ip=request.headers.get("CF-Connecting-IP");
  const secret=env.RASPA_SECRET||env.SESSION_SECRET;
  if(!ip) return json({ok:false,error:"No se pudo verificar la conexión para registrar tu jugada."},400);
  if(!secret) return json({ok:false,error:"Falta configurar el secreto RASPA_SECRET en Cloudflare."},503);
  await crearTabla(env.DB);
  const fecha=fechaBrasil();
  const ipHash=await hashIp(ip,secret);
  const existentes=await env.DB.prepare("SELECT numeros,ganador FROM raspa_jugadas WHERE fecha_local=? AND ip_hash=?").bind(fecha,ipHash).first();
  if(existentes){
   return json({ok:true,yaJugo:true,numeros:JSON.parse(existentes.numeros),ganador:Boolean(existentes.ganador)});
  }
  const numeros=numerosAleatorios();
  const ganador=["81","23","09","12","46"].every((n,i)=>numeros[i]===n);
  try{
   await env.DB.prepare("INSERT INTO raspa_jugadas(fecha_local,ip_hash,numeros,ganador) VALUES(?,?,?,?)")
    .bind(fecha,ipHash,JSON.stringify(numeros),ganador?1:0).run();
   return json({ok:true,yaJugo:false,numeros,ganador});
  }catch(insertError){
   const duplicate=await env.DB.prepare("SELECT numeros,ganador FROM raspa_jugadas WHERE fecha_local=? AND ip_hash=?").bind(fecha,ipHash).first();
   if(duplicate) return json({ok:true,yaJugo:true,numeros:JSON.parse(duplicate.numeros),ganador:Boolean(duplicate.ganador)});
   throw insertError;
  }
 }catch(error){
  return json({ok:false,error:"No se pudo completar la jugada. Inténtalo más tarde."},500);
 }
}