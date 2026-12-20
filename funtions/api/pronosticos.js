export async function onRequestGet({ env }) {
  try {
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

    const resultado = await env.DB.prepare(
      "SELECT * FROM pronosticos ORDER BY id DESC"
    ).all();

    return Response.json({
      correcto: true,
      pronosticos: resultado.results
    });
  } catch (error) {
    return Response.json({
      correcto: false,
      error: error.message
    }, { status: 500 });
  }
}
