/* Local zsh-style event and word history expansion. No eval or OS execution. */
(() => {
'use strict';
function lex(source){
  const tokens=[];let start=-1,value='',quote='';
  const flush=end=>{if(start>=0){tokens.push({raw:source.slice(start,end),value,start,end,pipe:false});start=-1;value='';}};
  for(let i=0;i<source.length;i++){
    const ch=source[i];
    if(ch==='\\'&&quote!=="'"){if(start<0)start=i;if(i+1<source.length)value+=source[++i];else throw Error('Trailing escape');continue;}
    if(quote){if(ch===quote)quote='';else value+=ch;continue;}
    if(ch==='"'||ch==="'"){if(start<0)start=i;quote=ch;continue;}
    if(/\s/.test(ch)){flush(i);continue;}
    if(ch==='|'){flush(i);tokens.push({raw:'|',value:'|',start:i,end:i+1,pipe:true});continue;}
    if(start<0)start=i;value+=ch;
  }
  if(quote)throw Error('Unclosed quote');flush(source.length);return tokens;
}
function pipeline(source){const parts=[];let start=0;for(const t of lex(source)){if(t.pipe){parts.push(source.slice(start,t.start).trim());start=t.end;}}parts.push(source.slice(start).trim());if(parts.length>8||parts.some(p=>!p))throw Error('Invalid pipeline');return parts;}
function expand(source,history,first=1){
  let result='',quote='',changed=false;
  const error=ref=>{throw Error(`zsh: event not found: ${ref}`);};
  const wordError=ref=>{throw Error(`zsh: no such word in event: ${ref}`);};
  function pick(event,ref,selector){
    if(event===undefined)error(ref);
    if(selector===null)return event;
    const words=lex(event).map(t=>t.raw),last=words.length-1;
    if(selector==='*')return words.slice(1).join(' ');
    if(selector==='$'){if(last<0)wordError(ref);return words[last];}
    if(selector==='^'){if(last<1)wordError(ref);return words[1];}
    const match=selector.match(/^(\d+)(?:([-*])(\d+|\$)?)?$/);
    if(!match)wordError(ref);
    const a=Number(match[1]);let b=a;
    if(match[2]==='*')b=last;
    else if(match[2]==='-')b=match[3]==='$'?last:match[3]===undefined?last-1:Number(match[3]);
    if(a>last||b>last||a>b)wordError(ref);
    return words.slice(a,b+1).join(' ');
  }
  for(let i=0;i<source.length;){
    const ch=source[i],next=source[i+1];
    if(ch==='\\'&&quote!=="'"){result+=source.slice(i,i+2);i+=2;continue;}
    if(ch==="'"&&quote!=='"'){quote=quote==="'"?'':"'";result+=ch;i++;continue;}
    if(ch==='"'&&quote!=="'"){quote=quote==='"'?'':'"';result+=ch;i++;continue;}
    if(ch!=='!'||quote==="'"||!next||/[\s=()]/.test(next)){result+=ch;i++;continue;}
    const start=i++;let event,selector=null;
    if(source[i]==='!'){event=history.at(-1);i++;}
    else if(/[$*^:]/.test(source[i])){event=history.at(-1);}
    else if(source[i]==='#'){event=result;i++;}
    else if(source[i]==='?'){
      const close=source.indexOf('?',i+1);if(close<0)throw Error('zsh: unterminated history search');
      const term=source.slice(i+1,close);if(!term)error('!? ?');event=history.findLast(c=>c.includes(term));i=close+1;
    }else{
      const num=source.slice(i).match(/^-?\d+/);
      if(num){const n=Number(num[0]);event=n<0?history.at(n):history[n-first];if(n===0)event=undefined;i+=num[0].length;}
      else{const prefix=source.slice(i).match(/^[^\s:!$*^|;()'"\\]+/);if(!prefix){result+='!';continue;}event=history.findLast(c=>c.startsWith(prefix[0]));i+=prefix[0].length;}
    }
    if(source[i]===':'){
      i++;const m=source.slice(i).match(/^(?:[$*^]|\d+(?:-\d+|-\$|-|\*)?)/);if(!m)throw Error('zsh: unsupported history word designator');selector=m[0];i+=selector.length;
    }else if(source[i]&&/[$*^]/.test(source[i])){selector=source[i++];}
    const ref=source.slice(start,i);result+=pick(event,ref,selector);changed=true;
    if(result.length>8192)throw Error('Expanded command too long.');
  }
  return {command:result,changed};
}
window.CTFHistory=Object.freeze({lex,pipeline,expand});
})();
