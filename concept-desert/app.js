import * as THREE from './vendor/three-bundle.js';
const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile=()=>innerWidth<900;
if(reduced)document.documentElement.classList.add('reduced');
gsap.registerPlugin(ScrollTrigger);

/* smooth scroll */
let lenis=null;
if(!reduced&&window.Lenis){lenis=new Lenis({duration:1.2,smoothWheel:true});lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0)}
window.__seek=y=>{if(lenis)lenis.scrollTo(y,{immediate:true});else scrollTo(0,y);ScrollTrigger.update()};
const goTo=sel=>{const el=sel==='#top'?0:$(sel);if(lenis)lenis.scrollTo(el,{duration:1.8,easing:t=>1-Math.pow(1-t,4)});else scrollTo({top:el?el.getBoundingClientRect().top+scrollY:0,behavior:'smooth'})};
$$('[data-go]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();goTo(a.dataset.go);menu(false)}));
$('#form').addEventListener('submit',e=>{e.preventDefault();e.currentTarget.classList.add('done')});

/* nav */
const nav=$('#nav');const onSc=()=>nav.classList.toggle('sc',scrollY>60);addEventListener('scroll',onSc,{passive:true});onSc();
const mb=$('.menu-btn'),mn=$('.mnav');
function menu(on=!mn.classList.contains('on')){mn.classList.toggle('on',on);mb.classList.toggle('on',on);mb.setAttribute('aria-expanded',on);mn.setAttribute('aria-hidden',!on);if(lenis)on?lenis.stop():lenis.start()}
mb.addEventListener('click',()=>menu());
const dd=$('.dd'),ddt=$('.dd-t');ddt.addEventListener('click',()=>{const on=!dd.classList.contains('on');dd.classList.toggle('on',on);ddt.setAttribute('aria-expanded',on)});
addEventListener('click',e=>{if(!e.target.closest('.dd'))dd.classList.remove('on')});

/* reveals */
if(!reduced){
  $$('section').forEach((sec,i)=>{const it=$$('.r',sec);if(!it.length)return;
    if(i===0)gsap.to(it,{opacity:1,y:0,duration:1.4,ease:'expo.out',stagger:.12,delay:.5});
    else gsap.to(it,{opacity:1,y:0,duration:1.2,ease:'expo.out',stagger:.08,scrollTrigger:{trigger:sec,start:'top 70%'}})});
  gsap.from('.hero h1 .w',{yPercent:60,opacity:0,duration:1.6,ease:'expo.out',stagger:.14,delay:.3});
  gsap.from('.hero-card',{y:60,opacity:0,duration:1.4,ease:'expo.out',delay:1});
}else $$('.r').forEach(e=>e.style.cssText='opacity:1;transform:none');

/* parallax cut-outs + scene zooms */
if(!reduced){
  $$('.cut').forEach(c=>{const sp=+c.dataset.speed||40;
    gsap.fromTo(c,{y:-sp},{y:sp,ease:'none',scrollTrigger:{trigger:c.parentElement,start:'top bottom',end:'bottom top',scrub:true}});
    gsap.fromTo(c,{scale:.88,rotate:-3},{scale:1.1,rotate:3,ease:'none',scrollTrigger:{trigger:c.parentElement,start:'top bottom',end:'bottom top',scrub:true}})});
  // hero: push into the still life as you leave
  gsap.to('.hero-bg',{scale:1.18,transformOrigin:'72% 62%',yPercent:6,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
  gsap.to('.hero-in',{y:-60,opacity:0,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'70% top',scrub:true}});
  gsap.to('.birds',{y:-90,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
  gsap.to('.hero-card',{y:40,opacity:0,ease:'none',scrollTrigger:{trigger:'.hero',start:'30% top',end:'80% top',scrub:true}});
  // statement headline & giant footer drift
  gsap.fromTo('.giant',{yPercent:30},{yPercent:-6,ease:'none',scrollTrigger:{trigger:'.foot',start:'top bottom',end:'bottom bottom',scrub:true}});
  gsap.fromTo('.in-sky',{scale:1.25},{scale:1,ease:'none',scrollTrigger:{trigger:'#inside',start:'top bottom',end:'bottom top',scrub:true}});
  gsap.fromTo('.dr-card',{rotate:-2.5},{rotate:2,ease:'none',scrollTrigger:{trigger:'.doctor',start:'top bottom',end:'bottom top',scrub:true}});
}

/* approach carousel */
{const track=$('.car-track'),cards=$$('.card',track),li=$$('.ap-list li'),bar=$('.car-bar i');let i=0;
 const go=n=>{i=(n+cards.length)%cards.length;const w=cards[0].offsetWidth+20;const max=track.scrollWidth-track.parentElement.offsetWidth;track.style.transform=`translateX(${-Math.min(i*w,Math.max(0,max))}px)`;
  cards.forEach((c,k)=>c.classList.toggle('act',k===i));li.forEach((l,k)=>l.classList.toggle('on',k===i));bar.style.transform=`translateX(${i*100}%)`};
 $$('[data-d]').forEach(b=>b.addEventListener('click',()=>go(i+ +b.dataset.d)));
 li.forEach((l,k)=>{l.addEventListener('click',()=>go(k));l.addEventListener('keydown',e=>{if(e.key==='Enter')go(k)})});
 go(0);addEventListener('resize',()=>go(i));
 if(!reduced)setInterval(()=>{if(!document.hidden&&$('#approach').getBoundingClientRect().top<innerHeight*.5&&$('#approach').getBoundingClientRect().bottom>innerHeight*.5&&!$('#approach').matches(':hover'))go(i+1)},5200)}

/* expanding slices: one wide image split in four */
{const box=$('#slices'),sl=$$('.slice',box),dots=$$('.slice-dots i');let cur=0;
 const set=n=>{if(n===cur)return;cur=n;sl.forEach((s,k)=>s.classList.toggle('on',k===n));dots.forEach((d,k)=>d.classList.toggle('on',k===n))};
 const lay=()=>{const vert=mobile();const cs=getComputedStyle(box);const pl=parseFloat(cs.paddingLeft)||0;const W=box.clientWidth-2*pl,H=box.clientHeight;
  sl.forEach(s=>{const im=$('i',s);const rect=s.offsetLeft-pl,top=s.offsetTop;
   if(vert){const w=s.clientWidth,h=Math.max(box.clientHeight,700);im.style.width=w+'px';im.style.height=h+'px';im.style.transform=`translateY(${-top}px)`}
   else{im.style.width=W+'px';im.style.height=H+'px';im.style.transform=`translateX(${-rect}px)`}})};
 gsap.ticker.add(lay);
 sl.forEach((s,k)=>{s.addEventListener('mouseenter',()=>{if(!mobile())set(k)});s.addEventListener('focus',()=>set(k));s.addEventListener('click',e=>{if(!e.target.closest('a'))set(k)})});
 if(!reduced&&!mobile()){ScrollTrigger.create({trigger:'#care',start:'top top',end:()=>'+='+innerHeight*1.8,pin:true,anticipatePin:1,onUpdate:s=>set(Math.min(3,Math.floor(s.progress*4)))})}
 else if(!reduced){ScrollTrigger.create({trigger:'#slices',start:'top 70%',end:'bottom 30%',onUpdate:()=>{}})}
}

/* blueprint path */
{const fg=$('.bp-line .fg'),steps=$$('.bp-s');
 if(fg){const L=fg.getTotalLength();fg.style.strokeDasharray=L;fg.style.strokeDashoffset=L}
 if(!reduced){ScrollTrigger.create({trigger:'#bp',start:'top 75%',end:'bottom 55%',scrub:true,onUpdate:s=>{if(fg)fg.style.strokeDashoffset=fg.getTotalLength()*(1-s.progress);steps.forEach((e,k)=>e.classList.toggle('on',s.progress>k/3+.02))}})}
 else steps.forEach(e=>e.classList.add('on'))}

/* perspectives */
{const t=$('#ptrack');$$('[data-p]').forEach(b=>b.addEventListener('click',()=>t.scrollBy({left:+b.dataset.p*420,behavior:'smooth'})))}

/* implant scene */
{const sec=$('#inside'),canvas=$('#gl');let started=false;
 const start=()=>{if(started)return;started=true;
  const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio,mobile()?1.5:1.75));
  r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.NeutralToneMapping;r.toneMappingExposure=.9;
  const sc=new THREE.Scene();const pm=new THREE.PMREMGenerator(r);sc.environment=pm.fromScene(new THREE.RoomEnvironment(),.03).texture;
  const cam=new THREE.PerspectiveCamera(30,1,.1,100);cam.position.set(0,0,9);
  const k=new THREE.DirectionalLight('#ffe2b8',1.1);k.position.set(4,5,6);sc.add(k);sc.add(new THREE.HemisphereLight('#ffffff','#c9822b',.6));
  const holder=new THREE.Group();sc.add(holder);
  const ld=new THREE.GLTFLoader();ld.setMeshoptDecoder(THREE.MeshoptDecoder);
  ld.load('assets/implant.glb',g=>{const o=g.scene;o.traverse(m=>{if(m.isMesh&&m.material)m.material.envMapIntensity=1.4});
   const b=new THREE.Box3().setFromObject(o),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());const sf=3.6/Math.max(s.x,s.y,s.z);o.scale.setScalar(sf);o.position.sub(c.multiplyScalar(sf));holder.add(o)});
  let zoom=1,zt=1,spin=true,sp=0,vis=true;
  new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(sec);
  const rs=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};rs();addEventListener('resize',rs);
  $$('.in-ctl button').forEach(b=>b.addEventListener('click',()=>{const a=b.dataset.a;if(a==='in')zt=Math.min(1.8,zt+.25);if(a==='out')zt=Math.max(.7,zt-.25);if(a==='spin')spin=!spin}));
  let ry=.6;
  gsap.ticker.add((t,dt)=>{if(!vis)return;zoom+=(zt-zoom)*.08;if(spin)ry+=dt*.0003;const p=ScrollTrigger.create?(sec.getBoundingClientRect().top/innerHeight):0;
   holder.rotation.y=ry+p*-1.4;holder.rotation.z=.18+Math.sin(t*.6)*.03;holder.position.y=Math.sin(t*.9)*.12;
   const m=mobile();cam.position.z=(m?11:9.5)/zoom*(1+Math.max(0,p)*.15);cam.position.x=m?0:-1.7;cam.lookAt(m?0:-1.7,0,0);r.render(sc,cam)});
 };
 new IntersectionObserver(e=>{if(e[0].isIntersecting)start()},{rootMargin:'400px'}).observe(sec)}

/* giant wordmark fits the viewport width */
{const g=$('.giant');const fit=()=>{g.style.fontSize='100px';g.style.display='inline-block';const w=g.getBoundingClientRect().width;g.style.display='block';g.style.fontSize=(100*(innerWidth*.94)/w)+'px'};
 (document.fonts?document.fonts.ready:Promise.resolve()).then(fit);addEventListener('resize',fit)}
