import '@fontsource-variable/anybody/standard.css';
import '@fontsource-variable/dm-sans';
import '@fontsource/dm-mono/latin-500.css';
import '@fontsource/anton/latin-400.css';
import '@fontsource/silkscreen/latin-400.css';
import '../styles/main.css';
import '../styles/estudos.css';
import '../styles/natal.css';
import * as api from './api.js';
import { avisar, avisarErro, blocoFalha, fecharAviso, fecharAvisos, iniciarAvisos, ligarFalha } from './avisos.js';
import { explicarErro } from './erros.js';
import { estudos, buscarEstudo, totalItens } from './conteudo/index.js';
import { porExtenso } from './livros.js';
import { telaCaderno, cardCaderno, precarregarCaderno } from './caderno.js';
import { telaPerfil, faltando, mostrarPrimeiroPasso } from './perfil.js';
import { tituloComAjuda } from './ajuda.js';
import { PAPEIS, pode, SEM_ACESSO } from './acesso.js';
import { telaAcessos, buscarAcessos } from './acessos.js';
import { abasLiberadas, telaAdmin, telaLideranca as telaOpcoes, buscarIntegrantes } from './admin.js';
import { iniciarFeedback, telaFeedbacks, buscarFeedbacks } from './feedback.js';
import { telaGaleria, buscarGaleria } from './galeria.js';
import { adiantarPainel, esquecerEscolha, telaPainel } from './painel.js';
import { limparMemoria } from './memoria.js';
import { deslizar, fimDaTroca, iniciarBarra, iniciarRolagem, iniciarToques, novaEntrada, redesenharNoLugar, rolagemInicial, trocarTela } from './transicao.js';
import { cartaoSequencia } from './sequencia.js';
import { iniciarLembrete } from './lembrete.js';
import { buscarAgenda, cartaoAgenda, telaDevocional } from './devocional.js';
import { telaInicio } from './inicio.js';
import { buscarAvisos, carregarVisto, telaMural, temAvisoNovo } from './mural.js';
import { telaAvisos } from './publicar.js';
import { buscarDiario, cartaoDiario, telaDiario, telaEntrada } from './diario.js';
import { linkDoDia } from './diario-dados.js';
import { blocoTrechos, buscarPublicacoes, cartaoDoMag, ligarTrechos, telaEscrever, telaLer } from './partilha.js';
import { PARTILHA_LIGADA } from './partilha-ligada.js';
import { buscarRevisao, telaRevisar } from './revisar.js';
import { playlistMag } from './playlist.js';
import { iniciarApresentacao } from './apresentacao.js';
import { apagarNavegacao, atualizarNavegacao, ordemDaTela, SECOES, voltarPara } from './navegacao.js';

const app = document.getElementById('app');
const caixaUsuario = document.getElementById('usuario');
const linkConta = document.getElementById('linkConta');
const seloPerfil = document.getElementById('seloPerfil');
const botaoFeedback = document.getElementById('botaoFeedback');

const estado = {
    usuario: null,
    inscricoes: {},
    progresso: {},
    anotacoes: {},
    perfil: null,
    acesso: SEM_ACESSO,
    perfilCarregado: false,
    avisos: [],
    muralVisto: null, // null = ainda não sabemos
    falha: null, // erro ao carregar o progresso
};

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MES_CURTO = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const DIA_MS = 86400000;

// ---------- Utilidades ----------

const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );

/** Data local "AAAA-MM-DD" → Date à meia-noite local */
function paraData(iso) {
    const [a, m, d] = iso.split('-').map(Number);
    return new Date(a, m - 1, d);
}

function hojeLocal() {
    const h = new Date();
    return new Date(h.getFullYear(), h.getMonth(), h.getDate());
}

const diasEntre = (a, b) => Math.round((b - a) / DIA_MS);

/** Data do dia N do plano (só para planos com data de início fixa) */
function dataDoDia(estudo, n) {
    if (!estudo.inicio) return null;
    const d = paraData(estudo.inicio);
    d.setDate(d.getDate() + n - 1);
    return d;
}

const rotuloData = (d) => `${String(d.getDate()).padStart(2, '0')} ${MES_CURTO[d.getMonth()]}`;

function concluidos(slug) {
    return estado.progresso[slug] ?? new Set();
}

function percentual(estudo) {
    const total = totalItens(estudo);
    return total ? Math.round((concluidos(estudo.slug).size / total) * 100) : 0;
}

/**
 * Dia do plano que corresponde a hoje. Plano com data fixa: igual para todos
 * (0 = ainda não começou). Sem data fixa: conta a partir de quando a pessoa começou.
 */
function diaDeHoje(estudo) {
    const total = totalItens(estudo);
    const inicio = estudo.inicio || estado.inscricoes[estudo.slug];
    if (!inicio) return 1;
    const n = diasEntre(paraData(inicio), hojeLocal()) + 1;
    if (n < 1) return 0;
    return Math.min(n, total);
}

function proximoPendente(estudo) {
    const feitos = concluidos(estudo.slug);
    return estudo.dias.find((d) => !feitos.has(String(d.dia)));
}

const leituras = (d) => d.leituras.map((r) => esc(porExtenso(r))).join(' · ');

/** Botão com rodinha e texto de espera; pararBotao volta ao original */
function carregandoBotao(botao, texto) {
    if (botao.dataset.original == null) botao.dataset.original = botao.innerHTML;
    botao.disabled = true;
    botao.setAttribute('aria-busy', 'true');
    botao.innerHTML = `<span class="e-roda" aria-hidden="true"></span>${esc(texto)}`;
}

function pararBotao(botao) {
    if (botao.dataset.original != null) botao.innerHTML = botao.dataset.original;
    delete botao.dataset.original;
    botao.disabled = false;
    botao.removeAttribute('aria-busy');
}

// voltar do Google pelo botão "voltar" do navegador: a página vem do cache com o botão carregando
window.addEventListener('pageshow', (e) => {
    if (e.persisted) document.querySelectorAll('[aria-busy="true"]').forEach(pararBotao);
});

/** Esqueleto no formato das telas: o conteúdo chega no lugar, sem a página pular */
function setCarregando(cabecalho = '') {
    app.innerHTML = `
        ${cabecalho}
        <div class="e-esqueleto" role="status">
            <span class="e-so-leitor">Carregando…</span>
            <i class="esq-tag"></i><i class="esq-titulo"></i><i class="esq-texto"></i>
            <div><i></i><i></i></div>
        </div>`;
}

// ---------- Telas: autenticação ----------

