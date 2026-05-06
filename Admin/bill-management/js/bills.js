async function loadBills() {

  const { data, error } =
    await supabaseClient
      .from('bills')
      .select('*')
      .order('created_at', {
        ascending: false
      });

  if (error) {
    showToast(error.message, 'error');
    return;
  }

  allBills = data || [];

  updateStats(allBills);

  applyFilters();
}

function applyFilters() {

  const q =
    document
      .getElementById('searchInput')
      .value
      .toLowerCase();

  const status =
    document
      .getElementById('statusFilter')
      .value;

  const filtered =
    allBills.filter(bill => {

      const matchSearch =
        !q ||
        bill.patient_id.toLowerCase().includes(q) ||
        bill.patient_name.toLowerCase().includes(q);

      const matchStatus =
        status === 'all' ||
        bill.status === status;

      return matchSearch && matchStatus;
    });

  renderTable(filtered);
}

async function markPaid(id) {

  const { error } =
    await supabaseClient
      .from('bills')
      .update({
        status: 'paid'
      })
      .eq('id', id);

  if (error) {
    showToast(error.message, 'error');
    return;
  }

  showToast('Bill paid');

  loadBills();
}

async function deleteBill(id) {

  if (!confirm('Delete this bill?')) return;

  const { error } =
    await supabaseClient
      .from('bills')
      .delete()
      .eq('id', id);

  if (error) {
    showToast(error.message, 'error');
    return;
  }

  showToast('Bill deleted');

  loadBills();
}

async function createBill(e) {

  e.preventDefault();

  const patient_id =
    document.getElementById('patientId').value.trim();

  const patient_name =
    document.getElementById('patientName').value.trim();

  const amount =
    document.getElementById('amount').value;

  const description =
    document.getElementById('description').value.trim();

  const status =
    document.getElementById('billStatus').value;

  const bill_date =
    document.getElementById('billDate').value;

  if (!patient_id || !patient_name || !amount) {

    showToast(
      'Fill required fields',
      'error'
    );

    return;
  }

  const submitBtn =
    document.getElementById('submitBtn');

  submitBtn.disabled = true;

  submitBtn.textContent = 'Generating...';

  const { error } =
    await supabaseClient
      .from('bills')
      .insert([
        {
          patient_id,
          patient_name,
          amount,
          description,
          status,
          bill_date
        }
      ]);

  submitBtn.disabled = false;

  submitBtn.textContent = 'Generate Bill';

  if (error) {
    showToast(error.message, 'error');
    return;
  }

  showToast('Bill created');

  document.getElementById('billForm').reset();

  setTodayDate();

  loadBills();
}