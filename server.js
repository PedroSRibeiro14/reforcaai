// =====================================================
// ReforçaAí — Servidor (Node.js + Express + SQLite)
// Entrega as páginas da pasta /public e a API usada
// pelo JavaScript das páginas de Cadastro e Listagem.
// =====================================================
const express = require('express');
const path = require('path');
const { abrirBanco } = require('./database/db');

const app = express();
const db = abrirBanco();
const PORTA = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const TIPOS = ['aluno', 'voluntario'];
const PERIODOS = ['manha', 'tarde', 'noite'];
function esconderTelefone(telefone) {
  return telefone.replace(/\) (\d?)\d{4}-/, ') $1••••-');
}

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ---------- GET /api/materias: opções do formulário e do filtro ----------
app.get('/api/materias', (req, res) => {
  const materias = db.prepare('SELECT id_materia, nome FROM materia ORDER BY id_materia').all();
  res.json(materias);
});

// ---------- GET /api/estatisticas: números da página Início ----------
app.get('/api/estatisticas', (req, res) => {
  const linha = db.prepare(`
    SELECT
      SUM(tipo = 'aluno')      AS alunos,
      SUM(tipo = 'voluntario') AS voluntarios,
      COUNT(*)                 AS total
    FROM cadastro`).get();
  const { materias } = db.prepare('SELECT COUNT(*) AS materias FROM materia').get();
  res.json({ alunos: linha.alunos || 0, voluntarios: linha.voluntarios || 0, total: linha.total, materias });
});

// ---------- GET /api/cadastros: lista com filtros (nome, tipo, matéria) ----------
app.get('/api/cadastros', (req, res) => {
  const nome = String(req.query.nome || '').trim();
  const tipo = TIPOS.includes(req.query.tipo) ? req.query.tipo : '';
  const materia = Number(req.query.materia) || 0;

  const cadastros = db.prepare(`
    SELECT c.id_cadastro, c.nome, c.tipo, c.escolaridade, c.cidade, c.disponibilidade,
           GROUP_CONCAT(m.nome, ', ') AS materias
    FROM cadastro c
    LEFT JOIN cadastro_materia cm ON cm.id_cadastro = c.id_cadastro
    LEFT JOIN materia m          ON m.id_materia   = cm.id_materia
    WHERE (? = '' OR c.nome LIKE ?)
      AND (? = '' OR c.tipo = ?)
      AND (? = 0  OR c.id_cadastro IN (SELECT id_cadastro FROM cadastro_materia WHERE id_materia = ?))
    GROUP BY c.id_cadastro
    ORDER BY c.data_cadastro DESC, c.id_cadastro DESC`)
    .all(nome, `%${nome}%`, tipo, tipo, materia, materia);

  const { total } = db.prepare('SELECT COUNT(*) AS total FROM cadastro').get();
  res.json({ total, cadastros });
});

// ---------- GET /api/cadastros/:id/contato: e-mail e telefone (botão "Ver contato") ----------
// Só voluntários têm contato exibido. Alunos podem ser menores de idade (LGPD).
app.get('/api/cadastros/:id/contato', (req, res) => {
  const contato = db.prepare('SELECT nome, email, telefone, tipo FROM cadastro WHERE id_cadastro = ?')
    .get(Number(req.params.id));
  if (!contato) return res.status(404).json({ erro: 'Cadastro não encontrado.' });
  if (contato.tipo === 'aluno') return res.status(403).json({ erro: 'O contato de alunos é protegido.' });

  // LGPD: o número completo não sai do servidor. "(11) 95210-3344" vira "(11) 9••••-3344"
  contato.telefone = esconderTelefone(contato.telefone);
  res.json(contato);
});

// ---------- POST /api/cadastros: grava um novo cadastro ----------
app.post('/api/cadastros', (req, res) => {
  const d = req.body || {};
  const dados = {
    nome: String(d.nome || '').trim(),
    email: String(d.email || '').trim().toLowerCase(),
    telefone: String(d.telefone || '').trim(),
    tipo: d.tipo,
    escolaridade: String(d.escolaridade || '').trim(),
    cidade: String(d.cidade || '').trim(),
    disponibilidade: d.disponibilidade,
    materias: Array.isArray(d.materias) ? [...new Set(d.materias.map(Number))] : []
  };

  // O JavaScript da página já valida, mas o servidor confere de novo (segurança)
  const erros = {};
  if (dados.nome.length < 3) erros.nome = 'Informe o nome completo.';
  if (!EMAIL_VALIDO.test(dados.email)) erros.email = 'Informe um e-mail válido.';
  if (!/^\(\d{2}\) \d{4,5}-\d{4}$/.test(dados.telefone)) erros.telefone = 'Informe o telefone com DDD.';
  if (!TIPOS.includes(dados.tipo)) erros.tipo = 'Escolha aluno ou voluntário.';
  if (!dados.escolaridade) erros.escolaridade = 'Escolha uma opção.';
  if (dados.cidade.length < 2) erros.cidade = 'Informe sua cidade.';
  if (!PERIODOS.includes(dados.disponibilidade)) erros.disponibilidade = 'Selecione o período.';
  if (dados.materias.length === 0) erros.materias = 'Marque pelo menos uma matéria.';
  if (d.autorizacao !== true) erros.autorizacao = 'É preciso autorizar o uso dos dados.';
  if (Object.keys(erros).length) return res.status(400).json({ erro: 'Confira os campos destacados.', erros });

  // E-mail é único no banco
  const existe = db.prepare('SELECT 1 FROM cadastro WHERE email = ?').get(dados.email);
  if (existe) {
    return res.status(409).json({ erro: 'Este e-mail já está cadastrado.', erros: { email: 'Este e-mail já está cadastrado.' } });
  }

  try {
    db.exec('BEGIN');
    const { lastInsertRowid } = db.prepare(`
      INSERT INTO cadastro (nome, email, telefone, tipo, escolaridade, cidade, disponibilidade)
      VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(dados.nome, dados.email, dados.telefone, dados.tipo, dados.escolaridade, dados.cidade, dados.disponibilidade);

    // Uma linha em cadastro_materia para cada matéria marcada
    const ligar = db.prepare('INSERT INTO cadastro_materia (id_cadastro, id_materia) VALUES (?, ?)');
    for (const idMateria of dados.materias) ligar.run(lastInsertRowid, idMateria);

    db.exec('COMMIT');
    res.status(201).json({ mensagem: 'Cadastro realizado com sucesso!', id: Number(lastInsertRowid) });
  } catch (e) {
    db.exec('ROLLBACK');
    res.status(400).json({ erro: 'Não foi possível salvar. Confira as matérias marcadas.' });
  }
});

app.listen(PORTA, () => {
  console.log(`\n  ReforçaAí rodando em http://localhost:${PORTA}\n`);
});
