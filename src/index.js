
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Comprobar que ImpulsoAI está funcionando
    if (url.pathname === "/api/health") {
      return Response.json({
        success: true,
        app: "ImpulsoAI",
        version: "1.0.0",
        message: "ImpulsoAI está funcionando 🚀"
      });
    }

    // Servir la aplicación web
    return env.ASSETS.fetch(request);
  }
};

