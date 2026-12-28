CREATE TABLE IF NOT EXISTS contribuicao_leitura(
 registro INT NOT NULL, objetivo INT NOT NULL,ciclo DATE NOT NULL, quantidade INT NOT NULL,
 PRIMARY KEY(registro,objetivo), INDEX(objetivo,ciclo),
 FOREIGN KEY(registro) REFERENCES progressoobjetivo(id_progresso) ON DELETE CASCADE,
 FOREIGN KEY(objetivo) REFERENCES objetivo(id_objetivo) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE OR REPLACE VIEW credito_leitura AS
 SELECT meta,ciclo,usuario,quantidade FROM registro_temporada
 UNION ALL SELECT c.objetivo,c.ciclo,r.usuario,c.quantidade FROM contribuicao_leitura c JOIN registro_temporada r ON r.id=c.registro;
CREATE TABLE IF NOT EXISTS auditoria_treino(
 id BIGINT AUTO_INCREMENT PRIMARY KEY,temporada INT,usuario INT,operacao VARCHAR(50),instante TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
INSERT IGNORE INTO cosmetico(item,categoria,nome) VALUES
('militar','cabelo','Militar'),('baixo','cabelo','Degradê baixo'),('medio','cabelo','Degradê médio'),('alto','cabelo','Degradê alto'),('lateral','cabelo','Repartido'),('afro','cabelo','Afro'),('topete','cabelo','Topete'),('ondas','cabelo','Ondulado'),('longo','cabelo','Longo'),('chanel','cabelo','Chanel'),('pixie','cabelo','Pixie'),('rabo','cabelo','Rabo de cavalo'),('trancas','cabelo','Tranças'),('franja','cabelo','Franja'),('crespo','cabelo','Crespo com degradê'),
('sombra','barba','Por fazer'),('media','barba','Média'),('longa','barba','Longa'),('cavanhaque','barba','Cavanhaque'),('desenho','barba','Desenhada'),('fade','barba','Degradê'),
('colete','camisa','Colete'),('jaqueta','camisa','Jaqueta'),('explorador','camisa','Explorador'),('linho','camisa','Linho'),('cargo','calca','Cargo'),('reforco','calca','Reforçada'),('sandalia','sapato','Sandália'),('colar','acessorio','Colar'),('bolsa','acessorio','Bolsa'),('brinco','acessorio','Brincos'),('lenco','acessorio','Lenço'),('viajante','traje','Viajante'),('marinheiro','traje','Marinheiro');
