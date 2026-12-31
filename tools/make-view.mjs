import {readFileSync,writeFileSync} from 'node:fs';
const f=p=>new URL(p,import.meta.url), data=readFileSync(f('../fixtures/traces.json'),'utf8'),solver=readFileSync(f('../src/atlas.mjs'),'utf8').replace('export function inspect','function inspect');
const doc=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tap Atlas · Trace reader</title><style>
:root{color-scheme:dark;font:16px/1.5 system-ui,sans-serif;background:#101820;color:#f8f6ed}body{max-width:850px;margin:auto;padding:22px}header{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;border-bottom:1px solid #5c7181}h1{margin:0 0 10px;letter-spacing:-.04em;font-size:clamp(2rem,6vw,3.6rem)}header span,.eyebrow{font-size:.75rem;letter-spacing:.14em;font-weight:700;color:#9be7d2}select,button{box-sizing:border-box;font:inherit;background:#233643;color:inherit;border:1px solid #8fabb7;border-radius:6px;padding:.55rem;margin:4px 6px 4px 0}select{max-width:100%}button{cursor:pointer}figure{margin:14px 0}svg{width:100%;height:auto;max-height:440px;background:#26333e;border:1px solid #617581;border-radius:10px;display:block;touch-action:manipulation}figcaption{color:#c5d6dc;font-size:.86rem;padding-block:7px}.result{font-size:1.2rem;font-weight:650}.facts{font-family:monospace;background:#16242e;border-inline-start:3px solid #9be7d2;padding:10px;overflow-wrap:anywhere}footer{color:#aebdc5;font-size:.85rem;margin:20px 0}label{display:block}.tag{color:#f6bf72}#reset{float:right}.hidden{display:none}</style>
<header><h1>Tap Atlas</h1><span>INPUT FORENSICS / 01</span></header><p>One tap, three possible answers: a tile, empty space, or not enough evidence. Inspect a synthetic trace or tap the diagram to try another point.</p>
<label for="choice" class="eyebrow">CASE FILE</label><select id="choice"></select><button id="reset">Restore trace</button>
<figure><svg id="diagram" role="img" aria-label="Trace geometry and recorded tap"></svg><figcaption>Blue: logical board · charcoal: canvas gutter · orange cross: pointer. Tile numbers are zero-based (column, row).</figcaption></figure>
<div class="eyebrow">DECISION</div><div id="result" class="result" aria-live="polite"></div><p id="facts" class="facts"></p><p id="explain"></p><footer>No tracking, network, or real user traces. This model supports centered contain, CSS client pixels and axis-aligned content rectangles only. A stale snapshot is never silently repaired.</footer><script>
${solver}
const dataset=${data}, select=document.querySelector('#choice'), svg=document.querySelector('#diagram'),NS='http://www.w3.org/2000/svg',cases=dataset.cases.map(c=>({...dataset.base,...c}));let current;
for(let index=0;index<cases.length;index++){const o=document.createElement('option');o.value=index;o.textContent=String(index+1).padStart(2,'0')+' · '+cases[index].name;select.append(o);}
const make=(n,a,text)=>{const el=document.createElementNS(NS,n);for(const [k,v] of Object.entries(a))el.setAttribute(k,v);if(text)el.textContent=text;svg.append(el);return el};
function paint(t){svg.replaceChildren();const [x,y,W,H]=t.rect,[a,b]=t.board,[C,R]=t.grid,[px,py]=t.pointer,s=Math.min(W/a,H/b),w=s*a,h=s*b,l=x+(W-w)/2,top=y+(H-h)/2,pad=.055*Math.max(W,H);
svg.setAttribute('viewBox',[x-pad,y-pad,W+2*pad,H+2*pad].join(' '));
make('rect',{x,y,width:W,height:H,fill:'#17202b',stroke:'#98a7b0','stroke-dasharray':'4 2'});
const r=inspect(t);for(let j=0;j<R;j++)for(let i=0;i<C;i++){const hot=r.decision==='HIT'&&r.tile[0]===i&&r.tile[1]===j;
make('rect',{x:l+i*w/C,y:top+j*h/R,width:w/C,height:h/R,fill:hot?'#9be7d2':(i+j)%2?'#294552':'#315668',stroke:'#9abad0','stroke-width':.7});
make('text',{x:l+(i+.5)*w/C,y:top+(j+.54)*h/R,fill:hot?'#16242e':'#dee6e8','text-anchor':'middle','font-size':Math.min(w/C,h/R)*.19},i+','+j);}
make('circle',{cx:px,cy:py,r:4.5,fill:'none',stroke:'#ffa047','stroke-width':2});make('path',{d:'M '+(px-8)+' '+py+' h 16 M '+px+' '+(py-8)+' v 16',stroke:'#ffae60','stroke-width':1.1});
document.querySelector('#result').textContent=r.decision+(r.tile?' · tile '+r.tile.join(', '):' · '+r.why);
document.querySelector('#facts').textContent='client ('+px.toFixed(2)+', '+py.toFixed(2)+') · '+t.space+' · DPR '+t.dpr+' · event epoch '+t.eventEpoch+' / geometry '+t.geometryEpoch;
document.querySelector('#explain').textContent=({bars:'The board uses only the aspect-fitted region. The colored tiles cannot receive taps in the surrounding gutter.',epoch:'The event and layout cannot be joined to one snapshot. The displayed rectangle is evidence from a different or unidentified epoch, not proof of a hit.',coordinates:'Compare CSS client coordinates to the measured content rectangle. The backing bitmap and DPR do not change the physical position of this point.'})[r.rule];
}
function reset(){current={...cases[Number(select.value)]};paint(current);}select.onchange=reset;document.querySelector('#reset').onclick=reset;
svg.addEventListener('pointerdown',e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());current={...current,pointer:[p.x,p.y]};paint(current)});reset();
</script></html>`;
writeFileSync(f('../trace-reader.html'),doc);
