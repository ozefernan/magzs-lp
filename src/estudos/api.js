import { createClient } from '@neon/neon-js';
import { NEON_DATABASE_URL, SCHEMA } from './config.js';

export const client = createClient(NEON_DATABASE_URL);
const db = () => client.schema(SCHEMA);

// ---------- Autenticação ----------

export async function sessaoAtual() {
    try {
        const { data } = await client.auth.getSession();
        return data?.session ? data.user : null;
    } catch {
        return null;
    }
}

export async function entrar(email, senha) {
    const { data } = await client.auth.signIn.email({ email, password: senha });
    return data?.user;
}

export async function cadastrar(nome, email, senha) {
    const { data } = await client.auth.signUp.email({ name: nome, email, password: senha });
    return data?.user;
}

export async function entrarComGoogle() {
    await client.auth.signIn.social({
        provider: 'google',
        callbackURL: `${location.origin}/estudos/`,
    });
}

export async function sair() {
    await client.auth.signOut();
}

export async function pedirNovaSenha(email) {
    await client.auth.requestPasswordReset({
        email,
        redirectTo: `${location.origin}/estudos/`,
    });
}

export async function definirNovaSenha(token, novaSenha) {
    await client.auth.resetPassword({ token, newPassword: novaSenha });
}

// ---------- Progresso ----------

function checar({ data, error }) {
    if (error) throw new Error(error.message || 'Erro ao falar com o servidor');
    return data;
}

/** Retorna { inscricoes: {slug: iniciado_em}, progresso: {slug: Set(itens)} } */
export async function carregarProgresso(userId) {
    // filtra pelo próprio usuário: admins também podem ler o progresso dos outros
    const [insc, prog] = await Promise.all([
        db().from('inscricoes').select('estudo, iniciado_em').eq('user_id', userId),
        db().from('progresso').select('estudo, item').eq('user_id', userId),
    ]);
    const inscricoes = {};
    for (const r of checar(insc)) inscricoes[r.estudo] = r.iniciado_em;
    const progresso = {};
    for (const r of checar(prog)) (progresso[r.estudo] ??= new Set()).add(r.item);
    return { inscricoes, progresso };
}

export async function iniciarEstudo(slug) {
    const res = await db().from('inscricoes').insert({ estudo: slug }).select('iniciado_em');
    return checar(res)?.[0]?.iniciado_em;
}

export async function marcarItem(slug, item, concluido) {
    if (concluido) {
        checar(await db().from('progresso').upsert({ estudo: slug, item: String(item) }, { ignoreDuplicates: true }));
    } else {
        checar(
            await db().from('progresso').delete().eq('estudo', slug).eq('item', String(item))
        );
    }
}

// ---------- Anotações (respostas e notas pessoais dos cadernos) ----------

/** Retorna { campo: texto } das anotações do usuário nesse estudo */
export async function carregarAnotacoes(userId, slug) {
    const linhas = checar(
        await db().from('anotacoes').select('campo, texto').eq('user_id', userId).eq('estudo', slug)
    );
    return Object.fromEntries(linhas.map((r) => [r.campo, r.texto]));
}

export async function salvarAnotacao(slug, campo, texto) {
    checar(
        await db()
            .from('anotacoes')
            .upsert(
                { estudo: slug, campo, texto, atualizado_em: new Date().toISOString() },
                { onConflict: 'user_id,estudo,campo' }
            )
    );
}
