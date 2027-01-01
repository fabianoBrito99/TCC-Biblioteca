import * as T from "three";
import dados from "./anatomia.json";
import moldes from "./formatos.json";
import type { Visual } from "./avatar";

const memoria = new Map<string, Int16Array>();
export function ler(texto: string) {
  let a = memoria.get(texto);
  if (!a) {
    const bytes = Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));
    a = new Int16Array(bytes.buffer);
    memoria.set(texto, a);
  }
  return a;
}

const indices = ler(dados.base.ids);
const mapa = new Int16Array(
  indices.reduce((a, b) => Math.max(a, b), 0) + 1,
).fill(-1);
indices.forEach((id, k) => (mapa[id] = k));

export function medidas(v: Visual, n: number) {
  const modelo =
    (v.modelo === "Feminino" ? 3 : 0) +
    (v.corpo === "Esguio" ? 0 : v.corpo === "Forte" ? 2 : 1);
  const pos = ler(dados.base.pos[modelo]),
    pesos = ler(dados.base.pesos);
  const forma = new Float32Array(n);
  const d = ler(moldes[v.rosto as keyof typeof moldes] || moldes.Oval);
  const intensidade =
    v.rosto === "Oval" ? 0.45 : v.rosto === "Estreito" ? 0.65 : 1;
  for (let i = 0; i < d.length; i += 4)
    for (let k = 0; k < 3; k++)
      forma[d[i] * 3 + k] = (d[i + 1 + k] * intensidade) / 1000;
  const camisa =
    v.traje !== "casual" || v.camisa === "jaqueta"
      ? "malha"
      : ["colete", "linho", "explorador"].includes(v.camisa)
        ? "camiseta"
        : "solta";
  return { mapa, modelo, pos, pesos, forma, camisa } as const;
}

