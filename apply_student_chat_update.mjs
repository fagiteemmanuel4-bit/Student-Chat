import fs from 'node:fs'
import path from 'node:path'
const read=f=>fs.readFileSync(path.join(process.cwd(),f),'utf8')
const write=(f,s)=>{const p=path.join(process.cwd(),f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s)}
const rep=(f,a,b)=>{const s=read(f);if(!s.includes(a))throw Error('Missing source in '+f+': '+a.slice(0,60));write(f,s.replace(a,b))}
const re=(f,rx,b)=>{const s=read(f),n=s.replace(rx,b);if(n===s)throw Error('Regex not matched '+f);write(f,n)}
const line=(f,prefix,value)=>{const a=read(f).split(/\r?\n/),i=a.findIndex(x=>x.startsWith(prefix));if(i<0)throw Error('Missing line '+prefix);a[i]=value;write(f,a.join('\n'))}
const pkg=JSON.parse(read('package.json'));pkg.dependencies=pkg.dependencies||{};pkg.dependencies['@neon/auth']='^0.8.2';pkg.dependencies.jose='^6.3.0';write('package.json',JSON.stringify(pkg,null,2)+'\n')
rep('src/bridge.jsx',"import RemotePicker from './components/RemotePicker'","import RemotePicker from './components/RemotePicker'\nimport { getSession, getProfile, saveProfile, signIn, signUp, signInWithGoogle, signOut } from './lib/auth'")
rep('src/bridge.jsx',"export function installBridge() {\n  window.Folio = {",[
"export function installBridge() {","  window.StudentAuth = {","    googleEnabled: import.meta.env.VITE_GOOGLE_SIGNIN_ENABLED === 'true',","    getSession, getProfile, saveProfile, signIn, signUp, signInWithGoogle, signOut,",
"    async onSession(session) {",
"      if (!session) return null",
"      const profile = await getProfile()",
"      if (profile && typeof S !== 'undefined') {",
"        const joinedAt = profile.joined_at || profile.created_at; Object.assign(S.me, { n: profile.full_name || S.me.n, user: profile.username || S.me.user, email: profile.email || '', sc: profile.school || '', lv: profile.level || '', dp: profile.department || '', g: profile.gender || '', bio: profile.bio || '', sid: profile.student_id || '', studentId: profile.student_id || '', joined: joinedAt ? new Date(joinedAt).toLocaleDateString(undefined,{month:'short',year:'numeric'}) : 'Not available', email_verified: !!profile.email_verified, ver: false })",
"        if (typeof R === 'function') R()",
"      }",
"      return profile",
"    },", "    async restore() {","      const session = await getSession()","      if (typeof window.StudentAuth.onSession === 'function') await window.StudentAuth.onSession(session)","      return session","    },","  }","  window.Folio = {"
].join('\n'))
rep('src/App.jsx',"useEffect(() => { loadLegacy() }, [])","useEffect(() => { Promise.resolve(loadLegacy()).then(() => window.StudentAuth?.restore()).catch(error => console.error('Student Chat startup failed:', error)) }, [])")
rep('src/lib/api.js',"import fallback from '../data/fallback.json'\n",'')
let api=read('src/lib/api.js'),i=api.indexOf('// Used when the API');if(i<0)throw Error('localList fallback missing')
write('src/lib/api.js',api.slice(0,i)+"// No bundled demo fallback: only show records returned by the live API.\nexport function localList() { return [] }\n")
rep('src/hooks/useRemoteList.js',".catch(e => { if (e.name !== 'AbortError') setS({ items: localList(kind, q), loading: false, offline: true }) })",".catch(e => { if (e.name !== 'AbortError') setS({ items: [], loading: false, offline: true }) })")
rep('src/components/RemotePicker.jsx','Showing a short offline list. Connect the API to see every school.','Live records could not be loaded. Check your connection and try again.')
write('src/data/fallback.json','{"schools":[],"levels":[],"departments":[],"genders":[]}\n')
write('.env.example','DATABASE_URL=postgresql://...\nVITE_NEON_AUTH_URL=https://your-neon-auth-host/your_database/auth\nNEON_AUTH_JWKS_URL=https://your-neon-auth-host/your_database/auth/.well-known/jwks.json\nVITE_GOOGLE_SIGNIN_ENABLED=false\n')

