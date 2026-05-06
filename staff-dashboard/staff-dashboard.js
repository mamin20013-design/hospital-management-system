// ══════════════════════════════════════════════
// CONFIG — APNA KEY YAHAN DALEIN
// ══════════════════════════════════════════════
const SUPABASE_URL      = 'https://cofdwlhuouqwcdjmsafd.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_Nzd288EcUycWvLWABUqfOQ_Yyq_Kni0'; // APNI
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentUser   = null;
let staffProfile  = {};
let allTasks      = [];
let allPatients   = [];
let selectedContact = null;
let realtimeCh    = null;

// ── UTILS ──
function esc(s){ return s ? String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') : ''; }

function showToast(msg, type='success'){
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = `show ${type}`;
  clearTimeout(t._t);
  t._t = setTimeout(()=>{ t.className=''; },3500);
}

function fmtDate(d){ if(!d) return '—'; return new Date(d).toLocaleDateString('en-PK',{day:'2-digit',month:'short',year:'numeric'}); }
function fmtTime(t){ if(!t) return ''; const [h,m]=t.split(':'); const hr=+h; return `${hr%12||12}:${m} ${hr>=12?'PM':'AM'}`; }
function timeAgo(s){ const d=Date.now()-new Date(s); const m=Math.floor(d/60000); if(m<1)return 'Abhi'; if(m<60)return `${m}m`; const h=Math.floor(m/60); if(h<24)return `${h}h`; return `${Math.floor(h/24)}d`; }

// ── MODALS ──
function openModal(id) { document.getElementById(id).classList.add('show'); }
function closeModal(id){ document.getElementById(id).classList.remove('show'); }

// ── SIDEBAR ──
function toggleSidebar(){ document.getElementById('sidebar').classList.toggle('open'); document.getElementById('overlay').classList.toggle('show'); }
function closeSidebar()  { document.getElementById('sidebar').classList.remove('open'); document.getElementById('overlay').classList.remove('show'); }

// ── NAV ──
const titles = {
  dashboard:   ['Dashboard','Aaj ka overview'],
  profile:     ['My Profile','Apni info manage karein'],
  tasks:       ['My Tasks','Kaam ki list'],
  appointments:['Appointments','Aaj aur kal ke appointments'],
  patients:    ['Patients','Patient directory'],
  messages:    ['Messages','Team ke saath baat karein'],
  notices:     ['Notice Board','Hospital notices'],
  shifts:      ['My Shifts','Is hafte ka schedule'],
  attendance:  ['Attendance','Haazri ka record'],
};

function nav(name, el){
  document.querySelectorAll('.section').forEach(s=>s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  document.getElementById('sec-'+name).classList.add('active');
  if(el) el.classList.add('active');
  else{
    document.querySelectorAll('.nav-item').forEach(n=>{
      if(n.getAttribute('onclick')?.includes(`'${name}'`)) n.classList.add('active');
    });
  }
  const [t,s]=titles[name]||['',''];
  document.getElementById('topbarTitle').textContent=t;
  document.getElementById('topbarSub').textContent=s;
  closeSidebar();

  if(name==='appointments') loadAppointments();
  if(name==='patients')     loadPatients();
  if(name==='notices')      loadNotices();
  if(name==='messages')     loadContacts();
  if(name==='tasks')        renderTasks('all');
  if(name==='attendance')   renderAttendance();
  if(name==='shifts')       renderShifts();
}

// ── AUTH ──
async function init(){
  document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-PK',{weekday:'short',day:'numeric',month:'short'});
  document.getElementById('attendMonth').textContent = new Date().toLocaleDateString('en-PK',{month:'long',year:'numeric'});

  try {
    const { data:{ user } } = await sb.auth.getUser();
    if(user){
      currentUser = user;
      const meta  = user.user_metadata || {};
      const name  = meta.full_name || user.email?.split('@')[0] || 'Staff';
      staffProfile = { name, email: user.email, dept: meta.department || 'General', empId: meta.emp_id || 'EMP-001', joining: meta.joining || '2024-01-01' };

      // Sidebar
      document.getElementById('sidebarName').textContent    = name;
      document.getElementById('sidebarInitial').textContent = name[0].toUpperCase();

      // Profile section
      document.getElementById('profileName').textContent      = name;
      document.getElementById('profileAvatarLg').textContent  = name[0].toUpperCase();
      document.getElementById('profileEmail').textContent     = user.email;
      document.getElementById('profileEmpId').textContent     = staffProfile.empId;
      document.getElementById('profileDept').textContent      = staffProfile.dept;
      document.getElementById('profileJoining').textContent   = fmtDate(staffProfile.joining);

      // Prefill form
      document.getElementById('profName').value  = name;
      document.getElementById('profEmpId').value = staffProfile.empId;
    } else {
      // Demo mode
      currentUser = { id:'staff-demo', email:'staff@demo.com', user_metadata:{full_name:'Demo Staff'} };
      staffProfile = { name:'Demo Staff', email:'staff@demo.com', dept:'Reception', empId:'EMP-001' };
      document.getElementById('sidebarName').textContent    = 'Demo Staff';
      document.getElementById('sidebarInitial').textContent = 'D';
      document.getElementById('profileName').textContent    = 'Demo Staff';
      document.getElementById('profileAvatarLg').textContent= 'D';
      showToast('Demo mode mein chal raha hai','info');
    }
  } catch(e){
    currentUser = { id:'staff-demo', email:'staff@demo.com', user_metadata:{full_name:'Demo Staff'} };
    showToast('⚠️ Supabase connect nahi hua','error');
  }

  loadDashboard();
}

// ── DASHBOARD ──
async function loadDashboard(){
  await Promise.all([loadDashStats(), loadDashTasks(), loadDashAppts(), loadDashNotices()]);
}

async function loadDashStats(){
  try {
    const [{ data:appts },{ data:patients }] = await Promise.all([
      sb.from('appointments').select('id,appointment_date,status'),
      sb.from('appointments').select('patient_name'),
    ]);

    const today = new Date().toISOString().split('T')[0];
    const todayAppts = (appts||[]).filter(a=>a.appointment_date===today);

    document.getElementById('dsAppts').textContent    = todayAppts.length;
    document.getElementById('dsPatients').textContent = (patients||[]).length;

    const pending = allTasks.filter(t=>!t.done).length;
    document.getElementById('dsTasks').textContent  = pending;
    document.getElementById('taskBadge').textContent = pending;

    document.getElementById('dsShift').textContent  = 'Morning';
    document.getElementById('dsAttend').textContent = '22';

  } catch(e){ console.error(e); }
}

async function loadDashTasks(){
  // Local tasks
  const pending = allTasks.filter(t=>!t.done).slice(0,4);
  const el = document.getElementById('dashTaskList');
  if(!pending.length){
    el.innerHTML=`<div class="empty"><div class="icon">✅</div>Koi pending task nahi</div>`; return;
  }
  el.innerHTML = pending.map(t=>`
    <div class="task-item ${t.done?'done':''}">
      <div class="task-check ${t.done?'checked':''}" onclick="toggleTask('${t.id}')">
        ${t.done?'✓':''}
      </div>
      <div class="task-text">${esc(t.title)}</div>
      <span class="task-priority priority-${t.priority}">${t.priority}</span>
    </div>
  `).join('');
}

async function loadDashAppts(){
  try {
    const today = new Date().toISOString().split('T')[0];
    const { data } = await sb.from('appointments').select('*').eq('appointment_date',today).limit(4);
    const el = document.getElementById('dashApptList');
    if(!data?.length){
      el.innerHTML=`<div class="empty"><div class="icon">📅</div>Aaj koi appointment nahi</div>`; return;
    }
    el.innerHTML = data.map(a=>`
      <div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)">
        <div style="width:8px;height:8px;border-radius:50%;background:var(--accent4);flex-shrink:0"></div>
        <div style="flex:1">
          <div style="font-size:13px;font-weight:600">${esc(a.patient_name)}</div>
          <div style="font-size:11px;color:var(--text2)">Dr. ${esc(a.doctor_name)} · ${fmtTime(a.appointment_time)}</div>
        </div>
        <span class="badge badge-${a.status}">${esc(a.status)}</span>
      </div>
    `).join('');
  } catch(e){}
}

async function loadDashNotices(){
  const notices = getLocalNotices().slice(0,3);
  const el = document.getElementById('dashNotices');
  if(!notices.length){ el.innerHTML=`<div class="empty"><div class="icon">📢</div>Koi notice nahi</div>`; return; }
  el.innerHTML = notices.map(n=>noticeHTML(n)).join('');
}

// ── TASKS ──
function taskKey(){ return `medicore_tasks_${currentUser?.id||'demo'}`; }

function loadLocalTasks(){
  try { allTasks = JSON.parse(localStorage.getItem(taskKey())||'[]'); }
  catch(e){ allTasks=[]; }
}

function saveLocalTasks(){
  localStorage.setItem(taskKey(), JSON.stringify(allTasks));
}

function addTask(){
  const title = document.getElementById('taskTitle').value.trim();
  if(!title){ showToast('Task title zaroori hai','error'); return; }

  const task = {
    id:       Date.now()+'',
    title,
    priority: document.getElementById('taskPriority').value,
    date:     document.getElementById('taskDate').value,
    notes:    document.getElementById('taskNotes').value.trim(),
    done:     false,
    created:  new Date().toISOString()
  };

  allTasks.unshift(task);
  saveLocalTasks();

  document.getElementById('taskTitle').value  = '';
  document.getElementById('taskDate').value   = '';
  document.getElementById('taskNotes').value  = '';

  renderTasks('all');
  updateTaskBadge();
  showToast('Task add ho gaya ✓');
}

function toggleTask(id){
  const t = allTasks.find(x=>x.id===id);
  if(t){ t.done=!t.done; saveLocalTasks(); renderTasks(currentFilter); updateTaskBadge(); loadDashTasks(); }
}

function removeTask(id){
  allTasks = allTasks.filter(x=>x.id!==id);
  saveLocalTasks();
  renderTasks(currentFilter);
  updateTaskBadge();
}

let currentFilter='all';

function filterTasks(f){
  currentFilter=f;
  ['all','open','done'].forEach(x=>{
    const b=document.getElementById('tf-'+x);
    if(b) b.style.opacity = x===f?'1':'0.5';
  });
  renderTasks(f);
}

function renderTasks(f){
  loadLocalTasks();
  let list = allTasks;
  if(f==='open') list=allTasks.filter(t=>!t.done);
  if(f==='done') list=allTasks.filter(t=>t.done);

  const el = document.getElementById('allTaskList');
  if(!list.length){
    el.innerHTML=`<div class="empty"><div class="icon">✅</div>${f==='done'?'Koi complete task nahi':'Koi pending task nahi — great!'}</div>`; return;
  }
  el.innerHTML = list.map(t=>`
    <div class="task-item ${t.done?'done':''}">
      <div class="task-check ${t.done?'checked':''}" onclick="toggleTask('${t.id}')">
        ${t.done?'✓':''}
      </div>
      <div class="task-text">
        <div style="font-weight:600;font-size:13px">${esc(t.title)}</div>
        ${t.date?`<div style="font-size:11px;color:var(--muted)">Due: ${fmtDate(t.date)}</div>`:''}
        ${t.notes?`<div style="font-size:11px;color:var(--text2);margin-top:2px">${esc(t.notes)}</div>`:''}
      </div>
      <span class="task-priority priority-${t.priority}">${t.priority}</span>
      <div onclick="removeTask('${t.id}')" style="cursor:pointer;color:var(--accent3);font-size:16px;padding:4px;margin-left:4px" title="Delete">🗑</div>
    </div>
  `).join('');
}

function updateTaskBadge(){
  const pending = allTasks.filter(t=>!t.done).length;
  document.getElementById('taskBadge').textContent = pending;
  document.getElementById('dsTasks').textContent   = pending;
  document.getElementById('perfTasksDone').textContent = allTasks.filter(t=>t.done).length;
}

// ── APPOINTMENTS ──
async function loadAppointments(){
  const filter = document.getElementById('apptDateFilter').value;
  const tbody  = document.getElementById('apptTbody');
  tbody.innerHTML=`<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--muted)"><span class="spinner" style="border-top-color:var(--accent)"></span> Loading...</td></tr>`;
  try {
    let q = sb.from('appointments').select('*').order('appointment_date',{ascending:true}).limit(50);
    if(filter) q = q.eq('appointment_date', filter);
    const { data, error } = await q;
    if(error) throw error;
    if(!data?.length){
      tbody.innerHTML=`<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--muted)">Koi appointment nahi</td></tr>`; return;
    }
    tbody.innerHTML = data.map((a,i)=>`
      <tr>
        <td style="color:var(--muted)">${i+1}</td>
        <td>${esc(a.patient_name)}</td>
        <td>Dr. ${esc(a.doctor_name)}</td>
        <td>${fmtDate(a.appointment_date)}</td>
        <td>${fmtTime(a.appointment_time)}</td>
        <td><span class="badge badge-${a.status}">${esc(a.status)}</span></td>
        <td>
          <select onchange="updateApptStatus('${a.id}',this.value)"
            style="background:var(--surface2);border:1px solid var(--border);border-radius:6px;
                   padding:4px 8px;color:var(--text);font-size:12px;outline:none;cursor:pointer">
            <option value="scheduled"  ${a.status==='scheduled' ?'selected':''}>Scheduled</option>
            <option value="completed"  ${a.status==='completed' ?'selected':''}>Completed</option>
            <option value="cancelled"  ${a.status==='cancelled' ?'selected':''}>Cancelled</option>
            <option value="pending"    ${a.status==='pending'   ?'selected':''}>Pending</option>
          </select>
        </td>
      </tr>
    `).join('');
    document.getElementById('dsAppts').textContent = data.filter(a=>a.appointment_date===new Date().toISOString().split('T')[0]).length;
    document.getElementById('perfAppts').textContent = data.filter(a=>a.status==='completed').length;
  } catch(e){
    tbody.innerHTML=`<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--accent3)">Load nahi hua: ${esc(e.message)}</td></tr>`;
  }
}

async function updateApptStatus(id, status){
  try {
    const { error } = await sb.from('appointments').update({ status }).eq('id', id);
    if(error) throw error;
    showToast(`Status → ${status} ✓`);
  } catch(e){
    showToast('Update nahi hua: '+e.message,'error');
  }
}

// ── PATIENTS ──
async function loadPatients(){
  const tbody = document.getElementById('patientTbody');
  tbody.innerHTML=`<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--muted)"><span class="spinner" style="border-top-color:var(--accent)"></span></td></tr>`;
  try {
    const { data, error } = await sb.from('appointments').select('*').order('created_at',{ascending:false}).limit(100);
    if(error) throw error;
    allPatients = data || [];
    document.getElementById('dsPatients').textContent = allPatients.length;
    renderPatients(allPatients);
  } catch(e){
    tbody.innerHTML=`<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--accent3)">Load nahi hua</td></tr>`;
  }
}

function renderPatients(list){
  const tbody = document.getElementById('patientTbody');
  if(!list.length){
    tbody.innerHTML=`<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--muted)">Koi patient nahi</td></tr>`; return;
  }
  tbody.innerHTML = list.map((p,i)=>`
    <tr>
      <td style="color:var(--muted)">${i+1}</td>
      <td>${esc(p.patient_name)}</td>
      <td>${esc(p.patient_phone||'—')}</td>
      <td>Dr. ${esc(p.doctor_name)}</td>
      <td>${esc(p.specialization||'—')}</td>
      <td><span class="badge badge-${p.status}">${esc(p.status)}</span></td>
      <td>${fmtDate(p.appointment_date)}</td>
    </tr>
  `).join('');
}

function filterPatients(q){
  if(!q.trim()){ renderPatients(allPatients); return; }
  const kw = q.toLowerCase();
  renderPatients(allPatients.filter(p=>
    (p.patient_name||'').toLowerCase().includes(kw) ||
    (p.doctor_name||'').toLowerCase().includes(kw)  ||
    (p.patient_phone||'').includes(kw)
  ));
}

// ── MESSAGES ──
async function loadContacts(){
  const el = document.getElementById('contactList');
  try {
    const { data } = await sb.from('doctors').select('id,name,specialization');
    const contacts = data || [];
    if(!contacts.length){ el.innerHTML=`<div class="empty">Koi contact nahi</div>`; return; }
    el.innerHTML = contacts.map(c=>`
      <div onclick="selectContact('${c.id}','${esc(c.name)}')"
        style="display:flex;align-items:center;gap:10px;padding:12px 14px;
               cursor:pointer;border-bottom:1px solid var(--border);transition:background 0.15s"
        onmouseover="this.style.background='rgba(245,166,35,0.05)'"
        onmouseout="this.style.background=''"
        id="contact-${c.id}">
        <div style="width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,var(--accent4),var(--accent5));
                    display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:#fff;flex-shrink:0">
          ${esc(c.name[0])}
        </div>
        <div>
          <div style="font-size:13px;font-weight:600">Dr. ${esc(c.name)}</div>
          <div style="font-size:11px;color:var(--muted)">${esc(c.specialization||'Doctor')}</div>
        </div>
      </div>
    `).join('');
  } catch(e){
    el.innerHTML=`<div class="empty">Load nahi hua</div>`;
  }
}

function selectContact(id, name){
  selectedContact = { id, name };
  document.getElementById('chatHeader').innerHTML=`
    <div style="width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,var(--accent4),var(--accent5));
                display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#fff">${name[0]}</div>
    <span style="font-size:13px;font-weight:600">Dr. ${esc(name)}</span>
    <span style="font-size:11px;color:var(--accent2);margin-left:auto">● Online</span>
  `;
  loadChatMsgs();
  setupRealtime();
}

async function loadChatMsgs(){
  if(!selectedContact) return;
  const box = document.getElementById('chatMsgs');
  box.innerHTML=`<div class="empty" style="margin:auto"><span class="spinner" style="border-top-color:var(--accent)"></span></div>`;
  try {
    const { data } = await sb.from('messages').select('*')
      .or(`sender_id.eq.${selectedContact.id},receiver_id.eq.${selectedContact.id}`)
      .order('created_at',{ascending:true}).limit(60);
    if(!data?.length){
      box.innerHTML=`<div class="empty" style="margin:auto"><div style="font-size:24px">💬</div><div>Pehla message bhejein!</div></div>`; return;
    }
    box.innerHTML = data.map(m=>{
      const sent = m.sender_id !== selectedContact.id;
      return `<div style="max-width:72%;padding:10px 14px;border-radius:14px;font-size:13px;line-height:1.5;
                          background:${sent?'linear-gradient(135deg,var(--accent),#c97e10)':'var(--surface2)'};
                          color:${sent?'#000':'var(--text)'};
                          align-self:${sent?'flex-end':'flex-start'};
                          border:${sent?'none':'1px solid var(--border)'};
                          border-bottom-${sent?'right':'left'}-radius:4px">
        ${esc(m.message)}
        <div style="font-size:10px;color:${sent?'rgba(0,0,0,0.4)':'var(--muted)'};margin-top:4px">${timeAgo(m.created_at)}</div>
      </div>`;
    }).join('');
    box.scrollTop=box.scrollHeight;
  } catch(e){}
}

async function sendMsg(){
  if(!selectedContact){ showToast('Contact select karein','error'); return; }
  const inp = document.getElementById('chatInput');
  const msg = inp.value.trim();
  if(!msg) return;
  try {
    const { error } = await sb.from('messages').insert([{
      sender_id:   currentUser.id,
      receiver_id: selectedContact.id,
      message:     msg
    }]);
    if(error) throw error;
    inp.value='';
    loadChatMsgs();
  } catch(e){ showToast('Send nahi hua','error'); }
}

function setupRealtime(){
  if(realtimeCh) return;
  try {
    realtimeCh = sb.channel('staff-msgs')
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'}, payload=>{
        if(selectedContact &&
           (payload.new.sender_id===selectedContact.id || payload.new.receiver_id===selectedContact.id)){
          const box = document.getElementById('chatMsgs');
          const sent = payload.new.sender_id !== selectedContact.id;
          box.innerHTML += `<div style="max-width:72%;padding:10px 14px;border-radius:14px;font-size:13px;line-height:1.5;
                                        background:${sent?'linear-gradient(135deg,var(--accent),#c97e10)':'var(--surface2)'};
                                        color:${sent?'#000':'var(--text)'};
                                        align-self:${sent?'flex-end':'flex-start'};
                                        border:${sent?'none':'1px solid var(--border)'};
                                        border-bottom-${sent?'right':'left'}-radius:4px">
            ${esc(payload.new.message)}
            <div style="font-size:10px;color:${sent?'rgba(0,0,0,0.4)':'var(--muted)'};margin-top:4px">Abhi</div>
          </div>`;
          box.scrollTop=box.scrollHeight;
        }
      })
      .subscribe();
  } catch(e){}
}

