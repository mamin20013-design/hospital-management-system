
  // ══════════════════════════════════════════════
  // ⚠️  APNA SUPABASE URL AUR ANON KEY YAHAN DALEIN
  // ══════════════════════════════════════════════
  const SUPABASE_URL      = 'https://cofdwlhuouqwcdjmsafd.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_Nzd288EcUycWvLWABUqfOQ_Yyq_Kni0'; 
  // ↑ Supabase dashboard → Settings → API → "anon public" key (eyJ... se shuru hoti hai)

  const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  let currentUser   = null;
  let realtimeChannel = null;

  // ── TOAST ──
  function showToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = `show ${type}`;
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.className = ''; }, 3500);
  }

  // ── ESCAPE HTML ──
  function esc(str) {
    if (!str) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  // ── DATE HELPERS ──
  function setDate() {
    document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-PK', {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
    });
  }

  function fmtDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-PK', { day:'2-digit', month:'short', year:'numeric' });
  }

  function fmtTime(t) {
    if (!t) return '';
    const [h, m] = t.split(':');
    const hr = parseInt(h);
    return `${hr % 12 || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
  }

  function timeAgo(dateStr) {
    const diff = Date.now() - new Date(dateStr);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Abhi';
    if (mins < 60) return `${mins} min pehle`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} ghante pehle`;
    return `${Math.floor(hrs / 24)} din pehle`;
  }

  // ── SIDEBAR ──
  function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('overlay').classList.toggle('show');
  }
  function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('overlay').classList.remove('show');
  }

  // ── SECTION NAV ──
  const sectionTitles = {
    dashboard:     ['Dashboard', 'Welcome back'],
    book:          ['Book Appointment', 'Nai appointment book karein'],
    chat:          ['Chat with Doctor', 'Doctor se seedhi baat karein'],
    notifications: ['Notifications', 'Aapke updates']
  };

  function showSection(name, navEl) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.getElementById('sec-' + name).classList.add('active');

    // Agar navEl null hai tab bhi sahi nav item highlight karein
    if (navEl) {
      navEl.classList.add('active');
    } else {
      const items = document.querySelectorAll('.nav-item');
      items.forEach(item => {
        if (item.getAttribute('onclick') && item.getAttribute('onclick').includes(`'${name}'`)) {
          item.classList.add('active');
        }
      });
    }

    const [title, sub] = sectionTitles[name] || ['', ''];
    document.getElementById('topbarTitle').textContent = title;
    document.getElementById('topbarSub').textContent   = sub;
    closeSidebar();
    if (name === 'chat') setupRealtime();
  }

  // ── AUTH CHECK ──
  async function checkAuth() {
    try {
      const { data: { user } } = await sb.auth.getUser();
      if (!user) {
        // Demo / guest mode
        currentUser = { id: 'guest-' + Date.now(), email: 'patient@demo.com', name: 'Demo Patient' };
        document.getElementById('userName').textContent    = 'Demo Patient';
        document.getElementById('userInitial').textContent = 'D';
      } else {
        currentUser = user;
        const name = user.user_metadata?.name || user.email?.split('@')[0] || 'Patient';
        document.getElementById('userName').textContent    = name;
        document.getElementById('userInitial').textContent = name[0].toUpperCase();
      }
    } catch (e) {
      // Supabase key galat ho to bhi demo mode mein chale
      currentUser = { id: 'guest-demo', email: 'patient@demo.com', name: 'Demo Patient' };
      document.getElementById('userName').textContent    = 'Demo Patient';
      document.getElementById('userInitial').textContent = 'D';
      showToast('⚠️ Supabase key check karein', 'error');
    }
    loadAll();
  }

  // ── LOAD ALL ──
  async function loadAll() {
    await Promise.all([
      loadDoctors(),
      loadMyAppointments(),
      loadNotifications(),
    ]);
  }

  // ── LOAD DOCTORS ──
  async function loadDoctors() {
    try {
      const { data, error } = await sb.from('doctors').select('id, name, specialization');
      const selBook = document.getElementById('bookDoctorId');
      const selChat = document.getElementById('chatDoctorId');

      if (error || !data?.length) {
        selBook.innerHTML = '<option value="">Koi doctor nahi mila</option>';
        selChat.innerHTML = '<option value="">Koi doctor nahi mila</option>';
        return;
      }

      const opts = data.map(d =>
        `<option value="${esc(d.id)}">${esc(d.name)}${d.specialization ? ' — ' + esc(d.specialization) : ''}</option>`
      ).join('');

      selBook.innerHTML = '<option value="">-- Doctor chunein --</option>' + opts;
      selChat.innerHTML = '<option value="">-- Doctor chunein --</option>' + opts;
    } catch(e) {
      console.error('Doctors load error:', e);
    }
  }

  // ── BOOK APPOINTMENT ──
  async function bookAppointment() {
    const doctorId = document.getElementById('bookDoctorId').value;
    const date     = document.getElementById('bookDate').value;
    const time     = document.getElementById('bookTime').value;
    const notes    = document.getElementById('bookNotes').value.trim();

    if (!doctorId || !date || !time) {
      showToast('Doctor, Date aur Time zaroori hain', 'error');
      return;
    }

    const sel        = document.getElementById('bookDoctorId');
    const doctorText = sel.options[sel.selectedIndex].text;
    const doctorName = doctorText.split(' — ')[0];
    const spec       = doctorText.includes('—') ? doctorText.split('—')[1].trim() : '';

    const btn = document.getElementById('bookBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Book ho rahi hai...';

    try {
      const { error } = await sb.from('appointments').insert([{
        patient_name:     currentUser.name || currentUser.email || 'Patient',
        patient_phone:    '—',
        doctor_name:      doctorName,
        specialization:   spec,
        appointment_date: date,
        appointment_time: time,
        status:           'scheduled',
        notes:            notes || null
      }]);

      if (error) {
        showToast('Error: ' + error.message, 'error');
      } else {
        showToast('Appointment successfully book ho gai ✓');
        document.getElementById('bookDoctorId').value = '';
        document.getElementById('bookDate').value     = '';
        document.getElementById('bookTime').value     = '';
        document.getElementById('bookNotes').value    = '';
        loadMyAppointments();
      }
    } catch(e) {
      showToast('Network error: ' + e.message, 'error');
    }

    btn.disabled = false;
    btn.innerHTML = '📅 Appointment Book Karein';
  }

  // ── MY APPOINTMENTS ──
  async function loadMyAppointments() {
    try {
      const { data, error } = await sb
        .from('appointments')
        .select('*')
        .order('appointment_date', { ascending: false })
        .limit(20);

      const all = data || [];

      document.getElementById('dsTotal').textContent     = all.length;
      document.getElementById('dsPending').textContent   = all.filter(a => a.status === 'pending' || a.status === 'scheduled').length;
      document.getElementById('dsCompleted').textContent = all.filter(a => a.status === 'completed').length;

      const iconMap = { scheduled:'📅', completed:'✅', cancelled:'❌', pending:'⏳' };
      const bgMap   = {
        scheduled: 'rgba(61,139,255,0.1)',
        completed:  'rgba(0,212,170,0.1)',
        cancelled:  'rgba(255,107,107,0.1)',
        pending:    'rgba(245,166,35,0.1)'
      };

      function renderAppts(list, containerId) {
        const el = document.getElementById(containerId);
        if (!list.length) {
          el.innerHTML = `<div class="empty"><div class="icon">📅</div>Koi appointment nahi</div>`;
          return;
        }
        el.innerHTML = list.map(a => `
          <div class="appt-item">
            <div class="appt-icon" style="background:${bgMap[a.status] || 'var(--surface3)'}">
              ${iconMap[a.status] || '📅'}
            </div>
            <div class="appt-info">
              <div class="appt-doctor">Dr. ${esc(a.doctor_name)}</div>
              <div class="appt-meta">${esc(a.specialization || '')} · ${fmtDate(a.appointment_date)} ${a.appointment_time ? '· ' + fmtTime(a.appointment_time) : ''}</div>
              ${a.notes ? `<div style="font-size:12px;color:var(--muted);margin-top:3px">${esc(a.notes)}</div>` : ''}
            </div>
            <span class="badge badge-${a.status}">${esc(a.status)}</span>
          </div>
        `).join('');
      }

      renderAppts(all, 'myAppointments');
      renderAppts(all, 'bookApptList');
    } catch(e) {
      console.error('Appointments load error:', e);
    }
  }

  // ── CHAT ──
  async function loadMessages() {
    const doctorId = document.getElementById('chatDoctorId').value;
    const box = document.getElementById('chatMessages');

    if (!doctorId) {
      box.innerHTML = `<div class="chat-empty"><div style="font-size:28px">💬</div><div>Doctor select karein</div></div>`;
      return;
    }

    box.innerHTML = `<div class="chat-empty"><span class="spinner"></span></div>`;

    try {
      const { data, error } = await sb
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${doctorId},receiver_id.eq.${doctorId}`)
        .order('created_at', { ascending: true })
        .limit(50);

      if (error || !data?.length) {
        box.innerHTML = `<div class="chat-empty"><div style="font-size:28px">💬</div><div>Abhi tak koi message nahi. Pehla message bhejein!</div></div>`;
        return;
      }

      box.innerHTML = data.map(m => {
        const isSent = m.sender_id !== doctorId;
        return `
          <div class="msg-bubble ${isSent ? 'sent' : 'received'}">
            ${esc(m.message)}
            <div class="msg-time">${timeAgo(m.created_at)}</div>
          </div>`;
      }).join('');

      box.scrollTop = box.scrollHeight;
    } catch(e) {
      box.innerHTML = `<div class="chat-empty"><div style="font-size:28px">⚠️</div><div>Messages load nahi hue</div></div>`;
    }
  }

  async function sendMessage() {
    const doctorId = document.getElementById('chatDoctorId').value;
    const msg      = document.getElementById('chatInput').value.trim();

    if (!doctorId) { showToast('Pehle doctor select karein', 'error'); return; }
    if (!msg)      { return; }

    try {
      const { error } = await sb.from('messages').insert([{
        sender_id:   currentUser.id,
        receiver_id: doctorId,
        message:     msg
      }]);

      if (error) {
        showToast('Message send nahi hua: ' + error.message, 'error');
      } else {
        document.getElementById('chatInput').value = '';
        loadMessages();
      }
    } catch(e) {
      showToast('Network error', 'error');
    }
  }

  // ── REALTIME CHAT ──
  function setupRealtime() {
    if (realtimeChannel) return;
    try {
      realtimeChannel = sb
        .channel('messages-channel')
        .on('postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages' },
          payload => {
            const doctorId = document.getElementById('chatDoctorId').value;
            if (doctorId && (payload.new.sender_id === doctorId || payload.new.receiver_id === doctorId)) {
              const box = document.getElementById('chatMessages');
              const isSent = payload.new.sender_id !== doctorId;
              const existing = box.querySelector('.chat-empty');
              if (existing) box.innerHTML = '';
              box.innerHTML += `
                <div class="msg-bubble ${isSent ? 'sent' : 'received'}">
                  ${esc(payload.new.message)}
                  <div class="msg-time">Abhi</div>
                </div>`;
              box.scrollTop = box.scrollHeight;
            }
          }
        )
        .subscribe();
    } catch(e) {
      console.error('Realtime setup error:', e);
    }
  }

  // ── NOTIFICATIONS ──
  async function loadNotifications() {
    try {
      const { data, error } = await sb
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      const all    = data || [];
      const unread = all.length;

      document.getElementById('dsNotifs').textContent = unread;

      const countEl = document.getElementById('notifCount');
      const dotEl   = document.getElementById('sidebarDot');

      if (unread > 0) {
        countEl.textContent = unread > 9 ? '9+' : unread;
        countEl.classList.add('show');
        dotEl.classList.add('show');
      }

      const list = document.getElementById('notifList');

      if (!all.length) {
        list.innerHTML = `<div class="empty"><div class="icon">🔔</div>Koi notification nahi</div>`;
        return;
      }

      list.innerHTML = all.map(n => `
        <div class="notif-item unread">
          <div class="notif-dot-circle"></div>
          <div>
            <div class="notif-title">${esc(n.title || 'Notification')}</div>
            <div class="notif-msg">${esc(n.message || '')}</div>
            <div class="notif-time">${timeAgo(n.created_at)}</div>
          </div>
        </div>
      `).join('');
    } catch(e) {
      console.error('Notifications load error:', e);
    }
  }

  // Realtime notifications
  try {
    sb.channel('notif-channel')
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        payload => {
          showToast('🔔 ' + (payload.new.title || 'Nai notification'), 'success');
          loadNotifications();
        }
      )
      .subscribe();
  } catch(e) {}

  function markAllRead() {
    document.querySelectorAll('.notif-item').forEach(n => n.classList.remove('unread'));
    document.getElementById('notifCount').classList.remove('show');
    document.getElementById('sidebarDot').classList.remove('show');
    showToast('Sab notifications read mark ho gayi ✓');
  }

  // ── LOGOUT — FIX: index.html 404 nahi hogi ──
  function openLogoutModal()  { document.getElementById('logoutModal').classList.add('show'); }
  function closeLogoutModal() { document.getElementById('logoutModal').classList.remove('show'); }

  async function confirmLogout() {
    try {
      await sb.auth.signOut();
    } catch(e) {}
    showToast('Logout ho gaye ✓');
    closeLogoutModal();
    // Agar aapke paas login page hai to uska sahi path dalein, warna reload
    setTimeout(() => {
      // window.location.href = 'login.html'; // ← apna login page path yahan dalein
      window.location.reload();            // ← ya sirf reload karo agar login page nahi
    }, 1200);
  }

  // ── INIT ──
  function setMinDate() {
    document.getElementById('bookDate').min = new Date().toISOString().split('T')[0];
  }

  setDate();
  setMinDate();
  checkAuth();