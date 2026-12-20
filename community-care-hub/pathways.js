(()=>{
const by=id=>document.getElementById(id)
const plan=by('sample')
if(plan){
const work=[
'Create a before-and-after fact check. Mark an unsupported promise in a fictional service notice, correct it and name the next verification step.',
'Create a three-question practice lesson. Show a fictional referral, ask what is missing and explain how to find a human reviewer.',
'Draw a handoff from a community desk to a volunteer. Identify the owner, the backup and a point where the person may decline.',
'Rewrite a fictional program notice for a first-time reader. Include eligibility questions, a phone alternative and a review date.'
]
const ways=[
'Use three short sessions. Choose the example, make one revision, then review after a break. Stop whenever needed.',
'Work without a live meeting. Save a draft, then revisit it later with written feedback if you want it.',
'Talk through the example aloud. Use a trusted partner or your own notes. No recording is needed.',
'Use one sheet and your preferred text size. Cover the original and check whether the next step still makes sense offline.'
]
const next=[
'Choose one real vacancy. Link your sample to one listed skill and identify any qualification you still need. Label the sample as simulated.',
'Draft a one-sentence offer. Identify the customer, what you will deliver, the time limit, costs and a proposed fee. Test interest before committing.',
'Offer one bounded task to a group you trust. Agree on the time, support and a way to stop. A volunteer role is unpaid.',
'Keep your work private. Repeat with a new example when ready. Note one thing you can now do independently.'
]
function update(){
 const controls=['skill','goal','format'].map(by)
 const lines=[controls.map(x=>x.value).join(' · '),work[controls[0].selectedIndex],ways[controls[2].selectedIndex],next[controls[1].selectedIndex],'Self-check · Can I explain my decision, name an unknown and choose whether to share?']
 plan.replaceChildren(...lines.map((s,i)=>{let el=document.createElement(i?'p':'h3');el.textContent=s;return el}))
}
for(const id of ['skill','goal','format'])by(id).addEventListener('change',update)
update()
}
for(const el of document.querySelectorAll('[data-print]')){el.hidden=false;el.onclick=()=>window.print()}
for(const el of document.querySelectorAll('[data-save]')){
 el.hidden=false
 el.onclick=()=>{
 const key=el.dataset.save
 const link=document.createElement('a')
 const text=by(key).innerText
 link.href=URL.createObjectURL(new Blob([text+'\n'],{type:'text/plain;charset=utf-8'}))
 link.download='Community-Hub-'+key+'.txt'
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
 }
}
})()