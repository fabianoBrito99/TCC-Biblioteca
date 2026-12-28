ALTER TABLE objetivo ADD COLUMN IF NOT EXISTS encerrado_em DATETIME NULL;
CREATE TABLE IF NOT EXISTS avatar_usuario (
 usuario INT PRIMARY KEY, visual JSON NOT NULL, criado TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 atualizado TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY(usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS cosmetico (
 item VARCHAR(40) PRIMARY KEY, categoria VARCHAR(30) NOT NULL, nome VARCHAR(70) NOT NULL,
 regra VARCHAR(20) NOT NULL DEFAULT 'inicial', requisito INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS armario (
 usuario INT NOT NULL,item VARCHAR(40) NOT NULL,origem VARCHAR(30) NOT NULL,
 recebido TIMESTAMP DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(usuario,item),
 FOREIGN KEY(usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE,
 FOREIGN KEY(item) REFERENCES cosmetico(item)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS cosmetico_mensal (
 mes CHAR(7) PRIMARY KEY,item VARCHAR(40) UNIQUE NOT NULL, FOREIGN KEY(item) REFERENCES cosmetico(item)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS acesso_cosmetico (
 usuario INT NOT NULL,mes CHAR(7) NOT NULL, PRIMARY KEY(usuario,mes),
 FOREIGN KEY(usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB;
INSERT IGNORE INTO cosmetico VALUES
('liso','cabelo','Liso','inicial',0),('cachos','cabelo','Cachos','inicial',0),('coque','cabelo','Coque','inicial',0),('raspado','cabelo','Raspado','inicial',0),
('sem','barba','Sem barba','inicial',0),('curta','barba','Barba curta','inicial',0),('cheia','barba','Barba cheia','inicial',0),('bigode','barba','Bigode','inicial',0),
('oceano','camisa','Azul oceano','inicial',0),('lilas','camisa','Lilás','inicial',0),('coral','camisa','Coral','nivel',5),
('jeans','calca','Jeans','inicial',0),('areia','calca','Areia','inicial',0),('noite','calca','Noite','metas',3),
('casual','traje','Roupa casual','inicial',0),('tunica','traje','Túnica de viagem','nivel',10),('real','traje','Conjunto real','nivel',20),
('botas','sapato','Botas','inicial',0),('tenis','sapato','Tênis','inicial',0),
('livre','chapeu','Sem chapéu','inicial',0),('sol','chapeu','Chapéu de palha','sequencia',3),
('nada','acessorio','Sem acessório','inicial',0),('oculos','acessorio','Óculos','inicial',0),('ouro','acessorio','Óculos dourados','nivel',15),
('leve','capa','Sem capa','inicial',0),('festa','capa','Capa comemorativa','temporada',1),
('natural','especial','Natural','inicial',0),('estrelas','especial','Coroa estelar','mensal',0);
INSERT IGNORE INTO cosmetico_mensal VALUES ('2027-01','estrelas');
CREATE TABLE IF NOT EXISTS conversa_comunidade (
 id INT AUTO_INCREMENT PRIMARY KEY, grupo INT NOT NULL, autor INT NOT NULL,destino INT NULL,
 mensagem VARCHAR(1800) NOT NULL, criado TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX(grupo,id), FOREIGN KEY(grupo) REFERENCES comunidade(id_comunidade) ON DELETE CASCADE,
 FOREIGN KEY(autor) REFERENCES usuario(id_usuario) ON DELETE CASCADE,
 FOREIGN KEY(destino) REFERENCES usuario(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS conversa_lida (
 grupo INT NOT NULL,usuario INT NOT NULL,canal INT NOT NULL, ultimo INT NOT NULL,
 PRIMARY KEY(grupo,usuario,canal),
 FOREIGN KEY(grupo) REFERENCES comunidade(id_comunidade) ON DELETE CASCADE,
 FOREIGN KEY(usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB;
