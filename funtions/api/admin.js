export async function onRequestPost({ request, env }) {
  try {
    const clave = request.headers.get("Authorization");

    if (clave !== `Bearer ${env.ADMIN_PASSWORD}`) {
      return Response.json({
        correcto: false,
        mensaje: "Acceso no autorizado"
      }, { status: 401 });
    }

    const datos = await request.json();

    if (!datos.usuario || !datos.contrasena) {
      return Response.json({
        correcto: false,
        mensaje: "Faltan datos"
      }, { status: 400 });
    }

    return Response.json({
      correcto: true,
      mensaje: "Administrador autorizado"
    });

  } catch (error) {
    return Response.json({
      correcto: false,
      error: error.message
    }, { status: 500 });
  }
}
