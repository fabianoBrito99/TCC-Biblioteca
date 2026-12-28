-- Desativação sem perda de dados. Manter as colunas adicionais, com defaults compatíveis.
DROP VIEW IF EXISTS registro_temporada,meta_temporada;
RENAME TABLE temporada TO temporada_arquivada;
