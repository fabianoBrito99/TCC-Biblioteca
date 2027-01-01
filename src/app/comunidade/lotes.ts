import * as T from "three";
import { solo } from "./bioma";
import { raioAnimal } from "../../lib/expedicao";

// A cópia na camada 1 mantém a árvore interativa e a geometria de cada golpe.
// Enquanto intacta, troncos, ramos e folhagem vão para lotes por material.
export function agruparRecursos(scene: T.Scene) {
  const lotes = new Map<string, T.InstancedMesh>();
  const matriz = new T.Matrix4();
  const incluir = (m: T.Mesh) => {
    if (Array.isArray(m.material)) return;
    const chave = m.geometry.id + "_" + m.material.id;
    let lote = lotes.get(chave);
    const n = m instanceof T.InstancedMesh ? m.count : 1;
    if (!lote || lote.count + n > lote.instanceMatrix.count) {
      const anterior = lote;
      lote = new T.InstancedMesh(
        m.geometry,
        m.material,
        Math.max(32, 2 * (n + (anterior?.count || 0))),
      );
      lote.count = 0;
      if (anterior) {
        lote.instanceMatrix.array.set(anterior.instanceMatrix.array);
        lote.count = anterior.count;
        scene.remove(anterior);
        anterior.dispose();
      }
      lotes.set(chave, lote);
      lote.castShadow = m.castShadow;
      lote.receiveShadow = m.receiveShadow;
      scene.add(lote);
    }
    if (m instanceof T.InstancedMesh) {
      for (let j = 0; j < n; j++) {
        m.getMatrixAt(j, matriz);
        lote.setMatrixAt(lote.count++, matriz.premultiply(m.matrixWorld));
      }
    } else lote.setMatrixAt(lote.count++, m.matrixWorld);
    m.layers.set(1);
  };
  let assinatura = "";
  return (objetos: Map<string, T.Group>) => {
    let atual = "";
    for (const [id, g] of objetos)
      if (id.startsWith("r") && g.visible && !g.userData.golpes)
        atual += g.id + ",";
    if (atual === assinatura) return;
    assinatura = atual;
    lotes.forEach((m) => (m.count = 0));
    for (const [id, g] of objetos) {
      if (!id.startsWith("r") || !g.visible) continue;
      if (g.userData.golpes) {
        g.traverse((m) => m.layers.set(0));
        continue;
      }
      g.updateMatrixWorld(true);
      g.traverseVisible((m) => {
        if (m instanceof T.Mesh) incluir(m);
      });
    }
    lotes.forEach((m) => {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
      m.boundingSphere = null;
    });
  };
}

// Sombra de contato barata para o perfil sem mapa de sombras. A inclinação
// acompanha a normal da superfície junto aos pés, inclusive nas encostas.
export function contatos(scene: T.Scene) {
  const tamanho = 64,
    dados = new Uint8Array(tamanho * tamanho * 4);
  for (let i = 0; i < tamanho * tamanho; i++) {
    const u = ((i % tamanho) - 31.5) / 32,
      v = (Math.floor(i / tamanho) - 31.5) / 32;
    dados[i * 4 + 3] = Math.round(130 * Math.max(0, 1 - u * u - v * v) ** 2);
  }
  const mapa = new T.DataTexture(dados, tamanho, tamanho);
  mapa.magFilter = T.LinearFilter;
  mapa.needsUpdate = true;
  const material = new T.MeshBasicMaterial({
    map: mapa,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const grupo = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    material,
    96,
  );
  grupo.frustumCulled = false;
  grupo.renderOrder = -1;
  scene.add(grupo);
  const normal = new T.Vector3(),
    vertical = new T.Vector3(0, 1, 0),
    obj = new T.Object3D();
  return {
    atualizar(objetos: Map<string, T.Group>, p: T.Vector3, agua: number) {
      grupo.count = 0;
      for (const [id, g] of objetos) {
        if (
          !g.visible ||
          g.userData.nadando ||
          g.userData.barco ||
          g.position.distanceToSquared(p) > 225
        )
          continue;
        const bicho = id.startsWith("animal");
        const planta = id.startsWith("r");
        if (!bicho && !planta && !id.startsWith("p")) continue;
        const { x, z } = g.position;
        const antiga = g.userData.contato as T.Matrix4 | undefined;
        if (
          !antiga ||
          Math.hypot(x - antiga.elements[12], z - antiga.elements[14]) > 0.035
        ) {
          const y = solo(x, z);
          normal
            .set(
              solo(x - 0.28, z) - solo(x + 0.28, z),
              0.56,
              solo(x, z - 0.28) - solo(x, z + 0.28),
            )
            .normalize();
          const r = bicho
            ? Math.max(0.38, raioAnimal(g.userData.tipo) * 1.36)
            : planta
              ? g.userData.cortar
                ? 1.46
                : 0.9
              : 1.08;
          obj.position.set(x, y + 0.055, z);
          obj.quaternion.setFromUnitVectors(vertical, normal);
          obj.scale.set(r, 1, r);
          obj.updateMatrix();
          g.userData.contato = obj.matrix.clone();
        }
        if (g.userData.contato.elements[13] > agua)
          grupo.setMatrixAt(grupo.count++, g.userData.contato);
        if (grupo.count === 96) break;
      }
      grupo.instanceMatrix.needsUpdate = true;
    },
    fechar() {
      mapa.dispose();
      material.dispose();
    },
  };
}
