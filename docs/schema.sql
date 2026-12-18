-- Sakura Sushi - schema.sql
-- Fase 1: somente estrutura, sem dados iniciais.
-- Dialeto: SQLite 3.35+ (funciona com o node:sqlite embutido no Node 22+).
-- Aplicar: sqlite3 sakura.db < docs/schema.sql
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS usuarios (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    nome          TEXT    NOT NULL,
    email         TEXT    NOT NULL,
    senha_hash    TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'atendente',
    ativo         INTEGER NOT NULL DEFAULT 1,
    criado_em     TEXT    NOT NULL DEFAULT (datetime('now')),
    atualizado_em TEXT    NOT NULL DEFAULT (datetime('now')),
    CONSTRAINT uq_usuarios_email UNIQUE (email),
    CONSTRAINT ck_usuarios_role CHECK (role IN ('admin', 'atendente')),
    CONSTRAINT ck_usuarios_ativo CHECK (ativo IN (0, 1))
);
CREATE TABLE IF NOT EXISTS categorias (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    nome            TEXT    NOT NULL,
    descricao       TEXT,
    ordem_exibicao  INTEGER NOT NULL DEFAULT 0,
    ativo           INTEGER NOT NULL DEFAULT 1,
    criado_em       TEXT    NOT NULL DEFAULT (datetime('now')),
    CONSTRAINT uq_categorias_nome UNIQUE (nome),
    CONSTRAINT ck_categorias_ativo CHECK (ativo IN (0, 1))
);
CREATE TABLE IF NOT EXISTS itens_cardapio (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    categoria_id      INTEGER NOT NULL,
    nome              TEXT    NOT NULL,
    descricao         TEXT,
    preco_centimos    INTEGER NOT NULL,
    disponivel        INTEGER NOT NULL DEFAULT 1,
    ordem_exibicao    INTEGER NOT NULL DEFAULT 0,
    criado_em         TEXT    NOT NULL DEFAULT (datetime('now')),
    atualizado_em     TEXT    NOT NULL DEFAULT (datetime('now')),
    CONSTRAINT fk_itens_categoria FOREIGN KEY (categoria_id) REFERENCES categorias (id) ON DELETE RESTRICT,
    CONSTRAINT ck_itens_preco CHECK (preco_centimos >= 0),
    CONSTRAINT ck_itens_disponivel CHECK (disponivel IN (0, 1))
);
CREATE TABLE IF NOT EXISTS pedidos (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo               TEXT    NOT NULL,
    cliente_nome         TEXT    NOT NULL,
    cliente_telefone     TEXT    NOT NULL,
    cliente_email        TEXT,
    tipo                 TEXT    NOT NULL,
    endereco             TEXT,
    status               TEXT    NOT NULL DEFAULT 'pendente',
    valor_total_centimos INTEGER NOT NULL DEFAULT 0,
    observacoes          TEXT,
    criado_em            TEXT    NOT NULL DEFAULT (datetime('now')),
    atualizado_em        TEXT    NOT NULL DEFAULT (datetime('now')),
    CONSTRAINT uq_pedidos_codigo UNIQUE (codigo),
    CONSTRAINT ck_pedidos_tipo CHECK (tipo IN ('retirada', 'entrega')),
    CONSTRAINT ck_pedidos_status CHECK (status IN ('pendente', 'confirmado', 'em_preparo', 'pronto', 'finalizado', 'cancelado')),
    CONSTRAINT ck_pedidos_total CHECK (valor_total_centimos >= 0),
    CONSTRAINT ck_pedidos_entrega CHECK (
        tipo <> 'entrega'
        OR (endereco IS NOT NULL AND length(trim(endereco)) > 0)
    )
);
CREATE TABLE IF NOT EXISTS pedido_itens (
    id                       INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id                INTEGER NOT NULL,
    item_id                  INTEGER NOT NULL,
    quantidade               INTEGER NOT NULL,
    preco_unitario_centimos  INTEGER NOT NULL,
    subtotal_centimos        INTEGER GENERATED ALWAYS AS (quantidade * preco_unitario_centimos) STORED,
    CONSTRAINT fk_pi_pedido FOREIGN KEY (pedido_id) REFERENCES pedidos (id) ON DELETE CASCADE,
    CONSTRAINT fk_pi_item FOREIGN KEY (item_id) REFERENCES itens_cardapio (id) ON DELETE RESTRICT,
    CONSTRAINT ck_pi_quantidade CHECK (quantidade > 0),
    CONSTRAINT ck_pi_preco CHECK (preco_unitario_centimos >= 0),
    CONSTRAINT uq_pi_pedido_item UNIQUE (pedido_id, item_id)
);
CREATE TABLE IF NOT EXISTS reservas (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    nome           TEXT    NOT NULL,
    telefone       TEXT    NOT NULL,
    data_reserva   TEXT    NOT NULL,
    horario        TEXT    NOT NULL,
    pessoas        INTEGER NOT NULL,
    observacoes    TEXT,
    status         TEXT    NOT NULL DEFAULT 'pendente',
    criado_em      TEXT    NOT NULL DEFAULT (datetime('now')),
    atualizado_em  TEXT    NOT NULL DEFAULT (datetime('now')),
    CONSTRAINT ck_reservas_pessoas CHECK (pessoas > 0 AND pessoas <= 20),
    CONSTRAINT ck_reservas_status CHECK (status IN ('pendente', 'confirmada', 'cancelada')),
    CONSTRAINT ck_reservas_data CHECK (data_reserva GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    CONSTRAINT ck_reservas_horario CHECK (horario GLOB '[0-9][0-9]:[0-9][0-9]')
);
CREATE INDEX IF NOT EXISTS idx_itens_categoria_ordem ON itens_cardapio (categoria_id, ordem_exibicao);
CREATE INDEX IF NOT EXISTS idx_pedidos_status ON pedidos (status);
CREATE INDEX IF NOT EXISTS idx_pedidos_criado_em ON pedidos (criado_em);
CREATE INDEX IF NOT EXISTS idx_pedido_itens_pedido ON pedido_itens (pedido_id);
CREATE INDEX IF NOT EXISTS idx_reservas_data ON reservas (data_reserva);
CREATE INDEX IF NOT EXISTS idx_reservas_status ON reservas (status);
CREATE UNIQUE INDEX IF NOT EXISTS uq_reservas_cliente_horario
ON reservas (telefone, data_reserva, horario)
WHERE status IN ('pendente', 'confirmada');
