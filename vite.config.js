import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import fs from 'node:fs';
import path from 'node:path';

function standaloneFileProtocolPlugin() {
  return {
    name: 'standalone-file-protocol',
    configureServer(server) {
      // In dev mode (`npm run dev`), serve app.html at `/` so root index.html stays runnable standalone
      server.middlewares.use(async (req, res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          const templatePath = path.resolve(process.cwd(), 'app.html');
          let html = fs.readFileSync(templatePath, 'utf8');
          html = await server.transformIndexHtml(req.url, html);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html');
          res.end(html);
          return;
        }
        next();
      });
    },
    closeBundle() {
      const builtAppHtml = path.resolve(process.cwd(), 'dist/app.html');
      const distIndexHtml = path.resolve(process.cwd(), 'dist/index.html');
      const rootIndexHtml = path.resolve(process.cwd(), 'index.html');
      const legacyStandalone = path.resolve(process.cwd(), 'nexora-standalone.html');

      if (!fs.existsSync(builtAppHtml)) return;

      let html = fs.readFileSync(builtAppHtml, 'utf8');

      // Extract the inline module script placed in <head> and move it after <div id="root"></div> as a classic <script>
      const scriptMatch = html.match(/<script type="module"[^>]*>([\s\S]*?)<\/script>/);
      if (scriptMatch) {
        const scriptCode = scriptMatch[1];
        html = html.replace(scriptMatch[0], () => '');
        html = html.replace('</body>', () => `  <script>\n${scriptCode}\n    </script>\n  </body>`);
      }

      // Clean up style tag attributes
      html = html.replace(/<style rel="stylesheet" crossorigin>/g, '<style>');

      fs.writeFileSync(distIndexHtml, html, 'utf8');
      fs.writeFileSync(rootIndexHtml, html, 'utf8');
      fs.rmSync(builtAppHtml, { force: true });
      fs.rmSync(legacyStandalone, { force: true });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [
    react(),
    viteSingleFile({ removeViteModuleLoader: true }),
    standaloneFileProtocolPlugin(),
  ],
  build: {
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    rollupOptions: {
      input: path.resolve(process.cwd(), 'app.html'),
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
