export const exportToCSV = (filename, headers, rows) => {
  if (!rows || !rows.length) return;

  const escapeCSV = (val) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(escapeCSV).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const exportStoresToCSV = (stores) => {
  const headers = ['ID', 'Store Name', 'Email', 'Address', 'Category', 'Average Rating', 'User Submitted Rating'];
  const rows = stores.map(s => [
    s.id,
    s.name,
    s.email,
    s.address,
    s.category || 'Retail & Shopping',
    s.avgRating !== undefined ? s.avgRating : 'N/A',
    s.userRating !== undefined ? (s.userRating || 'Not Rated') : 'N/A'
  ]);
  exportToCSV('roxillar_stores_export', headers, rows);
};

export const exportUsersToCSV = (users) => {
  const headers = ['ID', 'Name', 'Email', 'Address', 'Role', 'Rating (If Store Owner)'];
  const rows = users.map(u => [
    u.id,
    u.name,
    u.email,
    u.address,
    u.role,
    u.rating !== undefined && u.rating !== null ? u.rating : 'N/A'
  ]);
  exportToCSV('roxillar_users_export', headers, rows);
};

export const exportReviewsToCSV = (ratings, storeName) => {
  const headers = ['Rating ID', 'Customer Name', 'Customer Email', 'Star Rating (1-5)', 'Submitted Date', 'Owner Reply', 'Replied Date'];
  const rows = ratings.map(r => [
    r.id,
    r.user ? r.user.name : 'Unknown User',
    r.user ? r.user.email : 'Unknown Email',
    r.rating,
    r.createdAt ? new Date(r.createdAt).toLocaleDateString() : 'N/A',
    r.ownerReply || 'No reply',
    r.ownerRepliedAt ? new Date(r.ownerRepliedAt).toLocaleDateString() : 'N/A'
  ]);
  exportToCSV(`roxillar_reviews_${(storeName || 'store').toLowerCase().replace(/\s+/g, '_')}`, headers, rows);
};
