export function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style:                 'currency',
    currency:              'IDR',
    minimumFractionDigits: 0,
  }).format(amount ?? 0);
}

export function formatDate(dateStr, opts = {}) {
  if (!dateStr) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day:   '2-digit',
    month: 'short',
    year:  'numeric',
    ...opts,
  }).format(new Date(dateStr));
}

export function formatDateTime(dateStr) {
  return formatDate(dateStr, { hour: '2-digit', minute: '2-digit' });
}

export function formatRelative(dateStr) {
  if (!dateStr) return '-';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  if (mins < 1)   return 'baru saja';
  if (mins < 60)  return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return formatDate(dateStr);
}

export function formatWeight(kg) {
  return `${Number(kg).toFixed(1)} kg`;
}
