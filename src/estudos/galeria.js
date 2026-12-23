// Fotos da galeria do site (#/fotos), só para quem tem a permissão "fotos": criar evento, enviar e apagar fotos.
// Tudo fica no Google Drive do MAG, uma pasta por evento. Quem barra os outros é lib/galeria.ts, no repo acamp-hub.
import { tituloComAjuda } from './ajuda.js';
import { avisarErro, blocoFalha, ligarFalha } from './avisos.js';
import { mensagemErro } from './erros.js';
import { abasAdmin } from './admin.js';
import { buscarComMemoria, esquecer } from './memoria.js';
import { prepararFoto } from './imagem.js';
import { contarFotos, dataPorExtenso } from '../galeria/comum.js';

export const buscarGaleria = (api) => buscarComMemoria('galeria', api.carregarGaleria);

const hoje = () => new Date().toLocaleDateString('sv-SE'); // AAAA-MM-DD no horário local

// envio em andamento: continua mesmo se a pessoa for para outra aba
let envio = null; // { album, feitas, total }
window.addEventListener('beforeunload', (e) => { if (envio) e.preventDefault(); });

function blocoEvento(a, esc, aberto) {
    return `
        <details class="e-mes a-pessoa" data-album="${esc(a.id)}" ${aberto ? 'open' : ''}>
            <summary>
                <span class="a-nome">${esc(a.titulo)}<small>${esc(dataPorExtenso(a.data))}</small></span>
                <span class="e-mes-conta">${contarFotos(a.fotos.length)}</span>
            </summary>
            <div class="g-corpo">
                <div class="acoes">
                    <label class="btn g-enviar">Enviar fotos<input type="file" accept="image/jpeg,image/png,image/webp" multiple></label>
                </div>
                <p class="e-situacao" role="status" data-situacao></p>
                <p class="e-aviso erro" role="alert" hidden></p>
                ${a.fotos.length ? `
                <ul class="g-fotos">
                    ${a.fotos.map((f, i) => `
                    <li><img src="${esc(f.mini)}" alt="Foto ${i + 1}" loading="lazy"><button type="button" data-foto="${esc(f.id)}" aria-label="Apagar foto ${i + 1}">Apagar</button></li>`).join('')}
                </ul>` : '<p>Sem fotos, o evento ainda não aparece no site.</p>'}
                <form class="g-editar" novalidate>
                    ${camposEvento(a, esc)}
                    <div class="acoes">
                        <button class="btn borda" type="submit">Salvar nome e data</button>
                        <button class="btn borda" type="button" data-apagar-album>Apagar evento</button>
                    </div>
                </form>
            </div>
        </details>`;
}

const camposEvento = (a, esc) => `
    <div class="p-campos">
        <label class="e-campo"><span>Nome do evento</span><input name="titulo" type="text" maxlength="80" value="${esc(a.titulo)}" placeholder="Ex.: Acampa 2K26" required></label>
        <label class="e-campo"><span>Data</span><input name="data" type="date" value="${esc(a.data)}" required></label>
    </div>`;

/** Lê nome e data do formulário; devolve null e mostra o erro se faltar algo */
function lerEvento(form, mostrarErro) {
    const titulo = form.elements.titulo.value.trim();
    const data = form.elements.data.value;
    if (titulo && data) return { titulo, data };
    mostrarErro('Preencha o nome e a data do evento.');
    return null;
}

/** Apagar pede um segundo toque no mesmo botão, dentro de 4 segundos */
function confirmarNoBotao(botao, texto) {
    if (botao.dataset.certeza) return true;
    const original = botao.textContent;
    botao.dataset.certeza = '1';
    botao.textContent = texto;
    setTimeout(() => {
        if (botao.disabled) return;
        delete botao.dataset.certeza;
        botao.textContent = original;
    }, 4000);
    return false;
}

