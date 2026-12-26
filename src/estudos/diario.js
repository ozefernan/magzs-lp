// Diário devocional (#/diario e #/diario/…): cada pessoa escreve livremente, sobre um dia do plano ou sobre
// um devocional do MAG. Fica em estudos.diario, que só o dono lê. O que ela compartilha é uma cópia (partilha.js).
import { avisar, avisarErro, blocoFalha, ligarFalha } from './avisos.js';
import { confirmarNoBotao } from './confirmar.js';
import { buscarEstudo } from './conteudo/index.js';
import {
    camposDe, estaVazia, leituraDeHoje, livroDe, livrosDe, NOMES_DOS_LIVROS, outrosAnos, perguntaDe, resumoDe,
} from './diario-dados.js';
import { ErroClaro } from './erros.js';
import { porExtenso } from './livros.js';
import { buscarComMemoria, esquecer } from './memoria.js';
import { diaLocal } from './mural.js';
import { PARTILHA_LIGADA } from './partilha-ligada.js';
import { abrirPartilha, buscarPublicacoes, minhasPublicacoes, ligarMinhas } from './partilha.js';

const ESPERA_SALVAR = 900;
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

const paraData = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); };
const porExtensoDia = (iso) => { const d = paraData(iso); return `${SEMANA[d.getDay()]}, ${d.getDate()} de ${MES[d.getMonth()]}`; };

export const LAPIS = '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>';

/** "365 Dias com Jesus · dia 12", "Devocional do MAG" ou nada */
function rotuloDaOrigem(origem) {
    if (!origem) return '';
    if (origem.startsWith('mag:')) return 'Devocional do MAG';
    const [slug, dia] = origem.split(':');
    const estudo = buscarEstudo(slug);
    return estudo ? `${estudo.titulo} · dia ${dia}` : '';
}

// ---------- Salvamento ----------

let relogio = null;
let agendado = null; // o salvamento que espera a pessoa parar de digitar
let fila = Promise.resolve(); // um por vez, para o mais novo ser sempre o último
let fecharFalha = null;

function dispararSalvamento() {
    clearTimeout(relogio);
    if (!agendado) return;
    const salvarAgora = agendado;
    agendado = null;
    fila = fila.then(salvarAgora);
}

/** Antes de ler o diário do banco: espera o que ainda está indo para lá, sem prender a tela se a conexão estiver ruim */
export function terminarDeSalvar() {
    dispararSalvamento();
    return Promise.race([fila, new Promise((r) => setTimeout(r, 4000))]);
}

document.addEventListener('visibilitychange', () => document.hidden && dispararSalvamento());

export const buscarDiario = ({ api, estado }) => buscarComMemoria('diario', () => terminarDeSalvar().then(() => api.carregarDiario(estado.usuario.id)));

const NOVA_PAGINA = '#/diario/novo';

// ---------- Cartão da tela Devocional ----------

/** entradas null: não deu para carregar */
export function cartaoDiario(entradas, ctx) {
    const { esc, leituras } = ctx;
    const [ultima] = entradas ?? [];
    const hoje = leituraDeHoje(ctx);
    return `
        <section class="card dr-cartao" aria-labelledby="tituloDiario">
            <h2 class="rot" id="tituloDiario">Meu diário · só você lê</h2>
            <p class="dr-pergunta">O que Deus falou com você hoje?</p>
            <p>${hoje ? `Leitura de hoje: ${leituras(hoje)}.` : ultima
                ? `Última vez: ${porExtensoDia(ultima.dia)}${ultima.passagem ? `, ${esc(ultima.passagem)}` : ''}.`
                : 'Escreva do seu jeito, em poucas linhas.'}</p>
            <div class="acoes">
                <a class="btn" href="${hoje?.href ?? NOVA_PAGINA}">Escrever</a>
                <a class="btn borda" href="#/diario">Abrir meu diário</a>
            </div>
        </section>`;
}

// ---------- Lista (#/diario) ----------

function linha(e, esc) {
    const d = paraData(e.dia);
    const origem = rotuloDaOrigem(e.origem);
    return `
        <a class="dr-linha" href="#/diario/${esc(e.id)}">
            <span class="dr-dia" aria-hidden="true"><b>${d.getDate()}</b>${SEMANA[d.getDay()].slice(0, 3)}</span>
            <span class="dr-linha-txt">
                <span class="e-so-leitor">${porExtensoDia(e.dia)}</span>
                ${e.passagem ? `<b>${esc(e.passagem)}</b>` : ''}
                <span class="dr-resumo">${esc(resumoDe(e).slice(0, 240)) || 'Sem texto ainda'}</span>
                ${origem ? `<small>${esc(origem)}</small>` : ''}
            </span>
        </a>`;
}

