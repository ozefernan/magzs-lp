// URL pública do banco Neon (sem credenciais). O SDK deriva dela as URLs
// do login (Neon Auth) e do Data API. Pode ser sobrescrita por variável
// de ambiente na Vercel: VITE_NEON_DATABASE_URL.
export const NEON_DATABASE_URL =
    import.meta.env.VITE_NEON_DATABASE_URL ||
    'https://ep-silent-butterfly-bblxuuya.c-15.us-east-1.aws.neon.tech/neondb';

// Único schema exposto pelo Data API. Os dados de outros apps no mesmo
// banco (schema public) NÃO ficam acessíveis por aqui.
export const SCHEMA = 'estudos';
