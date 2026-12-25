// Each reel holds individual WebP renders and a little-endian offset table.
// Decode just the requested view and nearby views. The full-resolution front
// image remains a normal <img>, including when an asset cannot be decoded.
const sets = new Map();
const decode = async blob => {
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(blob); } catch { /* try the HTML image decoder */ }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally { URL.revokeObjectURL(url); }
};
function reel(name) {
  if(sets.has(name))return sets.get(name);
  const count=name==='console'?53:41, front=name==='console'?0:20;
  let bytes,table,loading;
  const cached=new Map(),pending=new Set(),listeners=new Set();
  async function warm() {
    if(loading)return loading;
    loading=(async()=>{
      const res=await fetch('motion/'+name+'.bin');
      if(!res.ok)throw new Error('Missing views for '+name);
      const data=await res.arrayBuffer();
      const view=new DataView(data);
      const offsets=Array.from({length:count+1},(_,i)=>view.getUint32(i*4,true));
      if(offsets[0]!==4*offsets.length||offsets[count]!==data.byteLength)throw new Error('Incomplete views');
      table=offsets;bytes=data;
      for(const refresh of listeners)refresh();
    })().catch(()=>{loading=null;});
    return loading;
  }
  async function request(index) {
    if(!bytes||index===front||pending.has(index)||cached.has(index)||index<0||index>=count||pending.size>=5)return;
    pending.add(index);
    try{
      const slice=bytes.slice(table[index],table[index+1]);
      const decoded=await decode(new Blob([slice],{type:'image/webp'}));
      cached.set(index,decoded);
      if(cached.size>9) {
        const oldest=cached.keys().next().value;
        cached.get(oldest)?.close?.();cached.delete(oldest);
      }
    }catch{
      pending.delete(index);
      return;
    }
    pending.delete(index);
    for(const refresh of listeners)refresh();
  }
  const result={warm,front,request,cached,listeners};
  sets.set(name,result);
  return result;
}
export function warmReel(name){return reel(name).warm()}
export function mountReel(root,name,post=()=>{}) {
  const group=reel(name), canvas=root.querySelector('.angle');
  const c=canvas.getContext('2d',{alpha:true});
  let current=group.front,wanted=group.front,direction=1;
  root.dataset.frame=current;
  post(current);
  const redraw=()=>{
    if(wanted===current||!c)return;
    let frame=wanted;
    if(wanted!==group.front&&!group.cached.has(wanted)){
      group.request(wanted);
      // On slower decoders keep moving toward the target, never backtrack.
      const distance=i=>Math.abs(i-wanted);
      frame=current;
      for(const candidate of group.cached.keys()){
        if(distance(candidate)<distance(frame))frame=candidate;
      }
      if(frame===current)return;
    }
    const img=group.cached.get(frame);
    if(img){
      c.clearRect(0,0,canvas.width,canvas.height);
      c.drawImage(img,0,0,canvas.width,canvas.height);
      group.cached.delete(frame);group.cached.set(frame,img);
    }
    root.classList.toggle('has-frame',!!img);
    current=frame;
    root.dataset.frame=current;
    post(current);
    if(img&&current===wanted){
      group.request(current+direction);
      group.request(current+2*direction);
    }
  };
  group.listeners.add(redraw);
  return angle=>{
    const next=Math.round(angle);
    if(next===wanted)return;
    direction=next>wanted?1:-1;
    wanted=next;
    if(wanted!==group.front)group.warm();
    redraw();
  };
}
