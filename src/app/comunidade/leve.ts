// Renderização 3D de compatibilidade. Compartilha a cena e as animações de mundo.ts.
// Duas variantes com até oito atributos por vértice, inclusive no WebGL 1.
import * as T from "three";

const vertice = `
precision highp float;
attribute vec3 pos,normal,cor;
attribute vec2 uv;
#ifdef LOTE
attribute mat4 matriz;
#else
attribute vec4 indices,pesos;
uniform mat4 osso[9];
uniform bool pele;
#endif
uniform mat4 mundo,vp;
uniform mediump float modo,hora;
uniform mediump vec3 olho;
varying mediump vec3 rgb,p;
varying mediump vec2 st;
varying mediump float luz,distancia;
void main(){
  mat4 local=mundo;
  #ifdef LOTE
  local=mundo*matriz;
  #else
  if(pele){
    local=osso[int(indices.x)]*pesos.x+osso[int(indices.y)]*pesos.y+
          osso[int(indices.z)]*pesos.z+osso[int(indices.w)]*pesos.w;
  }
  #endif
  p=(local*vec4(pos,1.)).xyz;
  if(modo==3.)p.y+=.044*sin(p.x*2.+hora)*cos(p.z+hora);
  mat3 m=mat3(local);
  vec3 n=normalize(m*(normal/max(vec3(.00001),vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])))));
  luz=.46+.18*n.y+.73*max(dot(n,vec3(.46,.79,-.4)),0.);
  distancia=length(p-olho);
  rgb=cor;
  st=uv;
  gl_Position=vp*vec4(p,1.);
  gl_PointSize=2.;
}`;
const fragmento = `
precision mediump float;
uniform vec3 base,ceu,olho;
uniform vec2 nevoa;
uniform float modo,alfa,corte,dia,hora;
uniform sampler2D mapa,grama,rocha;
varying mediump vec3 rgb,p;
varying mediump vec2 st;
varying mediump float luz,distancia;
void main(){
  vec3 tinta=base*rgb;
  float a=alfa;
  if(modo==4.){gl_FragColor=vec4(texture2D(mapa,st).rgb*sqrt(dia),1.);return;}
  if(modo==2.){
    vec2 q=st*18.;
    vec2 qp=q*.7;
    #ifdef LEGADO
    // WebGL 1 não permite REPEAT em mapas de 384 texels.
    q=fract(q);qp=fract(qp);
    #endif
    vec3 areia=texture2D(mapa,q).rgb;
    vec3 folhas=texture2D(grama,q).rgb;
    vec3 pedra=texture2D(rocha,qp).rgb;
    tinta=1.34*areia*areia*rgb.r+folhas*folhas*vec3(.77,1.1,.55)*rgb.g*(.73+.53*texture2D(grama,fract(st.yx*44.46)).g)+pedra*pedra*rgb.b;
  }else if(modo==3.){
    float onda=sin(p.z*6.+hora*2.+sin(p.x*4.+hora))+.5*cos(p.x*8.-hora*2.+p.z);
    vec3 n=normalize(vec3(.065*onda,1.,.08*sin(p.x*5.+hora+onda)));
    vec3 v=normalize(olho-p);
    float reflexo=pow(1.-clamp(dot(n,v),0.,1.),3.);
    float fundo=p.y-st.x;
    tinta=mix(vec3(.06,.52,.43),vec3(.01,.095,.158),smoothstep(.1,3.,fundo));
    tinta=mix(tinta,ceu,.075+.55*reflexo)+.68*pow(max(dot(reflect(-v,n),normalize(vec3(.4,.43,-.8))),0.),80.);
    tinta+=.3*(1.-smoothstep(-.08,.08,fundo+.04*onda));
    a=clamp(.33+fundo*.36+reflexo,.36,.98);
  }else if(modo==1.){
    vec4 tex=texture2D(mapa,st);
    if(tex.a<corte)discard;
    tinta*=tex.rgb*tex.rgb;
    if(corte<=0.)a*=tex.a;
  }
  float sombra=modo==3.?dia:(.18+dia*.82)*luz;
  vec3 finalCor=mix(tinta*sombra,ceu,smoothstep(nevoa.x,nevoa.y,distancia));
  gl_FragColor=vec4(sqrt(max(vec3(0.),finalCor)),a);
}`;