// ── NOTICES ──
function getLocalNotices(){
  return [
    { id:1, type:'urgent', title:'Emergency Duty Update', body:'Kal 8 AM se sab staff ki special briefing hai. Attendance lazmi hai.',           time:'2h ago' },
    { id:2, type:'info',   title:'New SOPs — Patient Check-in', body:'Updated Standard Operating Procedures sab ward staff ko follow karni hain.', time:'1d ago' },
    { id:3, type:'info',   title:'Payroll — June Salary', body:'June ki salary 5 tarikh ko account mein transfer ho gi.',                           time:'2d ago' },
    { id:4, type:'warn',   title:'Cafeteria Timing Change', body:'Lunch break ab 1 PM – 1:45 PM hogi. Old timing apply nahi hogi.',                 time:'3d ago' },
    { id:5, type:'info',   title:'Training Session', body:'Life support training Saturday 10 AM, Training Hall A mein. Participation compulsory.',  time:'4d ago' },
  ];
}

const noticeColors = { urgent:'var(--accent3)', info:'var(--accent4)', warn:'var(--accent)' };

function noticeHTML(n){
  return `<div class="notice-item">
    <div class="notice-type-dot" style="background:${noticeColors[n.type]||'var(--muted)'}"></div>
    <div>
      <div class="notice-title">${esc(n.title)}</div>
      <div class="notice-body">${esc(n.body)}</div>
      <div class="notice-time">${esc(n.time)}</div>
    </div>
  </div>`;
}

