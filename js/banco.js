// Onde os jogos ficam guardados.
//
// Modo "nuvem" (js/config.js preenchido): os jogos vêm do Supabase, só para quem entrou com a sua conta
// (tela de abertura, js/acesso.js). Uma cópia fica no navegador para o site abrir rápido.
//
// TIMES: cada time tem os próprios jogos. Todos ficam na mesma tabela (jogos_spfc), separados pelo identificador:
//   São Paulo       2026-01-25-1           (sem nada na frente: são os jogos que já existiam)
//   outros times    santos~2026-01-25-1
//   a lista         @time~santos           (nome e cores do time)
// Fora daqui o site usa sempre o identificador curto: quem põe e tira o "santos~" é este arquivo.
// Modo "local" (config vazio): os jogos vêm de dados/jogos.js e as alterações ficam
// só neste navegador.
{
const SP = 'sao-paulo', LISTA = '@time~';
const doTime = (base, t = Banco.time) => t === SP ? base : base + '-' + t;   // chave do navegador para cada time
const LOCAL = () => doTime('spfc-jogos-local');
const CACHE = () => doTime('spfc-nuvem-cache');
const TIMES = 'spfc-times', ATUAL = 'spfc-time-atual';
const pre = (t = Banco.time) => t === SP ? '' : t + '~';
const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';
const TABELA = 'jogos_spfc';
const TAB_ESC = 'escudos_spfc';          // escudos enviados pelo site (supabase/escudos.sql)
const ESC_LOCAL = 'spfc-escudos';
const POR_VEZ = 500;

const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
// Por data e, no mesmo dia, pelo número do jogo (o "-10" vem depois do "-2")
const nDia = id => +String(id).split('-')[3] || 0;
const ordenar = l => l.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : nDia(a.id) - nDia(b.id));
const semId = ({id, ...resto}) => resto;
const linha = j => ({id: pre() + j.id, data: j.d, j: semId(j), atualizado_em: new Date().toISOString()});

const doArquivo = () => Banco.time === SP ? (window.JOGOS || []).slice() : [];
let db = null, aoMudar = () => {};
// As gravações na nuvem vão uma de cada vez, na ordem em que foram feitas
let fila = Promise.resolve();
const naFila = tarefa => (fila = fila.then(tarefa, tarefa));

function carregarLib() {
  return window.supabase ? Promise.resolve() : new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = LIB; s.onload = ok; s.onerror = () => erro(new Error('não consegui carregar o Supabase'));
    document.head.appendChild(s);
  });
}

// Mensagens do Supabase em português
function traduzir(e){
  const m = String(e?.message || e);
  if (/row-level security|permission denied|42501/i.test(m)) return new Error('esta conta não tem permissão para alterar os jogos');
  return e instanceof Error ? e : new Error(m);
}