function programa(gl: WebGLRenderingContext, lote: boolean) {
  const p = gl.createProgram();
  if (!p) throw Error("Memória gráfica insuficiente");
  for (const [tipo, fonte] of [
    [gl.VERTEX_SHADER, (lote ? "#define LOTE\n" : "") + vertice],
    [
      gl.FRAGMENT_SHADER,
      ("drawElementsInstanced" in gl ? "" : "#define LEGADO\n") + fragmento,
    ],
  ] as const) {
    const s = gl.createShader(tipo);
    if (!s) throw Error("Falha ao iniciar o sombreamento");
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    gl.attachShader(p, s);
    gl.deleteShader(s);
  }
  [
    "pos",
    "normal",
    "cor",
    "uv",
    ...(lote ? ["matriz"] : ["indices", "pesos"]),
  ].forEach((atributo, i) => gl.bindAttribLocation(p, i, atributo));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(p) || "Shader 3D incompatível");
  const u = (k: string) => gl.getUniformLocation(p, k);
  gl.useProgram(p);
  gl.uniform1i(u("mapa"), 0);
  gl.uniform1i(u("grama"), 1);
  gl.uniform1i(u("rocha"), 2);
  return {
    p,
    vp: u("vp"),
    mundo: u("mundo"),
    osso: u("osso[0]"),
    pele: u("pele"),
    base: u("base"),
    dia: u("dia"),
    ceu: u("ceu"),
    olho: u("olho"),
    nevoa: u("nevoa"),
    hora: u("hora"),
    corte: u("corte"),
    modo: u("modo"),
    alfa: u("alfa"),
  };
}

