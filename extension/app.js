(()=>{
'use strict';
// Output is assembled from disjoint edits to whitespace. Offsets are UTF-16.
function defaults(mode='text'){
  if(mode==='code') return {indent:true};
  return {edge:true, spaces:true, blank:true, join:true, cjk:mode==='pdf'};
}
const han=/[\p{Script=Han}\u3040-\u30ff]/u;
const border=/[，。！？：、；）】》“”（【《]/;
const chinese=c=>han.test(c)||border.test(c);
const layout=/^(?:#{1,6}\s|>|[-+*•●▪‣]\s|(?:\d{1,4}|[一二三四五六七八九十]+)[.、)）]\s*(?!\d)|\([0-9]+\)\s|---+$|[（(][一二三四五六七八九十]+[）)]|第.{1,8}[章节])/u;
const command=/^(?:[$>]\s|PS [^>]+>|(?:git|npm|npx|node|python3?|pip3?|curl|wget|sudo|echo|bash|sh|cd|ls|rm|mkdir|docker|pwsh|cargo|powershell|cmd|set|export|ssh|rsync|ffmpeg|java|deno|pnpm|yarn|pipx)\s|(?:const|var|let|def|class|function|return|import|from|for|if|while|await|async|print)\b.*[({;:=]|[{}\[\]]|<[/!\w]|[\w.-]+\s*[:=](?!\d))/i;
function literal(line,body) {
  return layout.test(body)||command.test(body)||
    /[\t|\x60"“”‘’@\\/{}]|(?:^|[^a-z])'|'(?=[^a-z]|$)|=>|===/i.test(line)||
    /^(?:\s{4,}(?!\p{Script=Han})\S| {2,}\w+[\[(])/u.test(line);
}
function joiner(a,b,mode) {
  const last=a.at(-1), first=b[0];
  if(!a||!b||/[。！？；：.!?;:…)\]】》）]$/.test(a)||/^\u3000/.test(b)) return null;
  if(mode!=='pdf'&&!/[，、,]$/.test(a)) return null;
  if(/[A-Za-z]-$/.test(a)&&/^[a-z]/.test(b)) return '';
  if(chinese(last)&&chinese(first)||border.test(first)||border.test(last))return '';
  return ' ';
}

function analyze(input,mode='text',overrides={}) {
  const source=input.replace(/\r\n?/g,'\n');
  const opts={...defaults(mode), ...overrides};
  const edits=[];
  const plan={source,edits};
  function add(start,end,after,kind,line) {
    if(end<=start) return;
    const before=source.slice(start,end);
    if(before!==after) edits.push({id:edits.length,start,end,before,after,kind,line});
  }
  const lines=source.split('\n');
  if(mode==='code') {
    if(!opts.indent) return plan;
    let common=null;
    for(const row of lines) {
      if(!row.trim())continue;
      const prefix=row.match(/^[ \t]*/)[0];
      if(common===null)common=prefix;
      else {
        let n=0;
        while(n<common.length&&common[n]===prefix[n]) n++;
        common=common.slice(0,n);
      }
      if(!common)return plan;
    }
    if(!common) return plan;
    let at=0;
    for(let i=0;i<lines.length;i++) {
      if(lines[i].trim())add(at,at+common.length,'','indent',i+1);
      at+=lines[i].length+1;
    }
    return plan;
  }
  let offset=0,fence=null,prior=null;
  for(let i=0;i<lines.length;i++){
    const row=lines[i], line=i+1, start=offset;
    offset+=row.length+1;
    const body=row.trim();
    const marker=body.match(/^(\x60{3,}|~{3,})/u)?.[1];
    const protectedLine=Boolean(fence||marker||literal(row,body));
    if(marker) {
      if(!fence)fence=marker;
      else if(marker[0]===fence[0]&&marker.length>=fence.length&&marker===body)fence=null;
    }
    if(!body&&!fence)continue;
    if(!prior) {
      if(opts.blank)add(0,start,'','blank',1);
    } else if(line>prior.line+1){
      if(opts.blank&&!prior.inFence)add(prior.end,start,'\n\n','blank',prior.line+1);
    } else if(opts.join&&!prior.protect&&!protectedLine) {
      const join=joiner(prior.body,row.trimStart().length===row.length?body:row.replace(/^[ \u00a0]+/u,''),mode);
      if(join!==null)add(prior.end,start,join,'join',prior.line);
    }
    if(!protectedLine) {
      for(const m of row.matchAll(/[ \u00a0]+/gu)){
        const a=m.index,b=a+m[0].length;
        const edge=a===0||b===row.length;
        const l=row[a-1],r=row[b];
        if(edge){
          if(opts.edge)add(start+a,start+b,'','edge',line);
        }else if(chinese(l)&&chinese(r)&&opts.cjk){
          add(start+a,start+b,'','cjk',line);
        }else if(opts.spaces&&(m[0].length>1||m[0]==='\u00a0')){
          add(start+a,start+b,chinese(l)&&chinese(r)?'':' ','spaces',line);
        }
      }
    }
    prior={body,line,end:start+row.length,protect:protectedLine,inFence:!!fence};
  }
  if(opts.blank&&!prior?.inFence)add(prior?.end||0,source.length,'','blank',prior?.line||1);
  return plan;
}

function render(plan,ignored=new Set()){
  let at=0;
  const parts=[];
  for(const e of plan.edits) {
    if(ignored.has(e.id))continue;
    parts.push(plan.source.slice(at,e.start),e.after);
    at=e.end;
  }
  parts.push(plan.source.slice(at));
  return parts.join('');
}

// Original 24px line icons
const shapes={
help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 0 1 6 0c0 2.6-3 2.5-3 5M12 17h.01',
globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20Z',
moon:'M20.8 14a9 9 0 0 1-11-11 9.2 9.2 0 1 0 11 11Z',
sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
flask:'M9 3h6m-5 0v7L4 19q0 2 2 2h12q2 0 2-2l-6-9V3M7 15q3-2 5 0t5 0',
text:'M4 5h16M4 10h12M4 15h16M4 20h9',
file:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8M8 16h6',
code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 0-4 0 2 2 0 1 0 4 0M17 17a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
edit:'M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M9 15l1-4L19 2l3 3-9 9zM17 4l3 3',
trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',
paste:'M8 5H5v16h8M16 5h3v4M9 3h6v4H9zM11 11h10v10H11zM14 15h4m-4 3h3',
copy:'M9 9h12v12H9zM5 15H3V3h12v2',
upload:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6',
download:'M12 3v13m-5-5 5 5 5-5M4 15v6h16v-6',
arrow:'M4 12h16m-7-7 7 7-7 7',
spark:'M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6M19 17v4m-2-2h4',
shield:'M12 2q4 3 9 3 0 13-9 17Q3 18 3 5q5 0 9-3ZM8 12l3 3 5-6',
left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',close:'M5 5l14 14M19 5 5 19'
};
function icon(name){
 if(!shapes[name])throw new Error(name);
 return '<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[name]+'"/></svg>';
}




const $=id=>document.getElementById(id);
const input=$('input'),output=$('result'),dialog=$('modal'),box=$('dialogBody');
const modes=[...document.querySelectorAll('.modes button')];
const apple=/Mac|iPad|iPhone/.test(navigator.platform);
const key=apple?'⌘':'Ctrl';
$('ctrl').textContent=key;
const limit=200000;
const lxKey='LXTextMend.language';
function firstLanguage() {
  try { return localStorage.getItem(lxKey)==='zh-CN'?'zh-CN':'en' } catch { return 'en' }
}
function rememberLanguage(code) {
  try { localStorage.setItem(lxKey,code) } catch { /* Storage is optional, including for local files. */ }
}
function updateSwitch(english) {
  document.documentElement.lang=english?'en':'zh-CN';
  document.getElementById('en').setAttribute('aria-pressed',String(english));
  document.getElementById('zh').setAttribute('aria-pressed',String(!english));
  document.querySelector('.lx-languages').setAttribute('aria-label',english?'Language':'语言');
}
let en=firstLanguage()==='en',mode='text',dark=matchMedia('(prefers-color-scheme:dark)').matches;
let opts=defaults(mode), ignored=new Set(), plan, source='',page=0;
let history=[], revision=0, typingUntil=0, clearTimer;
const pageSize=12;
const L=(zh,english)=>en?english:zh;
const phrases={
 edge:['清理行首行尾','Trim line edges','去掉行两端的普通空格，保留中文全角缩进。','Trim regular spaces at line edges.'],
 spaces:['整理连续空格','Reduce repeated spaces','英文词间留一个空格，中文之间的连续空格去掉。','Keep a single separator between words.'],
 blank:['整理多余空行','Reduce blank lines','段落之间最多留一行，去掉首尾空行。','Keep one blank line between paragraphs and none at the edges.'],
 join:['合并断行','Join wrapped lines','日常模式只合并逗号、顿号处的断行。PDF 模式也尝试连接未结束的句子。','Everyday joins lines after commas. PDF text also joins unfinished sentences.'],
 cjk:['清理中文间隔','Close CJK gaps','去掉汉字与常见中文标点之间的单个空格。','Remove spaces between CJK characters and punctuation.'],
 indent:['去掉共同缩进','Remove common indent','只移除所有非空行开头完全相同的空格或制表符。','Strip the exact indent shared by all nonempty lines.']
};
function sample(){
 if(mode==='code')return '    def welcome(name):\n        message = "Hello,  " + name\n        return message\n\n    print(welcome("LXTextMend"))';
 if(mode==='pdf')return L('深 海 中 的 微 生 物\n能在极端环境中生存。研究人员发\n现，它们可以利用化学能。\n\n\n这些结果为理解生命的适应机\n制提供了新的线索。','Deep-sea microbes live in\nextreme environments. Researchers\nfound that they can use chemical energy.\n\n\nThese results shed light on\nhow life adapts.');
 return L('  周末的   阅读计划   \n\n\n清晨的阳光洒在书桌上，\n我给自己泡了   一杯茶。\n\n\n  今天想读完手头的这本书，\n再把喜欢的  句子摘抄下来。  \n\n下午，去公园走一走。','   Weekend   reading notes   \n\n\nIn the morning,\nI made a   cup of tea.\n\n\n  When I finish this book,\nI will write down a few   favorite lines.   \n\nThen I will go for a walk.');
}
function el(tag,text,cls,parent=box) {
 const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;parent.append(n);return n;
}
function setTheme(){
 document.documentElement.dataset.theme=dark?'dark':'light';
 $('theme').innerHTML=icon(dark?'sun':'moon');
 $('theme').title=dark?L('切换到浅色','Use light theme'):L('切换到深色','Use dark theme');
 $('theme').setAttribute('aria-label',$('theme').title);
}
function translate(){
 document.documentElement.lang=en?'en':'zh-CN';
 document.title=L('LXTextMend · 文本排版修复器','LXTextMend · Text cleaner');
 document.querySelectorAll('[data-i]').forEach(n=>n.textContent=L(...n.dataset.i.split('|')));
 document.querySelectorAll('[data-label]').forEach(n=>{
  const label=L(...n.dataset.label.split('|'));
  n.setAttribute('aria-label',label);if(n.nodeName==='BUTTON')n.title=label;
 });
 updateSwitch(en);
 setTheme();
}
function notice(text='',error=false){
 clearTimeout(clearTimer);
 $('notice').textContent=text;
 $('notice').parentElement.className='note'+(text?' filled':'')+(error?' error':'');
 const bar=$('notice').parentElement;
 if(text&&bar.getBoundingClientRect().bottom>innerHeight-6)bar.classList.add('floating');
 if(text&&(!error||bar.classList.contains('floating')))clearTimer=setTimeout(()=>notice(),error?10000:5000);
}
function saveState(){
 history.push({source,mode,opts:{...opts},ignored:new Set(ignored)});
 while(history.length>16||history.reduce((s,x)=>s+x.source.length+x.ignored.size*8,0)>1700000&&history.length>1)history.shift();
 typingUntil=0;
}
function count(value){
 const chars=value.length<=limit?Array.from(value).length:value.length;
 const lines=value?value.split('\n').length:0;
 return L(chars.toLocaleString()+' 字符 · '+lines+' 行',chars.toLocaleString()+(chars===1?' char · ':' chars · ')+lines+(lines===1?' line':' lines'));
}
function display(){
 const tooLong=source.length>limit;
 const result=tooLong?'':render(plan,ignored);
 if(output.value!==result)output.value=result;
 $('before').textContent=count(source);$('after').textContent=count(result);
 $('emptyLeft').hidden=!!source;
 $('emptyRight').hidden=!!result;
 $('emptyRight').querySelector('svg').hidden=!!source;
 $('resultHint').textContent=tooLong?L('请分段粘贴，原文仍在。','Split the text into smaller parts.'):source?
  L('只有空白内容，请粘贴其他文字。','Only whitespace remains. Try another text.'):
  L('修复后的文字会出现在这里','Your cleaned text will appear here');
 $('clear').disabled=!source;
 $('copy').disabled=$('save').disabled=!result;
 $('undo').hidden=!history.length;
 $('jump').hidden=!result;
 const n=plan.edits.length-ignored.size;
 const changes=$('changes');
 changes.hidden=!plan.edits.length;
 changes.textContent=L('查看修改 · '+n+' 处','Review edits · '+n);
 const custom=Object.entries(defaults(mode)).some(([k,v])=>opts[k]!==v);
 $('reset').hidden=$('dot').hidden=!custom;
 for(const b of modes)b.setAttribute('aria-pressed',b.value===mode);
 document.querySelector('.work').classList.toggle('code',mode==='code');
 const hints={
  text:L('保留段落和列表，只在逗号、顿号后尝试接行。','Keeps paragraphs and lists. Only joins lines after commas.'),
  pdf:L('粘贴从 PDF 复制的文字。合并断行可能连起标题，请对照原文。','Paste text copied from a PDF. Check for headings joined to body text.'),
  code:L('只去掉每行共同的缩进，保留相对层级。复制前请核对。','Only shared indentation is removed. Review the result before use.')
 };
 if(!opts.join&&mode!=='code')hints[mode]=L('已保留原有断行，其他选项可在“修复选项”中调整。','Line breaks are preserved. Adjust cleanup in Options.');
 $('hint').textContent=(source&&!tooLong&&result===source?L('文字未改动。','No changes. '):'')+
   (source&&n&&mode==='text'?L('可在“查看修改”中逐条保留原样。','Use Review edits to restore individual changes.'):hints[mode]);
 if(tooLong)notice(L('文字太长，请分成每次不超过 20 万个普通字符的小段。表情可能占两个位置。','Text too long. Split it into chunks of up to 200,000 UTF-16 units.'),true);
}
function refresh(reset=true){
 revision++;
 notice();
 if(reset)ignored=new Set();
 if(input.value!==source)input.value=source;
 plan=analyze(source.length>limit?'':source,mode,opts);
 display();
}
function replace(value,why){
 saveState();
 source=value.replace(/\r\n?/g,'\n');
 refresh();
 if(why&&source.length<=limit) notice(why);
}
input.addEventListener('input',e=>{
 if(source===input.value)return;
 const bulk=/paste|drop|history/i.test(e.inputType||'');
 if(bulk||Date.now()>typingUntil)saveState();
 typingUntil=bulk?0:Date.now()+750;
 source=input.value;
 refresh();
});
document.addEventListener('paste',e=>{
 if(dialog.open||e.target===input||e.target===output)return;
 const value=e.clipboardData?.getData('text/plain');
 if(!value)return;
 e.preventDefault();
 replace(value);
 input.focus();
});
$('paste').onclick=async()=>{
 const token=revision;
 try{
   const value=await navigator.clipboard.readText();
   if(token!==revision)return;
   if(value)replace(value);
   else notice(L('剪贴板里没有文字，请先复制一段文字。','Copy some text first.'),true);
 }catch{
   if(token!==revision)return;
   notice(L('请在原文框按 '+key+' + V 粘贴。手机上可以长按后选择“粘贴”。','Press '+key+' + V in Original, or touch and hold to paste.'),true);
 }
 input.focus();
};
$('sample').onclick=()=>replace(sample(),L('已填入示例，点击“撤销”可返回。','Sample loaded. Use Undo to return.'));
$('clear').onclick=()=>{replace('');$('paste').focus()};
$('undo').onclick=()=>{
 const last=history.pop();if(!last)return;
 ({source,mode,opts,ignored}=last);
 typingUntil=0;refresh(false);
 if(!history.length)(source?input:$('paste')).focus();
};
for(const b of modes)b.onclick=()=>{
 if(b.value===mode)return;
 saveState();mode=b.value;opts=defaults(mode);refresh();
};
$('reset').onclick=()=>{saveState();opts=defaults(mode);refresh();$('options').focus()};
for(const id of ['en','zh']) $(id).onclick=()=>{
 en=id==='en';
 rememberLanguage(en?'en':'zh-CN');
 translate();notice();display();
};
$('theme').onclick=()=>{dark=!dark;setTheme()};
$('copy').onclick=async()=>{
 const text=output.value;
 if(!text)return;
 try{
   await navigator.clipboard.writeText(text);
   notice(L('已复制到剪贴板，可以去粘贴了。','Copied to clipboard.'));
 }catch{
   output.focus();output.select();output.setSelectionRange(0,output.value.length);
   notice(L('结果已选中。请按 '+key+' + C 复制，或长按后选择“复制”。','Result selected. Press '+key+' + C or touch and hold to copy.'),true);
 }
};
$('save').onclick=()=>{
 if(!output.value)return;
 const a=document.createElement('a');
 const url=URL.createObjectURL(new Blob(['\uFEFF',output.value],{type:'text/plain;charset=utf-8'}));
 a.href=url;a.download='LXTextMend-'+Date.now()+'.txt';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
 notice(L('已请求下载 TXT 文件，请查看浏览器下载列表。','Check your browser downloads for the TXT file.'));
};
async function openFile(file){
 if(!file)return;
 const token=revision;
 if(!/\.txt$/i.test(file.name)||file.size>800004){
  notice(L('请选择较小的 TXT 纯文本文件。PDF 请直接复制其中的文字。','Choose a small TXT file. For a PDF, copy and paste its text.'),true);return;
 }
 try{
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(token!==revision)return;
   const decoder=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':'utf-8';
   const value=new TextDecoder(decoder,{fatal:true}).decode(bytes);
   if(value.includes('\0'))throw Error();
   if(!value.trim()||value.length>limit){notice(L('文件为空或过长。请打开文件，分段复制文字。','Empty or too long. Copy text in smaller parts.'),true);return}
   replace(value,L('已导入文字，原文件没有改动。','Loaded a copy. The original file is unchanged.'));
 }catch{notice(L('无法读取文件编码，请用记事本打开后复制文字，或另存为 UTF-8。','Unsupported encoding. Copy the text or save as UTF-8 first.'),true)}
}
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';await openFile(f)};
document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
document.addEventListener('drop',async e=>{
 if(!e.dataTransfer.files.length)return;
 e.preventDefault();
 if(!dialog.open){
  if(e.dataTransfer.files.length===1)await openFile(e.dataTransfer.files[0]);
  else notice(L('请一次只拖入一个 TXT 文件。','Drop one TXT file at a time.'),true);
 }
});
$('jump').onclick=()=>{
 output.focus({preventScroll:true});
 $('right').scrollIntoView({block:'center'});
};

function show(title,edits=false) {
 box.replaceChildren();$('dialogTitle').textContent=title;
 $('pages').hidden=!edits||plan.edits.length<=pageSize;
 dialog.showModal();box.scrollTop=0;
}
$('close').onclick=$('done').onclick=()=>dialog.close();
$('options').onclick=()=>{
 show(L('修复选项','Cleanup options'));
 el('p',L('勾选后立即预览。更换模式或选项时会重新计算全部修改。','Changes apply instantly. Switching modes or options recalculates all edits.'));
 for(const [k,v] of Object.entries(opts)){
   const label=el('label',null,'opt');
   const cb=el('input',null,'',label);cb.type='checkbox';cb.id='opt-'+k;cb.checked=v;
   const t=phrases[k],name=el('span',L(t[0],t[1]),'',label);
   el('small',L(t[2],t[3]),'',name);
   cb.onchange=()=>{saveState();opts[k]=cb.checked;refresh()};
 }
};
function visible(ws){
 if(!ws)return L('删除','remove');
 const chars=Array.from(ws.slice(0,7),c=>({'\n':'↵','\t':'⇥',' ':'·','\u00a0':'⍽'}[c]||'□'));
 return ws.length>7?chars.join('')+'… ×'+ws.length:chars.join('');
}
function listEdits(){
 box.replaceChildren();
 el('p',L('· 是空格，↵ 是换行，⇥ 是制表符。可逐处选择保留原样。','· space, ↵ line break, ⇥ tab. Choose which edits to keep.'));
 const start=page*pageSize;
 for(const e of plan.edits.slice(start,start+pageSize)) {
   const wrap=el('div',null,'change');
   const section=el('div',null,'',wrap);
   const desc=L('第 '+e.line+' 行 · ','Line '+e.line+' · ')+L(...phrases[e.kind]);
   el('small',desc,'',section);
   const line=el('code',null,'',section);
   const side=s=>s.replace(/\n/g,'↵');
   line.append(side(source.slice(Math.max(0,e.start-8),e.start)));
   el('span',visible(e.before),'del',line);
   if(e.after)el('span',visible(e.after),'ins',line);
   line.append(side(source.slice(e.end,e.end+8)));
   const btn=el('button',null,'link',wrap);btn.dataset.edit=e.id;
   function state(){
     const keep=ignored.has(e.id);
     wrap.classList.toggle('kept',keep);
     btn.textContent=keep?L('重新修复','Reapply'):L('保留原样','Restore');
     btn.setAttribute('aria-label',btn.textContent+' · '+desc+' · '+(e.id+1));
   }
   state();
   btn.onclick=()=>{
     saveState();
     if(ignored.has(e.id))ignored.delete(e.id);else ignored.add(e.id);
     state();display();revision++;
   };
 }
 $('prev').disabled=page===0;
 $('next').disabled=start+pageSize>=plan.edits.length;
 $('number').textContent=(page+1)+' / '+Math.ceil(plan.edits.length/pageSize);
 box.scrollTop=0;
}
$('changes').onclick=()=>{show(L('逐条查看修改','Review changes'),true);page=0;listEdits()};
$('next').onclick=()=>{page++;listEdits()};
$('prev').onclick=()=>{page--;listEdits()};
$('help').onclick=()=>{
 show(L('使用帮助','Help'));
 const guide=en?[
 ['1. Paste or type','Paste text in Original or drop one .txt file. Up to 200,000 UTF-16 units. Use the sample first to see the difference.'],
 ['2. Choose a mode','Everyday keeps most line breaks. PDF text joins unfinished lines and closes CJK gaps. For code, commands, paths or tables use Code, which removes only common indentation.'],
 ['3. Review and copy','Restore individual edits with Review edits. Changes to the original, options or mode recalculate edits. Undo restores recent actions. Copy or download a UTF-8 text file.'],
 ['Limitations','Plain text only. No OCR or PDF opening. Spacing can carry meaning. Check formulas, lists, quoted strings and hyphens. PDF text may join separate lines.'],
 ['Privacy','No text is uploaded. Paste reads only when requested. Recent actions stay in this tab until reloaded. Clear is reversible. Clipboard and downloaded files are managed by your device.']
 ]:[
 ['1. 粘贴或输入','点击原文区域，按 '+key+' + V 粘贴。也可以拖入一个 TXT 文件，或先点“试试示例”。单次约 20 万个普通字符，表情等可能占两个位置。'],
 ['2. 选合适的模式','日常文本保留大多数换行。从 PDF 复制后断成很多行，可选“PDF 段落”。代码、命令、路径或表格请选择“代码缩进”，它只去掉共同缩进。'],
 ['3. 检查后复制','点击“查看修改”可逐处保留原样。修改原文、切换模式或选项会重新计算。“撤销”可退回最近的操作。复制结果，或点下载图标另存 UTF-8 文本。'],
 ['哪些地方要核对？','只处理纯文字，不能读取 PDF、图片或保留字体。断行和空格有时是有意的，请核对标题、引号、公式和连字符。命令不会被执行。'],
 ['文字去了哪里？','文字只在本机处理，不监听剪贴板。点“粘贴文字”时才请求读取。清空后仍能撤销，刷新可丢弃页面内的历史。剪贴板和已下载文件由设备管理。']
 ];
 for(const [h,p] of guide){el('h3',h);el('p',p)}
};
translate();
input.value='';output.value='';
refresh();

})();
