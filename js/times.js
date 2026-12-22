// Times: cada um é um "caderno" separado de jogos, com as próprias cores (São Paulo, Santos, Cruzeiro…).
// A lista fica na nuvem junto com os jogos (js/banco.js). Aqui: as cores prontas, o tema do site e a janela de times.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// O São Paulo é o primeiro time: os jogos dele são os que já existiam antes da versão 1.5
const PRIMEIRO = {id: 'sao-paulo', nome: 'São Paulo'};

// nome → [cor principal, fundo do cabeçalho, cor da listra]. Os nomes são os mesmos usados nos adversários (e nos escudos).
const PRONTOS = {
  'São Paulo': ['#d7141a', '#111111', '#ffffff'], 'Santos': ['#111111', '#111111', '#ffffff'], 'Corinthians': ['#111111', '#111111', '#ffffff'],
  'Palmeiras': ['#006437', '#00492a', '#ffffff'], 'Cruzeiro': ['#1a3c9e', '#12296e', '#ffffff'], 'Atlético-MG': ['#111111', '#111111', '#ffffff'],
  'Flamengo': ['#c8102e', '#111111', '#ffffff'], 'Fluminense': ['#7a1f3d', '#0b5c34', '#ffffff'], 'Vasco da Gama': ['#111111', '#111111', '#ffffff'],
  'Botafogo-RJ': ['#111111', '#111111', '#ffffff'], 'Grêmio': ['#0d80bf', '#111111', '#ffffff'], 'Internacional-RS': ['#c8102e', '#8f0b20', '#ffffff'],
  'Bahia': ['#1a5fb4', '#123f7a', '#d7141a'], 'Vitória': ['#d7141a', '#111111', '#ffffff'], 'Fortaleza': ['#1a4fa3', '#0f2f66', '#d7141a'],
  'Ceará': ['#111111', '#111111', '#ffffff'], 'Sport Recife': ['#d7141a', '#111111', '#f2c200'], 'Athletico-PR': ['#c8102e', '#111111', '#ffffff'],
  'Coritiba': ['#00713a', '#00492a', '#ffffff'], 'Goiás': ['#0a7a3b', '#075228', '#ffffff'], 'Portuguesa': ['#d7141a', '#0a5c2e', '#ffffff'],
  'Guarani': ['#0b7a3b', '#075228', '#ffffff'], 'Ponte Preta': ['#111111', '#111111', '#ffffff'], 'Red Bull Bragantino': ['#d7141a', '#13294b', '#ffffff'],
  'Mirassol': ['#0a7a3b', '#075228', '#f2c200'], 'Chapecoense': ['#0a7a3b', '#075228', '#ffffff'], 'Juventude': ['#0a7a3b', '#075228', '#ffffff']
};
const FEMININOS = ['Portuguesa', 'Ponte Preta', 'Chapecoense', 'Ferroviária', 'Inter de Limeira'];

// ---------- Cores legíveis ----------
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const luz = h => rgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
// Mistura a cor com branco ou preto até dar para ler em cima do fundo
function ajustar(cor, fundo, para, minimo) {
  const alvo = rgb(para);
  for (let i = 0; i <= 20; i++) { const c = hex(rgb(cor).map((v, k) => v + (alvo[k] - v) * i / 20)); if (contraste(c, fundo) >= minimo) return c; }
  return para;
}
const textoSobre = cor => contraste(cor, '#ffffff') >= 3.6 ? '#ffffff' : '#111111';

const slug = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const curto = n => n.replace(/-[A-Z]{2,3}$/, '');

const Times = window.Times = {
  PRIMEIRO, slug,
  get atual() { return Banco.times.find(t => t.id === Banco.time) || PRIMEIRO; },
  get nome() { return this.atual.nome; },
  get curto() { return curto(this.nome); },
  get ehPrimeiro() { return Banco.time === PRIMEIRO.id; },
  // "do São Paulo", "da Portuguesa"
  get doTime() { return (FEMININOS.includes(this.curto) ? 'da ' : 'do ') + this.curto; },
  cores: t => t.cores || PRONTOS[t.nome] || ['#0670b8', '#0a3f66', '#06d4c5'],

  // Pinta o site com as cores do time aberto e troca o nome onde ele aparece
  aplicar() {
    const [c1, c2, c3] = this.cores(this.atual), s = document.documentElement.style;
    const claro = ajustar(c1, '#f4f2f0', '#000000', 3.6), escuro = ajustar(c1, '#1c1c1c', '#ffffff', 3.6);
    const topo = ajustar(c2, '#ffffff', '#000000', 6);
    s.setProperty('--time', `light-dark(${claro},${escuro})`);
    s.setProperty('--time-txt', `light-dark(${textoSobre(claro)},${textoSobre(escuro)})`);
    s.setProperty('--topo', topo);
    s.setProperty('--listra1', contraste(c1, topo) >= 1.4 ? c1 : c3);
    s.setProperty('--listra2', c3);
    document.querySelector('meta[name=theme-color]').content = topo;
    document.title = $('titulo').textContent = 'Jogos ' + this.doTime;
    document.querySelectorAll('[data-time-nome]').forEach(e => e.textContent = this.curto);
    document.querySelectorAll('[data-time-do]').forEach(e => e.textContent = this.doTime);
    $('escudo-topo').innerHTML = App.util.escudo(App.util.time(this.nome));
    $('time-nome').textContent = this.curto;
    document.querySelector('.abas a[href="#conferencia"]').hidden = !this.ehPrimeiro;   // a conferência compara só os jogos do São Paulo
    Planilha.definirTime(this.nome);
  }
};