// Reset all seeded app state, including older values saved in localStorage.
line('public/legacy/core.js','const PP=','const PP={};')
let core=read('public/legacy/core.js').split(/\r?\n/)
core[7]="const S={scr:'welcome',tour:0,mode:'up',agree:false,ob:0,tab:'chats',nav:[],q:'',snd:true,hap:true,drive:false,reply:null,mm:{past:false,q:''},"
core[8]="me:{n:'You',user:'@you',sc:'',lv:'',dp:'',g:'',bio:'',h:240,email:'',joined:'',fr:[]}};"
core[11]='S.my=mkfm([],[]);';core.splice(13,4,'S.chats=[]')
i=core.findIndex(x=>x.startsWith('(function load()'));if(i<0)throw Error('state loader missing')
core[i]=["(function load(){","  try { const j=JSON.parse(localStorage.getItem(KEY)); if(j) Object.assign(S,j) } catch(e) {}","  S.chats=[]; S.my=mkfm([],[]); S.ads=[]; S.gp=[];","  S.bd={news:[],events:[],lost:[],hostels:[],market:[],tutors:[],scholar:[],polls:[]};","  S.nav=[]; S.reply=null;","  S.me={n:'You',user:'@you',sc:'',lv:'',dp:'',g:'',bio:'',h:240,email:'',joined:'',fr:[],...(S.me&&typeof S.me==='object'?S.me:{})};",
"  if(typeof S.me.n!=='string')S.me.n='You';",
"  if(typeof S.me.user!=='string')S.me.user='@you';",
"  if(!Number.isFinite(Number(S.me.h)))S.me.h=240;",
"  S.me.fr=Array.isArray(S.me.fr)?S.me.fr:[];","  if(S.dark) document.documentElement.dataset.theme='dark';","})();"].join('\n')
write('public/legacy/core.js',core.join('\n'))

// Replace fake auth actions with Neon Auth; profile writes go to PostgreSQL.

rep('api/profile.js',"export default async function handler(req, res) {","export default async function handler(req, res) {\n  res.setHeader('Cache-Control', 'private, no-store, max-age=0')")
rep('api/profile.js',"  } catch (error) {\n    const unauthorized = error.message === 'unauthorized' || String(error.code || '').startsWith('ERR_JWT')","  } catch (error) {\n    console.error('[api/profile] request failed', { name: error?.name || 'Error', code: error?.code || 'unknown' })\n    const unauthorized = error.message === 'unauthorized' || String(error.code || '').startsWith('ERR_JWT')")

