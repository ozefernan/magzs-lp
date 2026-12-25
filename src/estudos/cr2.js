// CR2 é o arquivo bruto (RAW) das câmeras Canon. Ele já traz dentro a foto pronta em JPEG:
// basta recortar esse trecho, sem precisar revelar o arquivo bruto.

const INICIO = 65536; // a lista de campos fica no começo do arquivo
const [ORIENTACAO, POSICAO, TAMANHO] = [0x112, 0x111, 0x117];

/** Devolve o JPEG de dentro do CR2, com a rotação da câmera, ou null se o arquivo não for um CR2 */
export async function jpegDoCr2(arquivo) {
    const dados = new DataView(await arquivo.slice(0, INICIO).arrayBuffer());
    // "II", 42 e, na posição 8, "CR"
    if (dados.byteLength < 16 || dados.getUint32(0, true) !== 0x002a4949 || dados.getUint16(8, true) !== 0x5243) return null;

    const lista = dados.getUint32(4, true);
    if (lista + 2 > dados.byteLength) return null;
    const campos = {};
    const total = dados.getUint16(lista, true);
    for (let i = 0; i < total; i++) {
        const campo = lista + 2 + i * 12;
        if (campo + 12 > dados.byteLength) break;
        const curto = dados.getUint16(campo + 2, true) === 3; // número de 2 bytes; os outros usados aqui têm 4
        campos[dados.getUint16(campo, true)] = curto ? dados.getUint16(campo + 8, true) : dados.getUint32(campo + 8, true);
    }

    const jpeg = arquivo.slice(campos[POSICAO], campos[POSICAO] + campos[TAMANHO]);
    const marca = new Uint8Array(await jpeg.slice(0, 2).arrayBuffer());
    if (marca[0] !== 0xff || marca[1] !== 0xd8) return null;
    // a rotação fica no CR2 e não no JPEG: sem ela, foto em pé sairia deitada
    return new Blob([comRotacao(campos[ORIENTACAO] ?? 1), jpeg.slice(2)], { type: 'image/jpeg' });
}

/** Começo de um JPEG com um EXIF que só informa a rotação */
const comRotacao = (orientacao) => new Uint8Array([
    0xff, 0xd8, 0xff, 0xe1, 0, 34, // início do JPEG e do bloco EXIF, com 34 bytes
    0x45, 0x78, 0x69, 0x66, 0, 0, // "Exif"
    0x49, 0x49, 42, 0, 8, 0, 0, 0, // "II", 42 e onde a lista começa
    1, 0, 0x12, 1, 3, 0, 1, 0, 0, 0, orientacao, 0, 0, 0, // um campo: a rotação
    0, 0, 0, 0, // fim da lista
]);