// ---------- Janela de times ----------
let tela = 'lista', alvo = null;
const amostra = c => `<span class="tm-cor" style="background:linear-gradient(90deg,${c[1]} 40%,${c[0]} 40% 75%,${c[2]} 75%)"></span>`;

function desenhar(erro = '') {
  const d = $('tm-corpo'), pode = Banco.podeEditar();
  if (tela === 'form') {
    const c = alvo ? Times.cores(alvo) : PRONTOS.Santos;
    d.innerHTML = `<h2>${alvo ? 'Editar ' + esc(alvo.nome) : 'Novo time'}</h2>
      <form id="tm-form"><label ${alvo ? 'hidden' : ''}>Time<input id="tm-nome" list="tm-prontos" autocomplete="off" maxlength="40" placeholder="Ex.: Santos, Cruzeiro" value="${esc(alvo?.nome || '')}"></label>
        <datalist id="tm-prontos">${Object.keys(PRONTOS).filter(n => !Banco.times.some(t => t.nome === n)).map(n => `<option value="${esc(n)}">`).join('')}</datalist>
        <div class="tm-cores">${['Principal', 'Cabeçalho', 'Listra'].map((n, i) => `<label>${n}<input type="color" id="tm-c${i}" value="${c[i]}"></label>`).join('')}</div>
        <p class="dica">Escolhendo um time da lista, as cores já vêm prontas. Se quiser, mude.</p>
        <p class="erro" role="alert">${esc(erro)}</p>
        <div class="botoes"><button type="button" class="bt" data-tm="voltar">Cancelar</button><button class="bt forte">${alvo ? 'Salvar' : 'Criar time'}</button></div></form>`;
    $('tm-nome').oninput = e => { const p = PRONTOS[e.target.value.trim()]; if (p) p.forEach((v, i) => $('tm-c' + i).value = v); };
    $('tm-form').onsubmit = salvar;
    if (!alvo) $('tm-nome').focus();
    return;
  }
  if (tela === 'apagar') {
    d.innerHTML = `<h2>Apagar ${esc(alvo.nome)}?</h2><p>Todos os jogos deste time serão apagados da nuvem. Não dá para desfazer. Se quiser guardar, abra o time antes e use “Exportar JSON”.</p>
      <p class="erro" role="alert">${esc(erro)}</p>
      <div class="botoes"><button type="button" class="bt" data-tm="voltar">Cancelar</button><button type="button" class="bt apagar" data-tm="confirmar" style="margin:0">Apagar time e jogos</button></div>`;
    return;
  }
  d.innerHTML = `<h2>Times</h2><ul class="tm-lista">${Banco.times.map(t => `<li>
      <button type="button" class="tm-abrir" data-tm="abrir" data-id="${esc(t.id)}" aria-current="${t.id === Banco.time}">${App.util.escudo(App.util.time(t.nome))}<b>${esc(curto(t.nome))}</b>${amostra(Times.cores(t))}</button>
      ${pode ? `<button type="button" class="bt pequeno" data-tm="editar" data-id="${esc(t.id)}">Cores</button>` : ''}
      ${pode && t.id !== PRIMEIRO.id && t.id !== Banco.time ? `<button type="button" class="bt pequeno" data-tm="apagar" data-id="${esc(t.id)}">Apagar</button>` : ''}</li>`).join('')}</ul>
    <p class="dica">Cada time tem os próprios jogos, estatísticas, artilheiros e técnicos.</p><p class="erro" role="alert">${esc(erro)}</p>
    <div class="botoes"><button type="button" class="bt" data-tm="fechar">Fechar</button>${pode ? '<button type="button" class="bt forte" data-tm="novo">＋ Novo time</button>' : ''}</div>`;
}

async function salvar(e) {
  e.preventDefault();
  const nome = alvo?.nome || $('tm-nome').value.trim(), id = alvo?.id || slug(nome);
  const cores = [0, 1, 2].map(i => $('tm-c' + i).value);
  const falha = t => { document.querySelector('#tm-form .erro').textContent = t; };
  if (!id) return falha('Escreva o nome do time.');
  if (!alvo && Banco.times.some(t => t.id === id)) return falha('Esse time já existe.');
  const b = e.target.querySelector('.forte'); b.disabled = true;
  try {
    await Banco.salvarTime({id, nome, cores});
    if (alvo) { tela = 'lista'; Times.aplicar(); desenhar(); }
    else { $('dlg-times').close(); await Banco.trocarTime(id); }
  } catch (er) { b.disabled = false; falha('Não salvou: ' + er.message); }
}

$('time-bt').onclick = () => { tela = 'lista'; alvo = null; desenhar(); $('dlg-times').showModal(); };
$('dlg-times').addEventListener('click', async e => {
  const b = e.target.closest('[data-tm]'); if (!b) return;
  const acao = b.dataset.tm, t = Banco.times.find(x => x.id === b.dataset.id);
  if (acao === 'fechar') return $('dlg-times').close();
  if (acao === 'abrir') { $('dlg-times').close(); return Banco.trocarTime(t.id).catch(er => Editar.toast('Não abriu: ' + er.message)); }
  if (acao === 'confirmar') {
    b.disabled = true;
    try { await Banco.apagarTime(alvo.id); Editar.toast(alvo.nome + ' apagado.'); }
    catch (er) { return desenhar('Não apagou: ' + er.message); }
  }
  tela = {novo: 'form', editar: 'form', apagar: 'apagar'}[acao] || 'lista';
  alvo = acao === 'editar' || acao === 'apagar' ? t : null;
  desenhar();
});
}
