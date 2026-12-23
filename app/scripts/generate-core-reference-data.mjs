// Reproduce the fixed Unicode data extracted from the reviewed 1.1.0 implementation.
// No Python, host Unicode tables, network access, or execution of the old source.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url));
const revision='8595ee58a8c83458e0849ac0d8dcff0388357513';
const source=execFileSync('git',['show',`${revision}:app/src/lib/labs/ctok-constants.ts`],{cwd:root,encoding:'utf8'});
const data={};
for(const name of ['CATEGORY_RANGES','COMBINING_RANGES','UPPER_RANGES','ALPHABETIC_RANGES','MARK_RANGES','LOWER_MAP']){
 const line=source.split('\n').find(line=>line.startsWith(`const ${name}`));
 if(!line)throw new Error(`Missing reference table ${name}`);
 data[name]=JSON.parse(line.slice(line.indexOf('=')+1).replace(/;\s*$/,''));
}
writeFileSync(new URL('../core/data/unicode-reference.json',import.meta.url),JSON.stringify(data)+'\n');
