// Visão da liderança (#/admin). O banco só devolve quem deu o aceite no cadastro
// e só para quem tem a permissão "integrantes" (do GCEM liberado); aqui é apenas a apresentação.
import { PARTILHA_LIGADA } from './partilha-ligada.js';
import { tituloComAjuda } from './ajuda.js';
import { blocoFalha, ligarFalha } from './avisos.js';
import { estudos, totalItens } from './conteudo/index.js';
import { idade } from './perfil.js';
import { PAPEIS, pode } from './acesso.js';
import { buscarComMemoria } from './memoria.js';
import { ligarVerAniversarios, secaoAniversarios } from './aniversarios.js';
import { buscarAcessos } from './acessos.js';
import { FILTROS, aoTocarVinculo, blocoVinculo, mesclar, sugerir } from './vinculo.js';

const DIA_MS = 86400000;
const comConteudo = estudos.filter((e) => totalItens(e) > 0);
const simplificar = (s) => (s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Junta perfis e resumos por pessoa: { ...perfil, estudos: {slug: {feitos, ultimo}}, ultimo } */
export function juntar(perfis, resumo) {
    const pessoas = new Map(perfis.map((p) => [p.user_id, { ...p, estudos: {}, ultimo: null }]));
    for (const r of resumo) {
        const pessoa = pessoas.get(r.user_id);
        if (!pessoa) continue;
        pessoa.estudos[r.estudo] = { feitos: Number(r.feitos), ultimo: r.ultimo_em };
        if (!pessoa.ultimo || new Date(r.ultimo_em) > new Date(pessoa.ultimo)) pessoa.ultimo = r.ultimo_em;
    }
    return [...pessoas.values()];
}

/** "Última atividade hoje", "ontem" ou "há N dias", contando pelos dias do calendário local */
export function quando(iso, agora = new Date()) {
    if (!iso) return 'Sem atividade';
    const meiaNoite = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dias = Math.max(0, Math.round((meiaNoite(agora) - meiaNoite(new Date(iso))) / DIA_MS));
    return `Última atividade ${dias === 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`}`;
}

const ORDENS = {
    nome: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR'),
    recente: (a, b) => new Date(b.ultimo || 0) - new Date(a.ultimo || 0) || ORDENS.nome(a, b),
    parado: (a, b) => new Date(a.ultimo || 0) - new Date(b.ultimo || 0) || ORDENS.nome(a, b),
};

// endereço, nome, permissão que abre a tela e id da tela
const ABAS = [
    ['#/gcem', 'GCEM', 'integrantes', 'gcem'],
    ['#/admin', 'Integrantes', 'integrantes', 'integrantes'],
    ['#/feedbacks', 'Feedbacks', 'feedbacks', 'feedbacks'],
    ['#/fotos', 'Fotos', 'fotos', 'fotos'],
    ['#/avisos', 'Avisos', 'avisos', 'avisos'],
    ['#/revisar', 'Devocionais', 'devocionais', 'revisar'],
    ['#/acessos', 'Acessos', 'acessos', 'acessos'],
];

/** Quem acompanha um GCEM só vê as pessoas dele no painel: a lista de integrantes repetiria os mesmos nomes */
export const abasLiberadas = (acesso) =>
    ABAS.filter(([, , funcionalidade, id]) => pode(acesso, funcionalidade) && (PARTILHA_LIGADA || id !== 'revisar') && !(id === 'integrantes' && acesso.gcem));

// tela de entrada da liderança: o que se faz em cada parte
export const OPCOES = {
    gcem: ['Abrir o painel', 'Quem precisa de um oi, a presença, os aniversários e os dados de cada pessoa do GCEM.', '<path d="M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2.500A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z"/><path d="M9 11l2 2 4-4"/>'],
    integrantes: ['Ver integrantes', 'Cadastros, progresso nos estudos e aniversários da galera.', '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M22 21c0-3-1.500-5-4-5.700"/>'],
    feedbacks: ['Ler feedbacks', 'O que a galera achou do MAG Hub e o que quer ver mais.', '<path d="M21 12a8 8 0 0 1-8 8H4l2-3.500A8 8 0 1 1 21 12z"/>'],
    fotos: ['Enviar fotos', 'Crie eventos e publique fotos na galeria do site.', '<path d="M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 4"/>'],
    avisos: ['Publicar aviso', 'Conte para a galera o que está rolando no MAG.', '<path d="M3 10v4a1 1 0 0 0 1 1h3l9 5V4L7 9H4a1 1 0 0 0-1 1zM19.500 9a4 4 0 0 1 0 6"/>'],
    revisar: ['Revisar textos', 'O que a galera escreveu e quer compartilhar. Só aparece depois do seu ok.', '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>'],
    acessos: ['Definir acessos', 'Escolha quem é líder ou admin e o que cada pessoa pode ver.', '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>'],
};

/** Liderança (#/lideranca): uma opção para cada tela que a pessoa pode abrir */
export function telaLideranca({ app, estado }) {
    app.innerHTML = `
        <section class="e-topo-pagina col">
            <span class="tag">${PAPEIS[estado.acesso.papel]}</span>
            ${tituloComAjuda('Lide<span class="o">rança</span>', 'lideranca')}
            <p class="lead">Escolha o que você quer fazer.</p>
        </section>
        <div class="grade l-opcoes">
            ${abasLiberadas(estado.acesso).map(([href, nome, , id]) => {
        const [acao, texto, icone] = OPCOES[id];
        return `
            <a class="card e-estudo" href="${href}">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icone}</svg>
                <h2 class="grande">${nome}</h2>
                <p>${texto}</p>
                <span class="mais">${acao} →</span>
            </a>`;
    }).join('')}
        </div>`;
}

/**
 * Caminho entre as telas da liderança, só com o que a pessoa pode ver (com uma só, a barra do Hub já leva direto a ela).
 * No computador são abas; no celular, um botão que volta para a lista de telas. Quem só tem a permissão
 * "integrantes", de todos os GCEMs, entra direto no GCEM, sem passar pela lista: para essa pessoa, as duas abas ficam também no celular.
 */
export function abasAdmin(atual, acesso) {
    const liberadas = abasLiberadas(acesso);
    if (liberadas.length < 2) return '';
    const temLista = new Set(liberadas.map(([, , permissao]) => permissao)).size > 1;
    const aba = ([href, nome]) => `<a href="${href}" ${nome === atual ? 'aria-current="page"><i aria-hidden="true"></i' : ''}><span>${nome}</span></a>`;
    return `
        ${temLista ? '<a class="e-voltar a-voltar" href="#/lideranca" aria-label="Voltar para Liderança"><i aria-hidden="true">←</i>Liderança</a>' : ''}
        <nav class="a-abas" aria-label="Liderança">
            ${liberadas.map(aba).join('')}
        </nav>`;
}

/** Contato, cadastro e progresso de uma pessoa */
export function fichaPessoa(p, esc) {
    const anos = idade(p.nascimento);
    const zap = (p.whatsapp || '').replace(/\D/g, '');
    const nasc = p.nascimento?.split('-').reverse().join('/');
    const dados = [
        ['GCEM', esc(p.celula)],
        ['WhatsApp', zap && `<a href="https://wa.me/${zap.length > 11 ? zap : `55${zap}`}" target="_blank" rel="noopener">${esc(p.whatsapp)}</a>`],
        ['Instagram', p.instagram && `<a href="https://www.instagram.com/${encodeURIComponent(p.instagram)}" target="_blank" rel="noopener">@${esc(p.instagram)}</a>`],
        ['E-mail', esc(p.email)],
        ['Nascimento', nasc && `${esc(nasc)} (${anos} anos)`],
        ['Tempo de CG', esc(p.tempo_cg)],
        ['Escola, curso ou profissão', esc(p.atividade)],
        ['Áreas', esc(p.areas?.join(', '))],
    ].filter(([, valor]) => valor);
    const progresso = comConteudo.map((e) => {
        const feitos = p.estudos[e.slug]?.feitos ?? 0;
        const total = totalItens(e);
        const pct = Math.min(100, Math.round((feitos / total) * 100));
        return `
            <div class="a-progresso">
                <span>${esc(e.titulo)}</span><b>${feitos} de ${total}</b>
                <div class="e-barra" role="progressbar" aria-label="${esc(e.titulo)}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
            </div>`;
    });
    return `
                <dl>${dados.map(([rotulo, valor]) => `<div><dt>${rotulo}</dt><dd>${valor}</dd></div>`).join('')}</dl>
                ${p.conta === 'completa' ? `<div class="a-estudos">${progresso.join('')}</div>` : `<p>${p.conta === 'criada'
        ? 'Já criou a conta. Os outros dados aparecem quando completar o cadastro e aceitar compartilhar com a liderança.'
        : 'Ainda não tem conta no MAG Hub. Os outros dados aparecem quando a pessoa se cadastrar.'}</p>`}`;
}

function linhaPessoa(p, esc, contasLivres) {
    const anos = idade(p.nascimento);
    return `
        <details class="e-mes a-pessoa" ${p.pre ? `data-pre="${esc(p.pre.id)}"` : ''}>
            <summary>
                <span class="a-nome">${esc(p.nome)}<small>${[anos !== null && `${anos} anos`, esc(p.celula)].filter(Boolean).join(' · ')}</small></span>
                <span class="e-mes-conta">${p.conta === 'nao' ? 'Sem conta' : `<b class="v-selo">Com conta</b>${p.conta === 'criada' ? 'Falta o cadastro' : quando(p.ultimo)}`}${p.parecidas?.length ? '<b class="v-selo borda">Confirmar conta</b>' : ''}</span>
            </summary>
            <div class="a-corpo">
                ${fichaPessoa(p, esc)}
                ${contasLivres ? blocoVinculo(p, contasLivres, esc) : ''}
            </div>
        </details>`;
}

export const buscarIntegrantes = (api) => buscarComMemoria('integrantes', api.carregarIntegrantes);

export async function telaAdmin(ctx) {
    const { app, esc, estado, api, setCarregando } = ctx;
    const abas = abasAdmin('Integrantes', estado.acesso);
    setCarregando(abas);
    let pessoas;
    let contasLivres = null; // só o master vincula contas
    try {
        const [{ perfis, resumo, preCadastros }, contas] = await Promise.all([
            buscarIntegrantes(api),
            pode(estado.acesso, 'acessos') ? buscarAcessos(api) : null,
        ]);
        pessoas = mesclar(juntar(perfis, resumo), preCadastros);
        if (contas) contasLivres = sugerir(pessoas, contas);
    } catch (erro) {
        if (location.hash !== '#/admin') return;
        app.innerHTML = `${abas}${blocoFalha('Não foi possível carregar os integrantes.', erro)}`;
        ligarFalha(app, () => telaAdmin(ctx));
        return;
    }
    // a pessoa pode ter saído da tela enquanto carregava
    if (location.hash !== '#/admin') return;

    const mes = new Date().getMonth() + 1;
    const ativos = pessoas.filter((p) => p.ultimo && Date.now() - new Date(p.ultimo) < 7 * DIA_MS).length;
    const aniversarios = pessoas.filter((p) => Number(p.nascimento?.split('-')[1]) === mes).length;
    const comConta = pessoas.filter(FILTROS.com[1]).length;
    const paraConfirmar = pessoas.filter(FILTROS.confirmar[1]).length;

    const celulas = [...new Set(pessoas.map((p) => p.celula).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

    app.innerHTML = `
        ${abas}
        <section class="e-topo-pagina col">
            <span class="tag">Administração</span>
            ${tituloComAjuda('Integrantes', 'lideranca', 'integrantes')}
            <p class="lead"><span class="a-detalhe">Quem ainda não tem conta aparece com os dados da inscrição do
            acampamento. O resto aparece quando a pessoa salva o cadastro e aceita compartilhar com a liderança.</span> Use estes dados
            apenas para cuidar da galera e não compartilhe fora da liderança.</p>
        </section>
        <div class="m-tela">
        <section class="e-numeros a-numeros" aria-label="Resumo">
            <div class="hora"><small class="l">Integrantes</small><strong>${pessoas.length}</strong></div>
            <div class="hora"><small>Com conta</small><strong>${comConta}</strong></div>
            <div class="hora"><small>Ativos em 7 dias</small><strong>${ativos}</strong></div>
            <div class="hora"><small>Aniversários no mês</small><strong>${aniversarios}</strong></div>
        </section>
        ${pessoas.length ? `
        ${secaoAniversarios(pessoas, ctx, true)}
        <div class="p-campos a-filtros">
            <label class="e-campo"><span>Buscar</span><input id="busca" type="search" placeholder="Nome ou área"></label>
            <label class="e-campo"><span>GCEM</span>
                <select id="celula">
                    <option value="">Todos</option>
                    ${celulas.map((c) => `<option>${esc(c)}</option>`).join('')}
                </select>
            </label>
            <label class="e-campo"><span>Conta</span>
                <select id="conta">
                    <option value="">Todas</option>
                    ${Object.entries(FILTROS).filter(([valor]) => valor !== 'confirmar' || paraConfirmar).map(([valor, [nome]]) => `<option value="${valor}">${nome}</option>`).join('')}
                </select>
            </label>
            <label class="e-campo"><span>Ordenar por</span>
                <select id="ordem">
                    <option value="nome">Nome</option>
                    <option value="recente">Atividade mais recente</option>
                    <option value="parado">Mais tempo sem atividade</option>
                </select>
            </label>
        </div>
        ${paraConfirmar ? `<p class="e-aviso v-aviso">${paraConfirmar === 1 ? 'Encontramos uma conta que pode ser de alguém da lista.' : `Encontramos contas que podem ser de ${paraConfirmar} pessoas da lista.`} <button type="button" class="e-link-hoje" id="verParecidas">Conferir</button></p>` : ''}
        <section class="a-lista" id="lista" aria-label="Integrantes" aria-live="polite"></section>` : `
        <div class="card tracejado e-vazio">
            <h2 class="grande">Ninguém por aqui ainda</h2>
            <p>Assim que alguém salvar o cadastro, aparece nesta lista.</p>
        </div>`}
        </div>`;
    if (!pessoas.length) return;
    ligarVerAniversarios(app);

    const busca = app.querySelector('#busca');
    const celula = app.querySelector('#celula');
    const conta = app.querySelector('#conta');
    const ordem = app.querySelector('#ordem');
    const desenhar = () => {
        const termo = simplificar(busca.value.trim());
        const visiveis = pessoas
            .filter((p) => !celula.value || p.celula === celula.value)
            .filter((p) => !conta.value || FILTROS[conta.value][1](p))
            .filter((p) => simplificar([p.nome, ...(p.areas || [])].join(' ')).includes(termo))
            .sort(ORDENS[ordem.value]);
        app.querySelector('#lista').innerHTML =
            visiveis.map((p) => linhaPessoa(p, esc, contasLivres)).join('') || '<p class="e-situacao">Ninguém encontrado com essa busca.</p>';
    };
    busca.addEventListener('input', desenhar);
    celula.addEventListener('change', desenhar);
    conta.addEventListener('change', desenhar);
    ordem.addEventListener('change', desenhar);
    app.querySelector('#verParecidas')?.addEventListener('click', () => {
        conta.value = 'confirmar';
        desenhar();
    });
    app.querySelector('#lista').addEventListener('click', (e) => {
        const botao = e.target.closest('[data-vincular]');
        if (!botao) return;
        const id = botao.closest('[data-pre]').dataset.pre;
        aoTocarVinculo(botao, pessoas.find((p) => p.pre?.id === id), ctx, () => location.hash === '#/admin' && telaAdmin(ctx));
    });
    desenhar();
}
