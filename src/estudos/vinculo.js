// Pré-cadastro: nome, GCEM, nascimento e WhatsApp de quem a liderança já conhece, antes de a pessoa criar a conta.
// O site só sugere contas parecidas; quem confirma que é a mesma pessoa é o master
// (o banco recusa os outros), porque dado igual não prova quem criou a conta.
import { avisarErro } from './avisos.js';
import { esquecer } from './memoria.js';
import { mascaraTelefone } from './mascaras.js';

const LIGACOES = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);
const palavras = (nome) =>
    (nome || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9]+/).filter((p) => p && !LIGACOES.has(p));

/** Mesmo primeiro nome e pelo menos um sobrenome em comum */
export function nomeParecido(a, b) {
    const [primeiroA, ...restoA] = palavras(a);
    const [primeiroB, ...restoB] = palavras(b);
    return !!primeiroA && primeiroA === primeiroB && restoA.some((p) => restoB.includes(p));
}

/**
 * Junta cadastros e pré-cadastros em uma lista só, sem repetir quem já foi vinculado.
 * conta: 'completa' (fez o cadastro), 'criada' (vinculada, falta o cadastro) ou 'nao'.
 */
export function mesclar(pessoas, preCadastros) {
    const comCadastro = new Map(pessoas.map((p) => [p.user_id, { ...p, conta: 'completa' }]));
    const outros = [];
    for (const pre of preCadastros) {
        const pessoa = pre.user_id && comCadastro.get(pre.user_id);
        if (pessoa) pessoa.pre = pre;
        else outros.push({ ...pre, whatsapp: mascaraTelefone(pre.whatsapp), estudos: {}, ultimo: null, conta: pre.user_id ? 'criada' : 'nao', pre });
    }
    return [...comCadastro.values(), ...outros];
}

const fone = (numero) => (numero || '').replace(/\D/g, '').slice(-11);

/** Nome parecido, mesmo WhatsApp, ou mesmo primeiro nome e nascimento */
export function parecida(pre, conta) {
    return nomeParecido(pre.nome, conta.nome)
        || (fone(pre.whatsapp).length >= 10 && fone(pre.whatsapp) === fone(conta.whatsapp))
        || (!!pre.nascimento && pre.nascimento === conta.nascimento && palavras(pre.nome)[0] === palavras(conta.nome)[0]);
}

/** Põe em cada pessoa sem conta as contas livres parecidas (p.parecidas) */
export function sugerir(pessoas, contas) {
    const usadas = new Set(pessoas.map((p) => p.pre?.user_id).filter(Boolean));
    // WhatsApp e nascimento só existem para quem já fez o cadastro
    const cadastros = new Map(pessoas.filter((p) => p.conta === 'completa').map((p) => [p.user_id, p]));
    const livres = contas.filter((c) => !usadas.has(c.user_id)).map((c) => {
        const { whatsapp, nascimento } = cadastros.get(c.user_id) ?? {};
        return { ...c, whatsapp, nascimento };
    });
    for (const p of pessoas) if (p.conta === 'nao') p.parecidas = livres.filter((c) => parecida(p, c));
    return livres;
}

/** Filtro "Conta" da lista: valor -> [nome, quem entra] */
export const FILTROS = {
    com: ['Com conta', (p) => p.conta !== 'nao'],
    criada: ['Falta o cadastro', (p) => p.conta === 'criada'],
    nao: ['Sem conta', (p) => p.conta === 'nao'],
    confirmar: ['Para confirmar', (p) => !!p.parecidas?.length],
};

/** Parte de baixo de cada pessoa, só para o master: vincular a uma conta ou desfazer */
export function blocoVinculo(p, livres, esc) {
    if (!p.pre) return '';
    const rodape = '<p class="e-aviso erro" role="alert" hidden></p>';
    if (p.pre.user_id) {
        return `
            <div class="v-vinculo">
                <p>Conta vinculada ao pré-cadastro de ${esc(p.pre.nome)}${p.pre.celula ? ` (${esc(p.pre.celula)})` : ''}.</p>
                <button class="btn borda" type="button" data-vincular="">Desfazer vínculo</button>
                ${rodape}
            </div>`;
    }
    if (!livres.length) return '';
    const opcao = (c) => `<option value="${esc(c.user_id)}">${esc([c.nome, c.email, c.email_confirmado ? '' : 'e-mail não confirmado'].filter(Boolean).join(' · '))}</option>`;
    const outras = livres.filter((c) => !p.parecidas.includes(c));
    return `
        <div class="v-vinculo">
            <label class="e-campo"><span>Conta desta pessoa</span>
                <select>
                    <option value="">Escolha a conta</option>
                    ${p.parecidas.length ? `<optgroup label="Contas parecidas">${p.parecidas.map(opcao).join('')}</optgroup>` : ''}
                    ${outras.length ? `<optgroup label="Outras contas">${outras.map(opcao).join('')}</optgroup>` : ''}
                </select>
            </label>
            <p class="f-nota">Dados parecidos não garantem que é a mesma pessoa. Confira o e-mail com ela antes de vincular.</p>
            <button class="btn" type="button" data-vincular="1">Vincular conta</button>
            ${rodape}
        </div>`;
}

/** Trata o toque nos botões do bloco; aoSalvar redesenha a tela com os dados novos */
export async function aoTocarVinculo(botao, pessoa, { api, carregandoBotao, pararBotao }, aoSalvar) {
    const bloco = botao.closest('.v-vinculo');
    const erro = bloco.querySelector('[role=alert]');
    const conta = botao.dataset.vincular ? bloco.querySelector('select').value : null;
    erro.hidden = conta !== '';
    if (conta === '') {
        erro.textContent = 'Escolha a conta desta pessoa.';
        return;
    }
    carregandoBotao(botao, conta ? 'Vinculando…' : 'Desfazendo…');
    try {
        await api.vincularConta(pessoa.pre.id, conta);
    } catch (err) {
        pararBotao(botao);
        avisarErro(err, {
            oque: 'Não foi possível salvar o vínculo.',
            campo: (texto) => {
                erro.textContent = texto;
                erro.hidden = false;
            },
            repetir: () => botao.click(),
        });
        return;
    }
    esquecer('integrantes');
    await aoSalvar();
}
