// Prepara a foto no navegador antes do envio: reduz o tamanho e refaz o arquivo,
// o que também tira os dados escondidos da câmera, como a localização.
const GRANDE = 1600; // lado maior, em pixels
const MINI = 800;

/** Medidas novas, sem passar do lado maior e sem ampliar */
export function caber(largura, altura, max) {
    const escala = Math.min(1, max / Math.max(largura, altura));
    return { largura: Math.max(1, Math.round(largura * escala)), altura: Math.max(1, Math.round(altura * escala)) };
}

async function reduzir(origem, medidas, qualidade) {
    const tela = document.createElement('canvas');
    tela.width = medidas.largura;
    tela.height = medidas.altura;
    const pincel = tela.getContext('2d');
    pincel.imageSmoothingQuality = 'high';
    pincel.fillStyle = '#fff'; // PNG transparente viraria preto
    pincel.fillRect(0, 0, tela.width, tela.height);
    pincel.drawImage(origem, 0, 0, tela.width, tela.height);
    const arquivo = await new Promise((r) => tela.toBlob(r, 'image/jpeg', qualidade));
    if (!arquivo) throw new Error('não foi possível preparar a foto');
    return { tela, arquivo };
}

/** Devolve { grande, mini, largura, altura } */
export async function prepararFoto(arquivo) {
    const url = URL.createObjectURL(arquivo);
    try {
        // <img> já respeita a rotação da câmera em todos os navegadores
        const img = new Image();
        img.src = url;
        await img.decode().catch(() => {
            throw new Error('formato não aceito, use JPG ou PNG');
        });
        const medidas = caber(img.naturalWidth, img.naturalHeight, GRANDE);
        const grande = await reduzir(img, medidas, 0.82);
        const mini = await reduzir(grande.tela, caber(medidas.largura, medidas.altura, MINI), 0.78);
        return { grande: grande.arquivo, mini: mini.arquivo, ...medidas };
    } finally {
        URL.revokeObjectURL(url);
    }
}
