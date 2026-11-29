import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    setupFiles: ['./tests/preparacion.js'],
    include: ['tests/**/*.test.js'],
    // Los tests de contrato usan supertest contra la app Express.
  },
});
