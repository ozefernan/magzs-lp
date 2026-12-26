// O que a galera compartilha na parte Devocional: trechos do diário e devocionais escritos para o MAG.
// Tudo passa pela liderança (revisar.js) antes de aparecer. O banco nunca diz de quem é um texto sem nome.
import { fecharJanela, ligarJanela } from '../janela.js';
import { avisar, avisarErro, blocoFalha, ligarFalha } from './avisos.js';
import { confirmarNoBotao } from './confirmar.js';
import { MAX_TRECHO, perguntaDe, respondidas } from './diario-dados.js';
import { mensagemErro } from './erros.js';
import { buscarComMemoria, esquecer } from './memoria.js';
import { diaCurto } from './mural.js';
import { PARTILHA_LIGADA } from './partilha-ligada.js';

export const buscarPublicacoes = async (api) =>
    PARTILHA_LIGADA ? buscarComMemoria('publicacoes', api.carregarPublicacoes) : { devocionais: [], trechos: [], minhas: [] };

const ENVIADO = 'Enviado! A liderança lê antes de publicar.';
const TRECHOS_NA_TELA = 6;

const assinatura = (p, esc) => (p.autor ? esc(p.autor) : 'Alguém do MAG');

// ---------- Amém ----------

const botaoAmem = (p) => `
    <button class="pb-amem" type="button" data-amem="${p.id}" aria-pressed="${p.meu_amem}">Amém <b>${p.amens || ''}</b></button>`;

/** Liga os botões de amém que estão em `raiz` */
export function ligarAmem({ api, estado }, raiz, publicacoes) {
    raiz.addEventListener('click', async (e) => {
        const botao = e.target.closest('[data-amem]');
        if (!botao || botao.dataset.enviando) return;
        const p = publicacoes.find(({ id }) => id === botao.dataset.amem);
        const { usuario } = estado;
        const trocar = () => {
            p.meu_amem = !p.meu_amem;
            p.amens += p.meu_amem ? 1 : -1;
            botao.setAttribute('aria-pressed', p.meu_amem);
            botao.querySelector('b').textContent = p.amens || '';
        };
        trocar();
        botao.dataset.enviando = '1';
        try {
            await api.dizerAmem(p.id, p.meu_amem);
        } catch (erro) {
            trocar();
            if (estado.usuario === usuario) avisarErro(erro, { oque: 'Não foi possível guardar seu amém.' });
        } finally {
            delete botao.dataset.enviando;
        }
    });
}

// ---------- Tela Devocional ----------

/** O devocional mais novo; sem nenhum no ar, o convite para escrever */
export function cartaoDoMag([novo] = [], esc) {
    if (!novo) {
        return `
        <a class="card tracejado e-estudo pb-convite" href="#/escrever-devocional">
            <h2 class="rot">Devocional do MAG</h2>
            <p class="dr-pergunta">Escreva para a galera</p>
            <p>Deus falou com você em um texto? Escreva um devocional para todo o MAG. A liderança lê antes de publicar.</p>
            <span class="mais">Começar →</span>
        </a>`;
    }
    return `
        <a class="card destaque e-estudo pb-convite" href="#/devocionais/${novo.id}">
            <h2 class="rot">Devocional do MAG · ${diaCurto(novo.no_ar)}</h2>
            <p class="dr-pergunta">${esc(novo.titulo)}</p>
            <p>${esc(novo.passagem)}, por ${assinatura(novo, esc)}</p>
            <span class="mais">Ler →</span>
        </a>`;
}

export function blocoTrechos(trechos, esc) {
    if (!trechos.length) return '';
    return `
        <section class="pb-trechos" aria-labelledby="tituloTrechos">
            <h2 class="e-secao-titulo" id="tituloTrechos">A galera compartilhou</h2>
            <div class="pb-mural">
                ${trechos.map((t, i) => `
                <figure class="pb-trecho" ${i >= TRECHOS_NA_TELA ? 'hidden' : ''}>
                    <blockquote>${esc(t.texto)}</blockquote>
                    <figcaption>
                        <span><b>${assinatura(t, esc)}</b>${t.passagem ? ` · ${esc(t.passagem)}` : ''}${t.so_gcem ? ' · só no seu GCEM' : ''}</span>
                        ${botaoAmem(t)}
                    </figcaption>
                </figure>`).join('')}
            </div>
            ${trechos.length > TRECHOS_NA_TELA ? '<button class="btn borda" type="button" data-mais-trechos>Ver mais</button>' : ''}
        </section>`;
}

