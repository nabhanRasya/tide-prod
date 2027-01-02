// Membuat file token web dan app dari design/tokens.json. Jalankan: npm run design:gen
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const t = JSON.parse(readFileSync(new URL('design/tokens.json', root), 'utf8'));
const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const rem = (px) => `${px / 16}rem`;
const head = '/* Dibuat otomatis dari design/tokens.json. Jangan diedit langsung. */\n';

const css = [
  head + '@theme {',
  `  --font-logo: "Urbanist Variable", ui-sans-serif, system-ui, sans-serif;`,
  ...Object.entries(t.type).flatMap(([k, [s, l]]) => [
    `  --text-${kebab(k)}: ${rem(s)};`,
    `  --text-${kebab(k)}--line-height: ${rem(l)};`,
  ]),
  '}',
  '',
  ':root {',
  ...Object.entries(t.radius).map(([k, v]) => `  --radius-tide-${k}: ${v}px;`),
  ...Object.entries(t.control).map(([k, v]) => `  --control-${k}: ${v}px;`),
  ...Object.entries(t.type).map(([k, [s]]) => `  --type-${kebab(k)}: ${rem(s)};`),
  '}',
  '',
].join('\n');

const js = head +
  Object.entries({ TYPE: t.type, SPACE: t.space, RADIUS: t.radius, ICON: t.icon, CONTROL: t.control })
    .map(([name, v]) => `export const ${name} = ${JSON.stringify(v)};`)
    .join('\n') + '\n';

export const outputs = { 'src/tokens.css': css, 'src/lib/tokens.ts': js.replace(/;\n/g, ' as const;\n'), 'tide/src/tokens.js': js };

if (process.argv[1]?.endsWith('gen-tokens.mjs')) {
  for (const [file, content] of Object.entries(outputs)) writeFileSync(new URL(file, root), content);
}
