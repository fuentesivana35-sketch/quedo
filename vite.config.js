import { defineConfig } from 'vite';
// El CSS va dentro del HTML y las dos letras de la portada se piden de inmediato.
const enLinea = {
  name: 'css-en-linea',
  apply: 'build',
  enforce: 'post',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle }) {
      html = html.replace(/<link rel="stylesheet"[^>]*href="\/([^"]+\.css)"[^>]*>/g, (_, f) => `<style>${bundle[f].source}</style>`);
      const letras = Object.keys(bundle).filter((f) => /(familjen-grotesk-latin-500-normal|newsreader-latin-400-normal).*\.woff2$/.test(f));
      return { html, tags: letras.map((f) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: '/' + f, crossorigin: true }, injectTo: 'head' })) };
    },
  },
};
export default defineConfig({
  plugins: [enLinea],
  build: { rollupOptions: { input: { inicio: 'index.html', prueba: 'prueba.html' } }, chunkSizeWarningLimit: 800 },
});