export function renderizadorEconomico() {
  const canvas = document.createElement("canvas");
  const op: WebGLContextAttributes = {
    antialias: false,
    alpha: false,
    powerPreference: "low-power" as const,
  };
  const moderno = canvas.getContext("webgl2", op);
  const gl: WebGLRenderingContext =
    moderno || canvas.getContext("webgl", op) || indisponivel();
  function indisponivel(): never {
    throw Error("WebGL indisponível");
  }
  if (!gl || gl.isContextLost()) indisponivel();
  const ext = moderno ? null : gl.getExtension("ANGLE_instanced_arrays");
  const indices32 = !!moderno || !!gl.getExtension("OES_element_index_uint");
  canvas.dataset.api = moderno ? "webgl2" : "webgl";
  let comum: ReturnType<typeof programa>, lotes: ReturnType<typeof programa>;
  try {
    comum = programa(gl, false);
    lotes = programa(gl, true);
  } catch (e) {
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    throw e;
  }
  const buffers = new Map<
    T.BufferAttribute,
    { id: WebGLBuffer; versao: number; quadro: number }
  >();
  const texturas = new Map<
    T.Texture,
    { id: WebGLTexture; versao: number; quadro: number }
  >();
  const ativos: (WebGLTexture | null)[] = [];
  let quadro = 0;
  const branco = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, branco);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([255, 255, 255, 255]),
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  function textura(t?: T.Texture | null, unidade = 0) {
    let id = branco;
    if (t?.image?.width) {
      let info = texturas.get(t);
      if (!info) {
        const id = gl.createTexture();
        if (!id) throw Error("Falha de textura");
        info = { id, versao: -1, quadro };
        texturas.set(t, info);
      }
      id = info.id;
      info.quadro = quadro;
      if (info.versao !== t.version) {
        gl.activeTexture(gl.TEXTURE0 + unidade);
        gl.bindTexture(gl.TEXTURE_2D, id);
        ativos[unidade] = id;
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, t.flipY);
        if (t instanceof T.DataTexture) {
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            t.image.width,
            t.image.height,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            t.image.data,
          );
        } else
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            t.image,
          );
        const inteiro =
          moderno ||
          (T.MathUtils.isPowerOfTwo(t.image.width) &&
            T.MathUtils.isPowerOfTwo(t.image.height));
        const repetir =
          inteiro && t.wrapS === T.RepeatWrapping
            ? gl.REPEAT
            : gl.CLAMP_TO_EDGE;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repetir);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repetir);
        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MIN_FILTER,
          inteiro ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
        );
        if (inteiro) gl.generateMipmap(gl.TEXTURE_2D);
        info.versao = t.version;
      }
    }
    if (ativos[unidade] !== id) {
      gl.activeTexture(gl.TEXTURE0 + unidade);
      gl.bindTexture(gl.TEXTURE_2D, id);
      ativos[unidade] = id;
    }
  }
  for (let i = 0; i < 3; i++) textura(null, i);
  function enviar(a: T.BufferAttribute, indice = false) {
    let b = buffers.get(a);
    if (!b) {
      const id = gl.createBuffer();
      if (!id) throw Error("Falha de geometria");
      b = { id, versao: -1, quadro };
      buffers.set(a, b);
    }
    const alvo = indice ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER;
    gl.bindBuffer(alvo, b.id);
    b.quadro = quadro;
    if (b.versao !== a.version) {
      gl.bufferData(alvo, a.array, gl.STATIC_DRAW);
      b.versao = a.version;
    }
  }
  function atributo(
    i: number,
    a?: T.BufferAttribute | T.InterleavedBufferAttribute | null,
  ) {
    if (!a || !(a instanceof T.BufferAttribute)) {
      gl.disableVertexAttribArray(i);
      if (i === 1) gl.vertexAttrib3f(i, 0, 1, 0);
      else if (i === 2) gl.vertexAttrib3f(i, 1, 1, 1);
      else gl.vertexAttrib4f(i, 0, 0, 0, 1);
      return;
    }
    enviar(a);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(
      i,
      a.itemSize,
      a.array instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.FLOAT,
      false,
      0,
      0,
    );
  }
  const vp = new T.Matrix4(),
    frustum = new T.Frustum(),
    instancia = new T.Matrix4();
  type Malha = T.Mesh | T.Points;
  const solidos: Malha[] = [],
    transparentes: Malha[] = [],
    grupos: T.InstancedMesh[] = [];
  let chamadas = 0,
    triangulos = 0;
  const coletar = (m: T.Object3D) => {
    if (!m.layers.isEnabled(0)) return;
    if (
      !(m instanceof T.Mesh || m instanceof T.Points) ||
      !m.geometry.attributes.position
    )
      return;
    if (m.frustumCulled && !frustum.intersectsObject(m)) return;
    if (m instanceof T.InstancedMesh) grupos.push(m);
    else if (!Array.isArray(m.material) && m.material.transparent)
      transparentes.push(m);
    else solidos.push(m);
  };
  function render(scene: T.Scene, cam: T.PerspectiveCamera) {
    quadro++;
    chamadas = triangulos = 0;
    scene.updateMatrixWorld();
    cam.updateMatrixWorld();
    vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(vp);
    const ceu = scene.background as T.Color,
      fog = scene.fog as T.Fog;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(Math.sqrt(ceu.r), Math.sqrt(ceu.g), Math.sqrt(ceu.b), 1);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    solidos.length = grupos.length = transparentes.length = 0;
    scene.traverseVisible(coletar);
    function usar(u: typeof comum) {
      gl.useProgram(u.p);
      gl.uniformMatrix4fv(u.vp, false, vp.elements);
      gl.uniform3f(u.olho, cam.position.x, cam.position.y, cam.position.z);
      gl.uniform3f(u.ceu, ceu.r, ceu.g, ceu.b);
      gl.uniform2f(u.nevoa, fog.near, fog.far);
      gl.uniform1f(u.dia, Math.max(0.15, ceu.b / 0.87));
      gl.uniform1f(u.hora, (performance.now() * 0.001) % (Math.PI * 128));
    }
    function desenhar(
      m: Malha,
      u: typeof comum,
      mat: T.Material,
      inicio = 0,
      limite = Infinity,
    ) {
      const geo = m.geometry,
        atts = geo.attributes,
        indice = geo.index;
      const qtd = Math.min(
        limite,
        (indice?.count ?? atts.position.count) - inicio,
        geo.drawRange.count,
      );
      if (!qtd || !mat.visible) return;
      const tipo = m instanceof T.Points ? gl.POINTS : gl.TRIANGLES;
      const material = mat as T.MeshStandardMaterial;
      const cor = material.color,
        solo = material.userData.solo as T.Texture[] | undefined;
      const modo = solo
        ? 2
        : atts.leito
          ? 3
          : !material.fog && material.map
            ? 4
            : material.map
              ? 1
              : 0;
      gl.uniform1f(u.modo, modo);
      gl.uniform1f(u.corte, mat.alphaTest);
      gl.uniform1f(u.alfa, mat.opacity);
      gl.uniform3f(u.base, cor?.r ?? 1, cor?.g ?? 1, cor?.b ?? 1);
      if (solo) solo.forEach((t, i) => textura(t, i));
      else if (material.map) textura(material.map);
      if (mat.side === T.DoubleSide) gl.disable(gl.CULL_FACE);
      else {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(mat.side === T.BackSide ? gl.FRONT : gl.BACK);
      }
      gl.depthMask(mat.depthWrite && !mat.transparent);
      gl.uniformMatrix4fv(u.mundo, false, m.matrixWorld.elements);
      atributo(0, atts.position);
      atributo(1, atts.normal);
      atributo(2, mat.vertexColors ? atts.color : null);
      atributo(3, atts.leito || atts.uv);
      if (u === comum) {
        const pele = m instanceof T.SkinnedMesh;
        gl.uniform1i(u.pele, +pele);
        if (pele) {
          m.skeleton.update();
          gl.uniformMatrix4fv(u.osso, false, m.skeleton.boneMatrices);
          atributo(4, atts.skinIndex);
          atributo(5, atts.skinWeight);
        } else {
          atributo(4);
          atributo(5);
        }
      }
      const grande = indice?.array instanceof Uint32Array;
      if (grande && !indices32) throw Error("Índices gráficos indisponíveis");
      if (indice) enviar(indice, true);
      const formato = grande ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
      const offset = inicio * (grande ? 4 : 2);
      const desenharUm = () =>
        indice
          ? gl.drawElements(tipo, qtd, formato, offset)
          : gl.drawArrays(tipo, inicio, qtd);
      if (m instanceof T.InstancedMesh) {
        if (!m.count) return;
        if (moderno || ext) {
          enviar(m.instanceMatrix);
          for (let j = 4; j < 8; j++) {
            gl.enableVertexAttribArray(j);
            gl.vertexAttribPointer(j, 4, gl.FLOAT, false, 64, 16 * (j - 4));
            if (moderno) moderno.vertexAttribDivisor(j, 1);
            else ext!.vertexAttribDivisorANGLE(j, 1);
          }
          if (moderno) {
            if (indice)
              moderno.drawElementsInstanced(
                tipo,
                qtd,
                formato,
                offset,
                m.count,
              );
            else moderno.drawArraysInstanced(tipo, inicio, qtd, m.count);
          } else if (indice)
            ext!.drawElementsInstancedANGLE(
              tipo,
              qtd,
              formato,
              offset,
              m.count,
            );
          else ext!.drawArraysInstancedANGLE(tipo, inicio, qtd, m.count);
        } else {
          for (let j = 0; j < m.count; j++) {
            m.getMatrixAt(j, instancia);
            for (let a = 0; a < 4; a++) {
              gl.disableVertexAttribArray(4 + a);
              gl.vertexAttrib4fv(
                4 + a,
                instancia.elements.slice(a * 4, a * 4 + 4),
              );
            }
            desenharUm();
          }
        }
      } else desenharUm();
      chamadas++;
      triangulos += (qtd * (m instanceof T.InstancedMesh ? m.count : 1)) / 3;
    }
    function objeto(m: Malha, u: typeof comum) {
      if (Array.isArray(m.material)) {
        const materiais = m.material;
        for (const g of m.geometry.groups)
          desenhar(m, u, materiais[g.materialIndex ?? 0], g.start, g.count);
      } else desenhar(m, u, m.material);
    }
    usar(comum);
    for (const m of solidos) objeto(m, comum);
    if (grupos.length) {
      usar(lotes);
      for (const m of grupos)
        if (!(m.material as T.Material).transparent) objeto(m, lotes);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      for (const m of grupos)
        if ((m.material as T.Material).transparent) objeto(m, lotes);
      for (let j = 4; j < 8; j++) {
        gl.disableVertexAttribArray(j);
        if (moderno) moderno.vertexAttribDivisor(j, 0);
        else ext?.vertexAttribDivisorANGLE(j, 0);
      }
      usar(comum);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const m of transparentes) objeto(m, comum);
    if (quadro % 90 === 0) {
      buffers.forEach((v, k) => {
        if (v.quadro < quadro - 90) {
          gl.deleteBuffer(v.id);
          buffers.delete(k);
        }
      });
      texturas.forEach((v, k) => {
        if (v.quadro < quadro - 90) {
          gl.deleteTexture(v.id);
          texturas.delete(k);
        }
      });
    }
    info.render.calls = chamadas;
    info.render.triangles = Math.floor(triangulos);
  }
  const info = { render: { calls: 0, triangles: 0 } };
  let escala = 1,
    frame = 0;
  function setAnimationLoop(fn: ((t: number) => void) | null) {
    cancelAnimationFrame(frame);
    if (fn) {
      function tick(t: number) {
        frame = requestAnimationFrame(tick);
        fn!(t);
      }
      frame = requestAnimationFrame(tick);
    }
  }
  function dispose() {
    cancelAnimationFrame(frame);
    for (const b of buffers.values()) gl.deleteBuffer(b.id);
    for (const b of texturas.values()) gl.deleteTexture(b.id);
    buffers.clear();
    texturas.clear();
    gl.deleteTexture(branco);
    gl.deleteProgram(comum.p);
    gl.deleteProgram(lotes.p);
  }
  return {
    domElement: canvas,
    info,
    getContext: () => gl,
    render,
    setPixelRatio: (n: number) => {
      escala = n;
    },
    setSize: (w: number, h: number) => {
      canvas.width = Math.floor(w * escala);
      canvas.height = Math.floor(h * escala);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
    },
    setAnimationLoop,
    dispose,
    forceContextLoss: () =>
      gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
