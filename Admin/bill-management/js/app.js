function setTodayDate() {

  const today =
    new Date()
      .toISOString()
      .split('T')[0];

  document.getElementById('billDate').value =
    today;
}

document
  .getElementById('billForm')
  .addEventListener('submit', createBill);

document
  .getElementById('resetBtn')
  .addEventListener('click', () => {

    document
      .getElementById('billForm')
      .reset();

    setTodayDate();
  });

document
  .getElementById('searchInput')
  .addEventListener('input', applyFilters);

document
  .getElementById('statusFilter')
  .addEventListener('change', applyFilters);

setTodayDate();

loadBills();