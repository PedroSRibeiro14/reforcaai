// =====================================================
// Conexão com o banco SQLite (módulo nativo do Node.js)
// O arquivo reforcaai.db é criado sozinho na primeira vez.
// =====================================================
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

const CAMINHO_BANCO = path.join(__dirname, 'reforcaai.db');

// Cadastros de exemplo (os mesmos do wireframe da Sprint 2)
const EXEMPLOS = [
  ['Ana Beatriz Lima', 'ana.lima@exemplo.com', '(11) 98123-4501', 'aluno', '8º ano', 'São Paulo', 'tarde', ['Matemática', 'Ciências']],
  ['Carlos Eduardo Pinto', 'carlos.pinto@exemplo.com', '(11) 90000-0000', 'voluntario', 'Universitário', 'Osasco', 'noite', ['Matemática', 'Física']],
  ['Larissa Moreira', 'larissa.moreira@exemplo.com', '(11) 97456-1203', 'aluno', '1º ano do médio', 'Guarulhos', 'manha', ['Português', 'Inglês']],
  ['Rafael Nogueira', 'rafael.nogueira@exemplo.com', '(11) 96321-7788', 'voluntario', 'Professor', 'São Paulo', 'tarde', ['História', 'Geografia']],
  ['Juliana Castro', 'juliana.castro@exemplo.com', '(11) 95210-3344', 'aluno', '9º ano', 'Osasco', 'noite', ['Matemática']]
];

function abrirBanco() {
  const db = new DatabaseSync(CAMINHO_BANCO);
  db.exec('PRAGMA foreign_keys = ON;');

  // Cria as tabelas do DER (se ainda não existirem)
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schema);

  // Banco vazio? Coloca os exemplos para a listagem não começar em branco
  const { total } = db.prepare('SELECT COUNT(*) AS total FROM cadastro').get();
  if (total === 0) popularExemplos(db);

  return db;
}

function popularExemplos(db) {
  const inserirCadastro = db.prepare(`
    INSERT INTO cadastro (nome, email, telefone, tipo, escolaridade, cidade, disponibilidade)
    VALUES (?, ?, ?, ?, ?, ?, ?)`);
  const buscarMateria = db.prepare('SELECT id_materia FROM materia WHERE nome = ?');
  const ligarMateria = db.prepare('INSERT INTO cadastro_materia (id_cadastro, id_materia) VALUES (?, ?)');

  db.exec('BEGIN');
  for (const [nome, email, tel, tipo, esc, cidade, disp, materias] of EXEMPLOS) {
    const { lastInsertRowid } = inserirCadastro.run(nome, email, tel, tipo, esc, cidade, disp);
    for (const m of materias) {
      ligarMateria.run(lastInsertRowid, buscarMateria.get(m).id_materia);
    }
  }
  db.exec('COMMIT');
}

module.exports = { abrirBanco, popularExemplos };
