/** No service is stopped or started. An operator must select an offline file. */
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const project=fileURLToPath(new URL('../',import.meta.url));
const child=spawnSync(process.execPath,['--import',new URL('../node_modules/tsx/dist/loader.mjs',import.meta.url).href,
  fileURLToPath(new URL('./recoverSharedWriter.ts',import.meta.url)),...process.argv.slice(2)],{cwd:project,windowsHide:true,stdio:'inherit'});
process.exitCode=child.status??1;
