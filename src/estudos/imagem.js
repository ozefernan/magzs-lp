// Prepara a foto no navegador antes do envio: reduz o tamanho e refaz o arquivo,
// o que também tira os dados escondidos da câmera, como a localização.
import { jpegDoCr2 } from './cr2.js';
import { ErroClaro } from './erros.js';

const LADO_MAIOR = 2048; // em pixels

/** Medidas novas, sem passar do lado maior e sem ampliar */
export function caber(largura, altura, max = LADO_MAIOR) {
    const escala = Math.min(1, max / Math.max(largura, altura));
    return { largura: Math.max(1, Math.round(largura * escala)), altura: Math.max(1, Math.round(altura * escala)) };
}

/** Devolve { foto, largura, altura }; lado: o maior lado, em pixels */
export async function prepararFoto(arquivo, { lado = LADO_MAIOR, qualidade = 0.84 } = {}) {
    const url = URL.createObjectURL(await jpegDoCr2(arquivo) ?? arquivo);
    try {
        // <img> já respeita a rotação da câmera em todos os navegadores
        const img = new Image();
        img.src = url;
        await img.decode().catch(() => {
            throw new ErroClaro('formato não aceito, use JPG, PNG ou CR2');
        });
        const medidas = caber(img.naturalWidth, img.naturalHeight, lado);
        const tela = document.createElement('canvas');
        tela.width = medidas.largura;
        tela.height = medidas.altura;
        const pincel = tela.getContext('2d');
        pincel.imageSmoothingQuality = 'high';
        pincel.fillStyle = '#fff'; // PNG transparente viraria preto
        pincel.fillRect(0, 0, tela.width, tela.height);
        pincel.drawImage(img, 0, 0, tela.width, tela.height);
        const foto = await new Promise((r) => tela.toBlob(r, 'image/jpeg', qualidade));
        if (!foto) throw new ErroClaro('não foi possível preparar a foto');
        return { foto, ...medidas };
    } finally {
        URL.revokeObjectURL(url);
    }
}
