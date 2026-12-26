// O que cada perfil de acesso pode ver. Aqui é só a apresentação: quem barra de verdade é o banco
// (estudos.acessos e estudos.pode) e, nas fotos, o servidor da galeria.
export const PAPEIS = { integrante: 'Integrante', lider: 'Líder', admin: 'Admin', master: 'Master' };
export const FUNCIONALIDADES = { integrantes: 'Integrantes', feedbacks: 'Feedbacks', fotos: 'Fotos', avisos: 'Avisos', devocionais: 'Devocionais' };
export const SEM_ACESSO = { papel: 'integrante', permissoes: [], gcem: null };

const temTudo = (acesso) => ['admin', 'master'].includes(acesso?.papel);

/** Master e admin têm todas as funcionalidades; "acessos" (mudar o perfil dos outros) é só do master */
export function pode(acesso, funcionalidade) {
    if (funcionalidade === 'acessos') return acesso?.papel === 'master';
    return temTudo(acesso) || !!acesso?.permissoes?.includes(funcionalidade);
}

/** "Líder · Integrantes (Teens), Fotos" */
export function resumoAcesso({ papel, permissoes, gcem }) {
    if (temTudo({ papel })) return PAPEIS[papel];
    const nomes = Object.keys(FUNCIONALIDADES)
        .filter((f) => permissoes.includes(f))
        .map((f) => FUNCIONALIDADES[f] + (f === 'integrantes' && gcem ? ` (${gcem})` : ''));
    return [PAPEIS[papel], nomes.join(', ')].filter(Boolean).join(' · ');
}
