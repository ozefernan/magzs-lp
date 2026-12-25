/**
 * Topo que aparece e some, igual no site e no MAG Hub (o visual está em .topo, no main.css).
 * No topo da página a barra fica no lugar dela e rola junto com a página.
 * Depois, ela só aparece quando a pessoa rola pra cima, e some de novo ao descer.
 * Ao voltar até o começo, ela encaixa de volta na posição inicial.
 * parado: diz quando a rolagem não conta (menu aberto).
 */
export function iniciarTopo(topo, parado = () => false) {
    let ultimo = window.scrollY;
    let subiu = 0;
    const limite = () => topo.offsetHeight + 40;
    const semAnimar = (mudar) => {
        topo.classList.add('sem-animar');
        mudar();
        topo.getBoundingClientRect();
        topo.classList.remove('sem-animar');
    };
    // Só troca de fixa para "no lugar dela" com a barra parada: trocar no meio da animação faz ela pular.
    const encaixar = () => {
        if (ultimo <= 2 && topo.classList.contains('visivel') && !topo.getAnimations().length) topo.classList.remove('fixo', 'visivel');
    };
    topo.addEventListener('transitionend', encaixar);
    window.addEventListener('scroll', () => {
        const y = Math.max(0, window.scrollY);
        const subindo = y < ultimo;
        if (parado()) { ultimo = y; return; }
        if (!topo.classList.contains('fixo')) {
            if (subindo) subiu += ultimo - y;
            if (y > limite() && subindo && subiu > 60) {
                // vai direto pra fora da tela, sem animar, e só então desliza pra dentro
                semAnimar(() => topo.classList.add('fixo'));
                topo.classList.add('visivel');
            }
        } else if (y <= 2) {
            topo.classList.add('visivel'); // termina de entrar e encaixa no lugar
        } else if (subindo) {
            subiu += ultimo - y;
            if (subiu > 60 || y <= limite()) topo.classList.add('visivel'); // só depois de subir um pouco
        } else if (!subindo && y - ultimo > 2) {
            subiu = 0;
            topo.classList.remove('visivel');
        }
        if (!subindo) subiu = 0;
        topo.classList.toggle('rolado', y > 40);
        ultimo = y;
        encaixar();
    }, { passive: true });

    /** Depois de uma rolagem feita pelo código, que não conta. mostrar: a tela é outra, e a barra precisa estar à vista */
    return function acertar(mostrar = false) {
        ultimo = Math.max(0, window.scrollY);
        subiu = 0;
        topo.classList.toggle('rolado', ultimo > 40);
        if (ultimo <= 2) semAnimar(() => topo.classList.remove('fixo', 'visivel'));
        else if (mostrar) semAnimar(() => topo.classList.add('fixo', 'visivel'));
    };
}