function porMes(entradas, esc) {
    let mes = '';
    return entradas.map((e) => {
        const novo = e.dia.slice(0, 7);
        const titulo = novo === mes ? '' : `<h2 class="dr-mes">${MES[Number(novo.slice(5)) - 1]} <small>${novo.slice(0, 4)}</small></h2>`;
        mes = novo;
        return titulo + linha(e, esc);
    }).join('');
}

export async function telaDiario(ctx) {
    const { app, esc, estado, api, voltar, setCarregando } = ctx;
    const { usuario } = estado;
    const topo = voltar('devocionais');
    setCarregando(topo);
    const [diario, publicacoes] = await Promise.allSettled([buscarDiario(ctx), buscarPublicacoes(api)]);
    // saiu da conta ou da tela durante a espera
    if (estado.usuario !== usuario || location.hash !== '#/diario') return;
    if (diario.status === 'rejected') {
        app.innerHTML = `${topo}${blocoFalha('Não foi possível carregar seu diário.', diario.reason)}`;
        ligarFalha(app, () => telaDiario(ctx));
        return;
    }
    // sem a parte compartilhada o diário continua funcionando
    if (publicacoes.status === 'rejected') console.error(publicacoes.reason);
    const minhas = publicacoes.value?.minhas ?? [];
    const entradas = diario.value;
    const livros = livrosDe(entradas);
    const lembrancas = outrosAnos(entradas);
    const hoje = leituraDeHoje(ctx);

    app.innerHTML = `
        ${topo}
        <section class="e-topo-pagina col">
            <span class="tag">Só você lê</span>
            <h1 class="titulo">Meu <span class="o">diário</span></h1>
            <div class="acoes">
                <a class="btn" href="${hoje?.href ?? NOVA_PAGINA}">${hoje ? 'Escrever sobre hoje' : 'Escrever'}</a>
                ${hoje ? `<a class="btn borda" href="${NOVA_PAGINA}">Outro assunto</a>` : ''}
            </div>
        </section>
        ${entradas.length || minhas.length ? `
        <div class="dr-corpo">
            <section class="dr-lista" aria-label="O que você escreveu"></section>
            <aside class="dr-lado">
                ${lembrancas.map(({ anos, entrada }) => `
                <a class="card destaque dr-lembranca" href="#/diario/${esc(entrada.id)}">
                    <span class="rot">Há ${anos} ${anos === 1 ? 'ano' : 'anos'} você escreveu</span>
                    ${entrada.passagem ? `<b>${esc(entrada.passagem)}</b>` : ''}
                    <p class="dr-resumo">${esc(resumoDe(entrada).slice(0, 240))}</p>
                </a>`).join('')}
                ${livros.length > 1 ? `
                <label class="e-campo"><span>Livro da Bíblia</span>
                    <select id="livro">
                        <option value="">Todos</option>
                        ${livros.map(([nome, n]) => `<option value="${nome}">${nome} (${n})</option>`).join('')}
                    </select>
                </label>` : ''}
                <div id="minhas"></div>
            </aside>
        </div>` : `
        <div class="card tracejado e-vazio">
            <h2 class="grande">Sua primeira página</h2>
            <p>Escreva sobre a leitura do dia ou qualquer coisa que Deus falou com você. Nem a liderança lê.</p>
        </div>`}`;
    const lista = app.querySelector('.dr-lista');
    if (!lista) return;
    const livro = app.querySelector('#livro');
    const desenhar = () => {
        const visiveis = livro?.value ? entradas.filter((e) => livroDe(e.passagem) === livro.value) : entradas;
        lista.innerHTML = porMes(visiveis, esc) || '<p class="e-situacao">Nada escrito por enquanto.</p>';
    };
    livro?.addEventListener('change', desenhar);
    desenhar();
    app.querySelector('#minhas').innerHTML = minhasPublicacoes(minhas, esc);
    ligarMinhas(ctx, app.querySelector('#minhas'), minhas, () => location.hash === '#/diario' && telaDiario(ctx));
}

// ---------- Página (#/diario/novo, /plano/<slug>/<dia>, /mag/<id> ou /<id>) ----------

const novaEntrada = (dados = {}) => ({ id: crypto.randomUUID(), dia: diaLocal(), modo: 'rapido', passagem: '', respostas: {}, origem: null, ...dados });

