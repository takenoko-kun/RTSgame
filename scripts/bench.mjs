import {build} from 'vite';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'rts-bench-'));
try{await build({configFile:false,logLevel:'error',build:{ssr:resolve('tests/bench-entry.ts'),outDir:dir,emptyOutDir:true,rollupOptions:{output:{entryFileNames:'bench.mjs',format:'es'}}}});await import(pathToFileURL(join(dir,'bench.mjs')).href);}finally{await rm(dir,{recursive:true,force:true});}
