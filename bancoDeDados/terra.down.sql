DROP VIEW IF EXISTS credito_leitura;
RENAME TABLE contribuicao_leitura TO arquivo_contribuicao_leitura,auditoria_treino TO arquivo_auditoria_treino;
-- Preservar catálogo e itens já concedidos.
