// ============================================
// Encontro: 1º e 3º sábado do mês, às 18h (horário de Brasília, UTC-3).
// Nas semanas que intercalam (2ª e 4ª) acontecem os GCEMs.
// ============================================
const ENCONTRO = { diaSemana: 6, semanas: [1, 3], hora: 18, minuto: 0, duracaoMin: 180 };
// Férias: deixe vazio enquanto a data de volta não estiver definida (o site e o Início do MAG Hub mostram "Em férias").
// Quando definir, coloque a data do primeiro sábado, ex.: '2027-02-06', e a contagem volta no card do site e a data aparece no MAG Hub. O painel do líder (#/gcem) também passa a pedir a presença dos GCEMs a partir dela.
// Os avisos de "volta em fevereiro" da faixa, da agenda e do contato são fixos: troque no index.html.
export const RETORNO = '';
const FUSO_SP_MIN = -3 * 60;

/** É dia de MAG? (sábado da 1ª ou 3ª semana do mês) */
const ehDiaDeMag = (d) => d.getUTCDay() === ENCONTRO.diaSemana && ENCONTRO.semanas.includes(Math.ceil(d.getUTCDate() / 7));

/** Próximo encontro (ou o que está acontecendo agora) como Date em UTC. */
export function proximoEncontro(agora = new Date()) {
    // "agora" no relógio de São Paulo, representado em UTC
    const sp = new Date(agora.getTime() + FUSO_SP_MIN * 60000);
    const alvo = new Date(Date.UTC(sp.getUTCFullYear(), sp.getUTCMonth(), sp.getUTCDate(), ENCONTRO.hora, ENCONTRO.minuto));
    // anda dia a dia até o próximo sábado de MAG que ainda não terminou
    while (!ehDiaDeMag(alvo) || alvo.getTime() + ENCONTRO.duracaoMin * 60000 <= sp.getTime()) {
        alvo.setUTCDate(alvo.getUTCDate() + 1);
    }
    // volta para UTC real
    return { inicio: new Date(alvo.getTime() - FUSO_SP_MIN * 60000), sp: alvo };
}

/** Próximo sábado de MAG, contando as férias, no relógio de São Paulo; null enquanto a volta não tem data */
export function proximoMag(agora = new Date(), retorno = RETORNO) {
    if (!retorno) return null;
    const volta = new Date(`${retorno}T00:00:00-03:00`);
    return proximoEncontro(agora < volta ? volta : agora).sp;
}

/** As férias já acabaram? */
export const voltouDasFerias = (agora = new Date(), retorno = RETORNO) => !!retorno && agora >= new Date(`${retorno}T00:00:00-03:00`);

/** Os últimos dias de GCEM (2º e 4º sábado) desde a volta, contando hoje: ['2027-02-13', ...], do mais antigo ao mais novo */
export function diasDeGcem(quantos, agora = new Date(), retorno = RETORNO) {
    const dias = [];
    if (!voltouDasFerias(agora, retorno)) return dias;
    const d = new Date(agora.getTime() + FUSO_SP_MIN * 60000);
    for (; dias.length < quantos && d.toISOString().slice(0, 10) >= retorno; d.setUTCDate(d.getUTCDate() - 1)) {
        if (d.getUTCDay() === ENCONTRO.diaSemana && [2, 4].includes(Math.ceil(d.getUTCDate() / 7))) dias.unshift(d.toISOString().slice(0, 10));
    }
    return dias;
}
