import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const rootDir = import.meta.dirname;

function syncDir(srcDir: string, destDir: string): void {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, {recursive: true});
  fs.cpSync(srcDir, destDir, {recursive: true, force: true});
}

function inlineBundleAssets(html: string, distDir: string): string {
  let out = html;
  const bodyScripts: string[] = [];

  // Inline any emitted CSS files (<link rel="stylesheet" href="./assets/...">)
  out = out.replace(
    /<link\s+[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*\/?>/gi,
    (fullMatch, href: string) => {
      if (/^https?:\/\//i.test(href)) return fullMatch;
      const rel = href.replace(/^\.\//, '');
      const cssPath = path.resolve(distDir, rel);
      if (!fs.existsSync(cssPath)) return fullMatch;
      const css = fs.readFileSync(cssPath, 'utf8').replace(/<\/style/gi, '<\\/style');
      return `<style>${css}</style>`;
    }
  );

  // Inline compiled JS bundle directly into the deployment HTML and move to end of <body>
  out = out.replace(
    /<script\s+[^>]*src="([^"]+)"[^>]*><\/script>/gi,
    (fullMatch, src: string) => {
      if (/^https?:\/\//i.test(src)) return fullMatch;
      const rel = src.replace(/^\.\//, '');
      const jsPath = path.resolve(distDir, rel);
      if (!fs.existsSync(jsPath)) return fullMatch;
      const js = fs.readFileSync(jsPath, 'utf8').replace(/<\/script/gi, '<\\/script');
      bodyScripts.push(`<script>${js}</script>`);
      return '';
    }
  );

  if (bodyScripts.length > 0) {
    out = out.replace('</body>', () => `    ${bodyScripts.join('\n    ')}\n  </body>`);
  }

  return out;
}

export default defineConfig(() => {
  return {
    base: './',
    build: {
      rolldownOptions: {
        output: {
          format: 'iife' as const,
          codeSplitting: false,
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      // Produces completely self-contained HTML deployment files (JS + CSS + React + PeerJS + Lucide
      // + starter map config inlined directly inside index.html and dm.html) and mirrors dist/ to docs/.
      {
        name: 'github-pages-self-contained',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(rootDir, 'dist');
          const indexHtml = path.join(distDir, 'index.html');
          if (!fs.existsSync(indexHtml)) return;

          const rawHtml = fs.readFileSync(indexHtml, 'utf8');
          const finalHtml = inlineBundleAssets(rawHtml, distDir);

          fs.writeFileSync(indexHtml, finalHtml, 'utf8');
          fs.writeFileSync(path.join(distDir, 'dm.html'), finalHtml, 'utf8');

          // Redirect trailing /dm/ hits cleanly to dm.html before relative assets resolve
          const dmSlashFix =
            '<script>if(/\\/dm\\/$/i.test(location.pathname))location.replace(location.pathname.slice(0,-1)+".html"+location.search+location.hash);</script>';
          const html404 = finalHtml.replace('<head>', `<head>\n    ${dmSlashFix}`);
          fs.writeFileSync(path.join(distDir, '404.html'), html404, 'utf8');

          // Remove now-inlined assets/ directory so deployment files have zero stale external chunks
          fs.rmSync(path.join(distDir, 'assets'), {recursive: true, force: true});

          // Mirror clean static build output into docs/ for zero-build local & GitHub Pages hosting
          const docsDir = path.resolve(rootDir, 'docs');
          fs.rmSync(docsDir, {recursive: true, force: true});
          fs.mkdirSync(docsDir, {recursive: true});
          for (const entry of ['index.html', 'dm.html', '404.html', '.nojekyll']) {
            const srcFile = path.join(distDir, entry);
            if (fs.existsSync(srcFile)) {
              fs.copyFileSync(srcFile, path.join(docsDir, entry));
            }
          }
          for (const folder of ['images', 'maps']) {
            syncDir(path.join(distDir, folder), path.join(docsDir, folder));
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
