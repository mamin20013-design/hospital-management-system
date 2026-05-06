// ── Supabase Config ──

const SUPABASE_URL =
  'https://cofdwlhuouqwcdjmsafd.supabase.co';

const SUPABASE_ANON_KEY =
  'sb_publishable_Nzd288EcUycWvLWABUqfOQ_Yyq_Kni0';

const supabaseClient =
  supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );

// ── Toast ──

function showToast(msg, type = 'success') {

  const t = document.getElementById('toast');

  t.textContent = msg;

  t.className = `show ${type}`;

  clearTimeout(t._timer);

  t._timer = setTimeout(() => {
    t.className = '';
  }, 3500);
}

// ── HTML Escape ──

function escHtml(str) {

  if (!str) return '—';

  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Format Date ──

function formatDate(dateStr) {

  if (!dateStr) return '—';

  return new Date(dateStr)
    .toLocaleDateString('en-PK', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
}

// ── Format Time ──

function formatTime(timeStr) {

  if (!timeStr) return '—';

  const [h, m] = timeStr.split(':');

  const hr = parseInt(h);

  const ampm =
    hr >= 12 ? 'PM' : 'AM';

  const hour =
    hr % 12 || 12;

  return `${hour}:${m} ${ampm}`;
}

let allAppointments = [];

// ── Update Stats ──

function updateStats(data) {

  document.getElementById('statTotal').textContent =
    data.length;

  document.getElementById('statScheduled').textContent =
    data.filter(a => a.status === 'scheduled').length;

  document.getElementById('statCompleted').textContent =
    data.filter(a => a.status === 'completed').length;

  document.getElementById('statCancelled').textContent =
    data.filter(a => a.status === 'cancelled').length;
}

// ── Render Table ──

function renderTable(appointments) {

  const tbody =
    document.getElementById('appointmentTable');

  if (!appointments.length) {

    tbody.innerHTML = `
      <tr>
        <td colspan="9">
          <div class="empty-state">
            <div class="icon">📅</div>
            <p>Koi appointment nahi mili</p>
          </div>
        </td>
      </tr>
    `;

    return;
  }

  tbody.innerHTML = appointments.map((a, i) => `
    <tr>

      <td style="color:var(--muted)">
        ${i + 1}
      </td>

      <td>
        <strong>${escHtml(a.patient_name)}</strong>
      </td>

      <td style="color:var(--muted);font-size:13px">
        ${escHtml(a.patient_phone)}
      </td>

      <td>
        <div style="font-weight:600">
          ${escHtml(a.doctor_name)}
        </div>

        <div style="font-size:12px;color:var(--accent3)">
          ${escHtml(a.specialization)}
        </div>
      </td>

      <td style="font-size:13px">
        ${formatDate(a.appointment_date)}
      </td>

      <td style="font-size:13px;color:var(--accent)">
        ${formatTime(a.appointment_time)}
      </td>

      <td>
        <span class="badge badge-${a.status}">
          ${a.status}
        </span>
      </td>

      <td style="color:var(--muted);font-size:13px">
        ${escHtml(a.notes)}
      </td>

      <td>

        <div class="actions">

          ${
            a.status !== 'completed' &&
            a.status !== 'cancelled'

              ? `
                <button
                  class="btn-complete"
                  onclick="updateStatus('${a.id}', 'completed')"
                >
                  ✓ Done
                </button>

                <button
                  class="btn-cancel"
                  onclick="updateStatus('${a.id}', 'cancelled')"
                >
                  ✕ Cancel
                </button>
              `
              : ''
          }

          <button
            class="btn-delete"
            onclick="deleteAppointment('${a.id}')"
          >
            Hatao
          </button>

        </div>

      </td>

    </tr>
  `).join('');
}

// ── Load Appointments ──

async function loadAppointments() {

  const tbody =
    document.getElementById('appointmentTable');

  tbody.innerHTML = `
    <tr class="loading-row">
      <td colspan="9">
        <span class="spinner"></span>
        Loading...
      </td>
    </tr>
  `;

  const { data, error } =
    await supabaseClient
      .from('appointments')
      .select('*')
      .order('created_at', {
        ascending: false
      });

  if (error) {

    showToast(
      'Load mein error: ' + error.message,
      'error'
    );

    tbody.innerHTML = `
      <tr>
        <td
          colspan="9"
          style="text-align:center;color:var(--danger);padding:30px"
        >
          ${error.message}
        </td>
      </tr>
    `;

    return;
  }

  allAppointments = data || [];

  updateStats(allAppointments);

  applyFilters();
}

// ── Apply Filters ──

function applyFilters() {

  const q =
    document.getElementById('searchInput')
    .value
    .toLowerCase();

  const status =
    document.getElementById('statusFilter').value;

  const filtered =
    allAppointments.filter(a => {

      const matchSearch =
        !q ||

        (
          a.patient_name &&
          a.patient_name.toLowerCase().includes(q)
        ) ||

        (
          a.doctor_name &&
          a.doctor_name.toLowerCase().includes(q)
        );

      const matchStatus =
        status === 'all' ||
        a.status === status;

      return (
        matchSearch &&
        matchStatus
      );
    });

  renderTable(filtered);
}

// ── Update Status ──

async function updateStatus(id, newStatus) {

  const label =
    newStatus === 'completed'
      ? 'complete'
      : 'cancel';

  if (
    !confirm(
      `Kya aap yeh appointment ${label} karna chahte hain?`
    )
  ) return;

  const { error } =
    await supabaseClient
      .from('appointments')
      .update({
        status: newStatus
      })
      .eq('id', id);

  if (error) {

    showToast(
      'Update mein error: ' + error.message,
      'error'
    );

  } else {

    showToast(
      `Appointment ${newStatus} ho gai ✓`
    );

    loadAppointments();
  }
}

// ── Delete Appointment ──

async function deleteAppointment(id) {

  if (
    !confirm(
      'Kya aap yeh appointment delete karna chahte hain?'
    )
  ) return;

  const { error } =
    await supabaseClient
      .from('appointments')
      .delete()
      .eq('id', id);

  if (error) {

    showToast(
      'Delete mein error: ' + error.message,
      'error'
    );

  } else {

    showToast(
      'Appointment delete ho gai ✓'
    );

    loadAppointments();
  }
}

// ── Form Submit ──

document
  .getElementById('appointmentForm')
  .addEventListener('submit', async (e) => {

    e.preventDefault();

    const patient_name =
      document.getElementById('patientName')
      .value
      .trim();

    const patient_phone =
      document.getElementById('patientPhone')
      .value
      .trim();

    const doctor_name =
      document.getElementById('doctorName')
      .value
      .trim();

    const specialization =
      document.getElementById('specialization')
      .value
      .trim();

    const appointment_date =
      document.getElementById('appointmentDate')
      .value;

    const appointment_time =
      document.getElementById('appointmentTime')
      .value;

    const status =
      document.getElementById('appointmentStatus')
      .value;

    const notes =
      document.getElementById('notes')
      .value
      .trim();

    if (
      !patient_name ||
      !patient_phone ||
      !doctor_name ||
      !specialization ||
      !appointment_date ||
      !appointment_time
    ) {

      showToast(
        'Sab zaroori fields bharein',
        'error'
      );

      return;
    }

    const submitBtn =
      document.getElementById('submitBtn');

    submitBtn.disabled = true;

    submitBtn.innerHTML =
      '<span class="spinner"></span> Book ho rahi hai...';

    const { error } =
      await supabaseClient
        .from('appointments')
        .insert([
          {
            patient_name,
            patient_phone,
            doctor_name,
            specialization,
            appointment_date,
            appointment_time,
            status,
            notes
          }
        ]);

    if (error) {

      showToast(
        'Error: ' + error.message,
        'error'
      );

    } else {

      showToast(
        'Appointment successfully book ho gai ✓'
      );

      document
        .getElementById('appointmentForm')
        .reset();

      setTodayDate();

      loadAppointments();
    }

    submitBtn.disabled = false;

    submitBtn.textContent =
      'Appointment Book Karein';
  });

// ── Reset ──

document
  .getElementById('resetBtn')
  .addEventListener('click', () => {

    document
      .getElementById('appointmentForm')
      .reset();

    setTodayDate();
  });

// ── Filters ──

document
  .getElementById('searchInput')
  .addEventListener('input', applyFilters);

document
  .getElementById('statusFilter')
  .addEventListener('change', applyFilters);

// ── Set Today Date ──

function setTodayDate() {

  document.getElementById(
    'appointmentDate'
  ).value =
    new Date()
      .toISOString()
      .split('T')[0];
}

// ── Init ──

setTodayDate();

loadAppointments();