re('public/legacy/actions.js',/google:\(\)=>\{[\s\S]*?\},\nauth:\(\)=>\{[\s\S]*?\},\nsel:/,
"google:async()=>{if(!window.StudentAuth?.googleEnabled)return dlg({title:'Google sign-in is not ready yet',body:'Google OAuth needs the production Client ID and Client Secret before it can be enabled safely.'});try{await window.StudentAuth.signInWithGoogle()}catch(e){dlg({title:'Google sign-in failed',body:e.message||'Please try again.'})}},\nauth:async()=>{const e=$('#em').value.trim(),p=$('#pw').value;if(!(e.includes('@')&&e.lastIndexOf('.')>e.indexOf('@')+1))return dlg({title:'Check your email',body:'Enter a valid email address.'});if(p.length<8)return dlg({title:'Password too short',body:'Use at least 8 characters.'});try{const session=S.mode=='up'?await window.StudentAuth.signUp({email:e,password:p,name:e.split('@')[0]}):await window.StudentAuth.signIn({email:e,password:p});if(!session?.user)return dlg({title:'Check your email',body:'No active session was returned. Please sign in.'});await window.StudentAuth.onSession(session)}catch(err){dlg({title:S.mode=='up'?'Could not create account':'Could not sign in',body:err.message||'Please try again.'})}},\nsel:")
rep('public/legacy/actions.js',"drive:()=>dlg({title:'Allow Folio to use Drive?',body:'Folio can create and manage only the files it makes. It cannot see anything else.',ok:'Allow',cancel:'Not now',cb:()=>{S.drive=true;vib([10,30,10]);R();toast('Drive connected')}}),","drive:()=>dlg({title:'Google Drive is not connected',body:'Drive integration is not available yet. You can skip this step and continue setting up your account.'}),")
rep('public/legacy/actions.js',"later:()=>setTimeout(()=>{const c=chat('c3');c.msgs.push(M('p2','Hey! Saw you joined. Welcome','now',{fresh:1}));c.un++;ping();vib([20,60,20]);if(cur()?.id==c.id)RC();else{R();banner(c,'Hey! Saw you joined. Welcome')}},9000)","later:()=>{}")
rep('public/legacy/actions.js',"obn:()=>{if(S.ob==0){const n=$('#nm').value.trim();if(!n){vib([30,40,30]);return dlg({title:'What should we call you?',body:'Enter your full name.'})}S.me.n=n;S.me.user='@'+n.split(' ')[0].toLowerCase()}if(S.ob==2){S.fresh=1;vib([10,30,10,30]);return goto('app')}S.ob++;R()},","obn:async()=>{if(S.ob==0){const n=$('#nm').value.trim();if(!n){vib([30,40,30]);return dlg({title:'What should we call you?',body:'Enter your full name.'})}S.me.n=n;S.me.user='@'+n.split(' ')[0].toLowerCase()}if(S.ob==2){try{const profile=await window.StudentAuth.saveProfile({full_name:S.me.n,username:S.me.user,school:S.me.sc,level:S.me.lv,department:S.me.dp,gender:S.me.g,bio:S.me.bio});if(profile){const joinedAt=profile.joined_at||profile.created_at;S.me.n=profile.full_name;S.me.email=profile.email;S.me.sc=profile.school||'';S.me.lv=profile.level||'';S.me.dp=profile.department||'';S.me.g=profile.gender||'';S.me.bio=profile.bio||'';S.me.sid=profile.student_id||'';S.me.studentId=profile.student_id||'';S.me.joined=joinedAt?new Date(joinedAt).toLocaleDateString(undefined,{month:'short',year:'numeric'}):'Not available';S.me.email_verified=!!profile.email_verified;S.me.ver=false}S.fresh=0;vib([10,30,10,30]);return goto('app')}catch(e){return dlg({title:'Could not save your profile',body:e.message||'Please check your connection and try again.'})}}S.ob++;R()},")
rep('public/legacy/actions.js',"logout:()=>dlg({title:'Log out?',body:'Your files stay safe in Google Drive.',ok:'Log out',cancel:'Stay',danger:1,cb:()=>{S.tour=0;S.nav=[];goto('welcome')}}),","logout:()=>dlg({title:'Log out?',body:'You will be signed out of this account on this device.',ok:'Log out',cancel:'Stay',danger:1,cb:async()=>{try{await window.StudentAuth.signOut();S.me={n:'You',user:'@you',sc:'',lv:'',dp:'',g:'',bio:'',h:240,email:'',joined:'',fr:[]};S.nav=[];S.tour=0;goto('welcome')}catch(e){dlg({title:'Could not sign out',body:e.message||'Please try again.'})}}}),")
rep('public/legacy/actions.js',"esv:()=>{S.me.n=$('#en').value.trim()||S.me.n;S.me.bio=$('#eb').value.trim();close();vib([10,30,10]);R();toast('Profile updated')},","esv:async()=>{const name=$('#en').value.trim()||S.me.n,bio=$('#eb').value.trim();try{const profile=await window.StudentAuth.saveProfile({full_name:name,username:S.me.user,school:S.me.sc,level:S.me.lv,department:S.me.dp,gender:S.me.g,bio});S.me.n=profile?.full_name||name;S.me.bio=profile?.bio||bio;close();vib([10,30,10]);R();toast('Profile saved')}catch(e){dlg({title:'Could not save profile',body:e.message||'Please try again.'})}},")
rep('public/legacy/actions.js',"Object.assign(PP,{p7:{n:'Zainab Musa',h:180,sc:'University of Lagos',lv:'100L',dp:'Law',g:'Female',bio:'Debate society.'},p8:{n:'Ife Balogun',h:300,sc:'Covenant University',lv:'300L',dp:'Architecture',g:'Male',bio:'Sketching between classes.'},p10:{n:'Ngozi Obi',h:60,sc:'Obafemi Awolowo University',lv:'ND2',dp:'Nursing',g:'Female',bio:'Night owl.'},p11:{n:'Bayo Alade',h:120,sc:'Lagos State University',lv:'400L',dp:'Accounting',g:'Male',bio:'Past questions collector.'}});",'')
line('public/legacy/actions.js','ng:',"ng:()=>dlg({title:'Groups are not available yet',body:'Group creation will be enabled when the live group service is connected.'}),")

