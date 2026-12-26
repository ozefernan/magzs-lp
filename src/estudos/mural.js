// Mural (#/mural e o destaque do Início): os avisos que a liderança publica em #/avisos (publicar.js).
import { blocoFalha, ligarFalha } from './avisos.js';
import { buscarComMemoria } from './memoria.js';

const DIA_MS = 86400000;
const MES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

// estes ids ficam salvos no banco: só mudar junto com ele
export const MODELOS = { data: 'Data grande', titulo: 'Título grande', recado: 'Recado' };
export const FUNDOS = { lavanda: 'Lavanda', violeta: 'Violeta', claro: 'Claro', noite: 'Roxo escuro', escuro: 'Preto' };

const dois = (n) => String(n).padStart(2, '0');
const paraData = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); };
/** AAAA-MM-DD no horário local */
export const diaLocal = (d = new Date()) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
/** "2027-02-06" → "06/02" */
export const diaCurto = (iso) => iso.split('-').slice(1).reverse().join('/');
/** "19:30:00" → "19h30" */
export const horaCurta = (hora) => { const [h, m] = hora.split(':'); return `${Number(h)}h${m === '00' ? '' : m}`; };

/** "Hoje", "Ontem" ou "Há 3 dias" */
export function publicadoEm(iso, agora = new Date()) {
    const dias = Math.max(0, Math.round((paraData(diaLocal(agora)) - paraData(diaLocal(new Date(iso)))) / DIA_MS));
    return dias === 0 ? 'Hoje' : dias === 1 ? 'Ontem' : `Há ${dias} dias`;
}

/** Os que estão no mural hoje: o destaque, os próximos encontros por data e depois os recados mais novos */
export function noMural(avisos, agora = new Date()) {
    const hoje = diaLocal(agora);
    const vemAi = (a) => a.data >= hoje;
    return avisos
        .filter((a) => a.ate >= hoje)
        .sort((x, y) =>
            y.destaque - x.destaque
            || vemAi(y) - vemAi(x)
            || (vemAi(x) && (x.data.localeCompare(y.data) || (x.hora ?? '').localeCompare(y.hora ?? '')))
            || y.criado_em.localeCompare(x.criado_em));
}

// Até onde a pessoa já viu fica na conta, junto das anotações dela (não mudar estes nomes):
// é o criado_em do aviso mais novo que estava no mural na última visita.
const NA_CONTA = 'mural';
const VISTO = 'visto';
export const carregarVisto = async (api, userId) => (await api.carregarAnotacoes(userId, NA_CONTA))[VISTO] ?? '';

/** visto null: não deu para saber, então nada aparece como novo */
const ehNovo = (a, visto) => visto !== null && a.criado_em > visto;

/** Tem aviso que a pessoa ainda não viu? Acende o ponto no Início do menu */
export const temAvisoNovo = ({ avisos, muralVisto }) => noMural(avisos).some((a) => ehNovo(a, muralVisto));

/** Abriu o mural: os avisos de agora contam como vistos e o ponto do menu some */
function marcarVisto(avisos, { api, estado }) {
    const maisNovo = avisos.map((a) => a.criado_em).sort().at(-1);
    if (!maisNovo || estado.muralVisto === null || maisNovo <= estado.muralVisto) return;
    estado.muralVisto = maisNovo;
    document.querySelectorAll('.h-ponto').forEach((ponto) => ponto.remove());
    // se falhar, o ponto volta na próxima visita
    api.salvarAnotacao(NA_CONTA, VISTO, maisNovo).catch((erro) => console.error(erro));
}

export const buscarAvisos = (api) => buscarComMemoria('avisos', api.carregarAvisos);

// ---------- Cartaz ----------

// as fotos pesam: chegam depois do texto e ficam guardadas enquanto a página está aberta
const fotos = new Map(); // "id|atualizado_em" -> data URL
const chaveFoto = (a) => `${a.id}|${a.atualizado_em}`;

/** Um cartaz do mural. O modelo diz o que fica grande; o fundo é uma das cores ou a foto. Com href, o cartaz todo é um link. */
export function cartaz(a, esc, { destaque = false, nivel = 'h3', href = '', novo = false } = {}) {
    const d = a.data && paraData(a.data);
    const modelo = a.modelo === 'data' && !d ? 'titulo' : a.modelo;
    const hora = a.hora ? ` ${horaCurta(a.hora)}` : '';
    const quando = d ? `${modelo === 'data' ? '' : `${diaCurto(a.data)} · `}${SEMANA[d.getDay()]}${hora}` : publicadoEm(a.criado_em);
    const foto = a.fundo === 'foto' && (a.foto ?? fotos.get(chaveFoto(a)));
    // a palavra mais comprida limita o tamanho da letra, para nenhuma quebrar no meio
    const maior = Math.max(6, ...a.titulo.split(/\s+/).map((p) => p.length));
    return `
        <${href ? `a href="${esc(href)}"` : 'article'} class="mk mk-${esc(modelo)} fundo-${esc(a.fundo)}${destaque ? ' mk-destaque' : ''}" style="--maior: ${maior}">
            ${a.fundo === 'foto' ? `<img class="mk-foto" ${foto ? `src="${esc(foto)}"` : `data-foto="${esc(a.id)}"`} alt="">` : ''}
            <span class="mk-topo">${quando}${novo ? '<b class="mk-novo">Novo</b>' : ''}</span>
            ${modelo === 'data' ? `<span class="mk-data-num"><b>${dois(d.getDate())}</b>${MES[d.getMonth()]}</span>` : ''}
            <${nivel} class="mk-nome">${esc(a.titulo)}</${nivel}>
            ${a.texto && !href ? `<p>${esc(a.texto)}</p>` : ''}
            ${a.link && !href ? `<a class="mk-link" href="${esc(a.link)}" target="_blank" rel="noopener">Saiba mais →</a>` : ''}
        </${href ? 'a' : 'article'}>`;
}