// O corpo e as peças têm topologias distintas, mas usam o mesmo esqueleto.
// Pele e peças de roupa precisam das mesmas transições no joelho e cotovelo.
export function articular(
  ossos: number[],
  pesos: number[],
  x: number,
  h: number,
  braco: number,
  perna: number,
) {
  const l = x > 0 ? 0 : 1;
  const distal =
    braco > perna
      ? braco * (1 - T.MathUtils.smoothstep(h, 1.12, 1.25))
      : perna * (1 - T.MathUtils.smoothstep(h, 0.4, 0.54));
  ossos.push(1 + l, 3 + l, 0, (braco > perna ? 7 : 5) + l);
  pesos.push(
    braco - (braco > perna ? distal : 0),
    perna - (braco > perna ? 0 : distal),
    1 - braco - perna,
    distal,
  );
}
export function vestir(
  corpo: T.SkinnedMesh,
  v: Visual,
  m: ReturnType<typeof medidas>,
  tecido: number,
  calca: number,
) {
  for (const tipo of [m.camisa, "calca"] as const) {
    const roupa = dados[tipo],
      pontos = ler(roupa.pos[m.modelo]),
      pesos = ler(roupa.pesos);
    const geo = new T.BufferGeometry(),
      pos = [],
      cor = [],
      ossos:number[] = [],
      intensidade:number[] = [];
    const inferior = tipo === "calca",
      tinta = new T.Color(inferior ? calca : tecido);
    for (let i = 0; i < pontos.length / 3; i++) {
      let x = pontos[3 * i] / 1000,
        z = pontos[3 * i + 2] / 1000;
      const y = pontos[3 * i + 1] / 1000;
      const braco = pesos[2 * i] / 255,
        perna = pesos[2 * i + 1] / 255;
      const folga = T.MathUtils.smoothstep(2.8 - y, 0, 1.8) * (1 - braco);
      if (inferior && y < -6.1) {
        const meio = (x < 0 ? -1 : 1) * (v.modelo === "Feminino" ? 1.18 : 1.29);
        const ajuste = T.MathUtils.smoothstep(-y, 6.1, 7.42);
        x += (x - meio) * ajuste * 0.085;
        z += ajuste * 0.18;
      }
      if (!inferior && tipo !== "camiseta") {
        x *= 1 + 0.13 * folga;
        z *= 1 + 0.17 * folga;
      }
      if (inferior && m.camisa !== "camiseta") {
        const ajuste = 1 - 0.12 * T.MathUtils.smoothstep(y, 0.45, 1.6);
        x *= ajuste;
        z *= ajuste;
      }
      pos.push(0.112 * x, 0.112 * (y + 8.17), 0.112 * z);
      const tom = tinta.clone();
      if (inferior) {
        if (m.camisa === "camiseta" && y > 1.66) tom.setHex(0x523628);
        else if (v.calca === "reforco" && Math.abs(y + 3.7) < 0.56)
          tom.multiplyScalar(0.48);
        else if (
          v.calca === "cargo" &&
          Math.abs(x) > 1.45 &&
          y < -0.6 &&
          y > -2.25
        )
          tom.multiplyScalar(0.69);
      } else if (v.traje === "marinheiro" && Math.floor(y * 2) % 2)
        tom.setHex(0xe2dccb);
      else if (
        v.traje === "casual" &&
        ["jaqueta", "colete"].includes(v.camisa) &&
        z > 0.48 &&
        Math.abs(x) < 0.39
      )
        tom.setHex(0xe8ddc7);
      else if (v.traje === "casual" && v.camisa === "colete" && braco > 0.77)
        tom.setHex(0xe8ddc7);
      tom.multiplyScalar(
        0.94 +
          0.052 * Math.sin(6 * y + 2 * x + z) +
          0.027 * Math.cos(17 * y - 3 * x),
      );
      cor.push(tom.r, tom.g, tom.b);
      articular(ossos, intensidade, x, 0.112 * (y + 8.17), braco, perna);
    }
    const indices = Array.from(ler(roupa.i));
    // Perfis da sola, da biqueira e do cano, presos ao mesmo osso da barra.
    if (inferior && v.sapato !== "sandalia") {
      const botas = v.sapato === "botas",
        feminino = v.modelo === "Feminino";
      const couro = botas ? 0x593d30 : 0xdedbd0,
        sola = botas ? 0x2d2524 : 0x968c79;
      for (const lado of [-1, 1]) {
        const centro = lado * (feminino ? 0.132 : 0.145);
        const perfil = [
          [0, 0.059, 0.149, 0.084, sola],
          [0.018, 0.061, 0.15, 0.084, sola],
          [0.022, 0.06, 0.149, 0.084, couro],
          [0.039, 0.058, 0.143, 0.081, couro],
          [0.049, 0.054, 0.132, 0.078, couro],
          [0.055, 0.051, 0.091, 0.042, couro],
          [0.073, 0.045, 0.055, 0.018, botas ? couro : 0x8b8477],
          [0.089, 0.042, 0.049, 0.014, couro],
          [botas ? 0.175 : 0.133, 0.039, 0.043, 0.009, couro],
        ];
        for (const [i, [h, w, d, z, t]] of perfil.entries()) {
          for (let j = 0; j < 24; j++) {
            const a = (j * Math.PI) / 12,
              co = Math.cos(a);
            const k = pos.length / 3,
              prox = j === 23 ? k - 23 : k + 1;
            pos.push(centro + w * Math.sin(a) * (1 + co * 0.08), h, z + d * co);
            ossos.push(lado > 0 ? 5 : 6, 0, 0, 0);
            intensidade.push(1, 0, 0, 0);
            cor.push(...new T.Color(t).toArray());
            if (i) indices.push(k - 24, prox - 24, k, k, prox - 24, prox);
            else if (j > 0 && j < 23) indices.push(k - j, k + 1, k);
          }
        }
      }
    }
    geo.setIndex(indices);
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(cor, 3));
    geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(ossos, 4));
    geo.setAttribute(
      "skinWeight",
      new T.Float32BufferAttribute(intensidade, 4),
    );
    geo.computeVertexNormals();
    const material = new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.87,
    });
    const estilo = inferior
      ? "calca"
      : v.traje === "casual"
        ? v.camisa
        : v.traje;
    material.onBeforeCompile = (s) => {
      s.uniforms.corteTecido = {
        value: [
          "jaqueta",
          "colete",
          "explorador",
          "viajante",
          "marinheiro",
          "real",
          "calca",
        ].indexOf(estilo),
      };
      s.uniforms.corTecido = { value: tinta };
      s.vertexShader =
        "varying vec3 panoPos;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\npanoPos=position;",
        );
      s.fragmentShader =
        "uniform int corteTecido; uniform vec3 corTecido; varying vec3 panoPos;\n" +
        s.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        float lado=abs(panoPos.x),h=panoPos.y;
        bool frente=panoPos.z>.046;
        // Aba, pesponto e fecho usam coordenadas da pose de repouso para acompanhar o tecido.
        if(corteTecido==0||corteTecido==1){
          float borda=lado-.037-.035*smoothstep(1.32,1.54,h);
          if(frente&&lado<.115) {
            diffuseColor.rgb=mix(vec3(.77,.70,.57),corTecido,smoothstep(-.001,.001,borda));
            if(borda>0.&&borda<.009)diffuseColor.rgb*=.54;
            if(abs(borda-.008)<.0009)diffuseColor.rgb+=vec3(.095,.076,.062)*step(.3,sin(840.*h));
            if(corteTecido==0&&abs(borda)<.0016)diffuseColor.rgb=vec3(.26,.23,.19)*(.85+.15*sin(h*1180.));
          }
        }
        if(corteTecido==4&&h>1.105)diffuseColor.rgb=mix(corTecido,vec3(.78,.72,.61),smoothstep(-.065,.065,sin(h*64.)));
        if(corteTecido==2||corteTecido==3||corteTecido==5){
          if(frente&&lado<.012) {
            diffuseColor.rgb*=.62;
            if(length(vec2(lado,mod(h,.072)-.036))<.0048)diffuseColor.rgb=vec3(.59,.36,.13);
          }
          if(frente&&h>1.289&&h<1.374&&abs(lado-.095)<.044){
            diffuseColor.rgb*=h>1.353?.64:.86;
            if(abs(lado-.095)>.041||h<1.292)diffuseColor.rgb*=.62;
            if(length(vec2(lado-.095,h-1.361))<.0037)diffuseColor.rgb=vec3(.57,.36,.13);
          }
        }
        if(corteTecido==6&&h>.14){
          float vinco=sin(147.*h+6.*sin(36.*panoPos.x)+31.*panoPos.z);
          diffuseColor.rgb*=1.+.085*vinco*(exp(-abs(h-.508)*11.)+exp(-abs(h-.203)*14.));
          if((lado>.165||h<.68)&&abs(panoPos.z-.008)<.004)diffuseColor.rgb*=.68;
        }
        vec2 trama=vec2(panoPos.x+panoPos.z,panoPos.y)*1000.;
        diffuseColor.rgb*=.975+.046*sin(trama.x)*sin(trama.y)+.023*cos(.53*trama.x-1.4*trama.y);
        float bainha=abs(panoPos.y-.118);
        if(bainha<.004) diffuseColor.rgb*=.64+.19*sin(trama.x*.76);
      `,
        );
    };
    const malha = new T.SkinnedMesh(geo, material);
    malha.name = tipo;
    malha.userData.estilo = estilo;
    malha.userData.tinta = tinta;
    malha.castShadow = true;
    malha.bind(corpo.skeleton, corpo.bindMatrix);
    corpo.add(malha);
  }
}
