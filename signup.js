
  // ══════════════════════════════════
  // SUPABASE CONFIG
  // ══════════════════════════════════
  const SUPABASE_URL      = "https://cofdwlhuouqwcdjmsafd.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_Nzd288EcUycWvLWABUqfOQ_Yyq_Kni0";
 
  const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
 
  const ROLE_META = {
    admin:   { icon:'🛡️', label:'Admin Dashboard' },
    doctor:  { icon:'🩺', label:'Doctor Dashboard' },
    patient: { icon:'🧑‍⚕️', label:'Patient Portal' },
    staff:   { icon:'👔', label:'Staff Dashboard' }
  };
 
  // Resend ke liye email store karein
  let lastEmail = '';
  let resendTimer = null;
 
  // ── TOAST ──
  function showToast(msg, type='success') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = `toast show ${type}`;
    clearTimeout(t._t);
    t._t = setTimeout(() => { t.className = `toast ${type}`; }, 4000);
  }
 
  // ── ROLE SELECT ──
  function selectRole(card) {
    document.querySelectorAll('.role-card').forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');
    const role = card.dataset.role;
    document.getElementById('roleHidden').value = role;
    const meta = ROLE_META[role];
    const badge = document.getElementById('selectedBadge');
    document.getElementById('selectedBadgeIcon').textContent = meta.icon;
    document.getElementById('selectedBadgeText').textContent = `Role: ${role.charAt(0).toUpperCase()+role.slice(1)} — confirm ke baad ${meta.label} milega`;
    badge.classList.add('show');
  }
 
  // ── PASSWORD TOGGLE ──
  function togglePw() {
    const inp = document.getElementById('password');
    const ico = document.getElementById('pwToggle');
    if (inp.type === 'password') { inp.type = 'text';     ico.textContent = '🙈'; }
    else                         { inp.type = 'password'; ico.textContent = '👁️'; }
  }
 
  // ── PASSWORD STRENGTH ──
  function checkStrength(val) {
    const bar  = document.getElementById('pwBar');
    const txt  = document.getElementById('pwText');
    const wrap = document.getElementById('pwStrength');
    if (!val) { wrap.style.display='none'; txt.style.display='none'; return; }
    wrap.style.display='block'; txt.style.display='block';
    let score = 0;
    if (val.length >= 6)  score++;
    if (val.length >= 10) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    const levels = [
      { w:'20%', bg:'#ff6b6b', label:'Bahut kamzor' },
      { w:'40%', bg:'#ff9f43', label:'Kamzor' },
      { w:'60%', bg:'#f5a623', label:'Theek hai' },
      { w:'80%', bg:'#38d9a9', label:'Mazboot' },
      { w:'100%',bg:'#2ecc71', label:'Bahut mazboot! ✓' }
    ];
    const idx = Math.min(score, 4);
    bar.style.width      = levels[idx].w;
    bar.style.background = levels[idx].bg;
    txt.textContent      = levels[idx].label;
    txt.style.color      = levels[idx].bg;
  }
 
  // ── CONFIRM SCREEN DIKHAO ──
  function showConfirmScreen(email) {
    document.getElementById('signupForm').style.display = 'none';
    document.getElementById('bottomText').style.display = 'none';
    document.getElementById('confirmEmailPill').textContent = email;
    document.getElementById('confirmScreen').classList.add('show');
  }
 
  // ── RESEND EMAIL ──
  async function resendEmail() {
    if (!lastEmail) return;
    const btn = document.getElementById('resendBtn');
    btn.disabled = true;
 
    try {
      const { error } = await sb.auth.resend({
        type: 'signup',
        email: lastEmail
      });
 
      if (error) {
        showToast('❌ ' + error.message, 'error');
      } else {
        showToast('📧 Email dobara bhej diya gaya!', 'success');
      }
    } catch(err) {
      showToast('Network error: ' + err.message, 'error');
    }
 
    // 60 second cooldown
    let seconds = 60;
    btn.textContent = `Dobara Bhejen (${seconds}s)`;
    resendTimer = setInterval(() => {
      seconds--;
      btn.textContent = `Dobara Bhejen (${seconds}s)`;
      if (seconds <= 0) {
        clearInterval(resendTimer);
        btn.disabled = false;
        btn.textContent = 'Dobara Bhejen';
      }
    }, 1000);
  }
 
  // ── SIGNUP FORM ──
  document.getElementById('signupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
 
    const name     = document.getElementById('name').value.trim();
    const email    = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value.trim();
    const role     = document.getElementById('roleHidden').value;
 
    if (!role) {
      showToast('Pehle apna role chunein!', 'error');
      document.getElementById('roleGrid').scrollIntoView({ behavior:'smooth' });
      return;
    }
 
    if (!name) { showToast('Naam zaroori hai', 'error'); return; }
 
    if (password.length < 6) {
      showToast('Password kam az kam 6 characters ka hona chahiye', 'error');
      return;
    }
 
    const btn = document.getElementById('signupBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Account ban raha hai...';
 
    try {
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
            role: role
          }
        }
      });
 
      if (error) {
        showToast('❌ ' + error.message, 'error');
        btn.disabled = false;
        btn.textContent = 'Create Account';
        return;
      }
 
      // ✅ SUCCESS — email confirmation screen dikhao
      lastEmail = email;
      showToast('✅ Account ban gaya! Email check karein.', 'success');
      showConfirmScreen(email);
 
    } catch(err) {
      showToast('Network error: ' + err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  });