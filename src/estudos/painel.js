// Painel do líder (#/gcem): o GCEM numa tela só, com quem precisa de um oi, a presença e os aniversários.
// O banco (painel_gcem, salvar_presenca e marcar_contato) só atende quem tem o GCEM liberado.
import { diasDeGcem, voltouDasFerias } from '../encontro.js';
import { fecharJanela, ligarJanela } from '../janela.js';
import { abasAdmin, buscarIntegrantes, fichaPessoa, juntar, quando } from './admin.js';
import { tituloComAjuda } from './ajuda.js';
import { secaoAniversarios } from './aniversarios.js';
import { avisar, blocoFalha, ligarFalha } from './avisos.js';
import { mensagemErro } from './erros.js';
import { buscarComMemoria, esquecer } from './memoria.js';
import { CELULAS } from './perfil.js';
import { mesclar } from './vinculo.js';

const HASH = '#/gcem';
const VISTO = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';
const CURTA = 8; // no celular, pessoas à vista na lista do GCEM antes do "Ver todos"
const MOSTRAR = 5; // pessoas à vista antes do "Ver todos"
const ENCONTROS = 4; // encontros à vista na presença
const FALTAS = 2; // faltas seguidas para precisar de um oi

/** A mesma chave que o banco usa: a conta de quem fez o cadastro ou o pré-cadastro de quem ainda não fez */
export const chaveDe = (p) => (p.conta === 'completa' ? p.user_id : p.pre.id);

/** Linhas do banco -> [{ dia, vieram: Set, faltaram: Set }], do mais antigo ao mais novo */
export function encontrosDe(presencas) {
    const dias = new Map();
    for (const { dia, pessoa, veio } of presencas) {
        if (!dias.has(dia)) dias.set(dia, { dia, vieram: new Set(), faltaram: new Set() });
        dias.get(dia)[veio ? 'vieram' : 'faltaram'].add(pessoa);
    }
    return [...dias.values()].sort((a, b) => a.dia.localeCompare(b.dia));
}

/** Por que essa pessoa precisa de um oi, ou '' */
export function motivoDoOi(chave, encontros) {
    const registros = encontros.filter((e) => e.vieram.has(chave) || e.faltaram.has(chave));
    // só quem estava na lista do último encontro
    if (!registros.length || registros.at(-1) !== encontros.at(-1)) return '';
    // no primeiro encontro marcado todo mundo estaria "pela primeira vez"
    if (registros.length === 1 && encontros.length > 1 && registros[0].vieram.has(chave)) return 'Veio pela primeira vez';
    const faltas = registros.length - 1 - registros.findLastIndex((e) => e.vieram.has(chave));
    return faltas >= FALTAS ? `Faltou nos ${faltas} últimos GCEMs` : '';
}

/** Quem precisa de um oi e ainda não recebeu desde o último encontro: [{ pessoa, motivo }] */
export function precisamDeOi(pessoas, encontros, contatos) {
    const ultimo = encontros.at(-1)?.dia;
    const falei = new Map(contatos.filter((c) => c.tipo === 'oi').map((c) => [c.pessoa, c.dia]));
    return pessoas
        .map((pessoa) => ({ pessoa, motivo: motivoDoOi(chaveDe(pessoa), encontros) }))
        .filter(({ pessoa, motivo }) => motivo && !(falei.get(chaveDe(pessoa)) >= ultimo));
}

const ddmm = (dia) => dia.split('-').slice(1).reverse().join('/');
const primeiroNome = (p) => p.nome.split(' ')[0];