export function ligarTrechos(ctx, raiz, trechos) {
    const bloco = raiz.querySelector('.pb-trechos');
    if (!bloco) return;
    ligarAmem(ctx, bloco, trechos);
    bloco.querySelector('[data-mais-trechos]')?.addEventListener('click', (e) => {
        bloco.querySelectorAll('.pb-trecho[hidden]').forEach((t) => { t.hidden = false; });
        e.target.remove();
    });
}

/** Um devocional do MAG (#/devocionais/<id>) */
export async function telaLer(ctx, id) {
    const { app, esc, api, estado, voltar, setCarregando } = ctx;
    const { usuario } = estado;
    const tela = location.hash;
    const topo = voltar('devocionais');
    setCarregando(topo);
    let devocionais = [];
    let falha = '';
    try {
        ({ devocionais } = await buscarPublicacoes(api));
    } catch (erro) {
        falha = blocoFalha('Não foi possível abrir o devocional.', erro);
    }
    if (estado.usuario !== usuario || location.hash !== tela) return;
    const d = devocionais.find((x) => x.id === id);
    if (!d) {
        app.innerHTML = `${topo}${falha || '<div class="card tracejado e-vazio"><h1 class="grande">Este devocional saiu do ar</h1></div>'}`;
        ligarFalha(app, () => telaLer(ctx, id));
        return;
    }
    const outros = devocionais.filter((x) => x !== d);
    app.innerHTML = `
        ${topo}
        <article class="pb-devocional">
            <header class="e-topo-pagina col">
                <span class="tag">Devocional do MAG · ${diaCurto(d.no_ar)}</span>
                <h1 class="titulo dr-titulo">${esc(d.titulo)}</h1>
                <p class="lead">${esc(d.passagem)} · por ${assinatura(d, esc)}</p>
            </header>
            <div class="pb-texto">${esc(d.texto)}</div>
            <div class="card pb-responder">
                <span class="rot">Para você responder</span>
                <p class="dr-pergunta">${esc(d.pergunta || 'O que Deus falou com você neste texto?')}</p>
                <div class="acoes">
                    <a class="btn" href="#/diario/mag/${d.id}">Escrever no meu diário</a>
                    ${botaoAmem(d)}
                </div>
            </div>
        </article>
        ${outros.length ? `
        <section class="pb-outros" aria-labelledby="tituloOutros">
            <h2 class="e-secao-titulo" id="tituloOutros">Outros devocionais</h2>
            ${outros.map((o) => `<a href="#/devocionais/${o.id}"><b>${esc(o.titulo)}</b><small>${esc(o.passagem)} · ${diaCurto(o.no_ar)}</small></a>`).join('')}
        </section>` : ''}
        <p><a class="mais" href="#/escrever-devocional">Escrever um devocional para o MAG →</a></p>`;
    ligarAmem(ctx, app.querySelector('.pb-devocional'), devocionais);
}

// ---------- O que a pessoa enviou ----------

const SITUACAO = { pendente: 'Esperando a liderança', aprovado: 'No ar', recusado: 'A liderança pediu um ajuste' };

function situacaoDe(p, hoje) {
    if (p.status === 'aprovado' && p.no_ar > hoje) return `Entra no ar em ${diaCurto(p.no_ar)}`;
    return SITUACAO[p.status] + (p.status === 'aprovado' && p.amens ? ` · ${p.amens} amém` : '');
}

export function minhasPublicacoes(minhas, esc, hoje = new Date().toLocaleDateString('sv')) {
    if (!minhas.length) return '';
    return `
        <h2 class="e-secao-titulo">O que compartilhei</h2>
        ${minhas.map((p) => `
        <div class="pb-minha ${p.status}" data-minha="${p.id}">
            <span class="rot">${situacaoDe(p, hoje)}</span>
            <p class="dr-resumo">${esc(p.titulo || p.texto)}</p>
            ${p.recado ? `<p class="pb-recado"><b>Recado:</b> ${esc(p.recado)}</p>` : ''}
            <div>
                ${p.status === 'aprovado' ? '' : '<button class="e-link-hoje" type="button" data-corrigir>Editar</button>'}
                <button class="e-link-hoje" type="button" data-tirar>${p.status === 'aprovado' ? 'Tirar do ar' : 'Apagar'}</button>
            </div>
        </div>`).join('')}`;
}

