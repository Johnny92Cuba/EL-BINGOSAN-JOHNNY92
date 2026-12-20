async function crearTabla(env) {
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS pronosticos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha TEXT NOT NULL,
      categoria TEXT NOT NULL,
      numeros TEXT NOT NULL,
      tipo TEXT DEFAULT 'publico',
      creado_en TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();
}

export async function onRequestGet({ request, env }) {
  try {
    await crearTabla(env);

    const esAdmin = request.headers.get("Authorization") ===
      `Bearer ${env.ADMIN_PASSWORD}`;

    const url = new URL(request.url);
    const verVip = url.searchParams.get("vip") === "1";

    let consulta;
    if (esAdmin) {
      consulta = await env.DB.prepare(
        "SELECT * FROM pronosticos ORDER BY id DESC"
      ).all();
    } else if (verVip) {
      return Response.json({
        correcto: false,
        mensaje: "Acceso VIP no autorizado"
      }, { status: 401 });
    } else {
      consulta = await env.DB.prepare(
        "SELECT * FROM pronosticos WHERE tipo = 'publico' ORDER BY id DESC"
      ).all();
    }

    return Response.json({
      correcto: true,
      pronosticos: consulta.results
    });
  } catch (error) {
    return Response.json({
      correcto: false,
      error: error.message
    }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const clave = request.headers.get("Authorization");

    if (clave !== `Bearer ${env.ADMIN_PASSWORD}`) {
      return Response.json({
        correcto: false,
        mensaje: "Acceso no autorizado"
      }, { status: 401 });
    }

    await crearTabla(env);
    const datos = await request.json();

    if (!datos.fecha || !datos.categoria || !datos.numeros) {
      return Response.json({
        correcto: false,
        mensaje: "Faltan datos"
      }, { status: 400 });
    }

    await env.DB.prepare(
      "INSERT INTO pronosticos (fecha, categoria, numeros, tipo) VALUES (?, ?, ?, ?)"
    ).bind(
      datos.fecha,
      datos.categoria,
      datos.numeros,
      datos.tipo === "vip" ? "vip" : "publico"
    ).run();

    return Response.json({
      correcto: true,
      mensaje: "Pronóstico publicado"
    });
  } catch (error) {
    return Response.json({
      correcto: false,
      error: error.message
    }, { status: 500 });
  }
}
