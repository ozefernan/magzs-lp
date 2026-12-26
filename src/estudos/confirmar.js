/** Apagar pede um segundo toque no mesmo botão, dentro de 4 segundos */
export function confirmarNoBotao(botao, texto) {
    if (botao.dataset.certeza) return true;
    const original = botao.textContent;
    botao.dataset.certeza = '1';
    botao.textContent = texto;
    setTimeout(() => {
        if (botao.disabled) return;
        delete botao.dataset.certeza;
        botao.textContent = original;
    }, 4000);
    return false;
}
