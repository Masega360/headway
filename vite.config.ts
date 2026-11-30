import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createApi } from './server/app';

// The mock backend runs inside the Vite dev server, so `npm run dev` is one process.
function mockApi(): Plugin {
  return {
    name: 'headway-mock-api',
    configureServer(server) {
      server.middlewares.use('/api', createApi());
    },
  };
}

export default defineConfig({
  plugins: [react(), mockApi()],
  server: { port: 5173 },
});
