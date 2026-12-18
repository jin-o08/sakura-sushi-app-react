SAKURA SUSHI - ARQUITETURA (FASE 1: ANALISE E MODELAGEM)
1. ESCOPO
Esta fase cria apenas backend/ e docs/. A landing page atual continua na raiz,
intacta. Sem rotas, sem componentes, sem npm install, sem commit.
2. PRESERVACAO DA RAIZ E CONEXAO COM A API
- Nenhum arquivo da raiz e movido, renomeado ou editado nesta fase.
- A landing segue servida como esta; o backend roda em outro processo/outra porta.
- A conexao entra por uma camada unica de chamadas HTTP (fetch) no front, com
  estados de carregando, erro e vazio. A landing nunca duplica regra de preco.
- Fluxo do pedido: o formulario coleta nome, data, quantidade, periodo e itens
  escolhidos. O front envia apenas identificadores e quantidades, sem preco.
  O POST /api/pedidos devolve o pedido criado. Somente depois do 201 o front
  monta o texto do WhatsApp e abre wa.me. Se o banco falhar, nada e aberto no
  WhatsApp e os digits do formulario permanecem preenchidos para tentar de novo.
- O numero do WhatsApp (WHATSAPP_NUMBER) e configuracao do front/build, nunca
  dado de banco e nunca valor real no repositorio.
- Reserva segue o mesmo padrao: POST /api/reservas primeiro, contato depois.
3. RELACIONAMENTOS
- usuarios 1:N pedidos apenas se quiser rastrear quem confirmou; a versao da
  fase 1 nao grava isso em pedidos, o administrador e identificado no log.
- categorias 1:N itens_cardapio. Um item pertence a uma categoria.
- pedidos 1:N pedido_itens. Um pedido tem varios itens.
- itens_cardapio N:N pedidos, resolvido por pedido_itens (tabela associativa).
- pedido_itens guarda quantidade e preco_unitario_centimos: snapshot do preco
  da epoca. Se o preco do item mudar depois, o pedido ja fechado nao muda.
- reservas nao tem relacion com pedidos na fase 1 (reserva nao gera pedido).
- Pedido e criado com status pendente; a maquina de estados e
  pendente -> confirmado -> em_preparo -> pronto -> finalizado, com cancelado
  como desvio permitido de qualquer estado ativo.
4. TRANSACTION ATOMICA DA CRIACAO DE PEDIDO
- Aberto a transacao. O servidor releu cada preco em itens_cardapio para os
  item_ids recebidos e confere disponivel = 1. O total e calculado a partir
  desses precos reais, nunca do que veio do cliente.
- Insere pedidos com codigo unico gerado no servidor e valor_total_centimos
  ja calculado. Depois insere todos os pedidos_itens com o snapshot de preco.
- Commit unico. Se qualquer passo falhar, rollback: nem cabecalho, nem itens.
- Conflito de codigo ou de item indisponivel retorna erro sem gravar nada.
- Valores em centavos inteiros para evitar erro de ponto flutuante.
- No SQLite a transacao e controlada no processo (BEGIN/COMMIT); em driver com
  pool, usa-se a transacao da conexao, sem paralelismo na mesma conexao.
5. RESERVAS: DUPPLICIDADE E CAPACIDADE
- Unique index parcial em (telefone, data_reserva, horario) para status
  ativos: o mesmo cliente nao duplica a mesma reserva no mesmo horario.
  Canceladas liberam a chave e podem ser regravadas.
- Capacidade por horario e regra de negocio, nao consegue ser CONSTRAINT em
  SQLite (nao existe verificacao de soma). O servidor conta as reservas ativas
  do slot dentro da mesma transacao e rejeita se exceder o limite.
- Usar slots fixos (por exemplo a cada 30 minutos) para a contagem ficar
  simples e previsavel. Status cancelada deixa de contar.
- Tetos por reserva (pessoas entre 1 e 20) validos por CHECK na tabela.
6. ENDPOINTS REST PLANEJADOS
Publicos:
  GET  /api/health
  GET  /api/categorias
  GET  /api/itens?categoria_id=&somente_disponiveis=true
  GET  /api/itens/:id
  POST /api/pedidos
  GET  /api/pedidos/:codigo (confirmacao por codigo e telefone)
  POST /api/reservas
Admin autenticado (JWT):
  POST /api/auth/login
  GET/POST/PUT/DELETE /api/admin/usuarios
  GET/POST/PUT/DELETE /api/admin/categorias
  GET/POST/PUT/DELETE /api/admin/itens
  GET /api/admin/pedidos?status=&data=
  GET /api/admin/pedidos/:id
  PATCH /api/admin/pedidos/:id/status
  POST /api/admin/pedidos/:id/cancelar
  GET/POST/PUT/DELETE /api/admin/reservas
  PATCH /api/admin/reservas/:id/status
Convencoes: JSON, codigos HTTP corretos, mensagens de erro estaveis, sem
dados sensiveis em URL, paginação nas listas administrativas.
7. DRIVER E BANCO RECOMENDADOS
- Recomendado: SQLite com o node:sqlite embutido no Node 22+ (sem npm install,
  sem compilacao nativa, leve, suficiente para 12 GB de RAM e para a fase 1).
- Alternativa sem runtime recente: better-sqlite3 (binarios preempacotados
  para Windows, sem compilacao na maior parte das maquinas).
- Se crescer para muitas leituras concorrentes ou deploy em servidor remoto:
  PostgreSQL com pg (node-postgres, codigo puro) ou postgresql tem bastante
  suporte; aí o schema exige ajustes de dialeto (identity, timestamptz).
- Tipos: TypeScript com tipagem manual das consultas; sem ORM obrigatorio.
- Validacao de entrada na borda antes de qualquer query.
8. SEGURANCY E OPERACAO
- Senha sempre com hash (argon2 ou bcrypt), nunca texto puro. JWT de curta
  duracao em rotas admin. CORS restrito ao dominio da landing.
- .env fora do git, .env.example so com nomes de variavel.
- Backup simples: copiar o arquivo .db fora da pasta de deploy. *.db e *.sqlite
  ignorados pelo git.
- Logs sem dados de cartao nem senha; sem enviar conteudo do WhatsApp para logs.
9. PROXIMOS PASSOS (FASE 2, fora deste escopo)
Camada de servico e repositorio, migration versionada, login admin, testes de
transacao e de capacidade de reserva, e depois a conexao da landing.
