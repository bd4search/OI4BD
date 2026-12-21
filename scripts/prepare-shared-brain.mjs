/** Offline staging only. Does not select an account, stop/start a server or
 * promote the result. The tsx loader is resolved relative to this checkout. */
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const project=fileURLToPath(new URL('../',import.meta.url));
const child=spawnSync(process.execPath,['--import',new URL('../node_modules/tsx/dist/loader.mjs',import.meta.url).href,
  fileURLToPath(new URL('./prepareSharedBrain.ts',import.meta.url)),...process.argv.slice(2)],{cwd:project,windowsHide:true,stdio:'inherit'});
process.exitCode=child.status??1;
