import * as T from "three";
export function gpu(alpha = false) {
  const canvas = document.createElement("canvas");
  let motivo = "";
  canvas.addEventListener(
    "webglcontextcreationerror",
    (e) => (motivo = (e as WebGLContextEvent).statusMessage),
  );
  const context =
    canvas.getContext("webgl2", {
      alpha,
      antialias: alpha && devicePixelRatio < 2,
      powerPreference: "default",
    }) || canvas.getContext("webgl2", { alpha, antialias: false });
  if (!context || context.isContextLost())
    throw Error(
      "WebGL 2 indisponível. " +
        (motivo ||
          "Feche outras abas, confira a aceleração gráfica e tente novamente."),
    );
  try {
    return new T.WebGLRenderer({ canvas, context, alpha });
  } catch (e) {
    context.getExtension("WEBGL_lose_context")?.loseContext();
    throw e;
  }
}
