
/* =========================================================
   CONFIG  —  apni Supabase URL aur Anon Key yahan paste karein
   ========================================================= */
const SUPABASE_URL = "https://cofdwlhuouqwcdjmsafd.supabase.co";
const SUPABASE_KEY = "sb_publishable_Nzd288EcUycWvLWABUqfOQ_Yyq_Kni0";

/* =========================================================
   SUPABASE CLIENT
   Agar key set nahi, localStorage-only mode mein chalega
   ========================================================= */
let sb = null;
let supabaseReady = false;
try {
  if (SUPABASE_URL !== "https://YOUR_PROJECT.supabase.co" && SUPABASE_KEY !== "YOUR_ANON_KEY") {
    sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    supabaseReady = true;
  }
} catch(e) { console.warn("Supabase init failed, using local mode"); }

/* =========================================================
   LOCAL DATA  (fallback / demo data)
   ========================================================= */
let STATE = JSON.parse(localStorage.getItem("medidoc_state") || "null") || {
  profile: null,
  appointments: [
    { id: 1, patient: "Sara Malik",   date: "2026-05-05", time: "10:00", type: "General Checkup",  status: "confirmed", notes: "" },
    { id: 2, patient: "Ali Raza",     date: "2026-05-05", time: "11:30", type: "Follow-up",         status: "pending",   notes: "BP check" },
    { id: 3, patient: "Fatima Noor",  date: "2026-05-06", time: "14:00", type: "Consultation",      status: "confirmed", notes: "" },
    { id: 4, patient: "Usman Tariq",  date: "2026-05-07", time: "09:00", type: "Lab Review",        status: "pending",   notes: "Blood test" },
    { id: 5, patient: "Hina Baig",    date: "2026-05-07", time: "15:30", type: "Emergency",         status: "done",      notes: "" },
  ],
  patients: [
    { id: 1, name: "Sara Malik",   age: 32, gender: "Female", blood: "B+", phone: "+92-300-1234567", history: "Hypertension",      visits: 5 },
    { id: 2, name: "Ali Raza",     age: 45, gender: "Male",   blood: "O+", phone: "+92-321-9876543", history: "Diabetes Type 2",    visits: 8 },
    { id: 3, name: "Fatima Noor",  age: 27, gender: "Female", blood: "A+", phone: "+92-333-5556677", history: "Thyroid",             visits: 3 },
    { id: 4, name: "Usman Tariq",  age: 55, gender: "Male",   blood: "AB-",phone: "+92-311-4443322", history: "Cardiac",             visits: 12 },
    { id: 5, name: "Hina Baig",    age: 38, gender: "Female", blood: "A-", phone: "+92-344-7778899", history: "Migraine",            visits: 2 },
  ],
  chat: {
    "Sara Malik":  [{ from: "them", text: "Assalam o Alaikum Doctor sahab, mujhe kal se tez bukhaar hai.", time: "09:10" }],
    "Ali Raza":    [{ from: "them", text: "Doctor, meri sugar level reports aa gayi hain.", time: "10:45" }],
    "Fatima Noor": [{ from: "them", text: "Doctor, kya aaj appointment available hai?", time: "08:30" }],
    "Usman Tariq": [],
    "Hina Baig":   [{ from: "them", text: "Sir, sar dard bilkul nahi gaya dawa se.", time: "14:20" }],
  }
};

let aptFilter = "all";
let activeChatPatient = "Sara Malik";
let nextAptId = 10;
let nextPatientId = 10;

/* =========================================================
   SAVE STATE
   ========================================================= */
function saveState() {
  localStorage.setItem("medidoc_state", JSON.stringify(STATE));
}

/* =========================================================
   TOAST
   ========================================================= */
function toast(msg, type = "success") {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = "toast show" + (type === "error" ? " error" : "");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 3000);
}

/* =========================================================
   NAVIGATION
   ========================================================= */
