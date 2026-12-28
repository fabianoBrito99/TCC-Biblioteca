const fs = require("fs"),
  ts = require("typescript"),
  sharp = require("sharp");
require.extensions[".ts"] = (m, file) =>
  m._compile(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
      },
    }).outputText,
    file,
  );
const { padrao } = require("../src/app/comunidade/avatar.ts"),
  { retrato } = require("../src/app/comunidade/miniatura.ts");
const pasta = "public/terra";
fs.mkdirSync(pasta, { recursive: true });
(async () => {
  for (const [k, lista] of Object.entries(
    JSON.parse(fs.readFileSync(0, "utf8")),
  )) {
    for (const item of lista) {
      const [y, h] = {
        modelo: [1, 2.04],
        corpo: [1, 2.04],
        camisa: [1.2, 1],
        calca: [0.55, 1.12],
        traje: [1, 2.04],
        sapato: [0.13, 0.5],
        capa: [1, 2],
        acessorio: [1.4, 1.25],
        olhos: [1.73, 0.18],
        iris: [1.73, 0.18],
        boca: [1.65, 0.16],
        nariz: [1.69, 0.19],
        sobrancelha: [1.75, 0.2],
        barba: [1.65, 0.28],
        corBarba: [1.65, 0.28],
      }[k] || [1.7, 0.59];
      const v = {
        ...padrao,
        ...(k === "corBarba" ? { barba: "cheia" } : {}),
        [k]: item,
      };
      const data = retrato(
        v,
        y,
        h,
        k === "capa" ? 3.2 : k === "nariz" ? 1 : 0.24,
        240,
      );
      await sharp(data, { raw: { width: 240, height: 240, channels: 4 } })
        .resize(128)
        .webp({ quality: 88 })
        .toFile(pasta + "/" + k + "-" + item + ".webp");
    }
  }
})();
