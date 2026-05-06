// ===================================================
// SUPABASE CONFIG
// ===================================================

const SUPABASE_URL =
  'https://cofdwlhuouqwcdjmsafd.supabase.co';

const SUPABASE_ANON_KEY =
  'sb_publishable_Nzd288EcUycWvLWABUqfOQ_Yyq_Kni0';

// ===================================================

if (
  SUPABASE_URL.includes('YOUR_PROJECT') ||
  SUPABASE_ANON_KEY.includes('YOUR_ANON_KEY')
) {
  document.getElementById('configNotice').style.display = 'block';
}

const supabaseClient =
  supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );

// ===================================================
// TOAST
// ===================================================

function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');

  t.textContent = msg;
  t.className = `show ${type}`;

  clearTimeout(t._timer);

  t._timer = setTimeout(() => {
    t.className = '';
  }, 3500);
}

// ===================================================
// ESCAPE HTML
// ===================================================

function escHtml(str) {
  if (!str) return '';

  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

let allDoctors = [];

// ===================================================
// RENDER TABLE
// ===================================================

function renderTable(doctors) {
  const tbody = document.getElementById('doctorTable');

  if (!doctors.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6">
          <div class="empty-state">
            <div class="icon">🩺</div>
            <p>Koi doctor nahi mila</p>
          </div>
        </td>
      </tr>
    `;

    return;
  }

  tbody.innerHTML = doctors.map((doc, i) => `
    <tr>
      <td>${i + 1}</td>

      <td>
        <strong>${escHtml(doc.name)}</strong>
      </td>

      <td>
        <span class="badge">
          ${escHtml(doc.specialization)}
        </span>
      </td>

      <td>${escHtml(doc.phone)}</td>

      <td>
        ${escHtml(doc.available_days || '—')}
      </td>

      <td>
        <button
          class="btn-delete"
          onclick="deleteDoctor('${doc.id}')"
        >
          Hatao
        </button>
      </td>
    </tr>
  `).join('');
}

// ===================================================
// LOAD DOCTORS
// ===================================================

async function loadDoctors() {

  const tbody =
    document.getElementById('doctorTable');

  tbody.innerHTML = `
    <tr class="loading-row">
      <td colspan="6">
        <span class="spinner"></span>
        Loading...
      </td>
    </tr>
  `;

  const { data, error } =
    await supabaseClient
      .from('doctors')
      .select('*')
      .order('created_at', {
        ascending: false
      });

  if (error) {

    showToast(
      'Data load error: ' + error.message,
      'error'
    );

    return;
  }

  allDoctors = data || [];

  renderTable(allDoctors);
}

// ===================================================
// DELETE DOCTOR
// ===================================================

async function deleteDoctor(id) {

  if (
    !confirm(
      'Kya aap is doctor ko delete karna chahte hain?'
    )
  ) return;

  const { error } =
    await supabaseClient
      .from('doctors')
      .delete()
      .eq('id', id);

  if (error) {

    showToast(
      'Delete error: ' + error.message,
      'error'
    );

  } else {

    showToast(
      'Doctor delete ho gaya ✓'
    );

    loadDoctors();
  }
}

// ===================================================
// FORM SUBMIT
// ===================================================

document
  .getElementById('doctorForm')
  .addEventListener(
    'submit',
    async (e) => {

      e.preventDefault();

      const name =
        document
          .getElementById('doctorName')
          .value
          .trim();

      const specialization =
        document
          .getElementById('specialization')
          .value
          .trim();

      const phone =
        document
          .getElementById('doctorPhone')
          .value
          .trim();

      const availableDays =
        document
          .getElementById('availableDays')
          .value
          .trim();

      if (
        !name ||
        !specialization ||
        !phone
      ) {

        showToast(
          'Naam, specialization aur phone zaroori hain',
          'error'
        );

        return;
      }

      const submitBtn =
        document.getElementById('submitBtn');

      submitBtn.disabled = true;

      submitBtn.innerHTML =
        '<span class="spinner"></span> Add ho raha hai...';

      const { error } =
        await supabaseClient
          .from('doctors')
          .insert([
            {
              name,
              specialization,
              phone,
              available_days: availableDays
            }
          ]);

      if (error) {

        showToast(
          'Error: ' + error.message,
          'error'
        );

      } else {

        showToast(
          'Doctor successfully add ho gaya ✓'
        );

        document
          .getElementById('doctorForm')
          .reset();

        loadDoctors();
      }

      submitBtn.disabled = false;

      submitBtn.textContent =
        'Doctor Add Karein';
    }
  );

// ===================================================
// RESET
// ===================================================

document
  .getElementById('resetBtn')
  .addEventListener('click', () => {

    document
      .getElementById('doctorForm')
      .reset();
  });

// ===================================================
// SEARCH
// ===================================================

document
  .getElementById('searchInput')
  .addEventListener('input', (e) => {

    const q =
      e.target.value.toLowerCase();

    const filtered =
      allDoctors.filter(doc =>

        doc.name
          .toLowerCase()
          .includes(q)

        ||

        doc.specialization
          .toLowerCase()
          .includes(q)
      );

    renderTable(filtered);
  });

// ===================================================
// INIT
// ===================================================

loadDoctors();