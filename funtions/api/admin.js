export async function onRequestPost({ request, env }) {
  try {
    const authorization = request.headers.get("Authorization");
    const claveCorrecta = `Bearer ${env.ADMIN_PASSWORD}`;

    if (!env.ADMIN_PASSWORD || authorization !== claveCorrecta) {
      return Response.json({
        correcto: false,
        mensaje: "Clave incorrecta"
      }, { status: 401 });
    }

    return Response.json({
      correcto: true,
      mensaje: "Administrador autorizado"
    });

  } catch (error) {
    return Response.json({
      correcto: false,
      mensaje: "Error interno del servidor"
    }, { status: 500 });
  }
}
