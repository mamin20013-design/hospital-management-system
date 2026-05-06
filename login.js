
  // ══════════════════════════════════
  // SUPABASE CONFIG
  // ══════════════════════════════════
  const SUPABASE_URL      = "https://cofdwlhuouqwcdjmsafd.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_Nzd288EcUycWvLWABUqfOQ_Yyq_Kni0";
 
  const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
 
  // Role → Dashboard routing
  const ROLE_ROUTES = {
    admin:   'admin/admin-dashboard.html',
    doctor:  'doctor-dashboard/doctor-dashboard.html',
    patient: 'patient-dashboard/patient-dashboard.html',
    staff:   'staff-dashboard/staff-dashboard.html'
  };
 
  const ROLE_META = {
    admin:   { icon:'🛡️', label:'Admin Dashboard' },
    doctor:  { icon:'🩺', label:'Doctor Dashboard' },
    patient: { icon:'🧑‍⚕️', label:'Patient Portal' },
    staff:   { icon:'👔', label:'Staff Dashboard' }
  };
 
  // ── TOAST ──
  function showToast(msg, type='success') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = `toast show ${type}`;
    clearTimeout(t._t);
    t._t = setTimeout(() => { t.className = `toast ${type}`; }, 4000);
  }
 
  // ── PASSWORD TOGGLE ──
  function togglePw() {
    const inp = document.getElementById('password');
    const ico = document.getElementById('pwToggle');
    if (inp.type === 'password') { inp.type = 'text';     ico.textContent = '🙈'; }
    else                         { inp.type = 'password'; ico.textContent = '👁️'; }
  }
 
  // ── REDIRECT ──
  function redirectToRole(role) {
    const meta  = ROLE_META[role]   || { icon:'🏥', label:'Dashboard' };
    const route = ROLE_ROUTES[role] || 'index.html';
 
    document.getElementById('redirectIcon').textContent  = meta.icon;
    document.getElementById('redirectTitle').textContent = meta.label;
    document.getElementById('redirectMsg').textContent   = 'Thodi der mein aapka dashboard khul raha hai...';
    document.getElementById('redirectOverlay').classList.add('show');
 
    setTimeout(() => { window.location.href = route; }, 2000);
  }
 
  // ── RESEND CONFIRMATION ──
  let resendCooldown = false;
  async function resendConfirmation() {
    if (resendCooldown) return;
    const email = document.getElementById('email').value.trim();
    if (!email) { showToast('Email address dalein pehle', 'error'); return; }
 
    try {
      const { error } = await sb.auth.resend({ type: 'signup', email });
      if (error) { showToast('❌ ' + error.message, 'error'); return; }
      showToast('📧 Confirmation email dobara bhej diya!', 'success');
 
      resendCooldown = true;
      const link = document.getElementById('resendLink');
      let s = 60;
      link.textContent = `Dobara Bhejen (${s}s)`;
      const t = setInterval(() => {
        s--;
        link.textContent = `Dobara Bhejen (${s}s)`;
        if (s <= 0) {
          clearInterval(t);
          resendCooldown = false;
          link.textContent = 'Dobara Bhejen';
        }
      }, 1000);
    } catch(err) {
      showToast('Network error: ' + err.message, 'error');
    }
  }
 
  // ── LOGIN FORM ──
  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
 
    const email    = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value.trim();
 
    // Warning chhupao pehle
    document.getElementById('warnBox').classList.remove('show');
 
    const btn = document.getElementById('loginBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Login ho raha hai...';
 
    try {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
 
      if (error) {
        // ── Email confirm nahi hui ──
        if (
          error.message.toLowerCase().includes('email not confirmed') ||
          error.message.toLowerCase().includes('not confirmed')
        ) {
          document.getElementById('warnBox').classList.add('show');
          showToast('⚠️ Frist email confirm !', 'error');
        } else {
          showToast('❌ ' + error.message, 'error');
        }
 
        btn.disabled = false;
        btn.textContent = 'Login';
        return;
      }
 
      // ✅ Login successful — role nikalo
      const role = data.user?.user_metadata?.role || 'patient';
      showToast(`✅ Login successful! ${ROLE_META[role]?.label || 'Dashboard'} khul raha hai...`, 'success');
      redirectToRole(role);
 
    } catch(err) {
      showToast('Network error: ' + err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Login';
    }
  });