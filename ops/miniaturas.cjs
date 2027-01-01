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
const pasta = process.env.PASTA_MINIATURAS || "public/terra";
fs.mkdirSync(pasta, { recursive: true });
(async () => {
  const { base } = require("../src/app/comunidade/modelos.ts");
  const opcoes = JSON.parse(fs.readFileSync(0, "utf8"));
  opcoes.inicial = base.map((_, i) => i);
  const texturas = {};
  for (const modelo of ["Masculino", "Feminino"]) {
    const { data, info } = await sharp(
      "public/terra/rosto-" + modelo.toLowerCase() + ".webp",
    )
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    texturas[modelo] = { data, width: info.width, height: info.height };
  }
  for (const prefixo of ["", "f-"])
    for (const [k, lista] of Object.entries(opcoes)) {
      if (
        prefixo &&
        ![
          "corpo",
          "rosto",
          "camisa",
          "calca",
          "traje",
          "cabelo",
          "boca",
          "chapeu",
          "acessorio",
        ].includes(k)
      )
        continue;
      for (const item of lista) {
        const [y, h] = {
          inicial: [1.26, 1.42],
          modelo: [1, 2.04],
          corpo: [1, 2.04],
          camisa: [1.2, 1],
          calca: [0.55, 1.12],
          traje: [1, 2.04],
          sapato: [0.13, 0.5],
          capa: [1, 2],
          acessorio:
            item === "bolsa"
              ? [1.091, 0.59]
              : ["lenco", "colar"].includes(item)
                ? [1.518, 0.414]
                : item === "brinco"
                  ? [1.702, 0.227]
                  : [1.723, 0.26],
          chapeu: [1.765, 0.487],
          olhos: [1.73, 0.18],
          iris: [1.73, 0.18],
          boca: [prefixo ? 1.662 : 1.655, 0.114],
          nariz: [1.69, 0.19],
          sobrancelha: [1.75, 0.2],
          barba: [1.663, 0.242],
          corBarba: [1.663, 0.242],
          cabelo: [1.697, 0.565],
          comprimento: [1.655, 0.66],
          rosto: [1.724, 0.407],
        }[k] || [1.736, 0.475];
        const v =
          k === "inicial"
            ? base[item]
            : {
                ...(prefixo
                  ? { ...padrao, modelo: "Feminino", cabelo: "chanel" }
                  : padrao),
                ...(k === "acessorio" ? { cabelo: "coque" } : {}),
                ...(k === "comprimento" ? { cabelo: "ondas" } : {}),
                ...(k === "corBarba" ? { barba: "cheia" } : {}),
                [k]: item,
              };
        const data = retrato(
          v,
          y,
          h,
          k === "boca"
            ? 0.072
            : k === "acessorio" && item === "brinco"
              ? 1.235
              : k === "capa"
                ? 3.2
                : k === "nariz"
                  ? 1
                  : ["cabelo", "comprimento", "corCabelo"].includes(k)
                    ? 0.85
                    : 0.31,
          240,
          texturas[v.modelo],
        );
        await sharp(data, { raw: { width: 240, height: 240, channels: 4 } })
          .resize(168)
          .webp({ quality: 88 })
          .toFile(pasta + "/" + prefixo + k + "-" + item + ".webp");
      }
    }
})();
