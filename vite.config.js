import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
export default defineConfig({
    plugins: [react()],
    base: './',
    server: {
        port: 5173,
    },
    preview: {
        port: 4173,
    },
    test: {
        environment: 'jsdom',
        include: ['tests/**/*.test.{js,jsx}'],
        setupFiles: ['./tests/setup.js'],
        pool: 'threads',
        css: false,
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json-summary'],
            include: ['src/**/*.{js,jsx}'],
            exclude: ['src/main.jsx'],
            thresholds: {
                lines: 85,
                functions: 85,
                statements: 85,
                branches: 80,
            },
        },
    },
});