function loadNotices(){
  const notices = getLocalNotices();
  const el = document.getElementById('noticeList');
  el.innerHTML = notices.map(noticeHTML).join('');
  document.getElementById('noticeDot').classList.add('show');
}

// ── SHIFTS ──
function renderShifts(){
  const days  = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const types = ['morning','morning','evening','morning','night','off','off'];
  const times = ['08:00 – 16:00','08:00 – 16:00','16:00 – 00:00','08:00 – 16:00','00:00 – 08:00','Off','Off'];
  const today = new Date().getDay(); // 0=Sun

  const el = document.getElementById('shiftTimeline');
  el.innerHTML = days.map((d,i)=>`
    <div class="shift-row" style="${i+1===today?'border-color:rgba(245,166,35,0.4);background:rgba(245,166,35,0.04)':''}">
      <div class="shift-day">${d}${i+1===today?' 📍':''}</div>
      <div class="shift-bar-wrap">
        <div class="shift-bar ${types[i]}" style="width:${types[i]==='off'?'0%':types[i]==='morning'?'65%':types[i]==='evening'?'80%':'50%'}"></div>
      </div>
      <span class="badge badge-${types[i]}">${types[i]}</span>
      <div class="shift-time">${times[i]}</div>
    </div>
  `).join('');

  document.getElementById('currentShiftLabel').textContent = 'Morning (08:00–16:00)';
}

