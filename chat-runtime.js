(()=>{
const api=()=>window.StudentChat,byChat=new Map(),seen=new Map();let myId='',polling=false,searchTimer,searchSequence=0;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=v=>{const d=new Date(v);return Number.isNaN(+d)?'now':d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})};
function model(row){const id='live-'+row.id;let c=S.chats.find(x=>x.id===id);if(row.type==='group'){if(!c){c={id,type:'group',n:row.group_name||'Group',p:row.id,h:220,mem:[],pin:0,mute:0,un:0,msgs:[]};S.chats.push(c)}Object.assign(c,{type:'group',n:row.group_name||c.n,groupDescription:row.group_description||'',memberCount:Number(row.member_count||0),un:Number(row.unread_count||0),lastMessage:row.last_message||'',lastAt:row.last_message_at||row.updated_at});byChat.set(id,row.id);return c}const p={n:row.other_name||'Student',sid:row.other_student_id||'',studentId:row.other_student_id||'',joined:row.other_joined_at?new Date(row.other_joined_at).toLocaleDateString(undefined,{month:'short',year:'numeric'}):'Not available',h:220,sc:row.other_school||'',lv:row.other_level||'',dp:'',bio:'',email:row.other_email||'',email_verified:!!row.other_email_verified,ver:false,img:row.other_avatar||''};PP[row.other_user_id]=p;if(!c){c={id,type:'dm',n:p.n,p:row.other_user_id,h:220,pin:0,mute:0,un:0,msgs:[]};S.chats.push(c)}Object.assign(c,{n:p.n,p:row.other_user_id,un:Number(row.unread_count||0),lastMessage:row.last_message||'',lastAt:row.last_message_at||row.updated_at});if(S.nav?.[0]?.id!==c.id)c.msgs=row.last_message?[M(row.last_sender_id===myId?'me':row.last_sender_id,row.last_message,stamp(row.last_message_at))]:[];byChat.set(id,row.id);return c}
function mapMessages(rows){return rows.map(m=>{if(m.sender_id!==myId&&m.sender_name)PP[m.sender_id]={...(PP[m.sender_id]||{}),n:m.sender_name};return M(m.sender_id===myId?'me':m.sender_id,m.body,stamp(m.created_at),{serverId:m.id})})}
async function syncList(notify=false){if(polling||!myId||!api())return;polling=true;try{const {conversations=[]}=await api().conversations(),active=new Set();for(const row of conversations){const c=model(row);active.add(c.id);if(row.last_message_at){const old=seen.get(row.id);if(old!==row.last_message_at&&row.last_sender_id!==myId&&notify){const preview=String(row.last_message||'').slice(0,90);toast('New message from '+c.n+': '+preview);if(document.hidden&&'Notification'in window&&Notification.permission==='granted')new Notification('Message from '+c.n,{body:preview})}seen.set(row.id,row.last_message_at);if(cur()?.id===c.id&&old!==row.last_message_at)loadMessages(c)}}S.chats=S.chats.filter(c=>!String(c.id).startsWith('live-')||active.has(c.id));S.chats.sort((a,b)=>new Date(b.lastAt||0)-new Date(a.lastAt||0));if(S.scr==='app'&&S.nav.length===0)R()}catch(e){console.warn('Chat refresh failed:',e.message)}finally{polling=false}}
async function loadMessages(c){const id=byChat.get(c.id);if(!id)return;try{const {messages=[]}=await api().messages(id);c.msgs=mapMessages(messages);if(c.type==='group'){const info=await api().groupDetails(id);c.n=info.group?.name||c.n;c.desc=info.group?.description||'';c.groupMembers=info.members||[];c.mem=c.groupMembers.map(m=>m.user_id);c.adm=c.groupMembers.filter(m=>m.is_admin).map(m=>m.user_id);const self=c.groupMembers.find(m=>m.user_id===myId);c.role=self?.is_admin?'admin':'member';for(const member of c.groupMembers){PP[member.user_id]={...(PP[member.user_id]||{}),n:member.full_name||'Student',sid:member.student_id||'',studentId:member.student_id||'',email:member.email||'',email_verified:!!member.email_verified,ver:false,sc:member.school||'',dp:member.department||'',lv:member.level||'',joined:member.joined_at?new Date(member.joined_at).toLocaleDateString(undefined,{month:'short',year:'numeric'}):'Not available',img:member.avatar_url||'',h:220}}}await api().markRead(id);c.un=0;if(cur()?.id===c.id)RC()}catch(e){toast(e.message)}}
function openDirectory(){ov(`<div class="sh"><div class="bx" style="max-height:78vh;overflow:auto"><h3>Message a student</h3><div class="sb" style="margin:8px 0 14px"><input id="student-search" placeholder="Start typing a name, email or school…" autocomplete="off" autocapitalize="off" spellcheck="false"></div><select id="student-search-by" class="fld" style="width:100%;margin:0 0 12px"><option value="all">Search everything</option><option value="id">Student ID</option><option value="name">Name</option><option value="email">Email address</option><option value="school">School</option><option value="department">Department</option><option value="level">Level</option></select><div id="student-results"><p class="mut" style="padding:14px">Loading students…</p></div><button class="btn" data-a="x" style="margin-top:12px">Close</button></div></div>`);search('')}
async function search(q){const host=document.getElementById('student-results');if(!host)return;const sequence=++searchSequence;host.innerHTML='<p class="mut" style="padding:14px">Searching…</p>';try{const {users=[]}=await api().directory(q,document.getElementById('student-search-by')?.value||'all');if(sequence!==searchSequence||!document.getElementById('student-results'))return;host.innerHTML=users.length?'<p class="mut" style="font-size:12px;padding:0 4px 8px">'+users.length+' matching '+(users.length===1?'student':'students')+'</p>'+users.map(u=>`<button class="cr" data-student-id="${esc(u.user_id)}" style="width:100%;text-align:left"><span class="av">${esc((u.full_name||'S').slice(0,1).toUpperCase())}</span><span class="sp"><b>${esc(u.full_name)}</b><span class="mut" style="display:block">${esc(u.email)}</span><span class="mut" style="display:block">${esc([u.student_id ? 'ID: '+u.student_id : '',u.school,u.department,u.level].filter(Boolean).join(' · '))}</span></span><span class="chip ${u.email_verified?'on':''}" style="font-size:11px">${u.email_verified?'Email verified':'Email unverified'}</span></button>`).join(''):'<p class="mut" style="padding:14px">No registered students match this search.</p>'}catch(e){if(sequence===searchSequence)host.innerHTML=`<p class="mut" style="padding:14px">${esc(e.message)}</p>`}}
const groupSelection=new Map();
let groupDirectoryTimer;
function openGroupCreator(){groupSelection.clear();ov('<div class="sh"><div class="bx" style="max-height:84vh;overflow:auto"><h3>Create a group</h3><p class="mut" style="margin:4px 0 12px">Give your group a name and choose the students to invite.</p><input class="fld" id="group-name" maxlength="60" placeholder="Group name" style="width:100%;margin-bottom:8px"><textarea class="fld" id="group-description" maxlength="240" placeholder="Description (optional)" rows="2" style="width:100%;margin-bottom:10px"></textarea><input class="fld" id="group-student-search" placeholder="Search students by name, email or school" autocomplete="off" style="width:100%;margin-bottom:10px"><div id="group-selected" class="mut" style="font-size:12px;padding:4px 0 8px">No students selected</div><div id="group-student-results" aria-live="polite"><p class="mut">Loading students…</p></div><div style="display:flex;gap:8px;margin-top:14px"><button class="btn" data-group-cancel style="flex:1">Cancel</button><button class="btn pri" data-group-create style="flex:1">Create group</button></div></div></div>');searchGroupStudents('')}
async function searchGroupStudents(q){const host=document.getElementById('group-student-results');if(!host)return;host.innerHTML='<p class="mut">Searching students…</p>';try{const {users=[]}=await api().directory(q,'all');if(!document.getElementById('group-student-results'))return;host.innerHTML=users.length?users.map(u=>'<label class="cr" style="display:flex;align-items:center;gap:10px;text-align:left"><input type="checkbox" data-group-member="'+esc(u.user_id)+'" '+(groupSelection.has(u.user_id)?'checked':'')+'><span class="sp" style="min-width:0;flex:1"><b>'+esc(u.full_name)+'</b><span class="mut" style="display:block;overflow-wrap:anywhere">'+esc(u.email)+'</span><span class="mut" style="display:block;font-size:12px">'+esc([u.student_id,u.school,u.department,u.level].filter(Boolean).join(' · '))+'</span></span><span class="chip '+(u.email_verified?'on':'')+'" style="font-size:10px">'+(u.email_verified?'Email verified':'Email unverified')+'</span></label>').join(''):'<p class="mut" style="padding:12px">No other registered students found.</p>';const count=document.getElementById('group-selected');if(count)count.textContent=groupSelection.size+' student'+(groupSelection.size===1?'':'s')+' selected'}catch(e){host.innerHTML='<p class="mut">'+esc(e.message)+'</p>'}}
async function createGroup(){const name=document.getElementById('group-name')?.value.trim()||'';const description=document.getElementById('group-description')?.value.trim()||'';if(name.length<2)return toast('Enter a group name with at least 2 characters.');if(!groupSelection.size)return toast('Choose at least one other student.');const button=document.querySelector('[data-group-create]');if(button){button.disabled=true;button.textContent='Creating…'}try{const {conversationId}=await api().createGroup(name,description,[...groupSelection.keys()]);close();groupSelection.clear();await syncList(false);const c=S.chats.find(x=>byChat.get(x.id)===conversationId)||S.chats.find(x=>x.type==='group'&&byChat.get(x.id)===conversationId);if(c){A.openc(c.id);await loadMessages(c)}toast('Group created')}catch(e){if(button){button.disabled=false;button.textContent='Create group'}toast(e.message)}}
const groupInfoSelection=new Map();
async function openGroupInfo(c){const id=byChat.get(c.id);if(!id)return;try{const info=await api().groupDetails(id),g=info.group,members=info.members||[];c.groupMembers=members;c.mem=members.map(m=>m.user_id);const me=members.find(m=>m.user_id===myId);ov('<div class="sh"><div class="bx" style="max-height:84vh;overflow:auto"><h3>'+esc(g.name)+'</h3><p class="mut">'+members.length+' members'+(me?.is_admin?' · Admin':'')+'</p>'+(me?.is_admin?'<input class="fld" id="group-rename" maxlength="60" value="'+esc(g.name)+'" style="width:100%;margin-bottom:8px"><button class="btn" data-group-rename style="width:100%;margin-bottom:12px">Save group name</button>':'')+'<div style="font-weight:600;margin:10px 0">Members</div>'+members.map(m=>'<div class="cr"><span class="sp"><b>'+esc(m.full_name)+'</b><span class="mut" style="display:block">'+esc(m.email)+' · ID: '+esc(m.student_id||'Pending')+'</span></span>'+(m.is_admin?'<span class="chip on">Admin</span>':'')+'</div>').join('')+(me?.is_admin?'<div style="font-weight:600;margin:14px 0 6px">Add members</div><input class="fld" id="group-add-search" placeholder="Search students" style="width:100%"><div id="group-add-results"></div><button class="btn" data-group-add style="width:100%;margin-top:8px">Add selected students</button>':'')+'<button class="btn" data-group-leave style="width:100%;margin-top:14px;color:#d44">Leave group</button><button class="btn" data-group-cancel style="width:100%;margin-top:8px">Close</button></div></div>');groupInfoSelection.clear();}catch(e){toast(e.message)}}
async function searchGroupAdd(q){const host=document.getElementById('group-add-results');if(!host)return;try{const {users=[]}=await api().directory(q,'all'),current=new Set((cur()?.groupMembers||[]).map(m=>m.user_id));host.innerHTML=users.filter(u=>!current.has(u.user_id)).map(u=>'<label class="cr"><input type="checkbox" data-group-add-member="'+esc(u.user_id)+'"><span class="sp"><b>'+esc(u.full_name)+'</b><span class="mut" style="display:block">'+esc(u.email)+'</span></span></label>').join('')||'<p class="mut">No additional students found.</p>'}catch(e){host.innerHTML='<p class="mut">'+esc(e.message)+'</p>'}}
async function start(id){try{const {conversationId}=await api().start(id);close();await syncList(false);const c=S.chats.find(x=>byChat.get(x.id)===conversationId);if(!c)throw new Error('Conversation was created but could not be loaded. Refresh your chats.');A.openc(c.id);await loadMessages(c)}catch(e){toast(e.message)}}
const oldOpen=A.openc;A.openc=v=>{oldOpen(v);const c=chat(v);document.getElementById('student-group-info')?.remove();if(c&&byChat.has(c.id)){loadMessages(c);if(c.type==='group'){const b=document.createElement('button');b.id='student-group-info';b.type='button';b.textContent='Group info';b.style.cssText='position:fixed;top:82px;right:14px;z-index:30;border:1px solid var(--bd);border-radius:20px;padding:8px 12px;background:var(--sf);color:var(--tx);font:inherit;font-size:12px;box-shadow:0 2px 10px #0002';b.onclick=()=>openGroupInfo(c);document.body.appendChild(b)}}};
const oldSend=A.send;A.send=async()=>{const c=chat(cur()?.id);if(!c||!byChat.has(c.id))return oldSend();const input=$('#ci'),message=input?.value.trim();if(!message||c.sending)return;c.sending=true;try{await api().send(byChat.get(c.id),message);input.value='';$('#cmp')?.classList.remove('has');S.reply=null;await loadMessages(c);syncList(false)}catch(e){toast(e.message)}finally{c.sending=false}};
A.nm=()=>openDirectory();A.ng=()=>openGroupCreator();A.find=()=>openDirectory();A.nct=()=>openDirectory();A.msg=id=>start(String(id));app.addEventListener('input',e=>{if(e.target.id==='student-search'){clearTimeout(searchTimer);searchTimer=setTimeout(()=>search(e.target.value),100)}});app.addEventListener('input',e=>{if(e.target.id==='group-add-search'){clearTimeout(groupDirectoryTimer);groupDirectoryTimer=setTimeout(()=>searchGroupAdd(e.target.value),120)}if(e.target.id==='group-student-search'){clearTimeout(groupDirectoryTimer);groupDirectoryTimer=setTimeout(()=>searchGroupStudents(e.target.value),120)}});app.addEventListener('change',e=>{if(e.target.id==='student-search-by')search(document.getElementById('student-search')?.value||'');if(e.target.matches('[data-group-add-member]')){if(e.target.checked)groupInfoSelection.set(e.target.dataset.groupAddMember,true);else groupInfoSelection.delete(e.target.dataset.groupAddMember)}if(e.target.matches('[data-group-member]')){const id=e.target.dataset.groupMember;if(e.target.checked)groupSelection.set(id,true);else groupSelection.delete(id);const label=document.getElementById('group-selected');if(label)label.textContent=groupSelection.size+' student'+(groupSelection.size===1?'':'s')+' selected'}});app.addEventListener('click',e=>{const b=e.target.closest('[data-group-create]');if(b){createGroup();return}if(e.target.closest('[data-group-cancel]')){close();return}if(e.target.closest('[data-group-rename]')){const c=chat(cur()?.id);api().renameGroup(byChat.get(c.id),document.getElementById('group-rename')?.value||'').then(()=>{c.n=document.getElementById('group-rename')?.value||c.n;close();R();toast('Group name updated')}).catch(err=>toast(err.message));return}if(e.target.closest('[data-group-add]')){const c=chat(cur()?.id);api().addGroupMembers(byChat.get(c.id),[...groupInfoSelection.keys()]).then(()=>{close();toast('Members added');openGroupInfo(c)}).catch(err=>toast(err.message));return}if(e.target.closest('[data-group-leave]')){const c=chat(cur()?.id);api().leaveGroup(byChat.get(c.id)).then(()=>{document.getElementById('student-group-info')?.remove();close();S.chats=S.chats.filter(x=>x.id!==c.id);S.nav=[];R();toast('You left the group')}).catch(err=>toast(err.message));return}const student=e.target.closest('[data-student-id]');if(student)start(student.dataset.studentId)});
const restore=window.StudentAuth.onSession;window.StudentAuth.onSession=async session=>{await restore(session);myId=session?.user?.id||'';if(myId){await syncList(false);if(!window.__studentChatPoll)window.__studentChatPoll=setInterval(()=>syncList(true),5000)}};

