import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root=new URL('../',import.meta.url);
const read=path=>fs.readFileSync(new URL(path,root),'utf8');
test('extension can be installed without host or clipboard privileges',()=>{
 assert.ok(fs.existsSync(new URL('extension/manifest.json',root)));
 const m=JSON.parse(read('extension/manifest.json'));
 assert.equal(m.version,JSON.parse(read('package.json')).version);
 assert.equal(m.manifest_version,3);
 for(const k of ['host_permissions','permissions','content_scripts'])assert.deepEqual(m[k]||[],[]);
 for(const [size,icon] of Object.entries(m.icons)){
  const png=fs.readFileSync(new URL('extension/'+icon,root));
  assert.equal(png.readUInt32BE(16),+size);assert.equal(png.readUInt32BE(20),+size);
 }
});