re('public/legacy/screens.js',/function PF\(id\)\{const p=pers\(id\),me=id=='me',fr=S\.me\.fr\.includes\(id\),g=S\.chats\.filter\(c=>c\.type=='group'&&\(me\|\|c\.mem\.includes\(id\)\)\);/,"function PF(id){const p=pers(id)||{n:'Student',user:'',sc:'',lv:'',dp:'',g:'',bio:'',h:240},me=id=='me',fr=Array.isArray(S.me?.fr)&&S.me.fr.includes(id),g=(Array.isArray(S.chats)?S.chats:[]).filter(c=>c?.type=='group'&&(me||(Array.isArray(c.mem)&&c.mem.includes(id))));")
rep('public/legacy/screens.js','S.my.files.length',"(Array.isArray(S.my?.files)?S.my.files.length:0)")


write('src/lib/auth.js',[
"import { createInternalNeonAuth } from '@neon/auth'",
"",
"const authUrl = import.meta.env.VITE_NEON_AUTH_URL",
"const neonAuth = authUrl ? createInternalNeonAuth(authUrl) : null",
"export const authClient = neonAuth?.adapter || null",
"",
"function client() {",
"  if (!authClient) throw new Error('Authentication is not configured.')",
"  return authClient",
"}",
"",
"export async function getSession() {",
"  const { data, error } = await client().getSession()",
"  if (error) throw new Error(error.message || 'Could not check your session.')",
"  return data || null",
"}",
"",
"export async function signUp({ email, password, name }) {",
"  const { error } = await client().signUp.email({ email, password, name })",
"  if (error) throw new Error(error.message || 'Account creation failed.')",
"  return getSession()",
"}",
"",
"export async function signIn({ email, password }) {",
"  const { error } = await client().signIn.email({ email, password })",
"  if (error) throw new Error(error.message || 'Sign in failed.')",
"  return getSession()",
"}",
"",
"export async function signInWithGoogle() {",
"  const { error } = await client().signIn.social({ provider: 'google', callbackURL: window.location.origin + '/' })",
"  if (error) throw new Error(error.message || 'Google sign-in could not start.')",
"}",
"",
"async function profileRequest(method, body) {",
"  const token = await neonAuth?.getJWTToken()",
"  if (!token) throw new Error('Your session expired. Please sign in again.')",
"  const response = await fetch('/api/profile', {",
"    method,",
"    cache: 'no-store',",
"    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },",
"    ...(body ? { body: JSON.stringify(body) } : {}),",
"  })",
"  const payload = await response.json().catch(() => ({}))",
"  if (!response.ok) throw new Error(payload.error || 'Could not save your profile.')",
"  return payload.profile || null",
"}",
"",
"export const getProfile = () => profileRequest('GET')",
"export const saveProfile = profile => profileRequest('POST', profile)",
"export const getAuthToken = () => neonAuth?.getJWTToken() || null",
"",
"export async function signOut() {",
"  const { error } = await client().signOut()",
"  if (error) throw new Error(error.message || 'Sign out failed.')",
"}",
""
].join('\n'))

// Preserve the original sign-in layout; disable Google until production credentials are supplied.
rep('public/legacy/screens.js','<button class="btn g" data-a="google" style="margin-bottom:14px;background:var(--sf)">','<button class="btn g" data-a="google" disabled style="margin-bottom:8px;background:var(--sf)">')
rep('public/legacy/screens.js','</svg>Continue with Google</button><input class="fld" id="em"','</svg>Continue with Google</button><p class="mut" style="font-size:12px;margin:0 0 14px;text-align:center">Google sign-in is coming soon.</p><input class="fld" id="em"')
rep('public/legacy/screens.js',"['Every class file, one shelf.','Notes, slides and recordings live in your own Google Drive.'],['Your course, one link away.','Create a group, share the invite and chat with coursemates.'],['Safe by design.','Only admins and approved students can edit group files.']","['Meet your campus community.','Create your student profile and get started.'],['Find your people.','Connect with students from your institution.'],['Your student space.','Your account and profile are secured by Neon Auth.']")
rep('public/legacy/screens.js',"[['pdf','Past questions','#FF5A4D'],['aud','Lab recording','#30C06A'],['fol','CSC201','#FFB020']],[['users','CS 200L','#0A84FF'],['send','New message','#25D366'],['link','Invite link','#7B61FF']],[['shield','Admin only','#0A84FF'],['star','Starred','#FFB020'],['lock','Private','#FF5A4D']]","[['user','Profile','#FF5A4D'],['users','Students','#30C06A'],['shield','Secure','#FFB020']],[['school','Your school','#0A84FF'],['send','Messages','#25D366'],['lock','Private','#7B61FF']],[['shield','Protected','#0A84FF'],['user','Account','#FFB020'],['lock','Private','#FF5A4D']]")
rep('public/legacy/screens.js',"['Connect Google Drive','Your files stay in your Drive. Folio only sees files it creates.']","['Optional integrations','Connect supported services later.']")
rep('public/legacy/screens.js',"S.drive?'Drive connected':'Google Drive'","S.drive?'Drive connected':'Google Drive (optional)'")
rep('public/legacy/screens.js',"S.drive?'Folio shelf created':'15 GB free from Google'","S.drive?'Drive connected':'Connect this later from settings'")
rep('public/legacy/screens.js',"$"+"{S.drive?'':'<button class=\"btn\" data-a=\"drive\">Connect Google Drive</button>'}","$"+"{S.drive?'':'<p class=\"mut\" style=\"font-size:13px\">Google Drive connection will be available later. You can skip this step for now.</p>'}")

// Remove campus demo records and disable features without a real backend.
rep('public/legacy/features.js',"S.tips=S.tips||{};S.adHide=S.adHide||{};S.gp=S.gp||[{c:'CSC201',u:3,g:'A'},{c:'MTH201',u:3,g:'B'}];","S.tips=S.tips||{};S.adHide=S.adHide||{};S.gp=S.gp||[];")
rep('public/legacy/features.js',"S.ads=S.ads||[{id:1,title:'Oduduwa Bookshop: 20% off textbooks',body:'Show your Folio blue check at the shop.',scope:'My campus',uni:'Oduduwa University',by:'Campus Bookshop',status:'Live',imps:420,taps:31},{id:2,title:'UNILAG Tech Fest 2026',body:'Free entry for verified students. Register now.',scope:'All campuses',uni:'University of Lagos',by:'UNILAG Tech Club',status:'Live',imps:2310,taps:188}];","S.ads=S.ads||[];")
let feat=read('public/legacy/features.js'),bd=feat.split(/\r?\n/).find(x=>x.startsWith('S.bd='));if(!bd)throw Error('Campus fixture missing')
write('public/legacy/features.js',feat.replace(bd,"S.bd={news:[],events:[],lost:[],hostels:[],market:[],tutors:[],scholar:[],polls:[]};"))
line('public/legacy/campus.js','adgo:',"adgo:()=>dlg({title:'Campus advertising is not live yet',body:'No advertisement was submitted. The live advertiser review and billing service is not connected.'}),")
rep('public/legacy/calls.js',"urgtest:()=>alarm('Urgent: lecture moved','CSC201 is now in LT1 at 10:00. Bring your ID card.','CS 200L Coursemates · Tomi Adeyemi (Admin)'),","urgtest:()=>dlg({title:'No test announcement is available',body:'This account has no live groups to notify yet.'}),")
rep('public/legacy/calls.js',"S.contacts=S.contacts||['p1','p2','p6'];","S.contacts=[];")
let call=read('public/legacy/calls.js').split(/\r?\n/)
for(let n=0;n<call.length;n++){if(call[n].startsWith('S.status='))call[n]='S.status={mine:[],seen:{},others:{}};';if(call[n].startsWith('const DISC='))call[n]='const DISC=[];';if(call[n].startsWith('ttsim:'))call[n]="ttsim:v=>dlg({title:'Group timetable sync is not live yet',body:'No class changes were sent.'}),"}
write('public/legacy/calls.js',call.join('\n'))
re('public/legacy/campus.js',/bpost2:\(\)=>\{[\s\S]*?\},\nbpg:/,"bpost2:()=>dlg({title:'Campus posts are not live yet',body:'Posting will be enabled when the live campus feed is connected.'}),\nbpg:")
re('public/legacy/campus.js',/bpg:\(\)=>\{[\s\S]*?\},\nbact:/,"bpg:()=>dlg({title:'Campus posts are not live yet',body:'Your post has not been submitted or saved.'}),\nbact:")
re('public/legacy/campus.js',/bact:v=>\{[\s\S]*?\},\ngpap:/,"bact:()=>dlg({title:'Campus activity is not live yet',body:'This action is unavailable until the campus feed is connected.'}),\ngpap:")
rep('public/legacy/campus.js',"sos:()=>dlg({title:'Send SOS?',body:'Campus security and your trusted contacts get your location.',ok:'Send SOS',cancel:'Cancel',danger:1,cb:()=>alarm('SOS sent','Campus security and 3 trusted contacts have your location.','Demo only. Nothing was sent.')}),","sos:()=>dlg({title:'Emergency service is not connected',body:'No SOS was sent. Please contact local emergency services directly if you need immediate help.'}),")
rep('public/legacy/campus.js',"adtap:v=>{const a=S.ads.find(x=>x.id==+v);a.taps=(a.taps||0)+1;vib(8);dlg({title:a.title,body:'This would open the advertiser page. Demo only.'})},","adtap:()=>dlg({title:'Advertiser links are not available',body:'This listing has no verified destination link yet.'}),")
rep('public/legacy/campus.js',"adnew:()=>{F={t:'',b:'',sc:'My campus',d:'Any',days:3};adSheet()},","adnew:()=>dlg({title:'Advertising is not live yet',body:'The campaign service is not connected, so no ad can be submitted.'}),")
rep('public/legacy/campus.js','Demo preview','Stored file unavailable')
rep('public/legacy/campus.js','This file was shared in an earlier session. In the real app it opens from your storage.','This file is not stored in Student Chat yet.')
rep('public/legacy/campus.js','Demo prices shown are estimates.','Advertising is not available until billing and review are connected.')
rep('public/legacy/campus.js',"mvdl:()=>{if(MV&&MV.url)dlfile(MV.url,MV.name);else toast('Nothing to download in this demo file')}","mvdl:()=>{if(MV&&MV.url)dlfile(MV.url,MV.name);else toast('This file has no stored download URL')}")
rep('public/legacy/chats.js',"exp:()=>toast('Export started. We will email you a link.'),","exp:()=>dlg({title:'Export is not available yet',body:'No export was started because the export service is not connected.'}),")
rep('public/legacy/chats.js',"['p1','p2','p3','p4','p6','p7','p8','p11'].forEach(k=>PP[k].ver=1);",'')
rep('public/legacy/chats.js',"DISC[1].acc={dept:'Law'};DISC[2].acc={dept:'Nursing',ver:true};DISC[3].acc={uni:'Oduduwa University',ver:true};",'')
rep('public/legacy/actions.js',"msg:v=>{let c=S.chats.find(x=>x.p==v);if(!c){c={id:'d'+v,type:'dm',n:PP[v].n,p:v,h:PP[v].h,pin:0,mute:0,un:0,msgs:[M(v,'Say hi to '+PP[v].n.split(' ')[0],'now')]};S.chats.unshift(c)}A.openc(c.id)},","msg:v=>{let c=S.chats.find(x=>x.p==v);if(!c){const p=PP[v];if(!p)return dlg({title:'Student profile unavailable',body:'This student is not in the live student directory yet.'});c={id:'d'+v,type:'dm',n:p.n,p:v,h:p.h,pin:0,mute:0,un:0,msgs:[M(v,'Say hi to '+p.n.split(' ')[0],'now')]};S.chats.unshift(c)}A.openc(c.id)},")
rep('public/legacy/actions.js',"nm:()=>pick('Message a student',Object.values(PP).filter(p=>p.n!='Dayo Ajayi').map(p=>p.n),n=>A.msg(Object.keys(PP).find(k=>PP[k].n==n)),1),","nm:()=>{const people=Object.keys(PP).filter(k=>PP[k]?.n&&PP[k].n!='Dayo Ajayi');if(!people.length)return dlg({title:'Student directory unavailable',body:'Student discovery will be available when the live directory is connected.'});pick('Message a student',people.map(k=>PP[k].n),n=>A.msg(people.find(k=>PP[k].n==n)),1)},")
rep('public/legacy/actions.js',"az:()=>{close();const c=chat(cur().id);c.mem.sort((a,b)=>PP[a].n.localeCompare(PP[b].n));R()},","az:()=>{close();const c=chat(cur().id);c.mem=(c.mem||[]).slice().sort((a,b)=>(PP[a]?.n||String(a)).localeCompare(PP[b]?.n||String(b)));R()},")
rep('public/legacy/chats.js',"del:()=>dlg({title:'Delete account?',body:'This removes your profile. Files in your Drive stay safe.',ok:'Delete',cancel:'Keep',danger:1,cb:()=>toast('Demo only. Nothing was deleted.')}),","del:()=>dlg({title:'Account deletion is not available yet',body:'Your account has not been deleted. Please contact support for help.'}),")
rep('public/legacy/chats.js',"cc:()=>{vib(12);toast('Cache cleared. 38 MB freed')}","cc:()=>{vib(12);try{localStorage.removeItem('folio_state_v1')}catch(e){}toast('Local app cache cleared')}")

rep('src/bridge.jsx',"import { getSession, getProfile, saveProfile, signIn, signUp, signInWithGoogle, signOut } from './lib/auth'","import { getSession, getProfile, saveProfile, signIn, signUp, signInWithGoogle, signOut } from './lib/auth'\nimport * as StudentChatApi from './lib/chat'")
rep('src/bridge.jsx',"window.StudentAuth = {","window.StudentChat = StudentChatApi;\n  window.StudentAuth = {")
write('src/lib/chat.js',[
"import { getAuthToken } from './auth'",
"async function request(url, options={}) { const token=await getAuthToken(); if(!token) throw new Error('Please sign in again.'); const response=await fetch(url,{...options,cache:'no-store',headers:{Authorization:'Bearer '+token,...(options.body?{'Content-Type':'application/json'}:{}),...(options.headers||{})}}); const data=await response.json().catch(()=>({})); if(!response.ok) throw new Error(data.error||'Messaging request failed.'); return data }",
"export const directory=(q,by='all')=>request('/api/directory?q='+encodeURIComponent(q||'')+'&by='+encodeURIComponent(by||'all'))",
"export const conversations=()=>request('/api/chat')",
"export const messages=id=>request('/api/chat?conversationId='+encodeURIComponent(id))",
"export const start=userId=>request('/api/chat',{method:'POST',body:JSON.stringify({action:'start',userId})})",
"export const send=(conversationId,message)=>request('/api/chat',{method:'POST',body:JSON.stringify({action:'send',conversationId,message})})",
"export const markRead=conversationId=>request('/api/chat',{method:'PATCH',body:JSON.stringify({conversationId})})",
"export const createGroup=(name,description,memberIds)=>request('/api/chat',{method:'POST',body:JSON.stringify({action:'createGroup',name,description,memberIds})})",
"export const groupDetails=conversationId=>request('/api/chat?groupId='+encodeURIComponent(conversationId))",
"export const addGroupMembers=(conversationId,memberIds)=>request('/api/chat',{method:'POST',body:JSON.stringify({action:'addGroupMembers',conversationId,memberIds})})",
"export const renameGroup=(conversationId,name)=>request('/api/chat',{method:'POST',body:JSON.stringify({action:'renameGroup',conversationId,name})})",
"export const leaveGroup=conversationId=>request('/api/chat',{method:'POST',body:JSON.stringify({action:'leaveGroup',conversationId})})"
].join('\n'))

write('public/legacy/main.js',[
"window.StudentAuth.onSession = async session => {",
"  if (!session?.user) { S.authed=false; S.me={n:'You',user:'@you',sc:'',lv:'',dp:'',g:'',bio:'',h:240,email:'',joined:'',fr:[]}; S.scr='welcome'; S.nav=[]; R(); return; }",
"  const user=session.user; let profile=null; let profileError=null;",
"  try { profile=await window.StudentAuth.getProfile(); } catch(error) { profileError=error; console.error('Could not load account profile:',error); }",
"  const existing=S.me&&typeof S.me==='object'?S.me:{};",
"  const sameAccount=!!(user.email&&existing.email&&String(user.email).toLowerCase()===String(existing.email).toLowerCase());",
"  const cached=sameAccount?existing:{};",
"  const fullName=profile?.full_name||cached.n||user.name||user.email?.split('@')[0]||'Student';",
"  S.authed=true;",
"  const joinedAt=profile?.joined_at||profile?.created_at||null;\n  S.me={...cached,n:fullName,user:profile?.username||cached.user||'@'+fullName.split(' ')[0].toLowerCase(),email:user.email||profile?.email||cached.email||'',sc:profile?.school||cached.sc||'',lv:profile?.level||cached.lv||'',dp:profile?.department||cached.dp||'',g:profile?.gender||cached.g||'',bio:profile?.bio||cached.bio||'',img:profile?.avatar_url||cached.img||user.image||'',sid:profile?.student_id||'',studentId:profile?.student_id||'',joined:joinedAt?new Date(joinedAt).toLocaleDateString(undefined,{month:'short',year:'numeric'}):'Not available',email_verified:!!profile?.email_verified,ver:false,h:Number.isFinite(Number(cached.h))?Number(cached.h):240,fr:Array.isArray(cached.fr)?cached.fr:[]};",
"  const hasCachedProfile=!!(sameAccount&&cached.n&&cached.n!=='You'&&cached.sc&&cached.lv&&cached.dp);",
"  const hasProfile=!!(profile&&profile.full_name&&profile.school&&profile.level&&profile.department)||hasCachedProfile;",
"  S.ob=hasProfile||profileError?2:0; S.scr=hasProfile||profileError?'app':'ob'; S.nav=[]; S.reply=null; save(); R();",
"  if(profileError) toast('Your profile is showing saved details where available. Please try refreshing later.');",
"};",
"S.scr=window.PAGE||S.scr||'welcome'; R();"
].join('\n'))
fs.appendFileSync('public/legacy/main.js','\n'+read('chat-runtime.js'))
write('README.md',[
"# Folio (React + Vite + Neon)","","## Setup","1. Install dependencies with npm install.","2. Configure DATABASE_URL, VITE_NEON_AUTH_URL and NEON_AUTH_JWKS_URL using .env.example.","3. Run npm run db:setup to create the school and option tables.","4. Run npx vercel dev to serve the Vite app and API routes together.","","## Authentication","- Neon Managed Better Auth handles email/password sign-up, sign-in, sessions and sign-out.","- Student profile details are stored in the profiles table through the authenticated /api/profile route.","- Google sign-in stays disabled until production Google OAuth credentials are configured in Neon Auth.","- Keep database credentials server-side.","","## Current scope","The original Folio interface and styling are retained. Seeded sample students, chats, messages, files, campus feed entries, ads and status items are removed. Direct student messaging is backed by Neon. The live directory includes all non-banned registered accounts and labels email verification status. Messages persist in PostgreSQL; the client polls for new messages and shows in-app notifications while signed in. Group messaging is backed by Neon with private membership, admin controls, persistent messages and live polling. Campus posting, Google Drive, advertising and emergency alerts remain unavailable until their production backends are connected."
].join('\n'))
console.log('Neon Auth patch applied.')


 // Identity, fake-state and unsupported-feature cleanup.
line('public/legacy/actions.js','Object.entries(PP).forEach', '// Public IDs come from the authenticated Neon profile.')
line('public/legacy/actions.js','if(!S.me.sid)', "S.me.sid='';")
rep('public/legacy/calls.js',"Search any student, at any university, by Student ID (like FOL-2041-A) or email address.","Search registered students by their permanent Student ID (STU-000001) or email address.")
rep('public/legacy/screens.js',"<div class=\"st\"><div><b>\${me?0:42}</b><span class=\"mut\">Followers</span></div><div><b>\${me?0:18}</b><span class=\"mut\">Following</span></div><div><b>\${me?(Array.isArray(S.my?.files)?S.my.files.length:0):7}</b><span class=\"mut\">Files shared</span></div></div>","<div class=\"st\"><div><b>\${p.sid||p.studentId||'Not assigned'}</b><span class=\"mut\">Student ID</span></div><div><b>\${p.email_verified?'Verified':'Not verified'}</b><span class=\"mut\">Email status</span></div><div><b>\${p.joined||'Not available'}</b><span class=\"mut\">Member since</span></div></div>")
rep('public/legacy/screens.js',"...(me&&!gv('shsid')?[]:[['Student ID',p.sid||'-','shield','#0A84FF']]),","")
rep('public/legacy/screens.js',"['Joined',p.joined||'Sep 2026','clock','#30C06A'],['Verification',p.ver?'Verified':'Not verified','shield',p.ver?'#0A84FF':'#8E8E93']","['Email verification',p.email_verified?'Verified':'Not verified','shield',p.email_verified?'#0A84FF':'#8E8E93']")
rep('public/legacy/screens.js','<div class=\"li\">\${p.bio}</div>',"<div class=\"li\">\${p.bio||'No bio added yet.'}</div>")
rep('public/legacy/screens.js',"<button data-a=\"frnd\" data-v=\"\${id}\" style=\"\${fr?'color:var(--gr)':''}\">\${ic(fr?'check':'uplus')}\${fr?'Friends':'Add friend'}</button><button data-a=\"call\" data-v=\"\${id}\">\${ic('phone')}Call</button>","<span class=\"mut\" style=\"font-size:12px\">Friend requests and calls are not connected yet.</span>")
rep('public/legacy/screens.js',"<button data-a=\"call\" data-v=\"\${c.id}\" data-w=\"v\" aria-label=\"Video call\">\${ic('video',24)}</button><button data-a=\"call\" data-v=\"\${c.id}\" aria-label=\"Voice call\">\${ic('phone',22)}</button>","")
rep('public/legacy/screens.js',"['Every class file, one shelf.','Notes, slides and recordings live in your own Google Drive.'],['Your course, one link away.','Create a group, share the invite and chat with coursemates.'],['Safe by design.','Only admins and approved students can edit group files.']","['Meet your campus community.','Find registered students at your institution.'],['Find your people.','Start a real conversation with another student.'],['Your student space.','Your profile and conversations use your registered account.']")
rep('public/legacy/screens.js',"['Connect Google Drive','Your files stay in your Drive. Folio only sees files it creates.']","['Google Drive is not connected','File syncing will be available after a real Drive integration is configured.']")
const chatsSource = read('public/legacy/chats.js')
const fakeMeetingStart = chatsSource.indexOf(`setTimeout(()=>{if(S.scr!='app'||sessionStorage.getItem('folio_meet'))return;`)
if (fakeMeetingStart >= 0) {
  const fakeMeetingEnd = chatsSource.indexOf('},22000);', fakeMeetingStart)
  if (fakeMeetingEnd < 0) throw Error('Could not isolate the simulated welcome meeting')
  write('public/legacy/chats.js', chatsSource.slice(0,fakeMeetingStart) + chatsSource.slice(fakeMeetingEnd + '},22000);'.length))
}
