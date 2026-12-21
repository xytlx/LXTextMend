import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze, render, defaults} from '../src/clean.mjs';

const cases = [
 ['text','  欢迎   使用！  ','欢迎使用！'],
 ['text','  Hello   world  ','Hello world'],
 ['text','一 二 三','一 二 三'],
 ['text','Hello\u00a0\u00a0world','Hello world'],
 ['text','上半句，\n下半句。','上半句，下半句。'],
 ['text','春眠不觉晓\n处处闻啼鸟','春眠不觉晓\n处处闻啼鸟'],
 ['text','第一段。\n第二段。','第一段。\n第二段。'],
 ['text','标题\n\n\n\n正文','标题\n\n正文'],
 ['text','  \n\n开头\n\n \n','开头'],
 ['text','hello    there!\r\nend.','hello there!\nend.'],
 ['text','\tA\tB\n\t1\t2','\tA\tB\n\t1\t2'],
 ['text','姓名  |  电话\n张三  |  123','姓名  |  电话\n张三  |  123'],
 ['text','运行 "My   File.txt" 即可','运行 "My   File.txt" 即可'],
 ['text','curl  https://example.org/a%20b?q=1','curl  https://example.org/a%20b?q=1'],
 ['text','  C:\\Program  Files\\Test','  C:\\Program  Files\\Test'],
 ['text','  git commit -m "a  b"','  git commit -m "a  b"'],
 ['text','if ok:\n    print(1)\n    print(2)','if ok:\n    print(1)\n    print(2)'],
 ['text','settings:\n  path: value\n  port: 80','settings:\n  path: value\n  port: 80'],
 ['text','  - first\n    - subitem\n  - last','  - first\n    - subitem\n  - last'],
 ['text','请看 \x60a  b\x60。','请看 \x60a  b\x60。'],
 ['text','\x60\x60\x60py\n  x  = 1  \n\n\n  y=2\n\x60\x60\x60','\x60\x60\x60py\n  x  = 1  \n\n\n  y=2\n\x60\x60\x60'],
 ['text',' \n\t\n ',''],
 ['text','  👩🏽‍💻   welcome  ','👩🏽‍💻 welcome'],
 ['text','\u3000\u3000中文段落。','\u3000\u3000中文段落。'],
 ['pdf','这 是 一 段\n示 例 文 字。','这是一段示例文字。'],
 ['pdf','a new\nstudy now.','a new study now.'],
 ['pdf','first-\nclass','first-class'],
 ['pdf','图像\n分辨率','图像分辨率'],
 ['pdf','论文。\n下一段','论文。\n下一段'],
 ['pdf','实验\n\n结果','实验\n\n结果'],
 ['pdf','方法\n1. 研究\n2. 实验','方法\n1. 研究\n2. 实验'],
 ['pdf','# 编号\n内容','# 编号\n内容'],
 ['pdf','abc\nhttps://a.com/b','abc\nhttps://a.com/b'],
 ['pdf','1.23  mg\nper sample','1.23 mg per sample'],
 ['code','    if ok:\n        run("a  b")  \n    done','if ok:\n    run("a  b")  \ndone'],
 ['code','\tfoo\n\t\tbar\n\n\tbaz','foo\n\tbar\n\nbaz'],
 ['code','one\n  two\n  three','one\n  two\n  three'],
 ['code','\tone\n  two','\tone\n  two'],
 ['code','  line\n  \n  end\n','line\n  \nend\n'],
 ['code','  a  b  ','a  b  '],
 ['code','  $ echo "a     b"  ','$ echo "a     b"  ']
];
for (const [mode,input,want] of cases) test(mode+' '+JSON.stringify(input).slice(0,36),()=>{
 const a=analyze(input,mode);
 assert.equal(render(a),want);
 assert.equal(render(a,new Set(a.edits.map(e=>e.id))),a.source);
 let pos=0;
 for(const e of a.edits) {
  assert.ok(e.start>=pos&&e.end>e.start);
  assert.equal(a.source.slice(e.start,e.end),e.before);
  assert.match(e.before+e.after,/^\s*$/u);
  pos=e.end;
 }
});
test('a declined merge does not undo later space repairs',()=>{
 const a=analyze('   研究表明，\n效果  良好。  ');
 const e=a.edits.find(x=>x.kind==='join');
 assert.ok(e);
 assert.equal(render(a,new Set([e.id])),'研究表明，\n效果良好。');
});
test('independent switches and all off',()=>{
 const raw='  Welcome    back   \n今天，\n见面。';
 assert.equal(render(analyze(raw,'text',{join:false})),'Welcome back\n今天，\n见面。');
 for(const mode of ['text','pdf','code']){
  const off=Object.fromEntries(Object.keys(defaults(mode)).map(k=>[k,false]));
  assert.equal(render(analyze(raw,mode,off)),raw);
 }
});
test('long input and whitespace do not drop content',()=>{
 const raw='  '+('abc   '.repeat(23000))+'done';
 assert.equal(render(analyze(raw)),'abc '.repeat(23000)+'done');
});
test('long unbroken words are not scanned from every position',()=>{
 const word='a'.repeat(25000);
 const time=performance.now();
 assert.equal(render(analyze(word)),word);
 assert.ok(performance.now()-time<500,'25k letters blocked the UI for half a second');
});
test('retain English apostrophes without blocking PDF reflow',()=>{
 assert.equal(render(analyze("We don't need\nextra spaces.",'pdf')),"We don't need extra spaces.");
});
test('do not reflow soft breaks inside likely filenames, addresses or quotes',()=>{
 for(const value of ['ftp://files.example/a  b','user@example.net  inbox',"'hello    world'",'run ./cmd  --force'])
  assert.equal(render(analyze(value)),value);
});
test('a plain Chinese paragraph can lose four unwanted spaces',()=>{
 assert.equal(render(analyze('    今天   天气好。')),'今天天气好。');
});
test('every combination keeps non-whitespace characters and allows full restoration',()=>{
 const pieces=['第一句，',' 😀  ','Hello',' \t','≠','1000.50','\r\n','\n  \n','  foo   bar','\n','<div>','  </div>','\n\n\n','\u00a0','\\x','行。'];
 for(const mode of ['text','pdf','code']){
  const keys=Object.keys(defaults(mode));
  for(let bits=0;bits<2**keys.length;bits++){
   const opts=Object.fromEntries(keys.map((k,i)=>[k,!!(bits&(1<<i))]));
   const raw=pieces.slice(bits%pieces.length).concat(pieces).join('');
   const a=analyze(raw,mode,opts);
   assert.equal(render(a).replace(/\s/g,''),raw.replace(/\s/g,''));
   assert.equal(render(a,new Set(a.edits.map(e=>e.id))),raw.replace(/\r\n/g,'\n'));
  }
 }
});