/** Busca as fotos dos cartazes que estão à vista. Sem elas o cartaz fica com o fundo escuro, ainda legível */
export async function mostrarFotos(app, avisos, api) {
    const vazias = [...app.querySelectorAll('img[data-foto]')].filter((img) => img.offsetParent);
    if (!vazias.length) return;
    try {
        for (const { id, foto } of await api.carregarFotosAvisos([...new Set(vazias.map((img) => img.dataset.foto))])) {
            const aviso = avisos.find((a) => a.id === id);
            if (!aviso || !foto) continue;
            fotos.set(chaveFoto(aviso), foto);
            // a tela pode ter sido redesenhada durante a espera
            app.querySelectorAll(`img[data-foto="${CSS.escape(id)}"]`).forEach((img) => {
                img.src = foto;
                img.removeAttribute('data-foto');
            });
        }
    } catch (erro) {
        console.error(erro);
    }
}

// ---------- Telas ----------

/** Bloco do Início: o aviso em destaque e, ao lado (ou embaixo, no celular), os próximos. Sem aviso, não aparece */
export function blocoMural([primeiro, ...outros], esc, visto = null) {
    if (!primeiro) return '';
    return `
        <section class="i-mural" aria-label="Mural">
            ${cartaz(primeiro, esc, { destaque: true, nivel: 'h2', novo: ehNovo(primeiro, visto) })}
            <div class="i-carrossel" role="group" aria-label="Mais avisos">
                ${outros.slice(0, 5).map((a) => cartaz(a, esc, { href: '#/mural', novo: ehNovo(a, visto) })).join('')}
                <a class="i-todos" href="#/mural">Ver o mural →</a>
            </div>
            <ul class="i-mural-lista">
                ${outros.slice(0, 3).map((a) => `<li><a href="#/mural"><b>${esc(a.titulo)}</b><small>${a.data ? `${diaCurto(a.data)}${a.hora ? ` · ${horaCurta(a.hora)}` : ''}` : publicadoEm(a.criado_em)}</small></a></li>`).join('')}
                <li><a class="mais" href="#/mural">Ver o mural →</a></li>
            </ul>
        </section>`;
}

/** Mural completo: "Vem aí", por data, e "Recados" */
export async function telaMural(ctx) {
    const { app, esc, api, estado, setCarregando, voltar } = ctx;
    const topo = voltar();
    setCarregando(topo);
    let falha = '';
    try {
        estado.avisos = await buscarAvisos(api);
    } catch (erro) {
        falha = blocoFalha('Não foi possível carregar o mural.', erro);
    }
    // a pessoa pode ter saído da tela enquanto carregava
    if (location.hash !== '#/mural') return;

    const avisos = noMural(estado.avisos);
    const hoje = diaLocal();
    const vemAi = avisos.filter((a) => a.data >= hoje).sort((x, y) => x.data.localeCompare(y.data));
    const recados = avisos.filter((a) => !(a.data >= hoje));
    const parte = (id, titulo, lista, comDestaque) => (lista.length ? `
        <section class="mk-parte" aria-labelledby="${id}">
            <h2 class="e-secao-titulo" id="${id}">${titulo}</h2>
            <div class="mk-grade${comDestaque ? ' mk-agenda' : ''}">${lista.map((a, i) => cartaz(a, esc, { destaque: comDestaque && i === 0, novo: ehNovo(a, estado.muralVisto) })).join('')}</div>
        </section>` : '');
    app.innerHTML = `
        ${topo}
        <section class="e-topo-pagina col">
            <span class="tag">Mural</span>
            <h1 class="titulo">O que está <span class="o">rolando</span></h1>
        </section>
        ${falha || (avisos.length ? parte('vemAi', 'Vem aí', vemAi, true) + parte('recados', 'Recados', recados, false) : `
        <div class="card tracejado e-vazio">
            <h2 class="grande">Nada no mural por enquanto</h2>
            <p>Quando a liderança publicar um aviso, ele aparece aqui e no Início.</p>
        </div>`)}`;
    if (falha) return ligarFalha(app, () => telaMural(ctx));
    marcarVisto(avisos, ctx);
    mostrarFotos(app, avisos, api);
}
