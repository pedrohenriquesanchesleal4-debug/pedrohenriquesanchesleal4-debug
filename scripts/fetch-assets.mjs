// Baixa (uma vez) os paths dos ícones (simple-icons) usados pelo build do README.
// As fontes são subsetadas por prancha dentro do build (cache em assets/src/cache/).
import { mkdir, writeFile } from 'node:fs/promises';

const OUT = new URL('../assets/src/', import.meta.url);
await mkdir(OUT, { recursive: true });

const ICONS = ['react', 'typescript', 'javascript', 'html5', 'css3', 'tailwindcss', 'nodedotjs', 'php', 'laravel',
  'mysql', 'microsoftsqlserver', 'git', 'github', 'linux', 'gnubash', 'npm', 'figma', 'powerbi'];
const VERSIONS = ['latest', '9.21.0', '7.21.0'];
const icons = {};
for (const slug of ICONS) {
  for (const v of VERSIONS) {
    const r = await fetch(`https://cdn.jsdelivr.net/npm/simple-icons@${v}/icons/${slug}.svg`);
    if (!r.ok) continue;
    const d = (await r.text()).match(/ d="([^"]+)"/)?.[1];
    if (d) { icons[slug] = d; console.log('icon', slug, '@', v); break; }
  }
  if (!icons[slug]) throw new Error(`ícone não encontrado: ${slug}`);
}
await writeFile(new URL('icons.json', OUT), JSON.stringify(icons, null, 0));
