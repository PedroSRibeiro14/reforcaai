// =====================================================
// main.js — código usado pelas três páginas
// =====================================================

// Menu do celular (abre/fecha)
const botaoMenu = document.querySelector('.menu-btn');
const menu = document.querySelector('.menu');
if (botaoMenu) {
  botaoMenu.addEventListener('click', () => {
    const aberto = menu.classList.toggle('aberto');
    botaoMenu.setAttribute('aria-expanded', aberto);
  });
}

// Sombra no cabeçalho quando a página rola
const topo = document.querySelector('.topo');
const marcarRolagem = () => topo.classList.toggle('rolou', window.scrollY > 8);
window.addEventListener('scroll', marcarRolagem, { passive: true });
marcarRolagem();

// Elementos com a classe .revela aparecem ao entrar na tela
const observador = new IntersectionObserver((entradas) => {
  entradas.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add('visivel');
      observador.unobserve(e.target);
    }
  });
}, { threshold: 0.15 });
document.querySelectorAll('.revela').forEach((el) => observador.observe(el));

// Avisos flutuantes (toast)
function avisar(texto, tipo = 'ok') {
  let area = document.querySelector('.toast-area');
  if (!area) {
    area = document.createElement('div');
    area.className = 'toast-area';
    document.body.appendChild(area);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${tipo === 'erro' ? 'toast--erro' : ''}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<svg class="i"><use href="img/icones.svg#${tipo === 'erro' ? 'fechar' : 'check'}"/></svg><span></span>`;
  toast.querySelector('span').textContent = texto;
  area.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('saindo');
    toast.addEventListener('animationend', () => toast.remove());
  }, 3800);
}

// Número que sobe de 0 até o valor final
function animarNumero(el, valorFinal, duracao = 1400) {
  const inicio = performance.now();
  const passo = (agora) => {
    const p = Math.min((agora - inicio) / duracao, 1);
    const suave = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(valorFinal * suave);
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

// Iniciais do nome para o avatar ("Ana Beatriz Lima" -> "AL")
function iniciais(nome) {
  const partes = nome.trim().split(/\s+/);
  const primeira = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primeira + ultima).toUpperCase();
}

// Evita que texto digitado vire HTML (segurança)
function escapar(texto) {
  const div = document.createElement('div');
  div.textContent = texto ?? '';
  return div.innerHTML;
}

const PERIODOS = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };

// Aviso de cookies (aparece só na primeira visita)
(function () {
  let jaViu = false;
  try { jaViu = localStorage.getItem('reforcaai-cookies') === 'ok'; } catch (e) {}
  if (jaViu) return;
  const aviso = document.createElement('div');
  aviso.className = 'aviso-cookies';
  aviso.setAttribute('role', 'dialog');
  aviso.setAttribute('aria-label', 'Aviso de cookies');
  aviso.innerHTML = '<p>Não usamos cookies de rastreamento ou publicidade. <a href="privacidade.html#cookies">Saiba mais</a></p>' +
    '<button class="btn btn--primario btn--pequeno" type="button">Entendi</button>';
  aviso.querySelector('button').addEventListener('click', () => {
    try { localStorage.setItem('reforcaai-cookies', 'ok'); } catch (e) {}
    aviso.classList.add('saindo');
    aviso.addEventListener('animationend', () => aviso.remove());
  });
  document.body.appendChild(aviso);
})();
