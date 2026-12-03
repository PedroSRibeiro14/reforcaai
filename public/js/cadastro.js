// =====================================================
// cadastro.js — validação do formulário e envio ao banco
// =====================================================
const form = document.getElementById('form-cadastro');
const selectEscolaridade = document.getElementById('escolaridade');
const caixaMaterias = document.getElementById('lista-materias');
const campoTelefone = document.getElementById('telefone');
const botaoEnviar = document.getElementById('btn-enviar');

// As opções de "Série / Formação" mudam conforme o tipo escolhido
const OPCOES = {
  aluno: ['6º ano', '7º ano', '8º ano', '9º ano', '1º ano do médio', '2º ano do médio', '3º ano do médio', 'EJA'],
  voluntario: ['Ensino médio completo', 'Universitário', 'Graduado', 'Pós-graduado', 'Professor']
};

function trocarEscolaridade(tipo) {
  const texto = tipo === 'aluno' ? 'Selecione sua série' : 'Selecione sua formação';
  selectEscolaridade.innerHTML = `<option value="">${texto}</option>` +
    OPCOES[tipo].map((op) => `<option>${op}</option>`).join('');
  document.getElementById('rotulo-escolaridade').innerHTML =
    (tipo === 'aluno' ? 'Série' : 'Formação') + ' <em>*</em>';
  document.getElementById('rotulo-materias').firstChild.textContent =
    tipo === 'aluno' ? 'Matérias em que preciso de reforço ' : 'Matérias que posso ensinar ';
}

form.querySelectorAll('input[name="tipo"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    trocarEscolaridade(radio.value);
    limparErro('tipo');
    limparErro('escolaridade');
  });
});

// Se veio do botão da página Início (?tipo=aluno), já deixa marcado
const tipoNaUrl = new URLSearchParams(location.search).get('tipo') || location.hash.slice(1);
if (OPCOES[tipoNaUrl]) {
  document.getElementById(`tipo-${tipoNaUrl}`).checked = true;
  trocarEscolaridade(tipoNaUrl);
}

// Carrega as matérias da tabela "materia" do banco
fetch('/api/materias')
  .then((r) => r.json())
  .then((materias) => {
    caixaMaterias.classList.remove('chips--carregando');
    caixaMaterias.innerHTML = materias.map((m) => `
      <input type="checkbox" name="materias" id="mat-${m.id_materia}" value="${m.id_materia}">
      <label for="mat-${m.id_materia}"><svg class="i"><use href="img/icones.svg#check"/></svg>${escapar(m.nome)}</label>
    `).join('');
    caixaMaterias.addEventListener('change', () => limparErro('materias'));
  })
  .catch(() => avisar('Não foi possível carregar as matérias. O servidor está ligado?', 'erro'));

// Máscara do telefone: (11) 91234-5678
campoTelefone.addEventListener('input', () => {
  const n = campoTelefone.value.replace(/\D/g, '').slice(0, 11);
  let f = n;
  if (n.length > 2) f = `(${n.slice(0, 2)}) ${n.slice(2)}`;
  if (n.length > 6) f = `(${n.slice(0, 2)}) ${n.slice(2, n.length - 4)}-${n.slice(-4)}`;
  campoTelefone.value = f;
});

// ---------- Validação ----------
const REGRAS = {
  tipo: () => form.tipo.value ? '' : 'Escolha se você é aluno ou voluntário.',
  nome: () => {
    const v = form.nome.value.trim();
    if (!v) return 'Informe seu nome completo.';
    if (v.split(/\s+/).length < 2) return 'Digite nome e sobrenome.';
    return '';
  },
  email: () => {
    const v = form.email.value.trim();
    if (!v) return 'Informe seu e-mail.';
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Informe um e-mail válido.';
  },
  telefone: () => {
    const digitos = form.telefone.value.replace(/\D/g, '');
    if (!digitos) return 'Informe seu telefone.';
    return digitos.length >= 10 ? '' : 'Telefone incompleto: use DDD + número.';
  },
  cidade: () => form.cidade.value.trim().length >= 2 ? '' : 'Informe sua cidade.',
  escolaridade: () => {
    if (!form.tipo.value) return 'Escolha primeiro se é aluno ou voluntário.';
    return form.escolaridade.value ? '' : 'Escolha uma opção.';
  },
  materias: () => form.querySelectorAll('input[name="materias"]:checked').length ? '' : 'Marque pelo menos uma matéria.',
  disponibilidade: () => form.disponibilidade.value ? '' : 'Selecione o período.',
  autorizacao: () => form.autorizacao.checked ? '' : 'É preciso autorizar o uso dos dados para continuar.'
};

function campoDe(nome) { return form.querySelector(`[data-campo="${nome}"]`); }

