async function crearTabla(env) {
  if (!env.DB) {
    throw new Error("Falta la vinculación D1 llamada DB en Cloudflare Pages.");
  }

  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS pronosticos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha TEXT NOT NULL,
      categoria TEXT NOT NULL,
      numeros TEXT NOT NULL,
      tipo TEXT NOT NULL DEFAULT 'publico',
      creado_en TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

async function autorizado(request, env) {
  const cookie = request.headers.get("Cookie") || "";

  // CORREGIDO: ahora reconoce correctamente los espacios después del punto y coma.
  const match = cookie.match(/(?:^|;\s*)j92_session=([^;]+)/);

  if (!match || !env.SESSION_SECRET) return false;

  try {
    const [expires, signature] = decodeURIComponent(match[1]).split(".");

    if (!expires || !signature || Number(expires) < Date.now()) {
      return false;
    }

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(env.SESSION_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const sig = new Uint8Array(
      await crypto.subtle.sign(
        "HMAC",
        key,
        new TextEncoder().encode(expires)
      )
    );

    const expected = btoa(String.fromCharCode(...sig))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");

    return signature === expected;
  } catch {
    return false;
  }
}

export async function onRequestGet({ env }) {
  try {
    await crearTabla(env);

    const result = await env.DB.prepare(`
      SELECT id, fecha, categoria, numeros, tipo, creado_en
      FROM pronosticos
      ORDER BY id DESC
    `).all();

    return json({
      ok: true,
      pronosticos: result.results || []
    });
  } catch (error) {
    return json({
      ok: false,
      error: error.message || "Error interno"
    }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    if (!await autorizado(request, env)) {
      return json({
        ok: false,
        error: "Sesión no autorizada. Inicia sesión nuevamente."
      }, 401);
    }

    await crearTabla(env);

    const body = await request.json();

    const fecha = String(body.fecha || "").trim();
    const categoria = String(body.categoria || "").trim();
    const numeros = String(body.numeros || "").trim();
    const tipo = body.tipo === "vip" ? "vip" : "publico";

    if (!fecha || !categoria || !numeros) {
      return json({
        ok: false,
        error: "Completa fecha, categoría y números."
      }, 400);
    }

    if (
      fecha.length > 20 ||
      categoria.length > 80 ||
      numeros.length > 3000
    ) {
      return json({
        ok: false,
        error: "Uno de los campos supera el tamaño permitido."
      }, 400);
    }

    await env.DB.prepare(`
      INSERT INTO pronosticos (fecha, categoria, numeros, tipo)
      VALUES (?, ?, ?, ?)
    `).bind(fecha, categoria, numeros, tipo).run();

    return json({
      ok: true,
      mensaje: "Pronóstico publicado."
    });

  } catch (error) {
    return json({
      ok: false,
      error: error.message || "Error interno"
    }, 500);
  }
}

export async function onRequestDelete({ request, env }) {
  try {
    if (!await autorizado(request, env)) {
      return json({
        ok: false,
        error: "Sesión no autorizada. Inicia sesión nuevamente."
      }, 401);
    }

    await crearTabla(env);

    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isInteger(id) || id < 1) {
      return json({
        ok: false,
        error: "ID inválido."
      }, 400);
    }

    await env.DB.prepare(
      "DELETE FROM pronosticos WHERE id = ?"
    ).bind(id).run();

    return json({
      ok: true,
      mensaje: "Pronóstico eliminado."
    });

  } catch (error) {
    return json({
      ok: false,
      error: error.message || "Error interno"
    }, 500);
  }
}
