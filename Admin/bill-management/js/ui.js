function showToast(msg, type = 'success') {

  const toast = document.getElementById('toast');

  toast.textContent = msg;

  toast.className = `show ${type}`;

  clearTimeout(toast._timer);

  toast._timer = setTimeout(() => {
    toast.className = '';
  }, 3000);
}

function updateStats(bills) {

  document.getElementById('statTotal').textContent =
    bills.length;

  document.getElementById('statAmount').textContent =
    formatAmount(
      bills.reduce(
        (sum, bill) =>
          sum + Number(bill.amount || 0),
        0
      )
    );

  document.getElementById('statPaid').textContent =
    bills.filter(
      bill => bill.status === 'paid'
    ).length;

  document.getElementById('statUnpaid').textContent =
    bills.filter(
      bill => bill.status === 'unpaid'
    ).length;
}

function renderTable(bills) {

  const tbody =
    document.getElementById('billTable');

  if (!bills.length) {

    tbody.innerHTML = `
      <tr>
        <td colspan="8">
          <div class="empty-state">
            <div class="icon">🧾</div>
            <p>No bills found</p>
          </div>
        </td>
      </tr>
    `;

    return;
  }

  tbody.innerHTML = bills.map((bill, i) => `
    <tr>

      <td>${i + 1}</td>

      <td>${escHtml(bill.patient_id)}</td>

      <td>
        <strong>
          ${escHtml(bill.patient_name)}
        </strong>
      </td>

      <td>
        ${formatAmount(bill.amount)}
      </td>

      <td>
        ${escHtml(bill.description)}
      </td>

      <td>
        <span class="badge badge-${bill.status}">
          ${bill.status}
        </span>
      </td>

      <td>
        ${formatDate(bill.bill_date)}
      </td>

      <td>

        <div class="actions">

          ${
            bill.status !== 'paid'
            ?
            `<button
              class="btn-pay"
              onclick="markPaid('${bill.id}')"
            >
              ✓ Paid
            </button>`
            :
            ''
          }

          <button
            class="btn-delete"
            onclick="deleteBill('${bill.id}')"
          >
            Delete
          </button>

        </div>

      </td>

    </tr>
  `).join('');
}