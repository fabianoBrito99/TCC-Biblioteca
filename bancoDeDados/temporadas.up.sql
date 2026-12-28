CREATE TABLE IF NOT EXISTS temporada (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 comunidade INT NOT NULL,
 inicio DATE NOT NULL, fim DATE NOT NULL,
 config JSON NOT NULL, partida JSON DEFAULT NULL,
 INDEX (comunidade,fim,inicio),
 FOREIGN KEY(comunidade) REFERENCES comunidade(id_comunidade) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
ALTER TABLE objetivo ADD COLUMN IF NOT EXISTS temporada INT UNSIGNED NULL,
 ADD COLUMN IF NOT EXISTS coletiva BOOLEAN NOT NULL DEFAULT 0,
 ADD COLUMN IF NOT EXISTS periodo VARCHAR(20) NULL,
 ADD COLUMN IF NOT EXISTS unidade VARCHAR(40) NULL,
 ADD INDEX IF NOT EXISTS por_temporada(temporada);
ALTER TABLE progressoobjetivo ADD COLUMN IF NOT EXISTS chave CHAR(36) NULL,
 ADD COLUMN IF NOT EXISTS ciclo DATE NULL,
 ADD COLUMN IF NOT EXISTS registrado_em TIMESTAMP(3) NULL DEFAULT NULL,
 ADD COLUMN IF NOT EXISTS acoes INT UNSIGNED NOT NULL DEFAULT 0,
 ADD COLUMN IF NOT EXISTS xp INT UNSIGNED NOT NULL DEFAULT 0,
 ADD UNIQUE INDEX IF NOT EXISTS por_envio(fk_id_usuario,chave);
ALTER TABLE comunidade ADD COLUMN IF NOT EXISTS capa VARCHAR(500) NULL,
 ADD COLUMN IF NOT EXISTS avatar VARCHAR(500) NULL;
CREATE OR REPLACE VIEW meta_temporada AS SELECT id_objetivo id,temporada,titulo,unidade,total_paginas alvo,coletiva,periodo,data_inicio inicio,data_fim fim FROM objetivo WHERE temporada IS NOT NULL;
CREATE OR REPLACE VIEW registro_temporada AS SELECT id_progresso id,fk_id_objetivo meta,fk_id_usuario usuario,chave,data_progresso dia,ciclo,paginas_lidas quantidade,registrado_em,acoes,xp FROM progressoobjetivo WHERE chave IS NOT NULL WITH CHECK OPTION;
CREATE TABLE IF NOT EXISTS vinculo_social (
 origem INT NOT NULL, destino INT NOT NULL, tipo VARCHAR(16) NOT NULL,
 PRIMARY KEY(origem,destino,tipo),
 FOREIGN KEY(origem) REFERENCES usuario(id_usuario) ON DELETE CASCADE,
 FOREIGN KEY(destino) REFERENCES usuario(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB;
ALTER TABLE comentarios ADD COLUMN IF NOT EXISTS moderado BOOLEAN NOT NULL DEFAULT 0;
ALTER TABLE comunidade ADD COLUMN IF NOT EXISTS plano ENUM('gratuito','premium','igreja') NOT NULL DEFAULT 'gratuito';
