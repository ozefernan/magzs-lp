// Envio de muitas fotos: algumas ao mesmo tempo, guardando o que falhou para tentar de novo.

/**
 * Passa cada item por `preparar` (um por vez: abrir fotos grandes juntas pesa no celular) e por `enviar`
 * (até `juntos` ao mesmo tempo). Devolve [{ item, erro, preparo }] só com o que falhou, na ordem recebida.
 */
export async function enviarTodos(itens, { preparar, enviar, aoTerminar = () => {}, continuar = () => true, juntos = 3 }) {
    const falhas = [];
    let proximo = 0;
    let vez = Promise.resolve();
    const prepararNaVez = (item) => {
        const pronta = vez.then(() => preparar(item));
        vez = pronta.catch(() => {});
        return pronta;
    };
    const trabalhar = async () => {
        while (proximo < itens.length && continuar()) {
            const i = proximo++;
            let preparo = true;
            try {
                const pronto = await prepararNaVez(itens[i]);
                preparo = false;
                await enviar(itens[i], pronto);
            } catch (erro) {
                falhas.push({ i, item: itens[i], erro, preparo });
            }
            aoTerminar();
        }
    };
    await Promise.all(Array.from({ length: juntos }, trabalhar));
    return falhas.sort((a, b) => a.i - b.i).map(({ i, ...falha }) => falha);
}

/** O arquivo não serve (formato ou tamanho): tentar de novo daria no mesmo */
export const semConserto = ({ erro, preparo }) => preparo || erro?.status === 400 || erro?.status === 413;