function navigate(page, btn) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
  document.getElementById("page-" + page).classList.add("active");
  if (btn) btn.classList.add("active");
  document.getElementById("topbar-title").textContent = {
    dashboard: "Dashboard", profile: "My Profile",
    appointments: "Appointments", patients: "Patients", chat: "Chat"
  }[page] || page;
  if (page === "dashboard")    renderDashboard();
  if (page === "appointments") renderAppointments();
  if (page === "patients")     renderPatients();
  if (page === "chat")         renderChat();
  closeSidebar();
}

/* =========================================================
   SIDEBAR
   ========================================================= */
function toggleSidebar() {
  document.getElementById("sidebar").classList.toggle("open");
  document.getElementById("overlay").classList.toggle("show");
}
function closeSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("overlay").classList.remove("show");
}

/* =========================================================
   MODAL
   ========================================================= */
function openModal(id) { document.getElementById(id).classList.add("show"); }
function closeModal(id) { document.getElementById(id).classList.remove("show"); }

/* =========================================================
   DATE / TIME
   ========================================================= */
function formatDate(d) {
  const dt = new Date(d);
  return dt.toLocaleDateString("en-PK", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}
function formatTime(t) {
  const [h, m] = t.split(":");
  const hr = parseInt(h);
  return `${hr > 12 ? hr - 12 : hr}:${m} ${hr >= 12 ? "PM" : "AM"}`;
}
function now() {
  return new Date().toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit" });
}
function today() { return new Date().toISOString().split("T")[0]; }

function initTopbar() {
  const d = new Date();
  document.getElementById("topbar-date").textContent =
    d.toLocaleDateString("en-PK", { weekday: "long", month: "long", day: "numeric" });
}

/* =========================================================
   PROFILE
   ========================================================= */
function saveProfile() {
  const name     = document.getElementById("p-name").value.trim();
  const spec     = document.getElementById("p-spec").value;
  const phone    = document.getElementById("p-phone").value.trim();
  const email    = document.getElementById("p-email").value.trim();
  const hospital = document.getElementById("p-hospital").value.trim();
  const bio      = document.getElementById("p-bio").value.trim();
  const exp      = document.getElementById("p-exp").value;
  const fee      = document.getElementById("p-fee").value;

  if (!name) { toast("Naam daalna zaroor hai!", "error"); return; }

  STATE.profile = { name, spec, phone, email, hospital, bio, exp, fee };
  saveState();
  renderProfilePreview();
  updateTopbarAvatar();
  toast("Profile save ho gayi! ✓");
}

function renderProfilePreview() {
  const p = STATE.profile;
  if (!p) return;
  const initials = p.name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
  document.getElementById("p-avatar-preview").textContent = initials;
  document.getElementById("p-preview-name").textContent = p.name;
  document.getElementById("p-preview-spec").textContent = p.spec || "—";
  document.getElementById("p-preview-bio").textContent  = p.bio  || "—";
  document.getElementById("p-preview-hospital").textContent = p.hospital ? "🏥 " + p.hospital : "";
  document.getElementById("p-preview-exp").textContent = p.exp ? "⏱ " + p.exp + " years experience" : "";
  document.getElementById("p-preview-fee").textContent = p.fee ? "💊 Rs. " + parseInt(p.fee).toLocaleString() : "";
  document.getElementById("profile-preview-card").style.display = "block";

  // fill inputs
  document.getElementById("p-name").value     = p.name;
  document.getElementById("p-spec").value     = p.spec;
  document.getElementById("p-phone").value    = p.phone;
  document.getElementById("p-email").value    = p.email;
  document.getElementById("p-hospital").value = p.hospital;
  document.getElementById("p-bio").value      = p.bio;
  document.getElementById("p-exp").value      = p.exp;
  document.getElementById("p-fee").value      = p.fee;
}

function updateTopbarAvatar() {
  const p = STATE.profile;
  if (!p) return;
  const initials = p.name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
  document.getElementById("topbar-avatar").textContent = initials;
}

/* =========================================================
   DASHBOARD
   ========================================================= */
function renderDashboard() {
  const todayStr = today();
  const todayApts  = STATE.appointments.filter(a => a.date === todayStr);
  const pendingApt = STATE.appointments.filter(a => a.status === "pending");

  document.getElementById("stat-today").textContent   = todayApts.length;
  document.getElementById("stat-patients").textContent = STATE.patients.length;
  document.getElementById("stat-pending").textContent  = pendingApt.length;

  // Today's schedule
  const schedBox = document.getElementById("today-schedule");
  if (todayApts.length === 0) {
    schedBox.innerHTML = `<div class="empty"><div class="e-icon">📅</div>Aaj koi appointment nahi hai</div>`;
  } else {
    schedBox.innerHTML = todayApts.map(a => `
      <div class="list-item">
        <div style="display:flex;align-items:center;gap:10px">
          <div class="avatar">${initials(a.patient)}</div>
          <div>
            <div style="font-weight:600;font-size:13px">${a.patient}</div>
            <div style="font-size:11px;color:var(--muted)">${a.type}</div>
          </div>
        </div>
        <div style="text-align:right">
          <div style="font-size:13px;font-weight:600">${formatTime(a.time)}</div>
          <span class="badge badge-${a.status}">${a.status}</span>
        </div>
      </div>
    `).join("");
  }

  // Recent patients (last 5)
  const rpBox = document.getElementById("recent-patients");
  const recent = [...STATE.patients].slice(-5).reverse();
  rpBox.innerHTML = recent.map(p => `
    <div class="list-item">
      <div style="display:flex;align-items:center;gap:10px">
        <div class="avatar">${initials(p.name)}</div>
        <div>
          <div style="font-weight:600;font-size:13px">${p.name}</div>
          <div style="font-size:11px;color:var(--muted)">${p.age}y · ${p.gender} · ${p.blood}</div>
        </div>
      </div>
      <div style="font-size:12px;color:var(--muted)">${p.visits} visits</div>
    </div>
  `).join("");
}

/* =========================================================
   APPOINTMENTS
   ========================================================= */
function filterApts(f, btn) {
  aptFilter = f;
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  renderAppointments();
}

function renderAppointments() {
  let list = aptFilter === "all"
    ? STATE.appointments
    : STATE.appointments.filter(a => a.status === aptFilter);

  const tbody = document.getElementById("apt-body");
  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty"><div class="e-icon">📋</div>Koi appointment nahi mili</div></td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(a => `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:8px">
          <div class="avatar" style="width:32px;height:32px;font-size:11px">${initials(a.patient)}</div>
          <div>
            <div class="pt-name">${a.patient}</div>
            <div class="pt-type">${a.notes || "—"}</div>
          </div>
        </div>
      </td>
      <td>
        <div style="font-weight:500">${formatDate(a.date)}</div>
        <div style="font-size:12px;color:var(--muted)">${formatTime(a.time)}</div>
      </td>
      <td>${a.type}</td>
      <td><span class="badge badge-${a.status}">${a.status}</span></td>
      <td>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${a.status !== "done" && a.status !== "cancelled" ? `
            <button class="btn btn-success" style="padding:5px 10px;font-size:11px" onclick="changeAptStatus(${a.id},'done')">✓ Done</button>
            <button class="btn" style="padding:5px 10px;font-size:11px" onclick="changeAptStatus(${a.id},'confirmed')">Confirm</button>
          ` : ""}
          <button class="btn btn-danger" style="padding:5px 10px;font-size:11px" onclick="deleteApt(${a.id})">🗑</button>
        </div>
      </td>
    </tr>
  `).join("");
}

function addAppointment() {
  const patient = document.getElementById("m-patient").value.trim();
  const date    = document.getElementById("m-date").value;
  const time    = document.getElementById("m-time").value;
  const type    = document.getElementById("m-type").value;
  const notes   = document.getElementById("m-notes").value.trim();

  if (!patient) { toast("Patient ka naam likhein", "error"); return; }
  if (!date)    { toast("Date select karein", "error"); return; }
  if (!time)    { toast("Time select karein", "error"); return; }

  STATE.appointments.push({ id: nextAptId++, patient, date, time, type, status: "pending", notes });
  saveState();
  closeModal("apt-modal");
  document.getElementById("m-patient").value = "";
  document.getElementById("m-notes").value   = "";
  renderAppointments();
  toast("Appointment add ho gayi! ✓");
}

function changeAptStatus(id, status) {
  const a = STATE.appointments.find(x => x.id === id);
  if (a) { a.status = status; saveState(); renderAppointments(); toast("Status update ho gaya ✓"); }
}

function deleteApt(id) {
  STATE.appointments = STATE.appointments.filter(x => x.id !== id);
  saveState();
  renderAppointments();
  toast("Appointment delete ho gayi");
}

/* =========================================================
   PATIENTS
   ========================================================= */
function renderPatients() {
  const q = (document.getElementById("patient-search").value || "").toLowerCase();
  const list = STATE.patients.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.history.toLowerCase().includes(q) ||
    p.blood.toLowerCase().includes(q)
  );

  const grid = document.getElementById("patient-grid");
  if (list.length === 0) {
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><div class="e-icon">👥</div>Koi patient nahi mila</div>`;
    return;
  }

  grid.innerHTML = list.map(p => `
    <div class="patient-card">
      <div class="avatar">${initials(p.name)}</div>
      <div class="info">
        <div class="name">${p.name}</div>
        <div class="meta">${p.age}y · ${p.gender} · 🩸 ${p.blood}</div>
        <div class="meta" style="margin-top:2px">${p.history}</div>
        <div class="meta">${p.phone}</div>
      </div>
      <div class="visit-count">
        <div class="num">${p.visits}</div>
        <div class="lbl">visits</div>
        <button class="btn btn-danger" style="padding:4px 8px;font-size:11px;margin-top:8px" onclick="deletePatient(${p.id})">🗑</button>
      </div>
    </div>
  `).join("");
}