const Banco = window.Banco = {
  modo: 'local',
  times: [{id: SP, nome: 'São Paulo'}],
  time: SP,             // id do time aberto
  lista: [],
  usuario: null,        // e-mail de quem está logado
  nuvemVazia: false,
  alteradoLocal: false, // modo local: há alterações guardadas neste navegador
  erro: '',
  escudos: {},          // escudos enviados pelo site: nome do time -> imagem (data:image/png...)

  // Quem está logado vê os botões de editar. Quem pode gravar de verdade é decidido pelo Supabase
  // (regra do supabase/jogos.sql), e o cadastro de contas novas fica desligado lá.
  get dono() { return !!this.usuario; },
  podeEditar() { return this.modo === 'local' || this.dono; },

  async iniciar(callback) {
    aoMudar = callback;
    this.lerTimes(ler(TIMES) || []);
    const aberto = ler(ATUAL);
    if (this.times.some(t => t.id === aberto)) this.time = aberto;
    const cfg = window.NUVEM || {};
    if (!cfg.url || !cfg.chave) {
      this.escudos = ler(ESC_LOCAL) || {};
      const salvos = ler(LOCAL());
      this.alteradoLocal = !!salvos?.length;
      this.lista = salvos?.length ? salvos : doArquivo();
      return aoMudar();
    }
    this.modo = 'nuvem';
    // Abre logo com a última cópia (ou com dados/jogos.js) e depois atualiza pela nuvem
    this.lista = ler(CACHE()) || doArquivo();
    this.escudos = ler(ESC_LOCAL) || {};
    aoMudar();
    try {
      await carregarLib();
      db = supabase.createClient(cfg.url, cfg.chave);
      Acesso.ligar(db);      // a tela de abertura cuida de senha e PIN
      const {data, error} = await db.auth.getSession();
      if (!data.session && error) throw error;      // sem internet para renovar: fica com a cópia deste aparelho
      this.usuario = data.session?.user?.email || null;
      db.auth.onAuthStateChange((ev, sessao) => {
        if (!sessao && ev !== 'SIGNED_OUT') return;
        const antes = this.usuario;
        this.usuario = sessao?.user?.email || null;
        if (antes === this.usuario) return;
        if (this.usuario) setTimeout(() => this.atualizar().catch(e => { this.erro = traduzir(e).message; aoMudar(); }), 0);
        else { this.lista = []; aoMudar(); }
      });
      if (this.usuario) await this.atualizar();
    } catch (e) { this.erro = 'Sem conexão com a nuvem: ' + traduzir(e).message; Acesso.falhou(this.erro); aoMudar(); }
  },

  // Baixa todos os jogos da nuvem (de 1000 em 1000, que é o máximo por pedido)
  async atualizar() {
    if (this.modo !== 'nuvem' || !this.usuario) return;
    await fila.catch(() => {});
    const r = await db.from(TABELA).select('id,j').like('id', LISTA + '%');
    if (r.error) throw r.error;
    this.lerTimes(r.data.map(x => ({...x.j, id: x.id.slice(LISTA.length)})));
    gravar(TIMES, this.times);
    if (!this.times.some(t => t.id === this.time)) { this.time = SP; gravar(ATUAL, SP); this.lista = ler(CACHE()) || []; }
    const time = this.time, p = pre();
    const todos = [];
    for (let de = 0; ; de += 1000) {
      const {data, error} = await (p ? db.from(TABELA).select('id,j').like('id', p + '%') : db.from(TABELA).select('id,j').not('id', 'like', '%~%')).order('data').order('id').range(de, de + 999);
      if (error) throw error;
      todos.push(...data);
      if (data.length < 1000) break;
    }
    if (time !== this.time) return;      // trocou de time enquanto baixava
    this.nuvemVazia = !todos.length;
    if (todos.length) {
      this.lista = ordenar(todos.map(r => ({...r.j, id: r.id.slice(p.length)})));
    } else this.lista = doArquivo();
    gravar(CACHE(), this.lista);
    this.erro = '';
    await this.lerEscudos();
    aoMudar();
  },

  // ---------- Times ----------
  // Põe o São Paulo primeiro (com as cores trocadas, se for o caso) e os outros em ordem alfabética
  lerTimes(lista) {
    const sp = lista.find(t => t.id === SP);
    this.times = [{nome: 'São Paulo', ...sp, id: SP}, ...lista.filter(t => t.id !== SP).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))];
  },
  async salvarTime({id, nome, cores}) {
    if (!this.podeEditar()) throw new Error('entre na sua conta primeiro');
    if (this.modo === 'nuvem') await naFila(async () => {
      const {error} = await db.from(TABELA).upsert({id: LISTA + id, data: '1900-01-01', j: {nome, cores}, atualizado_em: new Date().toISOString()});
      if (error) throw traduzir(error);
    });
    this.lerTimes([...this.times.filter(t => t.id !== id), {id, nome, cores}]);
    gravar(TIMES, this.times);
  },
  async trocarTime(id) {
    if (id === this.time) return;
    await fila.catch(() => {});      // termina de gravar os jogos do time anterior
    this.time = id; gravar(ATUAL, id);
    this.nuvemVazia = false; this.erro = '';
    this.lista = ler(this.modo === 'nuvem' ? CACHE() : LOCAL()) || doArquivo();
    aoMudar();
    try { await this.atualizar(); } catch (e) { this.erro = 'Sem conexão com a nuvem: ' + traduzir(e).message; aoMudar(); }
  },
  // Apaga o time e todos os jogos dele (não pode ser o aberto nem o São Paulo)
  async apagarTime(id) {
    if (id === SP || id === this.time) throw new Error('abra outro time antes de apagar este');
    if (this.modo === 'nuvem') await naFila(async () => {
      for (const q of [db.from(TABELA).delete().like('id', pre(id) + '%'), db.from(TABELA).delete().eq('id', LISTA + id)]) {
        const {error} = await q; if (error) throw traduzir(error);
      }
    });
    for (const k of ['spfc-jogos-local', 'spfc-nuvem-cache']) try { localStorage.removeItem(doTime(k, id)); } catch {}
    this.lerTimes(this.times.filter(t => t.id !== id));
    gravar(TIMES, this.times);
  },

  // Escudos da nuvem. Se a tabela ainda não foi criada (supabase/escudos.sql), segue com a cópia guardada.
  async lerEscudos() {
    const {data, error} = await db.from(TAB_ESC).select('nome,img');
    if (error) { this.semTabelaEscudos = true; return; }
    this.semTabelaEscudos = false;
    this.escudos = Object.fromEntries(data.map(r => [r.nome, r.img]));
    gravar(ESC_LOCAL, this.escudos);
  },

  // Guarda (ou apaga, com img vazio) o escudo de um time para todos os jogos contra ele
  async salvarEscudo(nome, img) {
    if (!this.podeEditar()) throw new Error('entre na sua conta para editar');
    if (this.modo === 'nuvem') {
      if (this.semTabelaEscudos) throw new Error('crie a tabela de escudos no Supabase (arquivo supabase/escudos.sql)');
      await naFila(async () => {
        const r = img ? await db.from(TAB_ESC).upsert({nome, img, atualizado_em: new Date().toISOString()})
                      : await db.from(TAB_ESC).delete().eq('nome', nome);
        if (r.error) throw traduzir(r.error);
      });
    }
    if (img) this.escudos[nome] = img; else delete this.escudos[nome];
    if (!gravar(ESC_LOCAL, this.escudos) && this.modo === 'local') throw new Error('o navegador não tem mais espaço para guardar escudos');
  },

  // Insere ou atualiza um jogo
  async salvar(j) {
    return this._salvar(j).catch(e => { throw traduzir(e); });
  },
  async _salvar(j) {
    if (!this.podeEditar()) throw new Error('entre na sua conta para editar');
    if (this.modo === 'nuvem') {
      const l = linha(j);
      await naFila(async () => { const {error} = await db.from(TABELA).upsert(l); if (error) throw error; });
    }
    const i = this.lista.findIndex(x => x.id === j.id);
    if (i >= 0) this.lista[i] = j; else this.lista.push(j);
    ordenar(this.lista);
    this.guardar();
  },

  async apagar(id) {
    return this._apagar(id).catch(e => { throw traduzir(e); });
  },
  async _apagar(id) {
    if (!this.podeEditar()) throw new Error('entre na sua conta para editar');
    if (this.modo === 'nuvem') {
      const naNuvem = pre() + id;
      await naFila(async () => { const {error} = await db.from(TABELA).delete().eq('id', naNuvem); if (error) throw error; });
    }
    this.lista = this.lista.filter(x => x.id !== id);
    this.guardar();
  },

  // Jogos que já estão guardados nas temporadas do arquivo e que não vieram nele
  sobrando(lista) {
    const anos = new Set(lista.map(j => j.d.slice(0, 4))), ids = new Set(lista.map(j => j.id));
    return this.lista.filter(j => anos.has(j.d.slice(0, 4)) && !ids.has(j.id));
  },

  // Envia muitos jogos de uma vez (primeira carga ou planilha importada).
  // substituir = true: depois de enviar, apaga os jogos das mesmas temporadas que não estão no arquivo
  // (assim um jogo que mudou de data não fica repetido). Sem isso, nada é apagado.
  async enviarTudo(lista, progresso = () => {}, substituir = false) {
    const velhos = substituir ? this.sobrando(lista).map(j => j.id) : [], p = pre(), linhas = this.modo === 'nuvem' ? lista.map(linha) : [];
    if (this.modo === 'nuvem') {
      if (!this.dono) throw new Error('entre na sua conta para enviar');
      const total = lista.length + velhos.length;
      for (let i = 0; i < lista.length; i += POR_VEZ) {
        progresso(i, total);
        await naFila(async () => { const {error} = await db.from(TABELA).upsert(linhas.slice(i, i + POR_VEZ)); if (error) throw traduzir(error); });
      }
      for (let i = 0; i < velhos.length; i += 200) {
        progresso(lista.length + i, total);
        await naFila(async () => { const {error} = await db.from(TABELA).delete().in('id', velhos.slice(i, i + 200).map(id => p + id)); if (error) throw traduzir(error); });
      }
      progresso(total, total);
      return this.atualizar();
    }
    const fora = new Set(velhos);
    const porId = new Map(this.lista.filter(j => !fora.has(j.id)).map(j => [j.id, j]));
    for (const j of lista) porId.set(j.id, j);
    this.lista = ordenar([...porId.values()]);
    this.guardar(); aoMudar();
  },

  guardar() {
    if (this.modo === 'nuvem') gravar(CACHE(), this.lista);
    else { this.alteradoLocal = gravar(LOCAL(), this.lista); }
  },

  // Modo local: esquece as alterações deste navegador e volta para dados/jogos.js
  voltarOriginal() {
    try { localStorage.removeItem(LOCAL()); } catch {}
    this.alteradoLocal = false;
    this.lista = doArquivo();
    aoMudar();
  }
};
}