function telaLogin(modo = 'entrar', aviso = '') {
    caixaUsuario.hidden = true;
    const titulos = {
        entrar: ['Entrar', 'Acesse seus estudos e continue de onde parou.'],
        cadastrar: ['Criar conta', 'Só nome, e-mail e senha. Seu progresso fica salvo.'],
        esqueci: ['Recuperar senha', 'Enviamos um link para você criar uma nova senha.'],
    };
    const [titulo, sub] = titulos[modo];

    app.innerHTML = `
        <section class="e-auth">
            <div class="col">
                <span class="tag">MAG Hub</span>
                <h1 class="titulo">Cresça na <span class="o">Palavra</span></h1>
                <p class="lead">Planos de leitura e estudos para a galera do MAG. Marque o que leu e
                acompanhe seu progresso no celular ou no computador.</p>
            </div>
            <form class="card e-form" id="formAuth" novalidate>
                <h2 class="grande">${titulo}</h2>
                <p>${sub}</p>
                ${aviso ? `<p class="e-aviso ok">${esc(aviso)}</p>` : ''}
                <p class="e-aviso erro" id="erroAuth" role="alert" hidden></p>
                ${modo === 'cadastrar' ? `
                <label class="e-campo">
                    <span>Nome</span>
                    <input name="nome" type="text" autocomplete="name" required>
                </label>` : ''}
                <label class="e-campo">
                    <span>E-mail</span>
                    <input name="email" type="email" autocomplete="email" required>
                </label>
                ${modo !== 'esqueci' ? `
                <label class="e-campo">
                    <span>Senha</span>
                    <input name="senha" type="password" minlength="8"
                        autocomplete="${modo === 'cadastrar' ? 'new-password' : 'current-password'}" required>
                </label>` : ''}
                <button class="btn cheio" type="submit">
                    ${modo === 'entrar' ? 'Entrar' : modo === 'cadastrar' ? 'Criar conta' : 'Enviar link'}
                </button>
                ${modo !== 'esqueci' ? `
                <div class="e-ou"><span>ou</span></div>
                <button class="btn borda cheio" type="button" id="botaoGoogle">
                    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
                    Continuar com Google
                </button>` : ''}
                <div class="e-links">
                    ${modo === 'entrar' ? `
                        <a href="#" data-modo="cadastrar">Não tem conta? <b>Criar conta</b></a>
                        <a href="#" data-modo="esqueci">Esqueci minha senha</a>` : ''}
                    ${modo !== 'entrar' ? `<a href="#" data-modo="entrar">Já tenho conta. <b>Entrar</b></a>` : ''}
                </div>
            </form>
        </section>`;

    app.querySelectorAll('[data-modo]').forEach((a) =>
        a.addEventListener('click', (e) => {
            e.preventDefault();
            trocarCartaoLogin(a.dataset.modo);
        })
    );

    app.querySelector('#botaoGoogle')?.addEventListener('click', async (e) => {
        const botao = e.currentTarget;
        carregandoBotao(botao, 'Abrindo o Google…');
        try {
            await api.entrarComGoogle();
            // a página vai para o Google; o botão fica carregando até sair daqui
        } catch (erro) {
            pararBotao(botao);
            avisarErro(erro, { oque: 'Não foi possível abrir o Google.', campo: mostrarErro, repetir: () => botao.click() });
        }
    });

    const form = app.querySelector('#formAuth');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const dados = Object.fromEntries(new FormData(form));
        const botao = form.querySelector('[type=submit]');
        if (!form.checkValidity()) {
            mostrarErro(
                modo === 'cadastrar' && dados.senha?.length < 8
                    ? 'A senha precisa ter pelo menos 8 caracteres.'
                    : 'Preencha todos os campos corretamente.'
            );
            return;
        }
        app.querySelector('#erroAuth').hidden = true;
        fecharAvisos();
        carregandoBotao(botao, modo === 'esqueci' ? 'Enviando…' : modo === 'cadastrar' ? 'Criando conta…' : 'Entrando…');
        try {
            if (modo === 'entrar') {
                estado.usuario = await api.entrar(dados.email.trim(), dados.senha);
                await iniciarAreaLogada();
            } else if (modo === 'cadastrar') {
                estado.usuario = await api.cadastrar(dados.nome.trim(), dados.email.trim(), dados.senha);
                await iniciarAreaLogada();
            } else {
                await api.pedirNovaSenha(dados.email.trim());
                trocarCartaoLogin('entrar', 'Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha.');
            }
        } catch (erro) {
            const oque = { entrar: 'Não foi possível entrar.', cadastrar: 'Não foi possível criar a conta.', esqueci: 'Não foi possível enviar o link.' }[modo];
            avisarErro(erro, { oque, campo: mostrarErro, repetir: () => form.requestSubmit() });
        } finally {
            pararBotao(botao);
        }
    });

    function mostrarErro(texto) {
        const caixa = app.querySelector('#erroAuth');
        caixa.textContent = texto;
        caixa.hidden = false;
    }
}

/** Entrar, Criar conta e Recuperar senha: só o card muda, sem mexer na rolagem */
const trocarCartaoLogin = (modo, aviso) =>
    trocarTela(() => telaLogin(modo, aviso), { parte: 'cartao', y: window.scrollY });

function telaNovaSenha(token) {
    caixaUsuario.hidden = true;
    app.innerHTML = `
        <section class="e-auth so">
            <form class="card e-form" id="formSenha" novalidate>
                <h2 class="grande">Nova senha</h2>
                <p>Escolha uma nova senha com pelo menos 8 caracteres.</p>
                <p class="e-aviso erro" id="erroSenha" role="alert" hidden></p>
                <label class="e-campo">
                    <span>Nova senha</span>
                    <input name="senha" type="password" minlength="8" autocomplete="new-password" required>
                </label>
                <button class="btn cheio" type="submit">Salvar senha</button>
            </form>
        </section>`;
    const form = app.querySelector('#formSenha');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const senha = new FormData(form).get('senha');
        const erro = app.querySelector('#erroSenha');
        if (senha.length < 8) {
            erro.textContent = 'A senha precisa ter pelo menos 8 caracteres.';
            erro.hidden = false;
            return;
        }
        erro.hidden = true;
        fecharAvisos();
        const botao = form.querySelector('[type=submit]');
        carregandoBotao(botao, 'Salvando…');
        try {
            await api.definirNovaSenha(token, senha);
            history.replaceState(null, '', '/estudos/');
            telaLogin('entrar', 'Senha alterada! Agora é só entrar.');
        } catch (err) {
            pararBotao(botao);
            if (explicarErro(err).tipo === 'sessao') {
                avisar('Este link expirou ou já foi usado.', {
                    acao: {
                        rotulo: 'Pedir novo link',
                        fazer: () => {
                            history.replaceState(null, '', '/estudos/');
                            telaLogin('esqueci');
                        },
                    },
                });
                return;
            }
            avisarErro(err, {
                oque: 'Não foi possível trocar a senha.',
                campo: (texto) => {
                    erro.textContent = texto;
                    erro.hidden = false;
                },
                repetir: () => form.requestSubmit(),
            });
        }
    });
}

