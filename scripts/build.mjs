import addFinder from '../workspace.cjs';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {icon} from '../ui/icons.mjs';
const uri=p=>new URL('../'+p,import.meta.url);
const read=p=>readFileSync(uri(p),'utf8').replace(/\r\n/g,'\n');
const checking=process.argv.includes('--check');
const version=JSON.parse(read('package.json')).version;
const css=read('ui/style.css');
const logo=read('ui/logo.svg').trim();
const script="(()=>{\n'use strict';\n"+['src/clean.mjs','ui/icons.mjs','ui/app.mjs']
 .map(p=>read(p).replace(/^import .+;$/gm,'').replace(/^export /gm,'')).join('\n')+'\n})();\n';
if(/<\/script/i.test(script))throw Error('Invalid embedded script');
const page=read('ui/page.html').replace('</body>',()=>'<!--\n'+read('LICENSE')+'\n-->\n</body>').replace('@@VER@@',version).replace('@@BRAND@@',logo)
 .replace(/:([a-z]+):/g,(_,name)=>icon(name));
const csp="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
function produce(name,body) {
 if (name==='LXTextMend.html') body=addFinder(body);
 if(checking) {
   if(!existsSync(uri(name))||read(name)!==body)throw Error('Rebuild '+name+' with node scripts/build.mjs');
 }else writeFileSync(uri(name),body);
}
produce('LXTextMend.html',page.replace('@@CSP@@','<meta http-equiv="Content-Security-Policy" content="'+csp+'"><link rel="icon" href="data:image/svg+xml,'+encodeURIComponent(logo)+'">')
 .replace('@@CSS@@',()=>'<style>\n'+css+'</style>').replace('@@JS@@',()=>'<script>\n'+script+'</script>'));
if(!checking)mkdirSync(uri('extension'),{recursive:true});
produce('extension/index.html',page.replace('@@CSP@@','').replace('@@CSS@@','<link rel="stylesheet" href="style.css">').replace('@@JS@@','<script src="app.js"></script>'));
produce('extension/app.js',script);
produce('extension/style.css',css);
produce('extension/manifest.json',JSON.stringify({
 manifest_version:3,name:'LXTextMend – Text cleaner',version,
 description:'Fix spacing, line breaks and indentation in pasted text. Review or restore individual edits offline.',
 action:{default_title:'Open LXTextMend'},
 icons:Object.fromEntries([16,32,48,128].map(n=>[n,'icon-'+n+'.png'])),
 background:{service_worker:'open.js'},
 content_security_policy:{extension_pages:"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"}
},null,2)+'\n');
console.log('LXTextMend '+version+(checking?' build verified':' built'));
