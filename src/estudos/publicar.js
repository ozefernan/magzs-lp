// Avisos (#/avisos), só para quem tem a permissão "avisos": publicar, editar e tirar do mural.
import { tituloComAjuda } from './ajuda.js';
import { avisar, avisarErro, blocoFalha, ligarFalha } from './avisos.js';
import { abasAdmin } from './admin.js';
import { confirmarNoBotao } from './confirmar.js';
import { ErroClaro } from './erros.js';
import { prepararFoto } from './imagem.js';
import { esquecer } from './memoria.js';
import { buscarAvisos, cartaz, diaCurto, diaLocal, FUNDOS, MODELOS, noMural, publicadoEm } from './mural.js';

const DURACAO_DIAS = 14; // sem data de evento, o aviso começa com esse prazo
const FOTO_MAXIMA = 1_000_000; // em caracteres; o banco recusa acima disso

const MINIATURAS = {
    data: '<b>27</b><u></u>',
    titulo: '<b>Abc</b><u></u>',
    recado: '<b></b><u></u><u></u><u></u>',
};

/** Confere o formulário: { aviso } pronto para o banco ou { erro, campo } para a pessoa corrigir */
export function conferirAviso(dados, foto, hoje = diaLocal()) {
    const titulo = dados.titulo.trim();
    const { modelo, fundo, ate } = dados;
    const data = dados.data || null;
    const hora = dados.hora || null;
    let link = dados.link.trim();
    if (!titulo) return { erro: 'Escreva o título do aviso.', campo: 'titulo' };
    if (fundo === 'foto' && !foto) return { erro: 'Escolha a foto ou uma das cores de fundo.', campo: 'arquivo' };
    if (modelo === 'data' && !data) return { erro: 'Preencha a data do evento ou escolha outro modelo.', campo: 'data' };
    if (hora && !data) return { erro: 'Preencha a data do evento ou apague o horário.', campo: 'data' };
    if (link) {
        if (!/^[a-z][a-z\d+.-]*:/i.test(link)) link = `https://${link}`;
        link = URL.canParse(link) ? new URL(link).href : '';
        if (!/^https:\/\/[^/]+\.[^/]+/.test(link) || link.length > 500) return { erro: 'Confira o link. Ele precisa começar com https://', campo: 'link' };
    }
    if (!ate || ate < hoje) return { erro: 'Escolha de hoje em diante o dia em que o aviso sai do mural.', campo: 'ate' };
    return { aviso: { titulo, texto: dados.texto.trim(), modelo, fundo, foto: fundo === 'foto' ? foto : null, data, hora, link: link || null, ate, destaque: !!dados.destaque } };
}

/** Foto reduzida, como texto: vai junto com o aviso para o banco */
async function fotoParaAviso(arquivo) {
    for (const lado of [1280, 960]) {
        const { foto } = await prepararFoto(arquivo, { lado, qualidade: 0.72 });
        const url = await new Promise((certo, errado) => {
            const leitor = new FileReader();
            leitor.onload = () => certo(leitor.result);
            leitor.onerror = () => errado(leitor.error);
            leitor.readAsDataURL(foto);
        });
        if (url.length <= FOTO_MAXIMA) return url;
    }
    throw new ErroClaro('A foto ficou pesada demais. Escolha outra.');
}

const emDias = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return diaLocal(d); };

const novoAviso = () => ({ modelo: 'titulo', fundo: 'lavanda', foto: null, titulo: '', texto: '', data: '', hora: '', link: '', ate: emDias(DURACAO_DIAS), destaque: false });

