function escHtml(str) {
  if (!str) return '—';

  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(dateStr) {
  if (!dateStr) return '—';

  return new Date(dateStr).toLocaleDateString(
    'en-PK',
    {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }
  );
}

function formatAmount(amount) {
  return 'Rs. ' +
    Number(amount).toLocaleString('en-PK');
}