"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "@/app/comunidade/comunidade.module.css";
import Input from "@/componentes/forms/input";
import Button from "@/componentes/forms/button";

const API_PROXY = "/api/a6b7e9c4f";

interface Comunidade {
  id_comunidade: number;
  slug: string;
  nome: string;
  descricao: string;
  tipo: string;
  capa?: string;
  avatar?: string;
  modo?: string;
  status: StatusUsuario[number];
}

interface StatusUsuario {
  [id_comunidade: number]: "nao_inscrito" | "pendente" | "aceito";
}

export default function ComunidadeListPage() {
  const [comunidades, setComunidades] = useState<Comunidade[]>([]);
  const [statusUsuario, setStatusUsuario] = useState<StatusUsuario>({});
  const [criando, criar] = useState(false);
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [objetivo] = useState("");
  const [tipo, setTipo] = useState("publica");
  const [userId, setUserId] = useState<number | null>(null);
  const router = useRouter();

  const [erro, setErro] = useState("");
  const fetchComunidades = useCallback(async () => {
    try {
      const response = await fetch(API_PROXY + "/comunidade?painel=1", {
        cache: "no-store",
      });
      if (!response.ok) throw new Error();
      const { id, grupos }: { id: number; grupos: Comunidade[] } =
        await response.json();
      setUserId(id);
      setComunidades(grupos);
      setStatusUsuario(
        Object.fromEntries(grupos.map((g) => [g.id_comunidade, g.status])),
      );
      setErro("");
    } catch {
      setErro("Não foi possível carregar as comunidades.");
    }
  }, []);
  useEffect(() => {
    void fetchComunidades();
  }, [fetchComunidades]);

  // Função para criar uma nova comunidade
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!userId) {
      alert("Usuário não está logado.");
      return;
    }

    const comunidadeData = {
      nome,
      descricao,
      objetivo,
      tipo,
    };

    const response = await fetch(`${API_PROXY}/comunidade`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(comunidadeData),
    });

    if (response.ok) {
      const { id, slug } = await response.json();

      alert("Comunidade criada com sucesso!");
      setStatusUsuario((prev) => ({
        ...prev,
        [id]: "aceito",
      }));
      fetchComunidades();
      router.push(`/comunidade/${slug || `comunidade-${id}`}`);
    } else {
      alert("Erro ao criar a comunidade");
    }
  };

  // Função para entrar em uma comunidade
  const handleEntrar = async (comunidadeId: number, tipo: string) => {
    if (!userId) {
      alert("Usuário não está logado.");
      return;
    }

    const status = statusUsuario[comunidadeId] || "nao_inscrito";

    if (status === "aceito") {
      const comunidade = comunidades.find(
        (c) => c.id_comunidade === comunidadeId,
      );
      if (comunidade) {
        router.push(`/comunidade/${comunidade.slug || comunidadeId}`);
      }
      return;
    }

    if (status === "pendente") {
      alert("Solicitação pendente de aprovação.");
      return;
    }

    const resposta = await fetch(
      `${API_PROXY}/comunidade/${comunidadeId}/entrar`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ tipo }),
      },
    );

    if (!resposta.ok) {
      alert("Não foi possível ingressar.");
      await fetchComunidades();
      return;
    }
    if (tipo === "publica") {
      const comunidade = comunidades.find(
        (c) => c.id_comunidade === comunidadeId,
      );
      if (comunidade) {
        router.push(`/comunidade/${comunidade.slug || comunidadeId}`);
      }
      setStatusUsuario((prev) => ({
        ...prev,
        [comunidadeId]: "aceito",
      }));
    } else {
      alert("Solicitação enviada. Aguardando aprovação.");
      setStatusUsuario((prev) => ({
        ...prev,
        [comunidadeId]: "pendente",
      }));
    }
  };

  const handleSairDaComunidade = async (comunidadeId: number) => {
    const confirmou = window.confirm("Deseja sair desta comunidade?");
    if (!confirmou) return;

    const resp = await fetch(`${API_PROXY}/comunidade/${comunidadeId}/sair`, {
      method: "POST",
    });
    const data = await resp.json();
    if (!resp.ok) {
      alert(data.error || "Não foi possível sair da comunidade.");
      return;
    }
    await fetchComunidades();
    alert("Você saiu da comunidade.");
  };

  const minhasComunidades = comunidades.filter(
    (c) => statusUsuario[c.id_comunidade] === "aceito",
  );
  const outrasComunidades = comunidades.filter(
    (c) => statusUsuario[c.id_comunidade] !== "aceito",
  );

  return (
    <div className={styles.container}>
      {erro && (
        <p role="alert">
          {erro} <button onClick={fetchComunidades}>Tentar novamente</button>
        </p>
      )}
      <div className={styles.criarComunidade}>
        <Button onClick={() => criar(!criando)}>
          {criando ? "Cancelar" : "+ Nova comunidade"}
        </Button>
        {criando && (
          <form onSubmit={handleSubmit} className={styles.form}>
            <Input
              name="nome"
              label="Nome da Comunidade"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
            <Input
              name="descricao"
              label="Descrição"
              type="text"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
            />
            <label>
              Tipo
              <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
                <option value="publica">Pública</option>
                <option value="privada">Privada</option>
              </select>
            </label>
            <Button disabled={!userId} type="submit">
              Criar Comunidade
            </Button>
          </form>
        )}
      </div>
      <div>
        <h1 className={styles.titleCom}>Minhas Comunidades</h1>
      </div>
      <div className={styles.listaComunidade}>
        {minhasComunidades.length === 0 && (
          <p>Você ainda não participa de nenhuma comunidade.</p>
        )}
        {minhasComunidades.map((comunidade) => {
          return (
            <div
              key={comunidade.id_comunidade}
              className={styles.comunidadeCard}
            >
              {comunidade.capa && (
                <div
                  className={styles.capa}
                  style={{
                    backgroundImage:
                      'url("' + encodeURI(comunidade.capa) + '")',
                  }}
                />
              )}
              <small>
                {comunidade.tipo === "privada" ? "Privada" : "Pública"}{" "}
                {comunidade.modo && " · " + comunidade.modo}
              </small>
              <h2>{comunidade.nome}</h2>
              <p>{comunidade.descricao}</p>
              <button
                onClick={() =>
                  handleEntrar(comunidade.id_comunidade, comunidade.tipo)
                }
              >
                Acessar
              </button>
              <button
                className={styles.sairComunidadeBtn}
                onClick={() => handleSairDaComunidade(comunidade.id_comunidade)}
              >
                Sair da comunidade
              </button>
            </div>
          );
        })}
      </div>

      <div>
        <h1 className={styles.titleCom}>Outras Comunidades</h1>
      </div>

      <div className={styles.listaComunidade}>
        {outrasComunidades.map((comunidade) => {
          const status =
            statusUsuario[comunidade.id_comunidade] || "nao_inscrito";

          return (
            <div
              key={comunidade.id_comunidade}
              className={styles.comunidadeCard}
            >
              {comunidade.capa && (
                <div
                  className={styles.capa}
                  style={{
                    backgroundImage:
                      'url("' + encodeURI(comunidade.capa) + '")',
                  }}
                />
              )}
              <small>
                {comunidade.tipo === "privada" ? "Privada" : "Pública"}{" "}
                {comunidade.modo && " · " + comunidade.modo}
              </small>
              <h2>{comunidade.nome}</h2>
              <p>{comunidade.descricao}</p>
              <button
                onClick={() =>
                  handleEntrar(comunidade.id_comunidade, comunidade.tipo)
                }
              >
                {status === "nao_inscrito"
                  ? comunidade.tipo === "publica"
                    ? "Entrar"
                    : "Solicitar Entrada"
                  : status === "pendente"
                    ? "Solicitado"
                    : "Acessar"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