function linkZap(pessoa, texto) {
    const n = (pessoa.whatsapp || '').replace(/\D/g, '');
    if (!n) return '';
    return `https://wa.me/${n.length > 11 ? n : `55${n}`}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
}

let escolhido = null; // GCEM aberto por quem acompanha mais de um

function gcemAtual({ acesso, perfil }) {
    if (acesso.gcem) return acesso.gcem;
    return escolhido ?? (CELULAS.includes(perfil?.celula) ? perfil.celula : CELULAS[0]);
}

const buscarPainel = (api, gcem) => buscarComMemoria(`painel:${gcem}`, () => api.carregarPainel(gcem));

/** Pessoas em lista, com o botão do WhatsApp e o que tira da lista */
function listaContato(itens, { esc, tipo, principal, feito, mensagem }) {
    const linha = ({ pessoa, motivo }) => {
        const zap = linkZap(pessoa, mensagem?.(pessoa));
        return `
            <li>
                <span class="m-quem"><b>${esc(pessoa.nome)}</b><small><span class="m-motivo">${motivo}</span>${zap ? '' : '<span class="m-ponto"> · </span>sem WhatsApp no cadastro'}</small></span>
                <span class="m-bot">
                    ${zap ? `<a class="btn" href="${esc(zap)}" target="_blank" rel="noopener" aria-label="${principal}: ${esc(pessoa.nome)}, no WhatsApp">${principal}</a>` : ''}
                    <button class="btn borda" type="button" data-contato="${tipo}" data-pessoa="${esc(chaveDe(pessoa))}" aria-label="${feito}: ${esc(pessoa.nome)}">${VISTO}<span>${feito}</span></button>
                </span>
            </li>`;
    };
    const resto = itens.slice(MOSTRAR);
    return `
        <p class="m-dica" aria-hidden="true">Toque em ${VISTO} quando ${tipo === 'oi' ? 'já tiver falado com a pessoa' : 'já tiver convidado'}.</p>
        <ul class="m-pessoas ${tipo === 'convite' ? 'm-iguais' : ''}">${itens.slice(0, MOSTRAR).map(linha).join('')}</ul>
        ${resto.length ? `
        <details class="m-resto"><summary>Ver mais ${resto.length}</summary><ul class="m-pessoas ${tipo === 'convite' ? 'm-iguais' : ''}">${resto.map(linha).join('')}</ul></details>` : ''}`;
}

/** "Alice Moura" → "AM" */
const iniciais = ({ nome }) => {
    const partes = nome.trim().split(/\s+/);
    return [partes[0], partes.length > 1 ? partes.at(-1) : ''].map((p) => [...p][0] ?? '').join('').toUpperCase();
};

const vazio = (titulo, texto) => `<div class="m-vazio"><b>${titulo}</b><p>${texto}</p></div>`;

function cardOi(oi, esc) {
    return `
        <section class="card destaque" aria-labelledby="tituloOi">
            <h2 class="grande" id="tituloOi" tabindex="-1">Quem precisa de um oi</h2>
            ${oi.length ? listaContato(oi, { esc, tipo: 'oi', principal: 'Mandar oi', feito: 'Já falei' })
        : vazio('Ninguém na lista agora', 'Aqui aparece quem faltar em dois encontros seguidos ou vier pela primeira vez.')}
        </section>`;
}

function cardConvite(semConta, esc) {
    return `
        <section class="card destaque" aria-labelledby="tituloOi">
            <h2 class="grande" id="tituloOi" tabindex="-1">Convide para o MAG Hub</h2>
            ${semConta.length ? listaContato(semConta.map((pessoa) => ({ pessoa, motivo: 'Ainda não tem conta' })), {
        esc,
        tipo: 'convite',
        principal: 'Convidar',
        feito: 'Já convidei',
        mensagem: (p) => `Oi, ${primeiroNome(p)}! Já conhece o MAG Hub? Lá tem plano de leitura, devocional e as novidades do MAG. Crie sua conta: https://www.magzs.com.br/estudos/`,
    }) : vazio('Ninguém para convidar', 'Todo mundo já tem conta ou já recebeu o convite.')}
        </section>`;
}

function cardPresenca(encontros, pendentes) {
    const titulo = '<h2 class="grande" id="tituloPresenca">Presença</h2>';
    if (!encontros.length && !pendentes.length) {
        return `<section class="card m-espera" aria-labelledby="tituloPresenca">${titulo}${vazio('Começa na volta dos GCEMs', 'Depois de cada encontro, você marca quem veio, e o painel mostra quem está precisando de um oi.')}</section>`;
    }
    const ultimo = encontros.at(-1);
    const falta = pendentes.at(-1);
    const colunas = [
        ...encontros.map(({ dia, vieram, faltaram }) => ({ dia, n: vieram.size, pct: Math.round((vieram.size / (vieram.size + faltaram.size)) * 100) })),
        ...pendentes.map((dia) => ({ dia })),
    ].sort((a, b) => a.dia.localeCompare(b.dia)).slice(-ENCONTROS);
    return `
        <section class="card m-pres ${falta ? 'm-falta' : ''}" aria-labelledby="tituloPresenca">
            ${titulo}
            ${ultimo ? `<p class="m-num"><strong>${ultimo.vieram.size}</strong> <span>${ultimo.vieram.size === 1 ? 'veio' : 'vieram'} no sábado ${ddmm(ultimo.dia)}</span></p>` : '<p>Marque o primeiro encontro para começar.</p>'}
            <ul class="m-barras">${colunas.map(({ dia, n, pct }) => (n === undefined
        ? `<li class="falta"><i aria-hidden="true"></i><b>Marcar</b>${ddmm(dia)}</li>`
        : `<li><i aria-hidden="true"><span style="height:${pct}%"></span></i><b>${n}</b>${ddmm(dia)}</li>`)).join('')}
            </ul>
            <button class="btn cheio ${falta ? '' : 'borda'}" type="button" data-marcar-presenca="${falta ?? ultimo.dia}" aria-haspopup="dialog">${falta ? `Marcar sábado ${ddmm(falta)}` : 'Corrigir presença'}</button>
        </section>`;
}

function cardGalera(pessoas, encontros, esc) {
    const ultimos = encontros.slice(-ENCONTROS);
    const situacao = (p) => {
        if (!ultimos.length) return `<span class="m-conta">${p.conta === 'nao' ? 'Sem conta' : 'Com conta'}</span>`;
        const chave = chaveDe(p);
        const marcas = ultimos.map((e) => (e.vieram.has(chave) ? 'veio' : e.faltaram.has(chave) ? 'faltou' : 'antes'));
        const leitura = ultimos.map((e, i) => `${ddmm(e.dia)}: ${{ veio: 'veio', faltou: 'faltou', antes: 'sem registro' }[marcas[i]]}`).join(', ');
        return `<span class="m-bolas" role="img" aria-label="${leitura}">${marcas.map((m) => `<i class="${m}"></i>`).join('')}</span>`;
    };
    const linha = (p) => `
                <li><details>
                    <summary><span class="m-letras ${p.conta === 'nao' ? '' : 'tem'}" aria-hidden="true">${esc(iniciais(p))}</span><span class="m-quem"><b>${esc(p.nome)}</b></span>${situacao(p)}</summary>
                    <div class="a-corpo">${p.conta === 'completa' ? `<p class="e-situacao">${quando(p.ultimo)}</p>` : ''}${fichaPessoa(p, esc)}</div>
                </details></li>`;
    return `
        <section class="card m-galera" aria-labelledby="tituloGalera">
            <div class="m-topo"><h2 class="grande" id="tituloGalera">Todo o GCEM</h2><span class="m-conta">${pessoas.length} ${pessoas.length === 1 ? 'pessoa' : 'pessoas'}</span></div>
            <ul class="m-lista ${pessoas.length > CURTA ? 'curta' : ''}">${pessoas.map(linha).join('')}
            </ul>
            ${pessoas.length > CURTA ? `<button class="m-todos" type="button" data-ver-todos>Ver todos (${pessoas.length})</button>` : ''}
            ${ultimos.length ? `
            <p class="m-legenda" aria-hidden="true"><span class="m-bolas"><i class="veio"></i> veio</span><span class="m-bolas"><i></i> faltou</span><span class="m-bolas"><i class="antes"></i> sem registro</span></p>` : ''}
            <p class="f-nota">Use estes dados só para cuidar da galera, sem compartilhar fora da liderança.</p>
        </section>`;
}

const JANELA = `
        <dialog class="f-janela m-janela" id="janelaPresenca" aria-labelledby="tituloJanelaPresenca">
            <form class="f-corpo" novalidate>
                <div class="f-topo">
                    <h2 class="grande" id="tituloJanelaPresenca">Marcar presença</h2>
                    <button class="f-fechar" type="button" data-fechar aria-label="Fechar">✕</button>
                </div>
                <label class="e-campo"><span>Encontro</span><select name="dia"></select></label>
                <div class="m-topo"><span class="m-conta" role="status"></span><button class="e-link-hoje" type="button" data-todos></button></div>
                <div class="m-marcar"></div>
                <p class="e-aviso erro" role="alert" hidden></p>
                <button class="btn cheio" type="submit"></button>
            </form>
        </dialog>`;

/** Liga a janela de presença; aoSalvar redesenha a tela com os dados novos. Retorna abrir(dia) */
function iniciarJanela(janela, { gcem, pessoas, encontros, pendentes }, ctx, aoSalvar) {
    const { esc, api, carregandoBotao, pararBotao } = ctx;
    const form = janela.querySelector('form');
    const { dia } = form.elements;
    const erro = form.querySelector('[role=alert]');
    const todos = form.querySelector('[data-todos]');
    const salvar = form.querySelector('[type=submit]');
    const caixas = () => [...form.querySelectorAll('input[type=checkbox]')];
    const gravado = () => encontros.find((e) => e.dia === dia.value);

    const dias = [...new Set([...encontros.map((e) => e.dia), ...pendentes])].sort().reverse();
    dia.innerHTML = dias.map((d) => `<option value="${d}">Sábado ${ddmm(d)}${pendentes.includes(d) ? ' · falta marcar' : ''}</option>`).join('');

    const contar = () => {
        const n = caixas().filter((c) => c.checked).length;
        form.querySelector('[role=status]').textContent = n === 1 ? '1 pessoa veio' : `${n} pessoas vieram`;
        todos.textContent = n === caixas().length ? 'Desmarcar todos' : 'Marcar todos';
        // sem ninguém marcado, um encontro já gravado pode ser apagado (dia marcado por engano)
        salvar.textContent = !n && gravado() ? 'Apagar este encontro' : 'Salvar presença';
        salvar.disabled = !n && !gravado();
    };
    const desenhar = () => {
        erro.hidden = true;
        const vieram = gravado()?.vieram ?? new Set();
        form.querySelector('.m-marcar').innerHTML = pessoas
            .map((p) => `<label><span>${esc(p.nome)}</span><input type="checkbox" value="${esc(chaveDe(p))}" ${vieram.has(chaveDe(p)) ? 'checked' : ''}></label>`)
            .join('');
        contar();
    };
    dia.addEventListener('change', desenhar);
    form.querySelector('.m-marcar').addEventListener('change', contar);
    todos.addEventListener('click', () => {
        const marcar = !caixas().every((c) => c.checked);
        caixas().forEach((c) => { c.checked = marcar; });
        contar();
    });
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (salvar.disabled) return;
        const escolhas = caixas();
        const vieram = escolhas.filter((c) => c.checked).map((c) => c.value);
        // quem não tinha registro naquele dia só entra como falta em um encontro novo: ao corrigir um antigo, a pessoa podia ainda não participar
        const antes = gravado();
        const faltaram = escolhas.filter((c) => !c.checked && (!antes || antes.vieram.has(c.value) || antes.faltaram.has(c.value))).map((c) => c.value);
        const quando = dia.value;
        erro.hidden = true;
        carregandoBotao(salvar, 'Salvando…');
        escolhas.forEach((c) => { c.disabled = true; });
        dia.disabled = true;
        todos.disabled = true;
        try {
            await api.salvarPresenca(gcem, quando, vieram, faltaram);
        } catch (err) {
            // dentro da janela: um aviso flutuante ficaria atrás dela
            console.error(err);
            erro.textContent = `Não foi possível salvar. ${mensagemErro(err)} O que você marcou continua aqui.`;
            erro.hidden = false;
            return;
        } finally {
            pararBotao(salvar);
            [...escolhas, dia, todos].forEach((c) => { c.disabled = false; });
        }
        esquecer(`painel:${gcem}`);
        if (janela.open) await fecharJanela(janela);
        avisar(vieram.length ? `Presença de sábado ${ddmm(quando)} salva.` : `Encontro de sábado ${ddmm(quando)} apagado.`, { tipo: 'ok', chave: 'presenca' });
        await aoSalvar();
    });
    ligarJanela(janela);
    return (quando) => {
        dia.value = quando;
        desenhar();
        janela.showModal();
    };
}

export async function telaPainel(ctx, { semEspera = false } = {}) {
    const { app, esc, estado, api, setCarregando } = ctx;
    const abas = abasAdmin('GCEM', estado.acesso);
    const gcem = gcemAtual(estado);
    const { usuario } = estado;
    if (!semEspera) setCarregando(abas);
    // a pessoa pode ter saído da tela, da conta ou trocado de GCEM enquanto carregava
    const saiu = () => location.hash !== HASH || estado.usuario !== usuario || gcemAtual(estado) !== gcem;
    let pessoas;
    let painel;
    try {
        const [{ perfis, resumo, preCadastros }, dados] = await Promise.all([buscarIntegrantes(api), buscarPainel(api, gcem)]);
        pessoas = mesclar(juntar(perfis, resumo), preCadastros)
            .filter((p) => p.celula === gcem)
            .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
        painel = dados;
    } catch (erro) {
        if (saiu()) return;
        app.innerHTML = `${abas}${blocoFalha('Não foi possível carregar o painel.', erro)}`;
        ligarFalha(app, () => telaPainel(ctx));
        return;
    }
    if (saiu()) return;

    const encontros = encontrosDe(painel.presencas);
    const pendentes = diasDeGcem(ENCONTROS).filter((dia) => !encontros.some((e) => e.dia === dia));
    const emFerias = !voltouDasFerias();
    const outros = pessoas.filter((p) => p.user_id !== usuario.id);
    const convidados = new Set(painel.contatos.filter((c) => c.tipo === 'convite').map((c) => c.pessoa));
    const opcoes = estado.acesso.gcem ? '' : `
        <label class="e-campo f-filtro m-troca"><span>GCEM</span>
            <select id="gcem">${CELULAS.map((c) => `<option ${c === gcem ? 'selected' : ''}>${c}</option>`).join('')}</select>
        </label>`;

    app.innerHTML = `
        ${abas}
        <section class="e-topo-pagina col">
            <span class="tag">Liderança</span>
            ${tituloComAjuda(`GCEM <span class="o">${esc(gcem)}</span>`, 'lideranca', 'gcem')}
            <p class="lead">${emFerias ? 'Os GCEMs estão em férias. Enquanto isso, dá para ficar perto da galera.' : 'Veja quem precisa de atenção e marque a presença de cada encontro.'}</p>
        </section>
        ${opcoes}
        ${pessoas.length ? `
        <div class="m-tela m-painel">
        <div class="m-grade">
            ${emFerias ? cardConvite(outros.filter((p) => p.conta === 'nao' && !convidados.has(chaveDe(p))), esc) : cardOi(precisamDeOi(outros, encontros, painel.contatos), esc)}
            ${cardPresenca(encontros, pendentes)}
        </div>
        ${secaoAniversarios(pessoas, ctx)}
        ${cardGalera(pessoas, encontros, esc)}
        </div>
        ${JANELA}` : `
        <div class="card tracejado e-vazio">
            <h2 class="grande">Ninguém por aqui ainda</h2>
            <p>Quem salvar o cadastro com este GCEM aparece no painel.</p>
        </div>`}`;

    const verTodos = () => {
        app.querySelector('.m-lista')?.classList.remove('curta');
        app.querySelector('[data-ver-todos]')?.remove();
    };
    app.querySelector('[data-ver-todos]')?.addEventListener('click', verTodos);
    const redesenhar = async () => {
        if (saiu()) return;
        const y = window.scrollY;
        const aberto = app.querySelector('.m-resto')?.open;
        const todos = !app.querySelector('.m-lista.curta');
        await telaPainel(ctx, { semEspera: true });
        const resto = app.querySelector('.m-resto');
        if (resto) resto.open = !!aberto;
        if (todos) verTodos();
        window.scrollTo({ top: y, behavior: 'instant' });
    };
    app.querySelector('#gcem')?.addEventListener('change', async (e) => {
        escolhido = e.target.value;
        await telaPainel(ctx, { semEspera: true });
        app.querySelector('#gcem')?.focus({ preventScroll: true });
    });
    const janela = app.querySelector('#janelaPresenca');
    if (!janela) return;
    const abrir = iniciarJanela(janela, { gcem, pessoas, encontros, pendentes }, ctx, redesenhar);
    const botaoMarcar = app.querySelector('[data-marcar-presenca]');
    botaoMarcar?.addEventListener('click', () => abrir(botaoMarcar.dataset.marcarPresenca));
    app.querySelectorAll('[data-contato]').forEach((b) =>
        b.addEventListener('click', () => marcarContato(b, { gcem, pessoas, redesenhar }, ctx)));
}

/** "Já falei" e "Já convidei": tira da lista e oferece desfazer */
async function marcarContato(botao, { gcem, pessoas, redesenhar }, { api, alertaErro, carregandoBotao, pararBotao }) {
    const { contato: tipo, pessoa: chave } = botao.dataset;
    const nome = primeiroNome(pessoas.find((p) => chaveDe(p) === chave));
    const salvar = async (feito) => {
        await api.marcarContato(gcem, chave, tipo, feito);
        esquecer(`painel:${gcem}`);
        await redesenhar();
    };
    carregandoBotao(botao, 'Salvando…');
    try {
        await salvar(true);
    } catch (erro) {
        pararBotao(botao);
        alertaErro(erro, { repetir: () => botao.click() });
        return;
    }
    document.getElementById('tituloOi')?.focus({ preventScroll: true });
    const desfazer = () => salvar(false).catch((erro) => alertaErro(erro, { oque: 'Não foi possível desfazer.', repetir: desfazer }));
    const fechar = avisar(`${nome} saiu da lista.${tipo === 'oi' ? ' Volta se faltar de novo.' : ''}`, {
        tipo: 'ok', chave: 'desfazer', some: true, acao: { rotulo: 'Desfazer', fazer: desfazer },
    });
    window.addEventListener('hashchange', fechar, { once: true });
}

/** Busca adiantada, quando a pessoa encosta no link */
export const adiantarPainel = (api, estado) => Promise.all([buscarIntegrantes(api), buscarPainel(api, gcemAtual(estado))]);
/** Ao sair da conta, a próxima pessoa não herda o GCEM escolhido */
export const esquecerEscolha = () => { escolhido = null; };
