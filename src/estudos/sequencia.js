// Sequência de dias do plano. Conta o dia do plano lido, não a data em que a
// pessoa marcou: por isso ler o que ficou para trás emenda a sequência de novo.

/** Até quantos dias perdidos vale convidar a recuperar; acima disso, só desanima */
export const MAX_RECUPERAR = 7;

/**
 * feitos: Set com os dias lidos (texto); hoje: dia do plano (0 = não começou).
 * dias: seguidos até hoje (ou até ontem, se hoje ainda não leu).
 * faltam: dias perdidos logo antes da sequência, do mais antigo ao mais novo.
 * recuperada: quantos dias seguidos ela terá ao ler os que faltam.
 */
export function calcularSequencia(feitos, hoje) {
    const lido = (n) => feitos.has(String(n));
    const leuHoje = hoje > 0 && lido(hoje);
    let n = leuHoje ? hoje : hoje - 1;
    let dias = 0;
    for (; n >= 1 && lido(n); n -= 1) dias += 1;
    const faltam = [];
    for (; n >= 1 && !lido(n); n -= 1) faltam.unshift(n);
    let antes = 0;
    for (; n >= 1 && lido(n); n -= 1) antes += 1;
    return { dias, leuHoje, faltam, antes, recuperada: dias + faltam.length + antes };
}

/** Os 7 dias mostrados no painel: a primeira semana do plano ou os últimos 7 dias */
export function semanaDe(hoje) {
    const primeiro = Math.max(1, hoje - 6);
    return Array.from({ length: 7 }, (_, i) => primeiro + i);
}