export function ligarMinhas(ctx, raiz, minhas, aoMudar) {
    raiz.addEventListener('click', async (e) => {
        const botao = e.target.closest('[data-corrigir], [data-tirar]');
        if (!botao) return;
        const p = minhas.find(({ id }) => id === botao.closest('[data-minha]').dataset.minha);
        if ('corrigir' in botao.dataset) {
            if (p.tipo === 'devocional') location.hash = `#/escrever-devocional/${p.id}`;
            else abrirPartilha(ctx, { publicacao: p, aoEnviar: aoMudar });
            return;
        }
        if (!confirmarNoBotao(botao, 'Toque de novo para confirmar')) return;
        ctx.carregandoBotao(botao, 'Só um instante…');
        try {
            await ctx.api.apagarPublicacao(p.id);
            esquecer('publicacoes');
            aoMudar();
        } catch (erro) {
            ctx.pararBotao(botao);
            avisarErro(erro, { oque: 'Não foi possível apagar.' });
        }
    });
}

// ---------- Compartilhar um trecho ----------

/** entrada: página do diário de onde sai o trecho; publicacao: um envio que ainda pode mudar */
export function abrirPartilha(ctx, { entrada = null, publicacao = null, aoEnviar = () => {} }) {
    const { esc, api, estado, carregandoBotao, pararBotao } = ctx;
    const gcem = estado.perfil?.celula;
    const chaves = entrada ? respondidas(entrada) : [];
    const id = publicacao?.id ?? crypto.randomUUID(); // tentar de novo depois de uma falha não envia duas vezes
    const janela = document.createElement('dialog');
    janela.className = 'f-janela pb-janela';
    janela.setAttribute('aria-labelledby', 'tituloPartilha');
    janela.innerHTML = `
        <div class="f-corpo">
            <div class="f-topo">
                <h2 class="grande" id="tituloPartilha">Compartilhar um trecho</h2>
                <button class="f-fechar" type="button" data-fechar aria-label="Fechar">✕</button>
            </div>
            <form novalidate>
                <p>Só o texto abaixo é compartilhado. O resto do diário continua só seu.</p>
                ${chaves.length > 1 ? `
                <div class="p-chips" role="group" aria-label="Começar com a resposta de">
                    ${chaves.map((c, i) => `<label class="p-chip"><input type="radio" name="resposta" value="${c}" ${i ? '' : 'checked'}><span>${esc(perguntaDe(entrada, c))}</span></label>`).join('')}
                </div>` : ''}
                <label class="e-campo"><span>O que vai aparecer</span>
                    <textarea name="texto" rows="7" maxlength="${MAX_TRECHO}" placeholder="O que pode edificar outra pessoa?"></textarea>
                </label>
                <label class="e-campo"><span>Passagem ou tema</span><input name="passagem" type="text" maxlength="120" autocomplete="off"></label>
                <label class="pb-marcar"><input type="checkbox" name="semNome"> Publicar sem o meu nome</label>
                ${gcem ? `<label class="pb-marcar"><input type="checkbox" name="soGcem"> Mostrar só para o meu GCEM (${esc(gcem)})</label>` : ''}
                <p class="e-aviso erro" role="alert" hidden></p>
                <button class="btn cheio" type="submit">Enviar para a liderança</button>
                <p class="f-nota">A liderança lê antes de publicar e vê quem enviou, mesmo sem o nome. Para a galera, seu nome aparece curto, como “Ana S.”.</p>
            </form>
        </div>`;
    const form = janela.querySelector('form');
    const { texto, passagem, semNome, soGcem } = form.elements;
    const erro = form.querySelector('.e-aviso');
    const mostrarErro = (frase) => { erro.textContent = frase; erro.hidden = !frase; };
    const usar = (chave) => { texto.value = (entrada.respostas[chave] ?? '').trim().slice(0, MAX_TRECHO); };
    if (publicacao) {
        texto.value = publicacao.texto;
        passagem.value = publicacao.passagem;
        semNome.checked = publicacao.sem_nome;
        if (soGcem) soGcem.checked = !!publicacao.gcem;
    } else {
        if (chaves[0]) usar(chaves[0]);
        passagem.value = entrada.passagem;
    }
    form.addEventListener('input', () => mostrarErro(''));
    form.addEventListener('change', (e) => e.target.name === 'resposta' && usar(e.target.value));
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!texto.value.trim()) {
            mostrarErro('Escreva o que você quer compartilhar.');
            texto.focus();
            return;
        }
        mostrarErro('');
        const { usuario } = estado;
        const botao = form.querySelector('[type=submit]');
        carregandoBotao(botao, 'Enviando…');
        try {
            await api.enviarPublicacao({
                id, tipo: 'trecho', texto: texto.value.trim(), passagem: passagem.value.trim(), semNome: semNome.checked, soGcem: !!soGcem?.checked,
            });
            esquecer('publicacoes');
            if (estado.usuario !== usuario) return;
            await fecharJanela(janela);
            avisar(ENVIADO, { tipo: 'ok' });
            aoEnviar();
        } catch (err) {
            // dentro da janela: um aviso flutuante ficaria atrás dela
            console.error(err);
            mostrarErro(`Não foi possível enviar. ${mensagemErro(err)}`);
        } finally {
            pararBotao(botao);
        }
    });
    // trocar de tela ou sair da conta também fecha: o trecho é da conta que estava aberta
    const fechar = () => janela.close();
    window.addEventListener('hashchange', fechar);
    janela.addEventListener('close', () => {
        window.removeEventListener('hashchange', fechar);
        janela.remove();
    });
    document.body.append(janela);
    ligarJanela(janela);
    janela.showModal();
}

