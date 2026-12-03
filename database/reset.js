// Limpa todos os cadastros e coloca de volta só os exemplos.
// Funciona mesmo com o servidor ligado. Uso: npm run reset
const { abrirBanco, popularExemplos } = require('./db');

const db = abrirBanco();
db.exec(`
  DELETE FROM cadastro_materia;
  DELETE FROM cadastro;
  DELETE FROM sqlite_sequence WHERE name = 'cadastro';
`);
popularExemplos(db);
db.close();
console.log('Banco limpo: ficaram só os 5 cadastros de exemplo.');
