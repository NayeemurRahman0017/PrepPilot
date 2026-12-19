import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const promptsPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'questionPrompts.js');
const promptsSource = fs.readFileSync(promptsPath, 'utf8');
const promptModule = { exports: {} };

vm.runInNewContext(`(function (module, exports) { ${promptsSource}\n })(module, module.exports);`, {
    module: promptModule,
});

export const { questionAnswerPrompt, conceptExplainPrompt } = promptModule.exports;
