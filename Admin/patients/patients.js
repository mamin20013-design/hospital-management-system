const patientForm = document.getElementById("patientForm");
const patientTable = document.getElementById("patientTable");

let allPatients = [];

function showToast(message, type = "success") {

  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.className = `show ${type}`;

  setTimeout(() => {
    toast.className = "";
  }, 3000);
}

async function loadPatients() {

  const { data, error } = await supabaseClient
    .from("patients")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    showToast(error.message, "error");
    return;
  }

  allPatients = data || [];

  renderPatients(allPatients);
  updateStats();
}

function renderPatients(patients) {

  if (!patients.length) {

    patientTable.innerHTML = `
      <tr>
        <td colspan="7">No Patients Found</td>
      </tr>
    `;

    return;
  }

  patientTable.innerHTML = patients.map((patient, index) => `
  
    <tr>

      <td>${index + 1}</td>

      <td>${patient.patient_id}</td>

      <td>${patient.patient_name}</td>

      <td>${patient.phone}</td>

      <td>${patient.age}</td>

      <td>${patient.gender}</td>

      <td>
        <button onclick="deletePatient('${patient.id}')">
          Delete
        </button>
      </td>

    </tr>

  `).join("");
}

function updateStats() {

  document.getElementById("statTotal").textContent =
    allPatients.length;

  document.getElementById("statMale").textContent =
    allPatients.filter(p => p.gender === "male").length;

  document.getElementById("statFemale").textContent =
    allPatients.filter(p => p.gender === "female").length;

  const today = new Date().toISOString().split("T")[0];

  document.getElementById("statToday").textContent =
    allPatients.filter(
      p => p.created_at?.startsWith(today)
    ).length;
}

patientForm.addEventListener("submit", async (e) => {

  e.preventDefault();

  const patient = {

    patient_id:
      document.getElementById("patientId").value,

    patient_name:
      document.getElementById("patientName").value,

    phone:
      document.getElementById("patientPhone").value,

    email:
      document.getElementById("patientEmail").value,

    age:
      Number(document.getElementById("patientAge").value),

    gender:
      document.getElementById("patientGender").value,

    address:
      document.getElementById("address").value
  };

  const submitBtn = document.getElementById("submitBtn");

  submitBtn.disabled = true;

  submitBtn.innerHTML =
    `<span class="spinner"></span> Saving...`;

  const { error } = await supabaseClient
    .from("patients")
    .insert([patient]);

  if (error) {

    showToast(error.message, "error");

  } else {

    showToast("Patient Added Successfully");

    patientForm.reset();

    loadPatients();
  }

  submitBtn.disabled = false;
  submitBtn.textContent = "Add Patient";
});

async function deletePatient(id) {

  const ok = confirm(
    "Are you sure you want to delete?"
  );

  if (!ok) return;

  const { error } = await supabaseClient
    .from("patients")
    .delete()
    .eq("id", id);

  if (error) {

    showToast(error.message, "error");

  } else {

    showToast("Patient Deleted");

    loadPatients();
  }
}

document
  .getElementById("searchInput")
  .addEventListener("input", (e) => {

    const q = e.target.value.toLowerCase();

    const filtered = allPatients.filter(p =>
      p.patient_name?.toLowerCase().includes(q) ||
      p.patient_id?.toLowerCase().includes(q)
    );

    renderPatients(filtered);
  });

document
  .getElementById("resetBtn")
  .addEventListener("click", () => {
    patientForm.reset();
  });

loadPatients();