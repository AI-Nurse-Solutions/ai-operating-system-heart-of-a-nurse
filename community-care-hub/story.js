(()=>{
 const box=document.querySelector('.story')
 if(!box)return
 const slides=[...box.querySelectorAll('article')]
 const controls=box.querySelector('.story-controls')
 const count=box.querySelector('.story-count')
 let index=0
 function show(n){
   index=(n+slides.length)%slides.length
   slides.forEach((s,i)=>{s.hidden=i!==index})
   count.textContent=(index+1)+' of '+slides.length
 }
 controls.querySelector('[data-prev]').onclick=()=>show(index-1)
 controls.querySelector('[data-next]').onclick=()=>show(index+1)
 controls.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return
   const targets={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:slides.length-1}
   if(Object.hasOwn(targets,e.key)){e.preventDefault();show(targets[e.key])}
 })
 box.classList.add('ready')
 box.setAttribute('aria-roledescription','carousel')
 show(0)
 controls.hidden=false
 const body=box.querySelector('.story-body')
 let start
 body.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
 body.addEventListener('touchend',e=>{
   if(!start||e.touches.length||body.contains(document.activeElement))return
   const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
   if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy))show(index+(dx<0?1:-1))
   start=null
 },{passive:true})
})()