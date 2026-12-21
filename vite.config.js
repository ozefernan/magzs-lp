import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Site multi-página: landing (/) e área logada de estudos (/estudos/)
export default defineConfig({
    build: {
        rollupOptions: {
            input: {
                main: resolve(import.meta.dirname, 'index.html'),
                estudos: resolve(import.meta.dirname, 'estudos/index.html'),
            },
        },
    },
});