const unavailable=feature=>()=>dlg({title:feature+' is not connected',body:'This action has not been completed. It will only be enabled when its real service is connected.'});
A.sim=()=>{};
A.find=()=>openDirectory();
A.nct=()=>openDirectory();
A.addc=unavailable('Contacts service');
A.jd=unavailable('Public group discovery');
A.ttsim=unavailable('Shared timetable updates');
A.bpost=unavailable('Campus board posting');
A.bact=unavailable('Campus board interactions');
A.adgo=unavailable('Campus advertising');
A.adtap=unavailable('Sponsored ad links');
A.sos=unavailable('Emergency alert service');
A.ng=()=>openGroupCreator();
A.frnd=unavailable('Friend requests');A.gacc=unavailable('Saved group permissions');A.gaccp=unavailable('Saved group permissions');A.rulesp=unavailable('Saved group rules');A.radd=unavailable('Saved group rules');A.rrow=unavailable('Saved group rules');
A.call=unavailable('Voice and video calling');
A.attach=unavailable('Chat attachments');
A.att=unavailable('Chat attachments');
A.myf=unavailable('File sharing');
A.mic=unavailable('Voice messages');
A.stk=unavailable('Stickers');
A.photo=unavailable('Profile photo uploads');
A.up=unavailable('Library uploads');
A.vn=unavailable('Library voice recording');
A.fplus=unavailable('Library uploads');
A.savelib=unavailable('Saving chat media');
A.mvsave=unavailable('Saving chat media');
A.pollnew=unavailable('Group polls');
A.pollgo=unavailable('Group polls');
A.vote=unavailable('Group polls');
A.evnew=unavailable('Group events and meetings');
A.evpost=unavailable('Group events and meetings');
A.evgo=unavailable('Event RSVPs');
A.evjoin=unavailable('Meeting service');
A.host=unavailable('Meeting service');
A.ann=unavailable('Urgent group announcements');
A.urgtest=unavailable('Test announcements');
A.stnew=unavailable('Status sharing');
A.stadd=unavailable('Status sharing');
A.stpost=unavailable('Status sharing');
A.stv=unavailable('Status viewing');
A.strp=unavailable('Status replies');
A.strx=unavailable('Status reactions');
A.verify=unavailable('Student document verification');
A.vgo=unavailable('Student document verification');
A.join=unavailable('Invite links');
A.copy=unavailable('Group invite links');
A.report=unavailable('Group reporting');
A.rpt=unavailable('Group reporting');
A.delc=unavailable('Conversation deletion');
A.csd=unavailable('Bulk conversation deletion');
A.pinm=unavailable('Message pinning');
A.react=unavailable('Message reactions');
A.rxs=unavailable('Message reactions');
A.dm=unavailable('Message deletion');
A.opf=unavailable('Chat file attachments');
A.dl=unavailable('Chat file downloads');
A.sv=unavailable('Saving files to Library');
A.svg=unavailable('Saving files to group Library');
A.nf=unavailable('Library folder creation');
A.frn=unavailable('Library folder renaming');
A.fdf=unavailable('Library folder deletion');
A.fo2=unavailable('Library file management');
A.fs1=unavailable('Library file management');
A.mv1=unavailable('Library file management');
A.rn1=unavailable('Library file management');
A.fd1=unavailable('Library file management');
A.move=unavailable('Library file management');
A.fstar=unavailable('Library file management');
A.fdel=unavailable('Library file management');
A.copyid=async()=>{const id=String(S.me?.sid||'').trim();if(!id)return toast('Your Student ID is still loading.');try{if(!navigator.clipboard?.writeText)throw new Error('Clipboard access is not available in this browser.');await navigator.clipboard.writeText(id);toast('Student ID copied')}catch(e){dlg({title:'Could not copy Student ID',body:'Your ID is '+id+'. Select it and copy it manually.'})}};
const markConversationRead=async id=>{const c=chat(id);if(!c||!byChat.has(c.id))return dlg({title:'Conversation is not synced',body:'Refresh your chats before changing its read status.'});try{await api().markRead(byChat.get(c.id));c.un=0;R()}catch(e){toast(e.message)}};
A.rd=markConversationRead;
A.rdt=markConversationRead;
A.csr=async()=>{const ids=S.csl||[];for(const id of ids){const c=chat(id);if(c&&byChat.has(c.id)){try{await api().markRead(byChat.get(c.id));c.un=0}catch(e){toast(e.message)}}}S.csl=[];S.csel=0;R()};
A.cp=async id=>{const c=chat(cur()?.id),m=c?.msgs?.find(x=>x.id==+id),value=m?.t||m?.f?.n||'';if(!value)return toast('There is no text to copy.');try{if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');await navigator.clipboard.writeText(value);close();toast('Copied')}catch(e){dlg({title:'Could not copy message',body:'Select the message text and copy it manually.'})}};

A.leave=async id=>{const c=chat(id),realId=byChat.get(c?.id)||id;if(!c||c.type!=='group')return dlg({title:'Group not found',body:'Refresh your chat list and try again.'});try{await api().leaveGroup(realId);S.chats=S.chats.filter(x=>x.id!==c.id);if(cur()?.id===c.id)S.nav=[];R();toast('You left the group')}catch(e){toast(e.message)}};
const oldInfo=A.info;A.info=id=>{const c=chat(id);if(c?.type==='group')return openGroupInfo(c);return oldInfo?.(id)};
const oldTtAdd=A.ttadd,oldTts=A.tts,oldTtDel=A.ttdel;
A.ttadd=v=>v==='my'?oldTtAdd(v):unavailable('Shared group timetables')();
A.tts=()=>F?.k==='my'?oldTts():unavailable('Shared group timetables')();
A.ttdel=v=>String(v).startsWith('my|')?oldTtDel(v):unavailable('Shared group timetables')();
if(typeof SACT!=='undefined')Object.assign(SACT,{
  blk:unavailable('Student blocking'),
  cc:()=>dlg({title:'Cache status',body:'The app does not expose a reliable cache-size or cache-clear service. No data was removed.'}),
  exp:unavailable('Data export'),
  del:()=>dlg({title:'Account deletion is not available',body:'Your account and profile have not been deleted. Contact support for account deletion assistance.'}),
  s_sh:unavailable('Status privacy settings'),
  s_mutes:unavailable('Muted status management')
});

})();
