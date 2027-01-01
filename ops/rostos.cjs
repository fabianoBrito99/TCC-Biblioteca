// Entrada: base.obj, male.target, female.target e os dois diffuse Bronze CC0 do MakeHuman.
const sharp = require("sharp"),
  fs = require("fs"),
  p = process.argv[2] + "/",
  v = [],
  uv = [],
  map = [];
let ok = false;
for (const line of fs.readFileSync(p + "base.obj", "utf8").split("\n")) {
  const [k, ...a] = line.trim().split(/\s+/);
  if (k === "v") v.push(a.map(Number));
  if (k === "vt") uv.push(a.map(Number));
  if (k === "g") ok = a[0] === "body";
  if (ok && k === "f")
    for (const n of a) {
      const [id, t] = n.split("/").map(Number);
      if (v[id - 1][1] > 5.78) map[id - 1] = uv[t - 1];
    }
}
function target(nome) {
  const deltas = {};
  for (const line of fs
    .readFileSync(p + nome + ".target", "utf8")
    .split("\n")) {
    if (!/^\d/.test(line)) continue;
    const [i, x, y, z] = line.split(/\s+/).map(Number);
    const f = nome === "female";
    // Manter a linha dos olhos e a altura do personagem usado na simulação.
    deltas[i] = [x, y - (f ? -0.499 : 0.908), z - (f ? -0.131 : 0.053)].map(
      (x) => Math.round(x * 1000),
    );
  }
  return deltas;
}
const a = target("male"),
  b = target("female"),
  rostos = [];
map.forEach(([u, w], i) => {
  if (u < 0.68 || w < 0.31 || w > 0.655) return;
  rostos.push(
    i,
    Math.round(u * 2048 - 1392),
    Math.round(w * 2048 - 657),
    ...(a[i] || [0, 0, 0]),
    ...(b[i] || [0, 0, 0]),
  );
});
fs.writeFileSync("src/app/comunidade/rostos.json", JSON.stringify(rostos));
for (const [k, nome] of [
  ["01", "feminino"],
  ["02", "masculino"],
]) {
  sharp(p + k + ".png")
    .extract({ left: 1392, top: 703, width: 656, height: 688 })
    .webp({ quality: 93 })
    .toFile("public/terra/rosto-" + nome + ".webp");
}