// ---------- Telas: área logada ----------

// o que ainda vai chegar em cada tela
const ESTUDOS_EM_BREVE = [
    { rot: 'Cursos', titulo: 'Cursos do MAG', texto: 'Aulas em sequência, para fazer no seu ritmo.' },
    { rot: 'Série de estudos', titulo: 'Estudos dos GCEMs', texto: 'Lições com versículo-chave e perguntas para conversar no seu grupo.' },
];
const DEVOCIONAL_EM_BREVE = [
    { titulo: 'Palavra do dia', texto: 'Um versículo para começar bem.', icone: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>' },
    { titulo: 'Vídeos', texto: 'Mensagens curtas para assistir.', icone: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>' },
    { titulo: 'Palavras rápidas', texto: 'Uma reflexão em poucos minutos.', icone: '<path d="M21 12a8 8 0 0 1-8 8H4l2-3.500A8 8 0 1 1 21 12zM9 10h8M9 14h5"/>' },
    { titulo: 'Desafios', texto: 'Para viver a Palavra na prática.', icone: '<path d="M5 22V3h13l-3 5 3 5H5"/>' },
];

/** Tudo o que é para estudar: planos de leitura, cadernos e o que vem por aí */
function telaEstudos() {
    app.innerHTML = `
        <section class="e-topo-pagina col">
            <span class="tag">Estudos</span>
            <h1 class="titulo">Meus <span class="o">estudos</span></h1>
            <p class="lead">Planos de leitura e cadernos do MAG.</p>
        </section>
        <div class="grade e-estudos">
            ${estudos.map((e) => (e.tipo === 'caderno' ? cardCaderno(e, ctx) : cardEstudo(e))).join('')}
        </div>
        <section class="e-embreve" aria-labelledby="tituloMaisEstudos">
            <h2 class="e-secao-titulo" id="tituloMaisEstudos">Em breve, mais conteúdos de estudos</h2>
            <div class="grade">${ESTUDOS_EM_BREVE.map(cardEmBreve).join('')}</div>
        </section>`;
}

/** O tempo com Deus de cada dia: a agenda e, em breve, os conteúdos do MAG */
async function telaDevocionais() {
    const { usuario } = estado;
    setCarregando();
    // cada parte aparece mesmo se outra falhar: as telas delas tentam de novo e explicam
    const [agenda, diario, publicacoes] = (await Promise.allSettled([buscarAgenda(ctx), buscarDiario(ctx), buscarPublicacoes(api)])).map((r) => {
        if (r.status === 'rejected') console.error(r.reason);
        return r.value ?? null;
    });
    // a pessoa saiu da conta ou da tela durante a espera
    if (estado.usuario !== usuario || location.hash !== '#/devocionais') return;
    const { devocionais = [], trechos = [] } = publicacoes ?? {};
    app.innerHTML = `
        <section class="e-topo-pagina col">
            <span class="tag">Devocional</span>
            ${tituloComAjuda('Seu <span class="o">devocional</span>', 'devocional')}
            <p class="lead">${PARTILHA_LIGADA ? 'Leia, escreva o que Deus falou com você e, se quiser, compartilhe.' : 'Separe um tempo, leia e escreva o que Deus falou com você.'}</p>
        </section>
        ${PARTILHA_LIGADA ? `
        <div class="dv-par${devocionais.length ? ' dv-com-devocional' : ''}">
            ${cartaoDiario(diario, esc)}
            ${cartaoDoMag(devocionais, esc)}
        </div>` : ''}
        <div class="dv-par${PARTILHA_LIGADA ? '' : ' dv-tres'}">
            ${PARTILHA_LIGADA ? '' : cartaoDiario(diario, esc)}
            ${cartaoAgenda(agenda, esc)}
            ${playlistMag(estado.perfil)}
        </div>
        ${blocoTrechos(trechos, esc)}
        <section class="dv-embreve" aria-labelledby="tituloEmBreve">
            <h2 class="e-secao-titulo" id="tituloEmBreve">Em breve por aqui</h2>
            <ul>
                ${DEVOCIONAL_EM_BREVE.map((e) => `
                <li class="card tracejado">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${e.icone}</svg>
                    <h3 class="grande">${esc(e.titulo)}</h3>
                    <p>${esc(e.texto)}</p>
                </li>`).join('')}
            </ul>
        </section>`;
    ligarTrechos(ctx, app, trechos);
}

function cardEmBreve(e) {
    return `
        <div class="card tracejado e-estudo em-breve">
            <span class="rot">${esc(e.rot)}</span>
            <h3 class="grande">${esc(e.titulo)}</h3>
            <p>${esc(e.texto)}</p>
        </div>`;
}

function ligarLembrete(estudo) {
    app.querySelectorAll('[data-lembrete]').forEach((el) => el.addEventListener('click', () => lembrete.abrir(estudo)));
}

function cardEstudo(estudo) {
    const total = totalItens(estudo);
    const disponivel = total > 0;
    const feitos = concluidos(estudo.slug).size;
    const pct = percentual(estudo);
    const hoje = disponivel ? diaDeHoje(estudo) : 0;
    const rotulo = !disponivel ? 'Em breve' : feitos ? 'Continuar' : 'Começar';
    let situacao = '';
    if (disponivel && estudo.inicio && hoje === 0) {
        const faltam = diasEntre(hojeLocal(), paraData(estudo.inicio));
        situacao = `Começa em ${rotuloData(paraData(estudo.inicio))} · faltam ${faltam} ${faltam === 1 ? 'dia' : 'dias'}`;
    } else if (disponivel && hoje) {
        situacao = `Hoje: dia ${hoje} · ${leituras(estudo.dias[hoje - 1])}`;
    }
    return `
        <a class="card e-estudo ${disponivel ? '' : 'tracejado'}" href="#/${esc(estudo.slug)}">
            ${capaPlano(estudo)}
            <span class="rot">${estudo.tipo === 'plano-leitura' ? 'Plano de leitura' : 'Estudo'}${disponivel ? ` · ${total} dias` : ''}</span>
            <h2 class="grande">${esc(estudo.titulo)}</h2>
            ${estudo.subtitulo ? `<p class="e-sub">${esc(estudo.subtitulo)}</p>` : ''}
            <p>${esc(estudo.descricao)}</p>
            ${situacao ? `<p class="e-situacao">${situacao}</p>` : ''}
            ${feitos ? `
                <div class="e-barra" role="progressbar" aria-label="Progresso" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
                <p class="e-situacao">${feitos} de ${total} dias · ${pct}%</p>` : ''}
            <span class="mais">${rotulo} →</span>
        </a>`;
}

/** Capa tipográfica do plano de leitura (mesma altura da arte do caderno) */
function capaPlano(estudo) {
    const n = totalItens(estudo);
    if (!n) return '';
    return `
            <div class="e-capa e-capa-plano" aria-hidden="true">
                <span class="e-capa-num">${n}</span>
                <span class="e-capa-txt">dias com<br><b>Jesus</b></span>
                <span class="e-capa-ano">NT · ${esc((estudo.inicio || '').slice(0, 4))}</span>
            </div>`;
}

function telaEstudo(estudo) {
    const total = totalItens(estudo);

    if (!total) {
        app.innerHTML = `
            ${voltarPara('estudos')}
            <section class="e-topo-pagina col">
                <span class="tag">Plano de leitura</span>
                <h1 class="titulo">${esc(estudo.titulo)}</h1>
                <p class="lead">${esc(estudo.descricao)}</p>
            </section>
            <div class="card tracejado e-vazio">
                <h2 class="grande">Em breve</h2>
                <p>O estudo está sendo preparado pela liderança do MAG. Assim que for publicado, ele aparece aqui.</p>
            </div>`;
        return;
    }

    const hoje = diaDeHoje(estudo);
    const feitos = concluidos(estudo.slug);
    const pct = percentual(estudo);
    const atrasados = hoje ? estudo.dias.filter((d) => d.dia < hoje && !feitos.has(String(d.dia))).length : 0;
    const naoComecou = hoje === 0;
    const destaque = naoComecou
        ? proximoPendente(estudo)
        : feitos.has(String(hoje))
          ? proximoPendente(estudo)
          : estudo.dias[hoje - 1];
    const palavras = estudo.titulo.split(' ');
    const tituloHtml = `${esc(palavras.slice(0, -1).join(' '))} <span class="o">${esc(palavras.at(-1))}</span>`;

    let rotuloDestaque = 'Leitura de hoje';
    if (naoComecou) rotuloDestaque = destaque?.dia === 1 ? 'Primeira leitura' : 'Próxima leitura';
    else if (destaque && destaque.dia < hoje) rotuloDestaque = 'Continue daqui';
    else if (destaque && destaque.dia > hoje) rotuloDestaque = 'Leitura de hoje feita. Quer adiantar?';
    const dataDestaque = destaque && dataDoDia(estudo, destaque.dia);

    app.innerHTML = `
        ${voltarPara('estudos')}
        <section class="e-topo-pagina col">
            <span class="tag">${esc(estudo.subtitulo || 'Plano de leitura')} · ${total} dias</span>
            <h1 class="titulo">${tituloHtml}</h1>
            ${estudo.lema ? `<p class="e-lema">${esc(estudo.lema)}</p>` : ''}
            <p class="lead">${esc(estudo.descricao)}</p>
        </section>

        <section class="e-numeros e-tres" aria-label="Resumo">
            <div class="hora"><small class="l">${naoComecou ? 'Começa em' : 'Hoje'}</small><strong>${naoComecou ? rotuloData(paraData(estudo.inicio)) : `Dia ${hoje}`}</strong></div>
            <div class="hora"><small>Lidos</small><strong>${feitos.size}</strong></div>
            <div class="hora"><small>Atrasados</small><strong>${atrasados}</strong></div>
        </section>
        <div class="e-barra larga" role="progressbar" aria-label="Progresso do plano" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
        <p class="e-situacao">${pct}% do plano concluído</p>
        ${cartaoSequencia(estudo, ctx)}

        ${estudo.inicio ? '' : `<div class="e-colunas">
            ${destaque ? `
            <section class="card destaque e-hoje">
                <span class="rot">${rotuloDestaque}${dataDestaque ? ` · ${rotuloData(dataDestaque)}` : ''}</span>
                <p class="e-dia">Dia ${destaque.dia} de ${total}</p>
                <h2 class="grande e-passagem">${leituras(destaque)}</h2>
                ${destaque.titulo ? `<p class="e-sub">${esc(destaque.titulo)}</p>` : ''}
                ${destaque.reflexao ? `<p>${esc(destaque.reflexao)}</p>` : ''}
                ${discipulado(estudo)}
                <button class="btn" type="button" data-marcar="${destaque.dia}">Marcar como lido</button>
                ${escreverSobre(estudo, destaque.dia)}
            </section>` : `
            <section class="card destaque e-hoje">
                <span class="rot">Plano concluído</span>
                <h2 class="grande">Você leu os ${total} dias!</h2>
                <p>Que a Palavra continue marcando a sua vida. Com quem você pode compartilhar o que aprendeu?</p>
            </section>`}
            ${estudo.metodo ? metodo(estudo.metodo) : ''}
        </div>`}

        ${estudo.inicio ? calendario(estudo, hoje, destaque, rotuloDestaque) : `
        <section class="e-dias" aria-label="Todos os dias">
            <h2 class="e-secao-titulo">Todos os dias</h2>
            ${listaDias(estudo, hoje)}
        </section>`}

        ${estudo.metodo ? comoFunciona() : ''}

        ${estudo.inicio && estudo.metodo ? `<div class="e-colunas um">${metodo(estudo.metodo)}</div>` : ''}`;

    app.querySelectorAll('[data-marcar]').forEach((el) =>
        el.addEventListener('click', () => alternar(estudo, el.dataset.marcar, true))
    );
    ligarLembrete(estudo);
    app.querySelectorAll('.e-dia-linha input[type=checkbox]').forEach((el) =>
        el.addEventListener('change', () => alternar(estudo, el.value, el.checked))
    );
    app.querySelectorAll('[data-sel]').forEach((el) =>
        el.addEventListener('click', () => {
            cal.sel = Number(el.dataset.sel);
            if (el.dataset.irMes) cal.mes = chaveMes(dataDoDia(estudo, cal.sel));
            redesenharCal(estudo);
        })
    );
    const meses = [...app.querySelectorAll('.e-cal-chip')].map((el) => el.dataset.mes);
    app.querySelectorAll('[data-mes]').forEach((el) =>
        el.addEventListener('click', () => {
            const lado = meses.indexOf(el.dataset.mes) - meses.indexOf(cal.mes);
            cal.mes = el.dataset.mes;
            const primeiro = estudo.dias.find((d) => chaveMes(dataDoDia(estudo, d.dia)) === cal.mes);
            if (primeiro && chaveMes(dataDoDia(estudo, cal.sel)) !== cal.mes) cal.sel = primeiro.dia;
            redesenharCal(estudo);
            if (lado) deslizar(app.querySelector('.e-cal-grade'), Math.sign(lado));
        })
    );
    app.querySelectorAll('[data-alternar]').forEach((el) =>
        el.addEventListener('click', () =>
            alternar(estudo, el.dataset.alternar, !concluidos(estudo.slug).has(el.dataset.alternar))
        )
    );
}

// ---------- Calendário (planos com data fixa) ----------

// mês visível e dia selecionado (mantidos ao marcar um dia)
const cal = { slug: null, mes: null, sel: null };
const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const SEMANA_LONGA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const chaveMes = (d) => `${d.getFullYear()}-${d.getMonth()}`;

function redesenharCal(estudo) {
    redesenharNoLugar(app, () => telaEstudo(estudo));
}

function calendario(estudo, hoje, destaque, rotuloDestaque) {
    const feitos = concluidos(estudo.slug);
    const total = totalItens(estudo);
    if (cal.slug !== estudo.slug) {
        cal.slug = estudo.slug;
        cal.sel = destaque?.dia ?? Math.max(hoje, 1);
        cal.mes = chaveMes(dataDoDia(estudo, cal.sel));
    }
    // meses do plano
    const meses = [];
    for (const d of estudo.dias) {
        const data = dataDoDia(estudo, d.dia);
        const chave = chaveMes(data);
        let m = meses.at(-1);
        if (!m || m.chave !== chave) meses.push((m = { chave, ano: data.getFullYear(), mes: data.getMonth(), dias: [] }));
        m.dias.push({ d, data });
    }
    const i = Math.max(0, meses.findIndex((m) => m.chave === cal.mes));
    const m = meses[i];
    const lidosMes = m.dias.filter(({ d }) => feitos.has(String(d.dia))).length;
    const vazios = m.dias[0].data.getDay();

    const celulas = m.dias
        .map(({ d, data }) => {
            const feito = feitos.has(String(d.dia));
            const atrasado = hoje && d.dia < hoje && !feito;
            const cls = ['e-cel', feito && 'feito', d.dia === hoje && 'hoje', atrasado && 'atrasado', d.dia === cal.sel && 'sel']
                .filter(Boolean)
                .join(' ');
            const estadoTxt = feito ? 'lido' : atrasado ? 'atrasado' : d.dia === hoje ? 'hoje' : '';
            return `
            <button type="button" class="${cls}" data-sel="${d.dia}" aria-pressed="${d.dia === cal.sel}"
                aria-label="${data.getDate()} de ${MESES[data.getMonth()]}: ${esc(porExtenso(d.leituras[0]))}${estadoTxt ? `, ${estadoTxt}` : ''}">
                <span class="e-cel-num">${data.getDate()}</span>
                <span class="e-cel-ref" aria-hidden="true">${d.leituras.map(esc).join(' · ')}</span>
                ${feito ? '<span class="e-cel-ok" aria-hidden="true"></span>' : ''}
            </button>`;
        })
        .join('');

    const sel = estudo.dias[cal.sel - 1];
    const selData = dataDoDia(estudo, sel.dia);
    const selFeito = feitos.has(String(sel.dia));
    const selAtrasado = hoje && sel.dia < hoje && !selFeito;
    const ehDestaque = destaque && sel.dia === destaque.dia;
    const alvo = destaque?.dia ?? Math.max(hoje, 1);

    return `
        <section class="e-cal" aria-label="Calendário do plano">
            <div class="e-cal-topo">
                <h2 class="e-secao-titulo">Calendário</h2>
                <div class="e-cal-nav">
                    <button type="button" class="e-cal-seta" data-mes="${meses[i - 1]?.chave ?? ''}" ${i === 0 ? 'disabled' : ''} aria-label="Mês anterior">←</button>
                    <span class="e-cal-mes">${MESES[m.mes]} <small>${m.ano}</small></span>
                    <button type="button" class="e-cal-seta" data-mes="${meses[i + 1]?.chave ?? ''}" ${i === meses.length - 1 ? 'disabled' : ''} aria-label="Próximo mês">→</button>
                </div>
            </div>
            <div class="e-cal-meses" role="tablist" aria-label="Meses">
                ${meses
                    .map((mm) => {
                        const l = mm.dias.filter(({ d }) => feitos.has(String(d.dia))).length;
                        return `<button type="button" role="tab" class="e-cal-chip ${mm.chave === m.chave ? 'ativo' : ''} ${l === mm.dias.length ? 'completo' : ''}" data-mes="${mm.chave}" aria-selected="${mm.chave === m.chave}">
                            ${MES_CURTO[mm.mes]}<i style="--p:${Math.round((l / mm.dias.length) * 100)}%"></i></button>`;
                    })
                    .join('')}
            </div>
            <div class="e-cal-corpo">
                <div class="e-cal-grade">
                    ${SEMANA.map((s) => `<span class="e-cal-sem" aria-hidden="true">${s}</span>`).join('')}
                    ${'<span class="e-cel vazia" aria-hidden="true"></span>'.repeat(vazios)}
                    ${celulas}
                </div>
                <aside class="card e-cal-dia ${selFeito ? 'feito' : ''}">
                    <span class="rot">${ehDestaque ? `${rotuloDestaque} · ` : ''}${SEMANA_LONGA[selData.getDay()]}, ${selData.getDate()} de ${MESES[selData.getMonth()]}</span>
                    <p class="e-dia">Dia ${sel.dia} de ${total}${sel.dia === hoje ? ' · hoje' : selAtrasado ? ' · atrasado' : ''}</p>
                    <h3 class="grande e-passagem">${leituras(sel)}</h3>
                    ${sel.titulo ? `<p class="e-sub">${esc(sel.titulo)}</p>` : ''}
                    ${sel.reflexao ? `<p>${esc(sel.reflexao)}</p>` : ''}
                    ${discipulado(estudo)}
                    <button type="button" class="btn ${selFeito ? 'borda' : ''}" data-alternar="${sel.dia}">
                        ${selFeito ? '✓ Lido · desmarcar' : 'Marcar como lido'}
                    </button>
                    ${escreverSobre(estudo, sel.dia)}
                    ${!ehDestaque ? `<button type="button" class="e-link-hoje" data-sel="${alvo}" data-ir-mes="1">${hoje ? '← Voltar para hoje' : '← Voltar para a primeira leitura'}</button>` : ''}
                    <p class="e-situacao">${lidosMes} de ${m.dias.length} dias lidos em ${MESES[m.mes]}</p>
                </aside>
            </div>
            <div class="e-cal-legenda" aria-hidden="true">
                <span><i class="l-lido"></i>Lido</span>
                <span><i class="l-hoje"></i>Hoje</span>
                <span><i class="l-atrasado"></i>Atrasado</span>
            </div>
        </section>`;
}

function listaDias(estudo, hoje) {
    const feitos = concluidos(estudo.slug);
    return `<div class="e-lista">${estudo.dias.map((d) => linhaDia(d, feitos, hoje, null)).join('')}</div>`;
}

function linhaDia(d, feitos, hoje, data) {
    const feito = feitos.has(String(d.dia));
    const classes = ['e-dia-linha', feito && 'feito', d.dia === hoje && 'hoje'].filter(Boolean).join(' ');
    return `
        <label class="${classes}">
            <input type="checkbox" value="${d.dia}" ${feito ? 'checked' : ''} aria-label="Dia ${d.dia} lido">
            <span class="e-quando">${data ? rotuloData(data) : `Dia ${d.dia}`}</span>
            <span class="e-ref">${leituras(d)}${d.titulo ? ` <small>${esc(d.titulo)}</small>` : ''}</span>
            ${d.dia === hoje ? '<span class="e-selo">Hoje</span>' : ''}
        </label>`;
}

function comoFunciona() {
    return `
        <section class="e-bloco">
            <h2 class="e-secao-titulo">Como funciona</h2>
            <div class="grade tiles">
                <div class="tile"><span class="num">PASSO 1</span><b>Leia o trecho do dia</b><span>Cerca de 15 minutos com o método LOMA: leitura, observação, meditação e aplicação.</span></div>
                <div class="tile"><span class="num">PASSO 2</span><b>Marque como lido</b><span>Seu progresso fica salvo na conta. Dá para adiantar ou colocar em dia o que ficou para trás.</span></div>
                <div class="tile"><span class="num">PASSO 3</span><b>Compartilhe</b><span>Leve o que aprendeu para o seu GCEM e para o MAG. Com quem você pode compartilhar hoje?</span></div>
            </div>
        </section>`;
}

const escreverSobre = (estudo, dia) => `<a class="e-escrever" href="${linkDoDia(estudo.slug, dia)}">Escrever sobre esta leitura →</a>`;

function discipulado(estudo) {
    const itens = estudo.metodo?.discipulado;
    if (!itens) return '';
    return `
        <div class="e-discipulado">
            <span class="rot">Depois de ler, responda</span>
            <ol>${itens.map((q) => `<li><b>${esc(q.nome)}</b>${esc(q.pergunta)}</li>`).join('')}</ol>
        </div>`;
}

function metodo(m) {
    return `
        <section class="card e-metodo">
            <span class="rot">${esc(m.nome)}</span>
            <p>${esc(m.resumo)}</p>
            <ol class="e-passos">
                ${m.passos.map((p) => `
                <li>
                    <span class="e-letra">${esc(p.letra)}</span>
                    <span><b>${esc(p.nome)}</b> <small>${p.minutos} min</small><br>${esc(p.pergunta)}</span>
                </li>`).join('')}
            </ol>
        </section>`;
}

/** Marca ou desmarca um item; devolve se ficou salvo */
async function alternar(estudo, item, concluido, render = () => telaEstudo(estudo), tela = location.hash) {
    const conjunto = (estado.progresso[estudo.slug] ??= new Set());
    const chave = String(item);
    const aviso = `${estudo.slug}:${chave}`;
    fecharAviso(aviso); // a pessoa já está tentando de novo
    const anterior = conjunto.has(chave);
    concluido ? conjunto.add(chave) : conjunto.delete(chave);
    // a pessoa pode já ter ido para outra tela
    const redesenhar = () => location.hash === tela && redesenharNoLugar(app, render);
    redesenhar();
    try {
        if (!estado.inscricoes[estudo.slug]) {
            estado.inscricoes[estudo.slug] = await api.iniciarEstudo(estudo.slug, estado.usuario.id);
        }
        await api.marcarItem(estudo.slug, chave, concluido);
        return true;
    } catch (erro) {
        anterior ? conjunto.add(chave) : conjunto.delete(chave);
        // saiu da conta durante o envio
        if (estado.progresso[estudo.slug] !== conjunto) return false;
        redesenhar();
        alertaErro(erro, { chave: aviso, repetir: () => alternar(estudo, item, concluido, render, tela) });
        return false;
    }
}

const alertaErro = (erro, opcoes) => avisarErro(erro, { oque: 'Não foi possível salvar.', ...opcoes });

// o que o caderno, o devocional, o perfil e o admin usam daqui (evita dependência circular de estado)
const ctx = {
    estado, app, esc, api, alternar, concluidos, voltar: voltarPara, alertaErro,
    diaDeHoje, dataDoDia, rotuloData, proximoPendente, leituras, ligarLembrete, carregandoBotao, pararBotao, setCarregando, atualizarConta, recarregarPerfil,
};

const feedback = iniciarFeedback(ctx);
const lembrete = iniciarLembrete();
const apresentacao = iniciarApresentacao(api);
app.addEventListener('click', (e) => {
    const ajuda = e.target.closest('[data-tutorial]');
    if (ajuda) apresentacao.abrir(ajuda.dataset.tutorial, estado, ajuda.dataset.passo);
});

// ---------- Roteamento ----------

const slugDe = (hash) => hash.replace(/^#\/?/, '');

/** Desenha a tela do endereço atual; devolve uma promessa quando ela espera o servidor */
// telas da liderança: a permissão que abre cada uma e a busca adiantada dos dados
const TELAS_LIDERANCA = {
    gcem: { permissao: 'integrantes', tela: telaPainel, buscar: adiantarPainel },
    admin: { permissao: 'integrantes', tela: telaAdmin, buscar: buscarIntegrantes },
    feedbacks: { permissao: 'feedbacks', tela: telaFeedbacks, buscar: buscarFeedbacks },
    fotos: { permissao: 'fotos', tela: telaGaleria, buscar: buscarGaleria },
    avisos: { permissao: 'avisos', tela: telaAvisos, buscar: buscarAvisos },
    ...(PARTILHA_LIGADA && { revisar: { permissao: 'devocionais', tela: telaRevisar, buscar: buscarRevisao } }),
    acessos: { permissao: 'acessos', tela: telaAcessos, buscar: buscarAcessos },
};
const telaLideranca = (slug) => {
    const alvo = Object.hasOwn(TELAS_LIDERANCA, slug) && TELAS_LIDERANCA[slug];
    return alvo && pode(estado.acesso, alvo.permissao) ? alvo : null;
};

function desenharTela() {
    if (!estado.usuario) return telaLogin();
    if (estado.falha) return telaFalha();
    const slug = slugDe(location.hash);
    const [parte, ...resto] = slug.split('/'); // "diario/novo", "devocionais/<id>"
    const estudo = slug && buscarEstudo(slug);
    atualizarNavegacao(slug, estado.acesso, temAvisoNovo(estado));
    document.body.dataset.temporada = estudo?.temporada || '';
    if (!estudo?.temporada) delete document.body.dataset.temporada;
    // no cadastro, na agenda e na administração o botão só atrapalharia
    botaoFeedback.hidden = ['perfil', 'devocional', 'diario', 'escrever-devocional', 'lideranca', ...Object.keys(TELAS_LIDERANCA)].includes(parte);
    if (slug === 'perfil') telaPerfil(ctx);
    else if (slug === 'devocional') return telaDevocional(ctx);
    else if (telaLideranca(slug)) return telaLideranca(slug).tela(ctx);
    else if (estudo?.tipo === 'caderno') telaCaderno(estudo, ctx);
    else if (estudo) telaEstudo(estudo);
    else if (slug === 'mural') return telaMural(ctx);
    else if (slug === 'estudos') telaEstudos();
    else if (slug === 'devocionais') return telaDevocionais();
    // links antigos da parte desligada
    else if (!PARTILHA_LIGADA && ['devocionais', 'escrever-devocional'].includes(parte)) location.replace('#/devocionais');
    else if (parte === 'devocionais') return telaLer(ctx, resto[0]);
    else if (parte === 'diario') return resto.length ? telaEntrada(ctx, resto) : telaDiario(ctx);
    else if (parte === 'escrever-devocional') return telaEscrever(ctx, resto[0]);
    else if (slug === 'lideranca' && abasLiberadas(estado.acesso).length) telaOpcoes(ctx);
    else telaInicio(estudos, ctx);
}

/** Abre a tela do endereço: além de desenhar, conta a quem usa leitor de tela que ela mudou */
async function abrirTela() {
    const hash = location.hash;
    const pronta = desenharTela();
    anunciarTela();
    await pronta;
    if (location.hash === hash) anunciarTela(); // algumas telas só têm título com os dados
}

function anunciarTela() {
    const titulo = estado.usuario && app.querySelector('h1');
    document.title = titulo ? `${app.querySelector('.i-grade') ? 'Início' : titulo.textContent.trim()} • MAG Hub` : TITULO;
    if (!titulo || app.contains(document.activeElement) || document.querySelector('dialog[open]')) return;
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
}

const TITULO = document.title;

/** Tutorial da primeira vez; sem permissão, o endereço da liderança mostra o Início */
const telaDoTutorial = () => (app.querySelector('.i-grade') ? '' : slugDe(location.hash));
const apresentar = () => {
    if (!estado.usuario || estado.falha) return;
    // aberta no meio da animação, a janela apareceria por baixo da tela que entra
    apresentacao.mostrarSeNova(telaDoTutorial, estado, fimDaTroca());
};

/** Encostou no link (mouse, toque ou teclado): busca os dados da tela antes do clique */
function precarregar(e) {
    const link = e.target.closest?.('a[href^="#/"]');
    if (!link || !estado.usuario) return;
    const slug = slugDe(link.getAttribute('href'));
    if (link.getAttribute('href') === location.hash) return;
    if (telaLideranca(slug)) telaLideranca(slug).buscar(api, estado).catch(() => {});
    else if (slug === 'mural') buscarAvisos(api).catch(() => {});
    else if (buscarEstudo(slug)?.tipo === 'caderno') precarregarCaderno(slug, ctx);
    else if (slug === 'devocionais') Promise.allSettled([buscarAgenda(ctx), buscarDiario(ctx), buscarPublicacoes(api)]);
    else if (slug === 'diario') Promise.allSettled([buscarDiario(ctx), buscarPublicacoes(api)]);
    else if (slug.startsWith('devocionais/')) buscarPublicacoes(api).catch(() => {});
}
for (const evento of ['pointerover', 'touchstart', 'focusin']) document.addEventListener(evento, precarregar, { passive: true });

/** "Minha conta" do topo: selo com o perfil da liderança e ponto enquanto o cadastro estiver incompleto */
function atualizarConta() {
    limparMemoria(); // a lista da liderança pode ter mudado com este cadastro
    if (estado.usuario && !estado.falha) atualizarNavegacao(slugDe(location.hash), estado.acesso, temAvisoNovo(estado));
    const incompleto = estado.perfilCarregado && faltando(estado.perfil).length > 0;
    linkConta.classList.toggle('pendente', incompleto);
    const { papel } = estado.acesso;
    seloPerfil.hidden = papel === 'integrante';
    seloPerfil.textContent = PAPEIS[papel];
    // começa igual ao que está escrito no botão, para quem usa comando de voz
    linkConta.setAttribute('aria-label', `Minha conta${seloPerfil.hidden ? '' : ` ${PAPEIS[papel]}`}${incompleto ? ', cadastro incompleto' : ''}`);
}

/** Sem o progresso, os estudos apareceriam zerados: melhor dizer que não carregou */
function telaFalha() {
    apagarNavegacao();
    botaoFeedback.hidden = true;
    app.innerHTML = blocoFalha('Não foi possível carregar seus estudos. Seu progresso continua salvo na sua conta.', estado.falha);
    ligarFalha(app, iniciarAreaLogada);
}

/** Nova tentativa quando só o cadastro não carregou na entrada */
async function recarregarPerfil() {
    const { usuario } = estado;
    try {
        const dados = await api.carregarPerfil(usuario.id);
        if (estado.usuario !== usuario) return;
        Object.assign(estado, dados, { perfilCarregado: true });
        atualizarConta();
        if (['', 'perfil'].includes(slugDe(location.hash))) trocarTela(desenharTela, { y: window.scrollY });
    } catch (erro) {
        if (estado.usuario === usuario) avisarFaltaPerfil(erro);
    }
}

const avisarFaltaPerfil = (erro) => avisarErro(erro, { oque: 'Não foi possível carregar seu cadastro.', repetir: recarregarPerfil });

async function iniciarAreaLogada() {
    const usuario = estado.usuario;
    if (!usuario) return trocarTela(telaLogin);
    caixaUsuario.hidden = false;
    estado.falha = null;
    setCarregando();
    const [progresso, perfil, avisos, visto] = await Promise.allSettled([
        api.carregarProgresso(usuario.id),
        api.carregarPerfil(usuario.id),
        api.carregarAvisos(),
        carregarVisto(api, usuario.id),
    ]);
    // a pessoa saiu da conta durante a espera
    if (estado.usuario !== usuario) return;
    if (progresso.status === 'fulfilled') {
        Object.assign(estado, progresso.value);
    } else {
        estado.falha = progresso.reason;
    }
    // sem o cadastro a pessoa ainda consegue usar os estudos
    if (perfil.status === 'fulfilled') Object.assign(estado, perfil.value, { perfilCarregado: true });
    else if (!estado.falha) avisarFaltaPerfil(perfil.reason);
    // sem os avisos, o Início abre pela leitura do dia; a tela do mural tenta de novo e explica a falha
    if (avisos.status === 'fulfilled') estado.avisos = avisos.value;
    else console.error(avisos.reason);
    if (visto.status === 'fulfilled') estado.muralVisto = visto.value;
    else console.error(visto.reason);
    avisosEm = Date.now();
    atualizarConta();
    if (!estado.falha && mostrarPrimeiroPasso(estado)) {
        history.replaceState(history.state, '', '#/perfil');
        ordemAtual = ordemDaTela('perfil');
    }
    trocarTela(abrirTela, { y: rolagemInicial() }).then(apresentar);
}

/** Voltou ao Hub depois de um tempo: procura avisos novos para acender o ponto do menu, sem mexer na tela */
const AVISOS_VALEM_MS = 10 * 60_000;
let avisosEm = 0;
document.addEventListener('visibilitychange', async () => {
    const { usuario } = estado;
    if (document.hidden || !usuario || estado.falha || Date.now() - avisosEm < AVISOS_VALEM_MS) return;
    avisosEm = Date.now();
    try {
        const avisos = await api.carregarAvisos();
        if (estado.usuario !== usuario) return;
        estado.avisos = avisos;
        atualizarNavegacao(slugDe(location.hash), estado.acesso, temAvisoNovo(estado));
    } catch (erro) {
        console.error(erro);
    }
});

/** Despedida rápida entre o "Sair" e o login */
function telaDespedida(nome) {
    caixaUsuario.hidden = true;
    app.innerHTML = `
        <section class="e-tchau" role="status">
            <span class="tag">Até a próxima</span>
            <h1 class="titulo">Volte logo${nome ? `, <span class="o">${esc(nome)}</span>` : ''}!</h1>
            <p class="lead">Seu progresso fica salvo na sua conta.</p>
        </section>`;
}

const DESPEDIDA_MS = 1600;

/** Tira da tela e da memória tudo o que é da conta */
function limparConta() {
    apagarNavegacao();
    Object.assign(estado, { usuario: null, inscricoes: {}, progresso: {}, anotacoes: {}, perfil: null, acesso: SEM_ACESSO, perfilCarregado: false, avisos: [], muralVisto: null, falha: null });
    delete document.body.dataset.temporada;
    document.title = TITULO;
    botaoFeedback.hidden = true;
    feedback.limpar();
    lembrete.fechar();
    fecharAvisos();
    esquecerEscolha();
    limparMemoria();
}

// a sessão terminou: volta ao login sem mudar o endereço, para a pessoa continuar de onde estava
iniciarAvisos(() => {
    limparConta();
    trocarTela(telaLogin);
});

const sairDaConta = () => api.sair().catch((erro) => avisarErro(erro, {
    oque: 'Sua conta continua aberta neste aparelho.',
    repetir: () => sairDaConta(),
}));

document.getElementById('botaoSair').addEventListener('click', async () => {
    const nome = (estado.usuario?.name || '').split(' ')[0];
    limparConta();
    // a saída acontece enquanto a despedida está na tela
    const saida = Promise.all([sairDaConta(), new Promise((r) => setTimeout(r, DESPEDIDA_MS))]);
    history.replaceState(history.state, '', '/estudos/');
    ordemAtual = ordemDaTela('');
    trocarTela(() => telaDespedida(nome));
    await saida;
    // se a pessoa usou o voltar do navegador durante a despedida, o login já está na tela
    if (app.querySelector('.e-tchau')) trocarTela(telaLogin);
});

iniciarRolagem();
iniciarBarra();
iniciarToques();
let ordemAtual = ordemDaTela(slugDe(location.hash));
window.addEventListener('hashchange', () => {
    const entrada = novaEntrada();
    // um link novo anda para o lado em que a tela está na barra; subir para a lista é voltar
    const ordem = ordemDaTela(slugDe(location.hash));
    if (entrada.sentido === 'ida' && ordem < ordemAtual) entrada.sentido = 'volta';
    ordemAtual = ordem;
    // fora da conta todo endereço mostra o login: se ele já está na tela, fica como está
    if (!estado.usuario && app.querySelector('#formAuth')) return;
    trocarTela(abrirTela, { ...entrada, ...entreAbas(entrada.y) }).then(apresentar);
});

/** De uma aba para outra (só liderança): a barra fica parada e o conteúdo vem do lado da aba escolhida */
function entreAbas(y) {
    const barra = app.querySelector('.a-abas');
    if (!barra || y > 0 || barra.getBoundingClientRect().bottom <= 0) return {}; // no celular a barra fica escondida
    const links = [...barra.children];
    const de = links.findIndex((a) => a.hasAttribute('aria-current'));
    const para = links.findIndex((a) => slugDe(a.getAttribute('href')) === slugDe(location.hash));
    return para < 0 ? {} : { parte: 'abas', sentido: para < de ? 'volta' : 'ida' };
}

(async function iniciar() {
    const token = new URLSearchParams(location.search).get('token');
    if (token) return telaNovaSenha(token);
    try {
        estado.usuario = await api.sessaoAtual();
    } catch (erro) {
        // sem conexão não dá para saber se a pessoa está na conta: não mostra o login à toa
        app.innerHTML = blocoFalha('Não foi possível abrir o MAG Hub.', erro);
        ligarFalha(app, () => {
            setCarregando();
            iniciar();
        });
        return;
    }
    if (estado.usuario) await iniciarAreaLogada();
    else trocarTela(telaLogin);
})();
