import type { ProcessDefinition } from '../core/types/process.ts';

type Point = { x:number; y:number; side:'bottom'|'right' };
export function layout(def: ProcessDefinition, compact = false, aspect = 2.15) {
  const edges = def.edges.filter(e=>!e.loop);
  const ranks = new Map<string,number>();
  const pending = new Set(def.nodes.map(n=>n.id));
  while (pending.size) {
    const size = pending.size;
    for (const id of pending) {
      const incoming = edges.filter(e=>e.to===id);
      if (incoming.some(e=>!ranks.has(e.from))) continue;
      ranks.set(id,Math.max(0,...incoming.map(e=>ranks.get(e.from)!+1)));
      pending.delete(id);
    }
    if (pending.size===size) throw new Error('Zyklus ohne Rückkante');
  }
  const rows = Array.from({length:Math.max(...ranks.values())+1},()=>[] as string[]);
  for (const [id,i] of ranks) rows[i]!.push(id);
  const via = new Map<string,string[]>();
  for (const e of edges) {
    const keys:string[]=[];
    for (let i=ranks.get(e.from)!+1; i<ranks.get(e.to)!; i++) {
      const key = ':'+e.id+':'+i;
      rows[i]!.push(key);
      keys.push(key);
    }
    via.set(e.id,keys);
  }
  // Fold once at the decision. Alternate routes share a common return direction.
  const lanes = Math.max(...rows.map(r=>r.length));
  const splitAt = rows.findIndex(row=>row.length>1);
  const turn = splitAt<0 ? Math.ceil(rows.length/2) : splitAt;
  const cols = Math.max(turn,rows.length-turn);
  const width = compact ? Math.max(380,lanes*148) : Math.max(1130,cols*258+210, Math.min(1630,aspect*(lanes>1 ? 710 : 508)));
  const points = new Map<string,Point>();
  const fan = !compact && lanes===3 && rows.length===turn+2 && rows[turn]?.length===3;
  let y=0;
  rows.forEach((row,i)=>{
    const split=row.length>1;
    const count=i<turn?turn:rows.length-turn;
    const index=i<turn?i:rows.length-i-1;
    if(compact) y+=split?99:77;
    row.forEach((id,j)=>{
      const offset=j-(row.length-1)/2;
      if(compact) {
        points.set(id,{x:split?width/2+offset*(lanes>2?148:184):99,y,side:split?'bottom':'right'});
      } else if (fan && i>=turn) {
        points.set(id,{x:split?width-245-j*(width-712)/2:126,y:392,side:'bottom'});
      } else {
        const x=126+(width-358)*index/Math.max(1,count-1);
        points.set(id,{x,y:i<turn?104:344+(lanes-1)*124+offset*248,side:'bottom'});
      }
    });
    if(compact) y+=split?186:77;
  });
  const paths=new Map<string,string>();
  const labels=new Map<string,{x:number;y:number}>();
  for (const e of def.edges) {
    const a=points.get(e.from)!;
    const b=points.get(e.to)!;
    const rank=ranks.get(e.from)!;
    const dir=rank<turn?1:-1;
    let d:string;
    if (e.loop) d='M'+a.x+' '+a.y+' H12 V'+b.y+' H'+b.x;
    else if (fan && rank===turn-1) {
      // Branch below the decision into three parallel choices.
      const bend = width-89;
      d='M'+(a.x+76)+' '+a.y+' H'+(bend-26)+'q26 0 26 26V230q0 26 -26 26 H'+(b.x+26)+'q-26 0 -26 26 V311';
    } else if (fan && rank===turn) {
      d='M'+(a.x+76)+' '+a.y+'h40q26 0 26 26V569q0 26 -26 26 H309q-26 0 -26 -26V418q0 -26 -26 -26H208';
    } else if (!compact && rank===turn-1) {
      const lane=rows[turn]!.indexOf(e.to);
      const right=width-91+lane*32;
      const r=29;
      d='M'+(a.x+76)+' '+a.y+' H'+(right-r)+'q'+r+' 0 '+r+' '+r+
        ' V'+(b.y-r)+'q0 '+r+' -'+r+' '+r+' H'+(b.x+82);
    } else {
      const start=compact ? [a.x,a.y+(a.side==='bottom'?(edges.some(edge=>edge.to===e.from && edge.label)?154:111):49)] : [a.x+dir*76,a.y];
      d='M'+start.join(' ');
      let prev=start;
      for(const id of [...via.get(e.id)!,e.to]) {
        const p=points.get(id)!;
        const inset=id===e.to?(compact?52:82):0;
        const end=compact?[p.x,p.y-inset]:[p.x-dir*inset,p.y];
        const mid=compact?(prev[1]!+end[1]!)/2:(prev[0]!+end[0]!)/2;
        d+=' C'+(compact?[prev[0],mid,p.x,mid,...end]:[mid,prev[1],mid,p.y,...end]).join(' ');
        prev=end;
      }
    }
    paths.set(e.id,d);
    if(e.label) labels.set(e.id,{x:b.x,y:b.y+(compact?(lanes>2?132:109):fan?165:-99)});
  }
  return {compact,lanes,width,height:compact?y:fan?624:499+(lanes-1)*248,points,paths,labels};
}