/** Devolve { entrada, nova }; null quando o endereço não existe mais */
async function abrirEntrada({ api, estado }, [parte, slug, dia]) {
    const eu = estado.usuario.id;
    if (parte === 'novo') return { entrada: novaEntrada(), nova: true };
    if (parte === 'plano') {
        const leitura = buscarEstudo(slug)?.dias?.[dia - 1];
        if (!leitura) return null;
        const origem = `${slug}:${leitura.dia}`;
        const entrada = await api.carregarEntrada(eu, 'origem', origem);
        return entrada ? { entrada } : { nova: true, entrada: novaEntrada({ origem, passagem: leitura.leituras.map(porExtenso).join(' · ').slice(0, 120) }) };
    }
    if (parte === 'mag') {
        const origem = `mag:${slug}`;
        const [entrada, { devocionais }] = await Promise.all([api.carregarEntrada(eu, 'origem', origem), buscarPublicacoes(api)]);
        if (entrada) return { entrada };
        const devocional = devocionais.find((d) => d.id === slug);
        // a pergunta vai junto: se o devocional sair do ar, a resposta ainda faz sentido
        return devocional ? { nova: true, entrada: novaEntrada({ origem, passagem: devocional.passagem, respostas: devocional.pergunta ? { pergunta: devocional.pergunta } : {} }) } : null;
    }
    // endereço digitado errado não chega ao banco, que só aceita ids
    const entrada = /^[0-9a-f-]{36}$/i.test(parte) ? await api.carregarEntrada(eu, 'id', parte) : null;
    return entrada && { entrada };
}

export async function telaEntrada(ctx, partes) {
    const { app, estado, voltar, setCarregando } = ctx;
    const { usuario } = estado;
    const tela = location.hash;
    setCarregando(voltar('devocionais'));
    let aberta;
    let falha = '';
    try {
        await terminarDeSalvar();
        // sempre do banco: um texto antigo aberto aqui seria salvo por cima do que veio de outro aparelho
        aberta = await abrirEntrada(ctx, partes);
    } catch (erro) {
        falha = blocoFalha('Não foi possível abrir esta página do diário.', erro);
    }
    if (estado.usuario !== usuario || location.hash !== tela) return;
    if (falha || !aberta) {
        app.innerHTML = `${linkDoDiario}${falha || `
            <div class="card tracejado e-vazio">
                <h1 class="grande">Esta página não existe mais</h1>
                <p>Ela pode ter sido apagada, ou o devocional saiu do ar.</p>
            </div>`}`;
        ligarFalha(app, () => telaEntrada(ctx, partes));
        return;
    }
    desenharEntrada(ctx, aberta.entrada, !!aberta.nova);
}

const linkDoDiario = '<a class="e-voltar" href="#/diario"><i aria-hidden="true">←</i>Voltar para o diário</a>';

function campo(entrada, chave, esc) {
    const rapido = chave === 'hoje' || chave === 'livre';
    return `
        <label class="c-campo dr-campo">
            <span>${esc(perguntaDe(entrada, chave))}</span>
            <textarea rows="${rapido ? 8 : 3}" maxlength="10000" data-chave="${chave}" placeholder="Escreva aqui…">${esc(entrada.respostas[chave] ?? '')}</textarea>
        </label>`;
}

