/* Nach dem Speichern den bearbeiteten Eintrag wieder öffnen; doppeltes Absenden verhindern */
const open = document.getElementById(location.hash.slice(1));
if (open && open.tagName === 'DETAILS') open.open = true;
document.querySelectorAll('form').forEach((f) => f.addEventListener('submit', (e) => {
  if (f.dataset.sent) { e.preventDefault(); return; }
  f.dataset.sent = '1';
  f.querySelector('button:not(.leise)')?.classList.add('laeuft');
}));
