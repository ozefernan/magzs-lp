import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Site multi-página: landing (/), área logada de estudos (/estudos/) e galeria de fotos (/galeria/)
export default defineConfig({
    build: {
        rollupOptions: {
            input: {
                main: resolve(import.meta.dirname, 'index.html'),
                estudos: resolve(import.meta.dirname, 'estudos/index.html'),
                galeria: resolve(import.meta.dirname, 'galeria/index.html'),
            },
        },
    },
});
