import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function linearToSrgbByte(c: number): number {
  const clamped = Math.max(0, Math.min(1, c));
  const encoded =
    clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(Math.max(0, Math.min(255, encoded * 255)));
}

function oklabToRgba(LStr: string, aStr: string, bStr: string, alphaStr?: string): string {
  const L = LStr.endsWith('%') ? parseFloat(LStr) / 100 : parseFloat(LStr);
  const a = parseFloat(aStr);
  const b = parseFloat(bStr);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = linearToSrgbByte(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  const g = linearToSrgbByte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  const bl = linearToSrgbByte(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);

  if (alphaStr !== undefined) {
    const rawAlpha = alphaStr.trim();
    const alpha = rawAlpha.endsWith('%') ? parseFloat(rawAlpha) / 100 : parseFloat(rawAlpha);
    return `rgba(${r}, ${g}, ${bl}, ${Number(alpha.toFixed(3))})`;
  }
  return `rgb(${r}, ${g}, ${bl})`;
}

function downlevelModernCss(code: string): string {
  let out = code.replace(/@layer\s+[a-zA-Z0-9_-]+\s*;/g, '');
  const layerPattern = /@layer\s+[^{]+\{/g;
  let match: RegExpExecArray | null;
  while ((match = layerPattern.exec(out)) !== null) {
    const start = match.index;
    const openBrace = start + match[0].length - 1;
    let depth = 1;
    let i = openBrace + 1;
    while (i < out.length && depth > 0) {
      if (out[i] === '{') depth++;
      else if (out[i] === '}') depth--;
      i++;
    }
    if (depth === 0) {
      const inner = out.slice(openBrace + 1, i - 1);
      out = out.slice(0, start) + inner + out.slice(i);
      layerPattern.lastIndex = start;
    } else {
      break;
    }
  }
  out = out.replace(
    /oklab\(\s*([^\s/]+)\s+([^\s/]+)\s+([^\s/)]+)(?:\s*\/\s*([^)]+))?\s*\)/g,
    (_full, l, a, b, alpha) => oklabToRgba(l, a, b, alpha)
  );
  out = out.replace(/color-mix\(\s*in\s+oklab\s*,/g, 'color-mix(in srgb,');
  return out;
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Unwraps Tailwind v4 @layer blocks and converts modern oklab() colors to
      // sRGB rgba() so older browsers (Chrome < 111, Safari < 15.4, Opera Mini)
      // apply all layout, border, scrim, and background utilities reliably.
      {
        name: 'legacy-css-compat',
        enforce: 'post',
        transform(code: string, id: string) {
          if (!id.endsWith('.css') && !id.includes('.css?')) {
            return null;
          }
          return { code: downlevelModernCss(code), map: null };
        },
        generateBundle(_options, bundle) {
          for (const chunk of Object.values(bundle)) {
            if (chunk.type === 'asset' && chunk.fileName.endsWith('.css')) {
              const rawCss =
                typeof chunk.source === 'string'
                  ? chunk.source
                  : Buffer.from(chunk.source).toString('utf8');
              chunk.source = downlevelModernCss(rawCss);
            }
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      target: ['es2018', 'chrome75', 'edge79', 'firefox78', 'safari13'],
      cssTarget: ['chrome75', 'safari13'],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
