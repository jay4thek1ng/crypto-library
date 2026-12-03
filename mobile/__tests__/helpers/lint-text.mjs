// Lints code snippets with the project's ESLint config. Reads [{code, filePath}] on stdin,
// prints [[ruleId, ...], ...]. Jest cannot load the flat config itself (dynamic import), so tests spawn this.
import { ESLint } from 'eslint';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const cwd = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const eslint = new ESLint({ cwd });
let input = '';
for await (const chunk of process.stdin) input += chunk;
const out = [];
for (const { code, filePath } of JSON.parse(input)) {
  const [r] = await eslint.lintText(code, { filePath: path.join(cwd, filePath) });
  out.push(r.messages.map((m) => m.ruleId ?? 'parse-error'));
}
process.stdout.write(JSON.stringify(out));
