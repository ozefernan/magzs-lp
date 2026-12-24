// Abrir e fechar janelas com a mesma animação no site inteiro. A entrada é só CSS e vale para todo
// <dialog> (fim do main.css); a saída precisa esperar a animação antes de fechar.

/** Anima a saída e só então fecha. fim: o que esconde a janela, quando ela não é um <dialog>. */
export async function fecharJanela(janela, fim = () => janela.close()) {
    if (janela.classList.contains('fechando')) return;
    janela.classList.add('fechando');
    await Promise.allSettled(janela.getAnimations().map((a) => a.finished));
    fim();
    janela.classList.remove('fechando');
}

/** Liga a tecla Esc (ou o voltar do Android) e os botões data-fechar; tocarFora: tocar no fundo também fecha */
export function ligarJanela(janela, { tocarFora = false } = {}) {
    janela.addEventListener('cancel', (e) => {
        if (e.target !== janela) return;
        e.preventDefault();
        fecharJanela(janela);
    });
    janela.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', () => fecharJanela(janela)));
    if (tocarFora) {
        janela.addEventListener('click', (e) => {
            if (e.target === janela) fecharJanela(janela);
        });
    }
}
