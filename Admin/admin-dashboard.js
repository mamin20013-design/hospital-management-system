// ============================================
// SUPABASE CONFIG
// ============================================

const SUPABASE_URL =
  "https://cofdwlhuouqwcdjmsafd.supabase.co";

const SUPABASE_ANON_KEY =
  "sb_publishable_Nzd288EcUycWvLWABUqfOQ_Yyq_Kni0";

const supabaseClient =
  supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );

// ============================================
// LOAD DASHBOARD DATA
// ============================================

async function loadDashboard() {

  // PATIENTS
  const {
    count: patientCount
  } = await supabaseClient
    .from('patients')
    .select('*', {
      count: 'exact',
      head: true
    });

  // DOCTORS
  const {
    count: doctorCount
  } = await supabaseClient
    .from('doctors')
    .select('*', {
      count: 'exact',
      head: true
    });

  document.getElementById(
    'totalPatients'
  ).textContent =
    patientCount || 0;

  document.getElementById(
    'totalDoctors'
  ).textContent =
    doctorCount || 0;
}

// ============================================
// LOGOUT
// ============================================

async function logout() {

  await supabaseClient.auth.signOut();

  window.location.href =
    'login.html';
}

// ============================================
// INIT
// ============================================

loadDashboard();