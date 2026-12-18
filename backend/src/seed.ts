import { randomBytes, scryptSync } from 'node:crypto';
import { config } from './config.js';
import { abrirComSchema } from './db.js';
function hashSenha(senha: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(senha, salt, 64, {
    N: 16384,
    r: 8,
    p: 1
  });
  return 'scrypt$' + salt.toString('hex') + '$' + hash.toString('hex');
}
const db = abrirComSchema();
const categorias = [
  {
    nome: 'Sashimi Premium',
    descricao: 'Frios da casa, servidos na hora.',
    ordem: 1
  },
  {
    nome: 'Combinado Especial',
    descricao: 'Seleção de frios e acompanhamentos.',
    ordem: 2
  },
  {
    nome: 'Temaki Artesanal',
    descricao: 'Temaki feito na hora para consumo imediato.',
    ordem: 3
  }
];
const buscarCategoria = db.prepare(
  'SELECT id FROM categorias WHERE nome = ?'
);
const inserirCategoria = db.prepare(
  'INSERT INTO categorias ' +
  '(nome, descricao, ordem_exibicao) ' +
  'VALUES (?, ?, ?)'
);
for (const c of categorias) {
  if (buscarCategoria.get(c.nome)) {
    console.log('categoria mantida: ' + c.nome);
    continue;
  }
  inserirCategoria.run(c.nome, c.descricao, c.ordem);
  console.log('categoria criada: ' + c.nome);
}
const itens = [
  {
    categoria: 'Sashimi Premium',
    nome: 'Salmão Grelhado',
    descricao: 'Salmão grelhado com arroz temperado.',
    preco: 4200,
    ordem: 1
  },
  {
    categoria: 'Sashimi Premium',
    nome: 'Pirâmide Fria',
    descricao: 'Peixe frio com leche de tigre.',
    preco: 3800,
    ordem: 2
  },
  {
    categoria: 'Combinado Especial',
    nome: 'Combinado do Itamae',
    descricao: 'Frios, arroz e temperos da casa.',
    preco: 9500,
    ordem: 1
  },
  {
    categoria: 'Combinado Especial',
    nome: 'Combo Sashimi e Temaki',
    descricao: 'Sashimi com um temaki para compartilhar.',
    preco: 7800,
    ordem: 2
  },
  {
    categoria: 'Temaki Artesanal',
    nome: 'Temaki de Salmão',
    descricao: 'Salmão, pepino e shoyu.',
    preco: 3200,
    ordem: 1
  },
  {
    categoria: 'Temaki Artesanal',
    nome: 'Temaki de Atum',
    descricao: 'Atum, palmito e molho japonês.',
    preco: 3000,
    ordem: 2
  }
];
const buscarItem = db.prepare(
  'SELECT id FROM itens_cardapio ' +
  'WHERE nome = ? AND categoria_id = ?'
);
const inserirItem = db.prepare(
  'INSERT INTO itens_cardapio ' +
  '(categoria_id, nome, descricao, preco_centimos, ordem_exibicao) ' +
  'VALUES (?, ?, ?, ?, ?)'
);
for (const i of itens) {
  const cat = db.prepare(
    'SELECT id FROM categorias WHERE nome = ?'
  ).get(i.categoria) as { id: number } | undefined;
  if (!cat) {
    console.log('categoria ausente: ' + i.nome);
    continue;
  }
  if (buscarItem.get(i.nome, cat.id)) {
    console.log('item mantido: ' + i.nome);
    continue;
  }
  inserirItem.run(
    cat.id,
    i.nome,
    i.descricao,
    i.preco,
    i.ordem
  );
  console.log('item criado: ' + i.nome);
}
if (!config.seedAdminEmail || !config.seedAdminPassword) {
  console.log('aviso: variaveis de admin vazias. Admin não criado.');
} else {
  const buscarUsuario = db.prepare(
    'SELECT id FROM usuarios WHERE email = ?'
  );
  const inserirUsuario = db.prepare(
    'INSERT INTO usuarios ' +
    '(nome, email, senha_hash, role) ' +
    'VALUES (?, ?, ?, ?)'
  );
  if (buscarUsuario.get(config.seedAdminEmail)) {
    console.log('admin já existe, senha mantida');
  } else {
    inserirUsuario.run(
      'Administrador',
      config.seedAdminEmail,
      hashSenha(config.seedAdminPassword),
      'admin'
    );
    console.log('admin criado: ' + config.seedAdminEmail);
  }
}
const linhasTabelas = db.prepare(
  "SELECT name FROM sqlite_master " +
  "WHERE type = 'table' AND name NOT LIKE 'sqlite_%'"
).all() as { name: string }[];
console.log('tabelas no banco: ' + linhasTabelas.length);
db.close();
console.log('seed concluído.');
