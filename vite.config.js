import { defineConfig, loadEnv } from 'vite';
import { ttsMiddleware } from './scripts/tts.mjs';

function geminiTts(apiKey) {
  const attach = server => { server.middlewares.use('/api/tts', ttsMiddleware(apiKey)); };
  return { name: 'gemini-tts', configureServer: attach, configurePreviewServer: attach };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [geminiTts(env.GEMINI_API_KEY)],
    server: { host: '127.0.0.1', port: 4387, strictPort: true },
    preview: { host: '127.0.0.1', port: 4388 },
    build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  };
});