export async function telaGaleria(ctx, abrir = null) {
    const { app, esc, api, setCarregando, carregandoBotao, pararBotao } = ctx;
    const naTela = () => location.hash === '#/fotos';
    const abas = abasAdmin('Fotos', ctx.estado.acesso);
    if (!abrir) setCarregando(abas);
    let albuns = [];
    let falha = '';
    try {
        albuns = await buscarGaleria(api);
    } catch (erro) {
        falha = blocoFalha('Não foi possível carregar os eventos.', erro);
    }
    // a pessoa pode ter saído da tela enquanto carregava
    if (!naTela()) return;

    app.innerHTML = `
        ${abas}
        <section class="e-topo-pagina col">
            <span class="tag">Administração</span>
            ${tituloComAjuda('Fotos', 'lideranca', 'fotos')}
            <p class="lead">O que você enviar aqui aparece para todo mundo na <a href="/galeria/">galeria do site</a> em até 1 minuto.
            As fotos ficam no Google Drive do MAG, na pasta "Galeria do site MAG". Envie sempre por aqui: o que for colocado direto no Drive não aparece no site.</p>
            <p class="lead">Publique só fotos de quem autorizou o uso da imagem. Para menores, a autorização é dos responsáveis.</p>
        </section>
        ${falha ? falha : `
        <form class="card g-novo" id="novoEvento" novalidate>
            <h2 class="grande">Novo evento</h2>
            ${camposEvento({ titulo: '', data: hoje() }, esc)}
            <p class="e-aviso erro" role="alert" hidden></p>
            <div class="acoes"><button class="btn" type="submit">Criar evento</button></div>
        </form>
        <section class="a-lista" aria-label="Eventos">
            ${albuns.map((a) => blocoEvento(a, esc, a.id === abrir)).join('') || '<p class="e-situacao">Nenhum evento ainda. Crie o primeiro para enviar as fotos.</p>'}
        </section>`}`;
    if (falha) return ligarFalha(app, () => telaGaleria(ctx, abrir));

    const recarregar = (id) => {
        esquecer('galeria');
        if (naTela()) return telaGaleria(ctx, id ?? 'nenhum');
    };
    const erroEm = (caixa) => (texto) => {
        caixa.textContent = texto;
        caixa.hidden = !texto;
    };

    const novo = app.querySelector('#novoEvento');
    novo.addEventListener('submit', async (e) => {
        e.preventDefault();
        const mostrarErro = erroEm(novo.querySelector('.e-aviso'));
        const dados = lerEvento(novo, mostrarErro);
        if (!dados) return;
        const botao = novo.querySelector('[type=submit]');
        carregandoBotao(botao, 'Criando…');
        try {
            const id = await api.criarEvento(dados);
            await recarregar(id);
            app.querySelector(`[data-album="${id}"]`)?.scrollIntoView({ block: 'center' });
        } catch (erro) {
            pararBotao(botao);
            // sem "tentar de novo": se só a resposta se perdeu, criaria o evento duas vezes
            avisarErro(erro, { oque: 'Não foi possível criar o evento.', campo: mostrarErro });
        }
    });

    app.querySelectorAll('[data-album]').forEach((bloco) => {
        const id = bloco.dataset.album;
        const mostrarErro = erroEm(bloco.querySelector('.e-aviso'));

        bloco.querySelector('input[type=file]').addEventListener('change', (e) => {
            const arquivos = [...e.target.files];
            e.target.value = '';
            if (arquivos.length) enviar(id, arquivos);
        });

        bloco.querySelectorAll('[data-foto]').forEach((botao) => botao.addEventListener('click', async () => {
            if (!confirmarNoBotao(botao, 'Apagar mesmo?')) return;
            botao.disabled = true;
            botao.textContent = 'Apagando…';
            try {
                await api.apagarFoto(botao.dataset.foto);
                await recarregar(id);
            } catch (erro) {
                botao.disabled = false;
                delete botao.dataset.certeza;
                botao.textContent = 'Apagar';
                avisarErro(erro, { oque: 'Não foi possível apagar a foto.', campo: mostrarErro });
            }
        }));

        const form = bloco.querySelector('.g-editar');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const dados = lerEvento(form, mostrarErro);
            if (!dados) return;
            const botao = form.querySelector('[type=submit]');
            carregandoBotao(botao, 'Salvando…');
            try {
                await api.salvarEvento(id, dados);
                await recarregar(id);
            } catch (erro) {
                pararBotao(botao);
                avisarErro(erro, { oque: 'Não foi possível salvar o evento.', campo: mostrarErro, repetir: () => form.requestSubmit() });
            }
        });

        const apagarEvento = bloco.querySelector('[data-apagar-album]');
        apagarEvento.addEventListener('click', async () => {
            if (envio?.album === id) return mostrarErro('Espere o envio das fotos terminar.');
            const total = bloco.querySelectorAll('[data-foto]').length;
            if (!confirmarNoBotao(apagarEvento, total ? `Apagar o evento e ${total === 1 ? 'a foto' : `as ${total} fotos`}?` : 'Apagar mesmo?')) return;
            carregandoBotao(apagarEvento, 'Apagando…');
            try {
                await api.apagarEvento(id);
                await recarregar();
            } catch (erro) {
                pararBotao(apagarEvento);
                delete apagarEvento.dataset.certeza;
                apagarEvento.textContent = 'Apagar evento';
                avisarErro(erro, { oque: 'Não foi possível apagar o evento.', campo: mostrarErro });
            }
        });
    });
    mostrarEnvio();

    /** Uma foto por vez: não pesa no celular e mantém a ordem escolhida */
    async function enviar(album, arquivos) {
        const falhas = [];
        const base = Date.now();
        const usuario = ctx.estado.usuario;
        envio = { album, feitas: 0, total: arquivos.length };
        for (const [i, arquivo] of arquivos.entries()) {
            mostrarEnvio();
            try {
                await api.enviarFoto({ evento: album, ordem: base + i, ...(await prepararFoto(arquivo)) });
            } catch (erro) {
                falhas.push(`${arquivo.name} (${mensagemErro(erro)})`);
            }
            envio.feitas = i + 1;
            if (ctx.estado.usuario !== usuario) break; // saiu da conta
        }
        envio = null;
        await recarregar(album);
        if (!falhas.length) return;
        const caixa = app.querySelector(`[data-album="${album}"] .e-aviso`);
        if (caixa && naTela()) erroEm(caixa)(`${falhas.length === 1 ? '1 foto não foi enviada' : `${falhas.length} fotos não foram enviadas`}: ${falhas.join('; ')}`);
    }

    function mostrarEnvio() {
        app.querySelectorAll('.g-enviar').forEach((botao) => {
            botao.classList.toggle('ocupado', !!envio);
            botao.querySelector('input').disabled = !!envio;
        });
        const situacao = envio && app.querySelector(`[data-album="${envio.album}"] [data-situacao]`);
        if (situacao) situacao.textContent = `Enviando foto ${envio.feitas + 1} de ${envio.total}. Deixe esta página aberta.`;
    }
}
