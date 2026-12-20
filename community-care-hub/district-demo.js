(()=>{
const by=id=>document.getElementById(id)
const steps=Array.from(document.querySelectorAll('#steps section'))
let active=false,i=0
const show=()=>{
 steps.forEach((el,n)=>{el.hidden=active&&n!==i})
 by('mode').textContent=active?'Show full guide':'Start guided view'
 by('status').textContent=active?'Part '+(i+1)+' of 6 · Advance at your own pace.':'All six parts · No automatic timer.'
 by('move').hidden=!active
 by('back').disabled=i===0
 by('next').textContent=i===5?'Finish and review worksheet':'Next part'
}
by('dock').hidden=false
by('mode').onclick=()=>{active=!active;i=0;if(active)steps.forEach(el=>el.querySelector('details').open=false);show();steps[i].querySelector('h2').focus()}
by('back').onclick=()=>{if(i>0)i--;show();steps[i].querySelector('h2').focus()}
by('next').onclick=()=>{if(i===5){active=false;show();by('close').querySelector('h2').focus();return}i++;show();steps[i].querySelector('h2').focus()}
let prior=[]
window.addEventListener('beforeprint',()=>{prior=steps.map(x=>x.querySelector('details').open);steps.forEach(x=>{x.hidden=false;x.querySelector('details').open=true})})
window.addEventListener('afterprint',()=>{steps.forEach((x,n)=>x.querySelector('details').open=prior[n]);show()})
show()
})()