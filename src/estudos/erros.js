// Traduz qualquer falha (rede, login do Neon, banco, galeria) para um texto que a pessoa entende.
// O texto original, quase sempre em inglês, vai só para o console.

/** Erro com texto já escrito para a pessoa ler */
export class ErroClaro extends Error {}

const SITE = 'www.magzs.com.br';

// o que a pessoa pode corrigir: o texto fica no formulário, perto dos campos
const DADOS = {
    invalid_credentials: 'E-mail ou senha incorretos.',
    user_not_found: 'E-mail ou senha incorretos.',
    user_already_exists: 'Já existe uma conta com esse e-mail. Tente entrar.',
    email_exists: 'Já existe uma conta com esse e-mail. Tente entrar.',
    weak_password: 'Escolha uma senha mais forte, com pelo menos 8 caracteres.',
    email_address_invalid: 'E-mail inválido.',
    email_not_confirmed: 'Confirme seu e-mail antes de entrar. Procure a mensagem do MAG na sua caixa de entrada.',
};
// bad_jwt e session_*: login do Neon; PGRST30x: token recusado pelo banco
const SESSAO = /^(bad_jwt|session_expired|session_not_found|PGRST30[0-3])$/;
const LIMITE = /^over_/;
// cada navegador tem um texto: Safari, Chrome, Firefox e o iPhone quando a conexão cai no meio
const REDE = /load failed|failed to fetch|networkerror|network connection was lost|network error|internet connection appears to be offline/i;

/**
 * tipo: 'rede', 'servidor' e 'limite' (vale tentar de novo), 'sessao' (precisa entrar de novo),
 * 'permissao' ou 'dado' (a pessoa corrige). `onde` só muda nos testes.
 */
export function explicarErro(erro, onde = { online: globalThis.navigator?.onLine, host: globalThis.location?.hostname }) {
    const { code = '', status, message = '' } = erro ?? {};
    if (erro instanceof ErroClaro) return { tipo: 'dado', texto: message };
    if (REDE.test(message)) {
        if (onde.online === false) return { tipo: 'rede', texto: 'Você está sem internet. Confira a conexão.' };
        // o Neon só aceita o endereço oficial; em uma prévia da Vercel o navegador bloqueia a resposta
        if (onde.host?.endsWith('.vercel.app')) return { tipo: 'rede', texto: `Este endereço é uma prévia e pode não ter login. Use ${SITE}.` };
        return { tipo: 'rede', texto: 'A conexão falhou. Confira sua internet.' };
    }
    if (erro?.name === 'TimeoutError') return { tipo: 'rede', texto: 'O servidor demorou para responder. Confira sua internet.' };
    if (SESSAO.test(code) || /AuthApiError.*(session|token)/i.test(message)) return { tipo: 'sessao', texto: 'Sua sessão terminou. Entre de novo para continuar.' };
    if (LIMITE.test(code) || status === 429) return { tipo: 'limite', texto: 'Muitas tentativas seguidas. Espere um minuto.' };
    if (Object.hasOwn(DADOS, code)) return { tipo: 'dado', texto: DADOS[code] };
    if (/already exists/i.test(message)) return { tipo: 'dado', texto: DADOS.user_already_exists };
    // avisos das nossas funções no banco, já em português
    if (code === '22023') return { tipo: 'dado', texto: message };
    if (code === '42501' && !/^(permission denied|new row violates)/.test(message)) return { tipo: 'permissao', texto: message };
    if (code === '42501') return { tipo: 'permissao', texto: 'Sua conta não tem permissão para isso. Se ela mudou há pouco, saia e entre de novo.' };
    return { tipo: 'servidor', texto: 'Algo deu errado do nosso lado.' };
}

export const mensagemErro = (erro) => explicarErro(erro).texto;

const PRAZO = 20_000;

/** Sem resposta no prazo, vira falha: a pessoa não fica presa no "carregando" */
export function comPrazo(promessa, ms = PRAZO) {
    let relogio;
    const limite = new Promise((_, recusar) => {
        relogio = setTimeout(() => recusar(new DOMException('sem resposta no prazo', 'TimeoutError')), ms);
    });
    return Promise.race([promessa, limite]).finally(() => clearTimeout(relogio));
}

/**
 * Para o que pode ser pedido duas vezes sem efeito colateral (leituras e o login):
 * se a conexão falhar, tenta mais uma vez antes de incomodar a pessoa.
 */
export async function insistir(pedir, { espera = 800, prazo = PRAZO } = {}) {
    try {
        return await comPrazo(pedir(), prazo);
    } catch (erro) {
        if (!REDE.test(erro?.message ?? '')) throw erro;
        await new Promise((r) => setTimeout(r, espera));
        return comPrazo(pedir(), prazo);
    }
}
