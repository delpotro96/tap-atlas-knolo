/** Traces use CSS client coordinates and an axis-aligned canvas content box.
 * No pixel-buffer coordinates are consumed. Rotation, padding, or object-fit
 * modes other than centered contain are deliberately not estimated. */
export function inspect(t) {
 const stop=(why, rule)=>({decision:'ABSTAIN',why,rule});
 if (!t || typeof t!=='object') return stop('missing trace','epoch');
 if (!Number.isSafeInteger(t.eventEpoch)||!Number.isSafeInteger(t.geometryEpoch)||t.eventEpoch<0||t.geometryEpoch<0||t.eventEpoch!==t.geometryEpoch) return stop('event and geometry are from different or unknown snapshots','epoch');
 if (t.fit!=='center-contain'||t.space!=='css-client'||t.transform!=='axis-aligned') return stop('unsupported coordinate convention','coordinates');
 const [r,b,g,p]=[t.rect,t.board,t.grid,t.pointer];
 if (![r,b,g,p].every(x=>Array.isArray(x))||r.length!==4||b.length!==2||g.length!==2||p.length!==2||![...r,...b,...g,...p].every(Number.isFinite)||Math.min(r[2],r[3],...b)<=0||!g.every(x=>Number.isSafeInteger(x)&&x>=1&&x<=1000)) return stop('invalid or missing geometry','coordinates');
 const scale=Math.min(r[2]/b[0],r[3]/b[1]), w=scale*b[0], h=scale*b[1];
 const left=r[0]+(r[2]-w)/2,top=r[1]+(r[3]-h)/2;
 if (![scale,w,h,left,top,left+w,top+h].every(Number.isFinite)||scale<=0||left+w===left||top+h===top) return stop('collapsed or unrepresentable geometry','coordinates');
 const [x,y]=p;
 if(x<r[0]||y<r[1]||x>=r[0]+r[2]||y>=r[1]+r[3]) return {decision:'MISS',why:'outside canvas',rule:'bars'};
 if(x<left||y<top||x>=left+w||y>=top+h) return {decision:'MISS',why:'letterbox gutter',rule:'bars'};
 const col=Math.min(g[0]-1,Math.floor((x-left)/w*g[0])),row=Math.min(g[1]-1,Math.floor((y-top)/h*g[1]));
 return {decision:'HIT',tile:[col,row],rule:'coordinates'};
}