function addPatient() {
  const name    = document.getElementById("pm-name").value.trim();
  const age     = document.getElementById("pm-age").value;
  const gender  = document.getElementById("pm-gender").value;
  const blood   = document.getElementById("pm-blood").value;
  const phone   = document.getElementById("pm-phone").value.trim();
  const history = document.getElementById("pm-history").value.trim();

  if (!name) { toast("Naam daalna zaroor hai!", "error"); return; }
  if (!age)  { toast("Umar likhein", "error"); return; }

  STATE.patients.push({ id: nextPatientId++, name, age: parseInt(age), gender, blood, phone, history, visits: 0 });
  if (!STATE.chat[name]) STATE.chat[name] = [];
  saveState();
  closeModal("patient-modal");
  document.getElementById("pm-name").value    = "";
  document.getElementById("pm-age").value     = "";
  document.getElementById("pm-phone").value   = "";
  document.getElementById("pm-history").value = "";
  renderPatients();
  renderChatContacts();
  toast("Patient add ho gaya! ✓");
}

function deletePatient(id) {
  STATE.patients = STATE.patients.filter(p => p.id !== id);
  saveState();
  renderPatients();
  toast("Patient remove ho gaya");
}

/* =========================================================
   CHAT
   ========================================================= */
const AUTO_REPLIES = [
  "Ji doctor sahab, shukriya.",
  "Theek hai, main khayal rakhunga.",
  "Acha, samajh gaya. Kal check karwaaunga.",
  "Doctor sahab, kya medicine continue karun?",
  "Ji, bilkul. Main kal aa jaata hoon.",
  "Shukriya doctor sahab. Allah aapko slamat rakhe.",
];

