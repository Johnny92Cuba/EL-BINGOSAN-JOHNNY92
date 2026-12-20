function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers
    }
  });
}

function b64url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function firma(expires, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  return b64url(
    await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(expires)
    )
  );
}

export async function onRequestGet({ request, env }) {
  const cookie = request.headers.get("Cookie") || "";

  // Expresión regular corregida.
  const match = cookie.match(/(?:^|;\s*)j92_session=([^;]+)/);

  if (!match || !env.SESSION_SECRET) {
    return json({ ok: false, error: "No hay sesión activa." }, 401);
  }

  try {
    const [expires, signature] = decodeURIComponent(match[1]).split(".");

    if (
      !expires ||
      !signature ||
      Number(expires) < Date.now() ||
      await firma(expires, env.SESSION_SECRET) !== signature
    ) {
      return json({ ok: false, error: "Sesión vencida." }, 401);
    }

    return json({ ok: true });
  } catch {
    return json({ ok: false, error: "Sesión inválida." }, 401);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) {
      return json({
        ok: false,
        error: "Configura los secretos ADMIN_PASSWORD y SESSION_SECRET en Cloudflare."
      }, 500);
    }

    const body = await request.json();

    if (
      typeof body.password !== "string" ||
      body.password !== env.ADMIN_PASSWORD
    ) {
      return json({
        ok: false,
        error: "Contraseña incorrecta."
      }, 401);
    }

    const expires = String(Date.now() + 8 * 60 * 60 * 1000);
    const token = expires + "." + await firma(expires, env.SESSION_SECRET);

    return json(
      { ok: true },
      200,
      {
        "Set-Cookie": `j92_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
      }
    );

  } catch (error) {
    return json({
      ok: false,
      error: error.message || "Error interno"
    }, 500);
  }
}
