import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import 'dotenv/config';

function localizarSchema(): string {
  const explicito = process.env.SCHEMA_PATH;
  if (explicito) {
    const p = resolve(explicito);
    if (!existsSync(p)) throw new Error('SCHEMA_PATH invalido: ' + p);
    return p;
  }
  const candidatos = [resolve('..', 'docs', 'schema.sql'), resolve('docs', 'schema.sql'), resolve('..', '..', 'docs',
  'schema.sql')];
  for (const c of candidatos) {
    if (existsSync(c)) return c;
  }
  throw new Error('docs/schema.sql nao encontrado');
}

export function abrirBanco(): DatabaseSync {
  const caminho = resolve(process.env.DATABASE_URL ?? './data/sakura.db');
  mkdirSync(dirname(caminho), { recursive: true });
  const db = new DatabaseSync(caminho);
  db.exec('PRAGMA foreign_keys = ON;');
  return db;
}

export function abrirComSchema(): DatabaseSync {
  const db = abrirBanco();
  db.exec(readFileSync(localizarSchema(), 'utf8'));
  return db;
}