function renderChatContacts() {
  const box = document.getElementById("chat-contacts");
  box.innerHTML = STATE.patients.map(p => {
    const msgs = STATE.chat[p.name] || [];
    const last = msgs.length > 0 ? msgs[msgs.length - 1].text : "—";
    return `
      <div class="chat-contact-item ${activeChatPatient === p.name ? "active" : ""}"
           onclick="selectChatPatient('${p.name}', this)">
        <div class="avatar" style="width:32px;height:32px;font-size:11px;flex-shrink:0">${initials(p.name)}</div>
        <div style="overflow:hidden">
          <div class="cname">${p.name}</div>
          <div class="clast">${last.substring(0,40)}</div>
        </div>
        ${msgs.some(m => m.from === "them") ? '<div class="unread-dot"></div>' : ""}
      </div>
    `;
  }).join("");
}

function selectChatPatient(name, el) {
  activeChatPatient = name;
  document.querySelectorAll(".chat-contact-item").forEach(e => e.classList.remove("active"));
  if (el) el.classList.add("active");
  renderChatWindow();
}

function renderChatWindow() {
  const name = activeChatPatient;
  const ini  = initials(name);
  document.getElementById("chat-hdr-avatar").textContent = ini;
  document.getElementById("chat-hdr-name").textContent   = name;

  const msgs = STATE.chat[name] || [];
  const box  = document.getElementById("chat-messages");
  const drName = STATE.profile ? STATE.profile.name : "Doctor";

  box.innerHTML = msgs.length === 0
    ? `<div class="empty"><div class="e-icon">💬</div>Abhi tak koi message nahi</div>`
    : msgs.map(m => `
        <div class="bubble-wrap ${m.from === "me" ? "me" : ""}">
          ${m.from !== "me" ? `<div class="avatar" style="width:26px;height:26px;font-size:10px;flex-shrink:0">${ini}</div>` : ""}
          <div class="bubble ${m.from === "me" ? "me" : "them"}">
            ${m.text}
            <div class="btime">${m.time || ""}</div>
          </div>
        </div>
      `).join("");
  box.scrollTop = box.scrollHeight;
}