// ---------- Escrever um devocional para o MAG (#/escrever-devocional) ----------

// rascunho em estudos.anotacoes, que só o dono lê: não renomear
const RASCUNHO = ['devocional-mag', 'rascunho'];
const ESPERA_RASCUNHO = 900;
const DICAS = [
    ['Comece pelo texto', 'O que está acontecendo na passagem? Uma ou duas frases bastam.'],
    ['Conte o que Deus te mostrou', 'O que chamou sua atenção? Conte uma situação sua, sem expor outras pessoas.'],
    ['Leve para a prática', 'O que dá para viver hoje? Seja simples e direto.'],
    ['Termine com uma pergunta', 'Ela aparece no diário de quem ler.'],
];

let relogio = null;
let gravando = Promise.resolve();

export async function telaEscrever(ctx, id = null) {
    const { app, esc, api, estado, voltar, setCarregando, carregandoBotao, pararBotao } = ctx;
    const { usuario } = estado;
    const tela = location.hash;
    const topo = voltar('devocionais');
    setCarregando(topo);
    let dados = {};
    let falha = '';
    try {
        await gravando;
        if (id) {
            dados = (await buscarPublicacoes(api)).minhas.find((p) => p.id === id && p.status !== 'aprovado');
            if (!dados) falha = '<div class="card tracejado e-vazio"><h1 class="grande">Este texto não pode mais ser editado</h1><p>Ele já foi publicado ou apagado.</p></div>';
        } else {
            const texto = (await api.carregarAnotacoes(usuario.id, RASCUNHO[0]))[RASCUNHO[1]];
            dados = texto ? JSON.parse(texto) : {};
        }
    } catch (erro) {
        falha = blocoFalha('Não foi possível abrir seu rascunho.', erro);
    }
    if (estado.usuario !== usuario || location.hash !== tela) return;
    if (falha) {
        app.innerHTML = `${topo}${falha}`;
        ligarFalha(app, () => telaEscrever(ctx, id));
        return;
    }
    // o id vai no rascunho: enviar, perder a conexão e enviar de novo não cria dois
    const publicacao = id ?? dados.id ?? crypto.randomUUID();
    app.innerHTML = `
        ${topo}
        <section class="e-topo-pagina col">
            <span class="tag">Devocional do MAG</span>
            <h1 class="titulo">Escreva para a <span class="o">galera</span></h1>
            <p class="lead">A liderança lê, conversa com você se precisar e escolhe o dia de publicar.</p>
        </section>
        ${dados.recado ? `<p class="pb-recado"><b>Recado da liderança:</b> ${esc(dados.recado)}</p>` : ''}
        <div class="pb-escrever">
            <form class="p-form" novalidate>
                <label class="e-campo"><span>Título</span><input name="titulo" type="text" maxlength="80" autocomplete="off" value="${esc(dados.titulo)}"></label>
                <label class="e-campo"><span>Passagem</span><input name="passagem" type="text" maxlength="120" autocomplete="off" placeholder="Ex.: João 15:1-8" value="${esc(dados.passagem)}"></label>
                <label class="c-campo dr-campo"><span>Seu devocional</span><textarea name="texto" rows="14" maxlength="6000" placeholder="Escreva aqui…">${esc(dados.texto)}</textarea></label>
                <label class="e-campo"><span>Pergunta para quem ler (se quiser)</span><input name="pergunta" type="text" maxlength="200" autocomplete="off" value="${esc(dados.pergunta)}"></label>
                <p class="e-aviso erro" role="alert" hidden></p>
                <div class="acoes"><button class="btn" type="submit">Enviar para a liderança</button></div>
                <p class="e-situacao" role="status">${id ? 'Quando terminar, envie de novo.' : 'O rascunho salva sozinho na sua conta.'}</p>
            </form>
            <aside class="card pb-dicas">
                <span class="rot">Para ajudar</span>
                <ol>${DICAS.map(([nome, texto]) => `<li><b>${nome}</b>${texto}</li>`).join('')}</ol>
            </aside>
        </div>`;
    const form = app.querySelector('form');
    const erro = form.querySelector('.e-aviso');
    const situacao = form.querySelector('.e-situacao');
    const mostrarErro = (frase) => { erro.textContent = frase; erro.hidden = !frase; };
    const ler = () => Object.fromEntries([...new FormData(form)].map(([campo, valor]) => [campo, valor.trim()]));
    let enviado = false;
    const guardar = () => {
        clearTimeout(relogio);
        if (id || enviado) return;
        const rascunho = JSON.stringify({ id: publicacao, ...ler() });
        situacao.textContent = 'Salvando…';
        gravando = gravando.then(async () => {
            if (estado.usuario !== usuario || enviado) return;
            try {
                await api.salvarAnotacao(...RASCUNHO, rascunho);
                situacao.textContent = 'Rascunho salvo na sua conta.';
            } catch (err) {
                situacao.textContent = 'Rascunho não salvo.';
                avisarErro(err, { oque: 'Não foi possível salvar o rascunho.', repetir: () => form.isConnected && guardar(), antesDeEntrar: 'Antes, copie o que você escreveu.' });
            }
        });
    };
    form.addEventListener('input', () => {
        mostrarErro('');
        clearTimeout(relogio);
        relogio = setTimeout(guardar, ESPERA_RASCUNHO);
    });
    form.addEventListener('change', guardar);
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const escrito = ler();
        const falta = [['titulo', 'Dê um título.'], ['passagem', 'Diga qual é a passagem.'], ['texto', 'Escreva o devocional.']].find(([campo]) => !escrito[campo]);
        if (falta) {
            mostrarErro(falta[1]);
            form.elements[falta[0]].focus();
            return;
        }
        const botao = form.querySelector('[type=submit]');
        carregandoBotao(botao, 'Enviando…');
        form.inert = true;
        clearTimeout(relogio);
        try {
            await api.enviarPublicacao({ id: publicacao, tipo: 'devocional', ...escrito });
            enviado = true;
            esquecer('publicacoes');
            if (!id) {
                gravando = gravando.then(() => api.salvarAnotacao(...RASCUNHO, '')).catch(console.error);
            }
            if (estado.usuario !== usuario) return;
            avisar(ENVIADO, { tipo: 'ok' });
            if (form.isConnected) location.hash = '#/diario';
        } catch (err) {
            avisarErro(err, { oque: 'Não foi possível enviar.', campo: mostrarErro, repetir: () => form.isConnected && form.requestSubmit(), antesDeEntrar: 'Antes, copie o que você escreveu.' });
        } finally {
            form.inert = false;
            pararBotao(botao);
        }
    });
}
