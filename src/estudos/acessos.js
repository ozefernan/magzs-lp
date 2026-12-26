// Perfis de acesso (#/acessos), só para o master: escolher o perfil de cada conta
// ou liberar funcionalidades uma a uma. O banco recusa a mudança de qualquer outra pessoa.
import { tituloComAjuda } from './ajuda.js';
import { avisarErro, blocoFalha, ligarFalha } from './avisos.js';
import { abasAdmin } from './admin.js';
import { PARTILHA_LIGADA } from './partilha-ligada.js';
import { FUNCIONALIDADES, PAPEIS, resumoAcesso } from './acesso.js';
import { buscarComMemoria, esquecer } from './memoria.js';
import { CELULAS } from './perfil.js';

export const buscarAcessos = (api) => buscarComMemoria('acessos', api.carregarAcessos);

const simplificar = (s) => (s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function formulario(p, esc) {
    if (p.papel === 'master') return '<p>O master vê tudo e é a única pessoa que muda os acessos.</p>';
    const papeis = Object.entries(PAPEIS).filter(([valor]) => valor !== 'master');
    return `
        <form class="c-form" novalidate>
            <div class="p-campos">
                <label class="e-campo"><span>Perfil</span>
                    <select name="papel">
                        ${papeis.map(([valor, nome]) => `<option value="${valor}" ${valor === p.papel ? 'selected' : ''}>${nome}</option>`).join('')}
                    </select>
                </label>
                <label class="e-campo" data-gcem><span>Vê integrantes de</span>
                    <select name="gcem">
                        <option value="todos">Todos os GCEMs</option>
                        ${CELULAS.map((c) => `<option ${c === p.gcem ? 'selected' : ''}>${c}</option>`).join('')}
                    </select>
                </label>
            </div>
            <div class="e-campo" role="group" aria-label="Funcionalidades liberadas">
                <span>Funcionalidades</span>
                <div class="p-chips">
                    ${Object.entries(FUNCIONALIDADES).filter(([valor]) => PARTILHA_LIGADA || valor !== 'devocionais').map(([valor, nome]) => `<label class="p-chip"><input type="checkbox" name="permissoes" value="${valor}"><span>${nome}</span></label>`).join('')}
                </div>
            </div>
            ${p.email_confirmado ? '' : '<p class="e-situacao">O e-mail desta conta não foi confirmado. Confira com a pessoa se a conta é dela antes de liberar.</p>'}
            <p class="e-aviso erro" role="alert" hidden></p>
            <p class="e-aviso ok" role="status" hidden>Acesso de ${esc(p.nome)} salvo. Vale na próxima vez que a pessoa abrir o MAG Hub.</p>
            <div class="acoes"><button class="btn" type="submit">Salvar acesso</button></div>
        </form>`;
}

function ligarFormulario(bloco, p, { api, carregandoBotao, pararBotao }) {
    const form = bloco.querySelector('form');
    if (!form) return;
    const { papel, gcem } = form.elements;
    const caixas = [...form.querySelectorAll('[name=permissoes]')];
    const campoGcem = form.querySelector('[data-gcem]');
    const [erro, ok] = form.querySelectorAll('.e-aviso');
    let marcadas = new Set(p.permissoes);

    const desenhar = () => {
        const admin = papel.value === 'admin';
        for (const c of caixas) {
            c.checked = admin || marcadas.has(c.value);
            c.disabled = admin;
        }
        campoGcem.hidden = admin || !marcadas.has('integrantes');
    };
    desenhar();

    papel.addEventListener('change', () => {
        // o líder começa vendo os integrantes do próprio GCEM; dá para mudar antes de salvar
        if (papel.value === 'lider' && !marcadas.size) {
            marcadas.add('integrantes');
            if (CELULAS.includes(p.celula)) gcem.value = p.celula;
        }
        desenhar();
    });
    for (const c of caixas) c.addEventListener('change', () => {
        marcadas[c.checked ? 'add' : 'delete'](c.value);
        desenhar();
    });
    form.addEventListener('change', () => { ok.hidden = true; });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const admin = papel.value === 'admin';
        const novo = {
            papel: papel.value,
            permissoes: admin ? [] : [...marcadas],
            gcem: admin || !marcadas.has('integrantes') || gcem.value === 'todos' ? null : gcem.value,
        };
        const botao = form.querySelector('[type=submit]');
        erro.hidden = ok.hidden = true;
        carregandoBotao(botao, 'Salvando…');
        form.inert = true;
        try {
            await api.salvarAcesso(p.user_id, novo);
            esquecer('acessos');
            bloco.querySelector('.e-mes-conta').textContent = resumoAcesso(novo);
            marcadas = new Set(novo.permissoes);
            ok.hidden = false;
        } catch (err) {
            avisarErro(err, {
                oque: `Não foi possível salvar o acesso de ${p.nome}.`,
                campo: (texto) => {
                    erro.textContent = texto;
                    erro.hidden = false;
                },
                repetir: () => form.requestSubmit(),
            });
        } finally {
            form.inert = false;
            pararBotao(botao);
        }
    });
}

export async function telaAcessos(ctx) {
    const { app, esc, estado, api, setCarregando } = ctx;
    const abas = abasAdmin('Acessos', estado.acesso);
    setCarregando(abas);
    let pessoas = [];
    let falha = '';
    try {
        pessoas = await buscarAcessos(api);
    } catch (erro) {
        falha = blocoFalha('Não foi possível carregar os acessos.', erro);
    }
    // a pessoa pode ter saído da tela enquanto carregava
    if (location.hash !== '#/acessos') return;

    app.innerHTML = `
        ${abas}
        <section class="e-topo-pagina col">
            <span class="tag">Administração</span>
            ${tituloComAjuda('Acessos', 'lideranca', 'acessos')}
            <p class="lead">Escolha o perfil de cada pessoa ou libere só aquilo de que ela precisa. O Admin vê tudo, menos esta
            tela. O Líder e o Integrante veem apenas as funcionalidades marcadas.</p>
        </section>
        ${falha ? falha : `
        <div class="m-tela">
        <label class="e-campo"><span>Buscar</span><input id="busca" type="search" placeholder="Nome ou e-mail"></label>
        <section class="a-lista" aria-label="Contas">
            ${pessoas.map((p, i) => `
            <details class="e-mes a-pessoa" data-i="${i}">
                <summary>
                    <span class="a-nome">${esc(p.nome)}<small>${esc([p.email, p.celula].filter(Boolean).join(' · '))}</small></span>
                    <span class="e-mes-conta">${esc(resumoAcesso(p))}</span>
                </summary>
                <div class="c-corpo">${formulario(p, esc)}</div>
            </details>`).join('')}
            <p class="e-situacao" id="ninguem" role="status" hidden>Ninguém encontrado com essa busca.</p>
        </section>
        </div>`}`;
    if (falha) return ligarFalha(app, () => telaAcessos(ctx));

    const blocos = [...app.querySelectorAll('[data-i]')];
    blocos.forEach((bloco) => ligarFormulario(bloco, pessoas[bloco.dataset.i], ctx));
    // esconde em vez de redesenhar, para não perder uma escolha ainda não salva
    app.querySelector('#busca').addEventListener('input', (e) => {
        const termo = simplificar(e.target.value.trim());
        for (const bloco of blocos) {
            const p = pessoas[bloco.dataset.i];
            bloco.hidden = !simplificar(`${p.nome} ${p.email}`).includes(termo);
        }
        app.querySelector('#ninguem').hidden = blocos.some((b) => !b.hidden);
    });
}