function sendMessage() {
  const input = document.getElementById("chat-input");
  const msg   = input.value.trim();
  if (!msg) return;

  if (!STATE.chat[activeChatPatient]) STATE.chat[activeChatPatient] = [];

  STATE.chat[activeChatPatient].push({ from: "me", text: msg, time: now() });
  input.value = "";
  saveState();
  renderChatWindow();
  renderChatContacts();

  // Auto reply
  setTimeout(() => {
    const reply = AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)];
    STATE.chat[activeChatPatient].push({ from: "them", text: reply, time: now() });
    saveState();
    renderChatWindow();
    renderChatContacts();
  }, 1000 + Math.random() * 1000);
}

function renderChat() {
  renderChatContacts();
  renderChatWindow();
}

/* =========================================================
   LOGOUT
   ========================================================= */
async function logout() {
  if (supabaseReady && sb) {
    await sb.auth.signOut();
    window.location.href = "login.html";
  } else {
    toast("Logout ho gaye (demo mode)");
  }
}

/* =========================================================
   HELPER
   ========================================================= */
function initials(name) {
  return (name || "?").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
}

/* =========================================================
   SUPABASE INTEGRATION (agar key dali ho)
   ========================================================= */
async function supabaseCheck() {
  if (!supabaseReady || !sb) return;
  const { data: { user } } = await sb.auth.getUser();
  if (!user) { window.location.href = "login.html"; return; }

  const { data } = await sb.from("profiles").select("role").eq("id", user.id).single();
  if (!data || data.role !== "doctor") {
    alert("Access Denied — Doctor account nahi hai");
    window.location.href = "../login.html";
  }
}

async function supabaseSaveProfile(p) {
  if (!supabaseReady || !sb) return;
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;
  await sb.from("doctor_profiles").upsert({ id: user.id, ...p });
}

async function supabaseLoadAppointments() {
  if (!supabaseReady || !sb) return;
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;
  const { data } = await sb.from("appointments").select("*").eq("doctor_id", user.id);
  if (data && data.length > 0) { STATE.appointments = data; saveState(); }
}

/* =========================================================
   INIT
   ========================================================= */
(async function init() {
  initTopbar();
  if (STATE.profile) {
    renderProfilePreview();
    updateTopbarAvatar();
  }
  renderDashboard();
  await supabaseCheck();
  await supabaseLoadAppointments();
})();

