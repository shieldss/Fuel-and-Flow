// Keep the upstream lens engine optional. Native HTML owns focus, input and actions;
// these small, decorative canvases sample a synthetic theme texture, never page content.
let generation=0, dispose=()=>{}, engineModule, observePreferences;
export function refreshLiquidGlass() {
 const id=++generation;
 dispose();
 dispose=()=>{};
 if(document.body.getAttribute?.('data-theme')!=='liquid-glass')return;
 const reduced=matchMedia('(prefers-reduced-transparency: reduce)');
 const forced=matchMedia('(forced-colors: active)');
 if(!observePreferences){
  observePreferences=[reduced,forced];
  for(const query of observePreferences)query.addEventListener('change',refreshLiquidGlass);
 }
 if(reduced.matches||forced.matches||typeof ResizeObserver!=='function'||typeof IntersectionObserver!=='function')return;
 engineModule??=import('./vendor/liquid-glass-engine.js?v=2.24.27');
 void engineModule.then(({getGlassEngine,DESIGN_HEIGHT,stepSpring})=>{
  if(id!==generation||reduced.matches||forced.matches)return;
  const engine=getGlassEngine();
  if(!engine)return;
  const seen=new Map(), entries=[], input=new AbortController();
  const css=getComputedStyle(document.body);
  const color=key=>engine.resolveColor(css.getPropertyValue(key).trim()).slice(0,3);
  const surface=color('--surface'),base=color('--bg'),a=color('--lg-pool-a'),b=color('--lg-pool-b');
  const dark=document.body.classList.contains('dark');
  const [rgbA,rgbB]=[a,b].map(rgb=>rgb.map(v=>Math.round(v*255)).join(','));
  const frost='rgb('+surface.map(v=>Math.round(v*255)).join(',')+')';
  const measure=new ResizeObserver(items=>{
   for(const {target} of items){const view=seen.get(target);if(view){view.dirty=true;view.repaint=true;}}
   engine.wake();
  });
  const visible=new IntersectionObserver(items=>{
   for(const {target,isIntersecting} of items){const view=seen.get(target);if(view){view.visible=isIntersecting;view.dirty=true;}}
   engine.wake();
  });
  let stopped=false;
  const remove=()=>{
   if(stopped)return;
   stopped=true;
   input.abort();measure.disconnect();visible.disconnect();
   for(const [host,view] of entries){
    engine.remove(view);view.canvas.remove();host.removeAttribute('data-liquid-lens');host.classList.remove('liquid-optic');
   }
  };
  dispose=remove;
  // The CSS treatment covers every button and card. Keep extra GPU surfaces
  // bounded: header, active tabs, the first two main cards, and primary actions.
  const cards=[...document.querySelectorAll('#view-content :is(.card,.overview-macros)')].slice(0,2);
  const primary=[...document.querySelectorAll('#view-content button.btn:not(.danger,.meal-logged,.exercise-done,.exercise-tile,.secondary,.soft)')].slice(0,3);
  const hosts=new Set([...document.querySelectorAll('.app-header,.section-nav button.active,.nav button.active'),...cards,...primary]);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  for(const host of hosts){
   const hero=host.classList.contains('app-header'),card=cards.includes(host);
   const flat=hero||card;
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   if(!ctx)continue;
   canvas.className='liquid-lens';canvas.setAttribute('aria-hidden','true');
   const paint=back=>{
    const w=host.clientWidth,h=host.clientHeight;
    back.fillStyle=frost;back.fillRect(0,0,w,h);
    const band=back.createLinearGradient(0,h,w,0);
    band.addColorStop(0,'rgba('+rgbB+',.74)');
    band.addColorStop(.46,'rgba('+rgbB+',0)');
    band.addColorStop(.60,'rgba('+rgbA+',.10)');
    band.addColorStop(.88,'rgba('+rgbA+',.84)');
    band.addColorStop(1,'rgba('+rgbA+',.68)');
    back.fillStyle=band;back.fillRect(0,0,w,h);
   };
   const depth={x:0,v:0};
   let pressed=false;
   if(!flat){
    const wake=state=>{pressed=state;engine.wake();};
    host.addEventListener('pointerdown',()=>wake(true),{signal:input.signal});
    for(const event of ['pointerup','pointerleave','pointercancel','blur'])host.addEventListener(event,()=>wake(false),{signal:input.signal});
   }
   const view={canvas,ctx,dirty:true,visible:false,choices:false,step:(dt,still)=>stepSpring(depth,still?0:Number(pressed),{omega:25,zeta:.62},dt),
    drawn:()=>host.setAttribute('data-liquid-lens','ready'),lost:()=>{if(id===generation)remove();},
    lens:()=>{
     const width=host.clientWidth,height=host.clientHeight;
     if(!width||!height)return null;
     // Very tall/large cards stay frosted CSS rather than allocating a large texture.
     if(card&&(height>540||width*height>270000)){host.removeAttribute('data-liquid-lens');return null;}
     const {x,y}=host.getBoundingClientRect(),radius=Math.min(flat?25:16,width/2,height/2);
     const press=motion.matches?0:depth.x;
     return {left:0,top:0,width,height,unit:height/DESIGN_HEIGHT,
      cx:width/2,cy:height/2,hx:width/2-.5,hy:height/2-.5,radius,bodyX:0,bevel:22,
      shadow:0,shadowSoftness:10,shadowOffset:0,strength:0,color:surface,surface:base,edgeClear:0,
      border:[1,1,1],borderAlpha:dark?.54:.90,borderWidth:1,cursorLight:false,pointerLight:false,
      screenX:x+width/2,screenY:y+height/2,
      refraction:{paint,refract:1,magnify:0,dispersion:0,blurCenter:0,blurEdge:0,frost:card?.46:hero?.65:.71,
       bezel:{depth:Math.min(card?29:23,height*.46),bend:-Math.min(card?50:40,height*.84)*(1+press*.22),split:.18,shine:(dark?.82:.96)+press*.10}},
      tune:{saturation:1.25}};
    }};
   host.classList.add('liquid-optic');host.prepend(canvas);
   seen.set(host,view);entries.push([host,view]);measure.observe(host);visible.observe(host);engine.add(view);
  }
 }).catch(()=>{if(id===generation)dispose();}); // CSS is the baseline if any enhancement fails.
}