function formulario(a, esc, editando) {
    const opcao = (nome, valor, atual) => `<input type="radio" name="${nome}" value="${valor}" ${valor === atual ? 'checked' : ''}`;
    return `
        <form class="card g-novo f-corpo" id="formAviso" novalidate>
            <h2 class="grande" tabindex="-1">${editando ? 'Editar aviso' : 'Novo aviso'}</h2>
            <label class="e-campo"><span>Título</span><input name="titulo" type="text" maxlength="60" value="${esc(a.titulo)}" autocomplete="off"></label>
            <label class="e-campo"><span>Mensagem</span><textarea name="texto" rows="4" maxlength="400">${esc(a.texto)}</textarea></label>
            <label class="e-campo"><span>Data do evento<span data-opcional> (opcional)</span></span><input name="data" type="date" value="${esc(a.data ?? '')}"></label>
            <details class="mu-mais" ${editando ? 'open' : ''}>
                <summary>Mais opções</summary>
                <div>
                    <fieldset class="mu-campo"><legend>Modelo</legend>
                        <div class="mu-modelos">${Object.entries(MODELOS).map(([id, nome]) => `
                            <label class="mu-modelo">${opcao('modelo', id, a.modelo)}><i class="mu-mini mu-mini-${id}" aria-hidden="true">${MINIATURAS[id]}</i><span>${nome}</span></label>`).join('')}
                        </div>
                    </fieldset>
                    <fieldset class="mu-campo"><legend>Fundo</legend>
                        <div class="mu-fundos">
                            ${Object.entries(FUNDOS).map(([id, nome]) => `<label class="mu-cor" title="${nome}">${opcao('fundo', id, a.fundo)} aria-label="${nome}"><i class="fundo-${id}"></i></label>`).join('')}
                            <label class="mu-cor" title="Foto" data-com-foto hidden>${opcao('fundo', 'foto', a.fundo)} aria-label="Foto"><i><img alt=""></i></label>
                            <label class="mu-foto"><input type="file" name="arquivo" accept="image/jpeg,image/png,image/webp"><span>Escolher foto</span></label>
                        </div>
                        <p class="f-nota">A foto escurece um pouco para o texto continuar legível. Use só fotos de quem autorizou.</p>
                    </fieldset>
                    <div class="p-campos">
                        <label class="e-campo mu-meio"><span>Horário</span><input name="hora" type="time" value="${esc((a.hora ?? '').slice(0, 5))}"></label>
                        <label class="e-campo mu-meio"><span>Último dia no mural</span><input name="ate" type="date" min="${diaLocal()}" value="${esc(a.ate)}"></label>
                        <label class="e-campo p-inteiro"><span>Link</span><input name="link" type="url" inputmode="url" maxlength="500" value="${esc(a.link ?? '')}" placeholder="Ex.: endereço do formulário"></label>
                    </div>
                    <label class="p-autoriza"><input type="checkbox" name="destaque" ${a.destaque ? 'checked' : ''}> <span>Deixar em destaque no Início, no lugar do destaque atual</span></label>
                </div>
            </details>
            <p class="e-situacao" data-prazo></p>
            <p class="e-aviso erro" role="alert" hidden></p>
            <div class="acoes">
                <button class="btn" type="submit">${editando ? 'Salvar' : 'Publicar'}</button>
                ${editando ? '<button class="btn borda" type="button" data-cancelar>Cancelar</button>' : ''}
            </div>
        </form>`;
}

function linhaAviso(a, esc, principal) {
    const hoje = diaLocal();
    return `
        <details class="e-mes a-pessoa" data-aviso="${esc(a.id)}">
            <summary>
                <span class="a-nome">${esc(a.titulo)}<small>${publicadoEm(a.criado_em)}, por ${esc(a.autor)}</small></span>
                <span class="e-mes-conta">${principal ? '<b class="v-selo">Em destaque</b>' : ''}${a.ate < hoje ? 'Saiu' : 'Fica até'} ${a.ate < hoje ? `em ${diaCurto(a.ate)}` : diaCurto(a.ate)}</span>
            </summary>
            <div class="mu-acoes acoes">
                <button class="btn borda" type="button" data-editar>Editar</button>
                <button class="btn borda" type="button" data-apagar>Apagar</button>
            </div>
        </details>`;
}

