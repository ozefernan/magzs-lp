// Memória curta para dados buscados antes da hora (quando a pessoa encosta no link).
// Fica só nesta aba, vale por 1 minuto e é apagada ao sair da conta.
const VALIDADE = 60_000;
const guardados = new Map(); // chave -> { em, promessa }

/** Devolve a busca recente (ou em andamento) dessa chave, ou começa uma nova. */
export function buscarComMemoria(chave, buscar) {
    const guardado = guardados.get(chave);
    if (guardado && Date.now() - guardado.em < VALIDADE) return guardado.promessa;
    const novo = { em: Date.now(), promessa: buscar() };
    guardados.set(chave, novo);
    // falha não fica guardada: a próxima tentativa busca de novo
    novo.promessa.catch(() => {
        if (guardados.get(chave) === novo) guardados.delete(chave);
    });
    return novo.promessa;
}

export const esquecer = (chave) => guardados.delete(chave);
export const limparMemoria = () => guardados.clear();