// ── ATTENDANCE ──
function renderAttendance(){
  const now     = new Date();
  const year    = now.getFullYear();
  const month   = now.getMonth();
  const today   = now.getDate();
  const firstDay= new Date(year,month,1).getDay();
  const daysInM = new Date(year,month+1,0).getDate();

  // Fake attendance data
  const rand = (seed)=>{ let x=Math.sin(seed)*10000; return x-Math.floor(x); };
  const statusFor=(d)=>{
    if(d>today) return 'future';
    if(d===today) return 'today';
    const r = rand(d*month+7);
    if(r<0.05) return 'absent';
    if(r<0.12) return 'leave';
    return 'present';
  };

  let cells='';
  // Empty cells before first day
  for(let i=0;i<firstDay;i++) cells+=`<div class="att-day future"></div>`;
  // Day cells
  let present=0,absent=0,leave=0;
  for(let d=1;d<=daysInM;d++){
    const s=statusFor(d);
    if(s==='present') present++;
    else if(s==='absent') absent++;
    else if(s==='leave') leave++;
    cells+=`<div class="att-day ${s}" title="${d} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][month]}">${d}</div>`;
  }

  document.getElementById('attGrid').innerHTML=cells;
  document.getElementById('attPresent').textContent=present;
  document.getElementById('attAbsent').textContent=absent;
  document.getElementById('attLeave').textContent=leave;
  const pct = today>0?Math.round(present/Math.min(today,daysInM)*100):0;
  document.getElementById('attPct').textContent=pct+'%';
  document.getElementById('dsAttend').textContent=present;
  document.getElementById('perfPresent').textContent=present;
}

