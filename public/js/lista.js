// =====================================================
// lista.js — busca os cadastros no banco e monta a tabela
// =====================================================
const corpo = document.getElementById('corpo-tabela');
const formFiltros = document.getElementById('filtros');
const fNome = document.getElementById('f-nome');
const fTipo = document.getElementById('f-tipo');
const fMateria = document.getElementById('f-materia');
const contador = document.getElementById('contador');
const vazio = document.getElementById('vazio');

// Guarda o tipo de cada linha para usar na janela de contato
const tipoPorId = {};

// Preenche o filtro de matérias com a tabela "materia"
fetch('/api/materias')
  .then((r) => r.json())
  .then((materias) => {
    fMateria.innerHTML += materias.map((m) => `<option value="${m.id_materia}">${escapar(m.nome)}</option>`).join('');
  });

// Números do topo (total, alunos, voluntários)
function carregarResumo() {
  fetch('/api/estatisticas')
    .then((r) => r.json())
    .then((d) => {
      animarNumero(document.getElementById('n-total'), d.total);
      animarNumero(document.getElementById('n-alunos'), d.alunos);
      animarNumero(document.getElementById('n-voluntarios'), d.voluntarios);
    });
}

// Busca a lista no servidor, já com os filtros
async function carregarLista() {
  const params = new URLSearchParams({
    nome: fNome.value.trim(),
    tipo: fTipo.value,
    materia: fMateria.value
  });

  try {
    const resposta = await fetch('/api/cadastros?' + params);
    const { total, cadastros } = await resposta.json();
    montarTabela(cadastros);

    const n = cadastros.length;
    contador.textContent = `Mostrando ${n} de ${total} cadastro${total === 1 ? '' : 's'}`;
    vazio.classList.toggle('mostrar', n === 0);
  } catch {
    corpo.innerHTML = '';
    contador.textContent = 'Não foi possível carregar os dados.';
    avisar('Sem conexão com o servidor. Ele está ligado?', 'erro');
  }
}

function montarTabela(cadastros) {
  corpo.innerHTML = cadastros.map((c, i) => {
    tipoPorId[c.id_cadastro] = c.tipo;
    const ehAluno = c.tipo === 'aluno';
    const materias = (c.materias || '').split(', ').filter(Boolean)
      .map((m) => `<span>${escapar(m)}</span>`).join('');

    return `
      <tr style="animation-delay:${i * 0.05}s">
        <td data-rotulo="Nome">
          <div class="pessoa">
            <span class="avatar ${ehAluno ? 'avatar--a' : 'avatar--b'}">${escapar(iniciais(c.nome))}</span>
            ${escapar(c.nome)}
          </div>
        </td>
        <td data-rotulo="Tipo"><span class="tag ${ehAluno ? 'tag--aluno' : 'tag--voluntario'}">${ehAluno ? 'Aluno' : 'Voluntário'}</span></td>
        <td data-rotulo="Série / Formação">${escapar(c.escolaridade)}</td>
        <td data-rotulo="Matérias" class="col-materias"><div class="materias-celula">${materias}</div></td>
        <td data-rotulo="Cidade"><span class="com-icone"><svg class="i"><use href="img/icones.svg#pin"/></svg>${escapar(c.cidade)}</span></td>
        <td data-rotulo="Disponibilidade"><span class="com-icone"><svg class="i"><use href="img/icones.svg#relogio"/></svg>${PERIODOS[c.disponibilidade] || ''}</span></td>
        <td>${ehAluno
          ? '<span class="protegido" title="Alunos podem ser menores de idade: o contato não é exibido."><svg class="i"><use href="img/icones.svg#escudo"/></svg>Contato protegido</span>'
          : `<button class="btn btn--contorno btn--pequeno" data-contato="${c.id_cadastro}">Ver contato</button>`}</td>
      </tr>`;
  }).join('');
}

// Filtrar (botão ou Enter)
formFiltros.addEventListener('submit', (e) => {
  e.preventDefault();
  carregarLista();
});
// A busca por nome filtra enquanto a pessoa digita
let espera;
fNome.addEventListener('input', () => {
  clearTimeout(espera);
  espera = setTimeout(carregarLista, 300);
});
// Os selects já filtram ao trocar
fTipo.addEventListener('change', carregarLista);
fMateria.addEventListener('change', carregarLista);

document.getElementById('limpar-filtros').addEventListener('click', () => {
  formFiltros.reset();
  carregarLista();
});

// ---------- Janela "Ver contato" ----------
const modal = document.getElementById('modal');

corpo.addEventListener('click', async (e) => {
  const botao = e.target.closest('[data-contato]');
  if (!botao) return;

  const id = botao.dataset.contato;
  const resposta = await fetch(`/api/cadastros/${id}/contato`);
  if (!resposta.ok) return avisar('Cadastro não encontrado.', 'erro');
  const c = await resposta.json();

  const ehAluno = tipoPorId[id] === 'aluno';
  const avatar = document.getElementById('modal-avatar');
  avatar.textContent = iniciais(c.nome);
  avatar.className = `avatar ${ehAluno ? 'avatar--a' : 'avatar--b'}`;
  document.getElementById('modal-nome').textContent = c.nome;
  const tag = document.getElementById('modal-tag');
  tag.textContent = ehAluno ? 'Aluno' : 'Voluntário';
  tag.className = `tag ${ehAluno ? 'tag--aluno' : 'tag--voluntario'}`;

  const linkEmail = document.getElementById('modal-email');
  linkEmail.href = `mailto:${c.email}`;
  linkEmail.querySelector('.contato__valor').textContent = c.email;

  // O telefone já chega do servidor com parte escondida (LGPD)
  document.querySelector('#modal-whats .contato__valor').textContent = c.telefone;

  modal.classList.add('aberto');
});

function fecharModal() { modal.classList.remove('aberto'); }
document.getElementById('modal-fechar').addEventListener('click', fecharModal);
modal.addEventListener('click', (e) => { if (e.target === modal) fecharModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharModal(); });

carregarResumo();
carregarLista();
