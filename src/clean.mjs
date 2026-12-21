// Output is assembled from disjoint edits to whitespace. Offsets are UTF-16.
export function defaults(mode='text'){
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

export function analyze(input,mode='text',overrides={}) {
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

export function render(plan,ignored=new Set()){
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