function markAttendance(type){
  const msgs = { present:'✅ Aaj ki haazri mark ho gai!', leave:'🟡 Leave apply ho gai!', absent:'❌ Absent mark ho gai' };
  showToast(msgs[type]||'Done', type==='absent'?'error':type==='leave'?'info':'success');
  renderAttendance();
}

// ── PROFILE ──
function saveProfile(){
  const name = document.getElementById('profName').value.trim();
  if(!name){ showToast('Naam zaroori hai','error'); return; }
  staffProfile.name = name;
  staffProfile.dept = document.getElementById('profDept').value;
  staffProfile.empId= document.getElementById('profEmpId').value;

  document.getElementById('sidebarName').textContent    = name;
  document.getElementById('sidebarInitial').textContent = name[0].toUpperCase();
  document.getElementById('profileName').textContent    = name;
  document.getElementById('profileAvatarLg').textContent= name[0].toUpperCase();
  document.getElementById('profileDept').textContent    = staffProfile.dept;
  document.getElementById('profileEmpId').textContent   = staffProfile.empId;

  showToast('Profile save ho gai ✓');
}

function changePassword(){
  showToast('Password change email bhej di gai ✓','info');
  try { sb.auth.resetPasswordForEmail(currentUser.email); } catch(e){}
}

// ── LOGOUT ──
async function confirmLogout(){
  try { await sb.auth.signOut(); } catch(e){}
  showToast('Logout ho gaye ✓');
  closeModal('logoutModal');
  setTimeout(()=>{ window.location.href='login.html'; },1200);
}

// ── INIT ──
document.addEventListener('DOMContentLoaded',()=>{
  loadLocalTasks();
  updateTaskBadge();
  renderAttendance();
  renderShifts();
  init();

  // Set today as default for appt filter
  document.getElementById('apptDateFilter').value = new Date().toISOString().split('T')[0];
});