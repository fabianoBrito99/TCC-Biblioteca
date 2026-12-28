-- Reverter o código primeiro. Os dados de aparência e conversa ficam arquivados.
RENAME TABLE conversa_lida TO arquivo_conversa_lida, conversa_comunidade TO arquivo_conversa_comunidade,
 avatar_usuario TO arquivo_avatar_usuario, acesso_cosmetico TO arquivo_acesso_cosmetico,
 armario TO arquivo_armario, cosmetico_mensal TO arquivo_cosmetico_mensal, cosmetico TO arquivo_cosmetico;
-- encerrado_em permanece para preservar o estado das metas.