export async function telaAvisos(ctx) {
    const { app, esc, api, estado, setCarregando, carregandoBotao, pararBotao } = ctx;
    const naTela = () => location.hash === '#/avisos';
    const abas = abasAdmin('Avisos', estado.acesso);
    setCarregando(abas);
    let falha = '';
    try {
        estado.avisos = await buscarAvisos(api);
    } catch (erro) {
        falha = blocoFalha('Não foi possível carregar os avisos.', erro);
    }
    // a pessoa pode ter saído da tela enquanto carregava
    if (!naTela()) return;

    app.innerHTML = `
        ${abas}
        <section class="e-topo-pagina col">
            <span class="tag">Administração</span>
            ${tituloComAjuda('Avisos', 'lideranca', 'avisos')}
            <p class="lead">O que você publicar aqui aparece no mural de todo mundo que tem conta no MAG Hub.</p>
        </section>
        ${falha || `
        <div class="m-tela">
        <div class="mu-publicar">
            <div id="caixaForm"></div>
            <aside class="mu-previa" aria-label="Como vai aparecer">
                <h2 class="e-secao-titulo">Como vai aparecer</h2>
                <div id="previa"></div>
            </aside>
        </div>
        <section class="a-lista" id="publicados" aria-label="Avisos publicados"></section>
        </div>`}`;
    if (falha) return ligarFalha(app, () => telaAvisos(ctx));

    let editando = null; // id do aviso aberto no formulário
    const caixa = app.querySelector('#caixaForm');
    const lista = app.querySelector('#publicados');

    const listar = () => {
        const noAr = noMural(estado.avisos);
        const fora = estado.avisos.filter((a) => !noAr.includes(a)).sort((x, y) => y.ate.localeCompare(x.ate));
        const bloco = (titulo, avisos) => (avisos.length ? `<h2 class="e-secao-titulo">${titulo}</h2>${avisos.map((a) => linhaAviso(a, esc, a === noAr[0])).join('')}` : '');
        lista.innerHTML = bloco('No mural agora', noAr) + bloco('Já saíram', fora);
    };
    /** Depois de gravar: relê do banco, sem perder o que está no formulário */
    const recarregar = async () => {
        esquecer('avisos');
        try {
            estado.avisos = await buscarAvisos(api);
        } catch (erro) {
            avisarErro(erro, { oque: 'Não foi possível atualizar a lista.', repetir: recarregar });
        }
        if (naTela()) listar();
    };

    function abrirForm(original = null) {
        const a = original ?? novoAviso();
        // criado aqui: tentar de novo depois de uma falha não publica duas vezes
        const id = original?.id ?? crypto.randomUUID();
        editando = original?.id ?? null;
        let foto = a.foto;
        let ateNaMao = !!original;
        caixa.innerHTML = formulario(a, esc, !!original);
        const form = caixa.querySelector('form');
        const campos = form.elements;
        const erro = form.querySelector('.e-aviso');
        const mostrarErro = (texto) => {
            erro.textContent = texto;
            erro.hidden = !texto;
        };
        const desenhar = () => {
            const comFoto = form.querySelector('[data-com-foto]');
            comFoto.hidden = !foto;
            if (foto) comFoto.querySelector('img').src = foto;
            form.querySelector('.mu-foto span').textContent = foto ? 'Trocar foto' : 'Escolher foto';
            const { titulo, texto, data, hora, link, modelo, fundo, ate } = Object.fromEntries(new FormData(form));
            // mesma regra de conferirAviso: o modelo com data e o horário precisam do dia
            campos.data.required = modelo === 'data' || !!hora;
            form.querySelector('[data-opcional]').hidden = campos.data.required;
            form.querySelector('[data-prazo]').textContent = ate ? `Fica no mural até ${diaCurto(ate)}.` : '';
            app.querySelector('#previa').innerHTML = cartaz({
                titulo: titulo.trim() || 'Título do aviso', texto, data, hora: data && hora, link: link.trim() && '#/avisos', modelo, fundo, foto: foto ?? '',
                criado_em: original?.criado_em ?? new Date().toISOString(),
            }, esc, { novo: !original }).replace(' target="_blank"', '');
        };
        desenhar();

        form.addEventListener('input', (e) => {
            mostrarErro('');
            if (e.target === campos.ate) ateNaMao = true;
            // o aviso de um evento fica até o dia dele, se a pessoa não escolher outro
            if (e.target === campos.data && !ateNaMao) campos.ate.value = campos.data.value >= diaLocal() ? campos.data.value : emDias(DURACAO_DIAS);
            desenhar();
        });
        campos.arquivo.addEventListener('change', async () => {
            const [arquivo] = campos.arquivo.files;
            if (!arquivo) return;
            const botao = form.querySelector('[type=submit]');
            botao.disabled = true; // publicar agora mandaria a foto anterior
            form.querySelector('.mu-foto span').textContent = 'Preparando…';
            try {
                foto = await fotoParaAviso(arquivo);
                campos.fundo.value = 'foto';
            } catch (err) {
                console.error(err);
                mostrarErro(`Não foi possível usar esta foto. ${err instanceof ErroClaro ? err.message : 'Escolha outra.'}`);
            } finally {
                campos.arquivo.value = '';
                botao.disabled = false;
                desenhar();
            }
        });
        form.querySelector('[data-cancelar]')?.addEventListener('click', () => abrirForm());

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const { aviso, erro: texto, campo } = conferirAviso(Object.fromEntries(new FormData(form)), foto);
            if (texto) {
                mostrarErro(texto);
                const mais = campos[campo].closest('details');
                if (mais) mais.open = true; // fechado, o campo não recebe o foco
                campos[campo].focus();
                return;
            }
            mostrarErro('');
            const botao = form.querySelector('[type=submit]');
            carregandoBotao(botao, original ? 'Salvando…' : 'Publicando…');
            form.inert = true;
            try {
                if (original) await api.editarAviso(id, aviso);
                else await api.publicarAviso({ ...aviso, id, autor: (estado.perfil?.nome || estado.usuario.name || 'Liderança').slice(0, 120) });
                avisar(original ? 'Aviso salvo.' : 'Aviso publicado no mural.', { tipo: 'ok' });
                await recarregar();
                if (naTela() && form.isConnected) abrirForm();
            } catch (err) {
                avisarErro(err, {
                    oque: 'Não foi possível salvar o aviso.', campo: mostrarErro,
                    repetir: () => form.isConnected && form.requestSubmit(), antesDeEntrar: 'O que você escreveu aqui vai ser perdido.',
                });
            } finally {
                form.inert = false;
                pararBotao(botao);
            }
        });
        if (original) {
            form.querySelector('h2').focus({ preventScroll: true });
            form.scrollIntoView({ block: 'start' });
        }
    }

    lista.addEventListener('click', async (e) => {
        const botao = e.target.closest('[data-editar], [data-apagar]');
        if (!botao) return;
        const aviso = estado.avisos.find((a) => a.id === botao.closest('[data-aviso]').dataset.aviso);
        const apagar = 'apagar' in botao.dataset;
        if (apagar && !confirmarNoBotao(botao, 'Toque de novo para apagar')) return;
        carregandoBotao(botao, apagar ? 'Apagando…' : 'Abrindo…');
        try {
            if (apagar) {
                await api.apagarAviso(aviso.id);
                if (naTela() && editando === aviso.id) abrirForm();
                await recarregar();
                return;
            }
            const foto = aviso.fundo === 'foto' ? (await api.carregarFotosAvisos([aviso.id]))[0]?.foto : null;
            if (naTela()) abrirForm({ ...aviso, foto });
        } catch (erro) {
            avisarErro(erro, { oque: apagar ? 'Não foi possível apagar o aviso.' : 'Não foi possível abrir o aviso.' });
        } finally {
            pararBotao(botao);
        }
    });

    listar();
    abrirForm();
}