function desenharEntrada(ctx, entrada, nova) {
    const { app, esc, estado, api, alertaErro, carregandoBotao, pararBotao } = ctx;
    const { usuario } = estado;
    const origem = rotuloDaOrigem(entrada.origem);
    let noBanco = !nova;
    let apagada = false;

    app.innerHTML = `
        ${linkDoDiario}
        <section class="e-topo-pagina col">
            <span class="tag">${esc(origem || 'Meu diário')}</span>
            <h1 class="titulo dr-titulo">${porExtensoDia(entrada.dia)}</h1>
        </section>
        <div class="dr-pagina">
            <label class="e-campo"><span>Passagem ou tema</span>
                <input id="passagem" type="text" maxlength="120" list="livrosDaBiblia" autocomplete="off" placeholder="Ex.: Salmos 23" value="${esc(entrada.passagem)}">
            </label>
            <datalist id="livrosDaBiblia">${NOMES_DOS_LIVROS.map((nome) => `<option value="${nome} "></option>`).join('')}</datalist>
            <div class="dr-campos"></div>
            <button class="e-link-hoje dr-mais" type="button" id="maisPerguntas"></button>
            <details class="dr-oracao" ${entrada.respostas.oracao ? 'open' : ''}>
                <summary>Escrever uma oração</summary>
                <textarea rows="3" maxlength="10000" data-chave="oracao" aria-label="Oração" placeholder="Senhor…">${esc(entrada.respostas.oracao ?? '')}</textarea>
            </details>
            <div class="dr-pe">
                <p class="e-situacao" id="situacao" role="status">Só você lê. Salva sozinho na sua conta.</p>
                <div class="acoes">
                    ${PARTILHA_LIGADA ? '<button class="btn borda" type="button" id="compartilhar">Compartilhar um trecho</button>' : ''}
                    <button class="dr-apagar" type="button" id="apagar">Apagar página</button>
                </div>
            </div>
        </div>`;

    const situacao = app.querySelector('#situacao');
    const campos = app.querySelector('.dr-campos');
    const acoes = app.querySelector('.dr-pe .acoes');
    const botaoApagar = app.querySelector('#apagar');
    const botaoMais = app.querySelector('#maisPerguntas');

    const desenharCampos = () => {
        botaoMais.textContent = entrada.modo === 'guiado' ? 'Quero só uma pergunta' : 'Quero mais perguntas';
        campos.innerHTML = camposDe(entrada).map((chave) => campo(entrada, chave, esc)).join('');
    };
    const mostrarAcoes = () => { acoes.hidden = !noBanco && estaVazia(entrada); };

    async function gravarNoBanco() {
        if (apagada || estado.usuario !== usuario) return;
        const copia = structuredClone(entrada);
        const mudou = () => JSON.stringify(copia) !== JSON.stringify(entrada);
        try {
            await api.salvarEntrada(copia);
            esquecer('diario');
            fecharFalha?.();
            if (!noBanco) {
                noBanco = true;
                // recarregar a página abre este texto, e não outro em branco
                if (situacao.isConnected && location.hash === '#/diario/novo') history.replaceState(history.state, '', `#/diario/${entrada.id}`);
            }
            if (!mudou()) situacao.textContent = 'Salvo na sua conta. Só você lê.';
        } catch (erro) {
            if (mudou() || estado.usuario !== usuario) return; // o salvamento mais novo avisa se também falhar
            situacao.textContent = 'Não salvo.';
            // a mesma leitura foi escrita em outro aparelho depois que esta página abriu
            const claro = erro.code === '23505' ? new ErroClaro('Você já escreveu sobre isto em outro aparelho. Copie este texto e abra de novo pelo diário.') : erro;
            fecharFalha = alertaErro(claro, {
                oque: 'Não foi possível salvar seu diário.', chave: `diario:${entrada.id}`,
                antesDeEntrar: 'Antes, copie o que você escreveu.', repetir: () => salvar(0),
            });
        }
    }
    function salvar(espera = ESPERA_SALVAR) {
        mostrarAcoes();
        if (apagada || (!noBanco && estaVazia(entrada))) return; // página em branco não vai para o diário
        situacao.textContent = 'Salvando…';
        clearTimeout(relogio);
        agendado = gravarNoBanco;
        relogio = setTimeout(dispararSalvamento, espera);
    }

    const pagina = app.querySelector('.dr-pagina');
    pagina.addEventListener('input', ({ target }) => {
        if (target.id === 'passagem') entrada.passagem = target.value;
        else if (target.dataset.chave) entrada.respostas[target.dataset.chave] = target.value;
        salvar();
    });
    // o que já foi escrito continua na tela nos dois modos
    botaoMais.addEventListener('click', () => {
        entrada.modo = entrada.modo === 'guiado' ? 'rapido' : 'guiado';
        desenharCampos();
        salvar();
    });
    // saiu do campo: não espera
    pagina.addEventListener('change', dispararSalvamento);

    app.querySelector('#compartilhar')?.addEventListener('click', () => abrirPartilha(ctx, { entrada }));
    botaoApagar.addEventListener('click', async () => {
        if (!confirmarNoBotao(botaoApagar, 'Toque de novo para apagar')) return;
        carregandoBotao(botaoApagar, 'Apagando…');
        apagada = true; // nenhum salvamento pode trazer a página de volta
        clearTimeout(relogio);
        agendado = null;
        try {
            await fila;
            await api.apagarEntrada(entrada.id);
            esquecer('diario');
            avisar('Página apagada.', { tipo: 'ok' });
            if (pagina.isConnected) location.hash = '#/diario';
        } catch (erro) {
            apagada = false;
            pararBotao(botaoApagar);
            avisarErro(erro, { oque: 'Não foi possível apagar a página.' });
        }
    });

    desenharCampos();
    mostrarAcoes();
}