function mostrarErro(nome, mensagem) {
  const campo = campoDe(nome);
  campo.classList.remove('valido', 'balanca');
  void campo.offsetWidth; // reinicia a animação de "balançar"
  campo.classList.add('invalido', 'balanca');
  campo.querySelector('.msg-erro').innerHTML =
    `<svg class="i" style="width:15px;height:15px"><use href="img/icones.svg#fechar"/></svg>${escapar(mensagem)}`;
}

function limparErro(nome) {
  campoDe(nome).classList.remove('invalido', 'balanca');
}

function validarCampo(nome) {
  const mensagem = REGRAS[nome]();
  if (mensagem) { mostrarErro(nome, mensagem); return false; }
  limparErro(nome);
  const campo = campoDe(nome);
  if (campo.querySelector('.entrada')) campo.classList.add('valido');
  return true;
}

// Valida cada campo ao sair dele e limpa o erro ao digitar
['nome', 'email', 'telefone', 'cidade', 'escolaridade', 'disponibilidade'].forEach((nome) => {
  const el = form[nome];
  el.addEventListener('blur', () => { if (el.value) validarCampo(nome); });
  el.addEventListener('input', () => { if (campoDe(nome).classList.contains('invalido')) validarCampo(nome); });
  el.addEventListener('change', () => { if (campoDe(nome).classList.contains('invalido')) validarCampo(nome); });
});
form.autorizacao.addEventListener('change', () => limparErro('autorizacao'));

// Botão "Limpar"
form.addEventListener('reset', () => {
  setTimeout(() => {
    form.querySelectorAll('.campo').forEach((c) => c.classList.remove('invalido', 'valido', 'balanca'));
    selectEscolaridade.innerHTML = '<option value="">Escolha primeiro: aluno ou voluntário</option>';
  });
});

// ---------- Envio ----------
form.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const resultados = Object.keys(REGRAS).map(validarCampo);
  if (resultados.includes(false)) {
    const primeiro = form.querySelector('.campo.invalido');
    primeiro.scrollIntoView({ behavior: 'smooth', block: 'center' });
    avisar('Confira os campos destacados.', 'erro');
    return;
  }

  const dados = {
    tipo: form.tipo.value,
    nome: form.nome.value.trim(),
    email: form.email.value.trim(),
    telefone: form.telefone.value,
    cidade: form.cidade.value.trim(),
    escolaridade: form.escolaridade.value,
    disponibilidade: form.disponibilidade.value,
    materias: [...form.querySelectorAll('input[name="materias"]:checked')].map((c) => Number(c.value)),
    autorizacao: form.autorizacao.checked
  };

  botaoEnviar.disabled = true;
  botaoEnviar.innerHTML = '<span class="spinner"></span> Enviando...';

  try {
    const resposta = await fetch('/api/cadastros', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados)
    });
    const corpo = await resposta.json();

    if (!resposta.ok) {
      // Erros vindos do servidor (ex.: e-mail repetido)
      Object.entries(corpo.erros || {}).forEach(([campo, msg]) => mostrarErro(campo, msg));
      form.querySelector('.campo.invalido')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      avisar(corpo.erro || 'Não foi possível salvar.', 'erro');
      return;
    }

    // Deu certo: troca o formulário pela tela de sucesso
    const primeiroNome = dados.nome.split(' ')[0];
    document.getElementById('sucesso-texto').textContent = dados.tipo === 'aluno'
      ? `Pronto, ${primeiroNome}! Agora é só consultar a lista e encontrar um voluntário.`
      : `Obrigado, ${primeiroNome}! Seu cadastro já aparece para os alunos na listagem.`;
    form.style.display = 'none';
    document.getElementById('sucesso').classList.add('mostrar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    avisar('Cadastro realizado com sucesso!');
    soltarConfete();
  } catch {
    avisar('Sem conexão com o servidor. Ele está ligado?', 'erro');
  } finally {
    botaoEnviar.disabled = false;
    botaoEnviar.innerHTML = 'Enviar cadastro <svg class="i i--seta"><use href="img/icones.svg#seta"/></svg>';
  }
});

// Pequena comemoração na tela
function soltarConfete() {
  const cores = ['#4f46e5', '#7c3aed', '#f59e0b', '#10b981', '#ec4899', '#0ea5e9'];
  for (let i = 0; i < 80; i++) {
    const c = document.createElement('span');
    c.className = 'confete';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = cores[i % cores.length];
    c.style.animationDuration = 2 + Math.random() * 2 + 's';
    c.style.animationDelay = Math.random() * 0.6 + 's';
    c.style.transform = `rotate(${Math.random() * 360}deg)`;
    document.body.appendChild(c);
    c.addEventListener('animationend', () => c.remove());
  }
}
