async function render() {
  const list = await loadProjects();
  app.innerHTML = head('Vaš projekat') + (list.length ? list.map(p => `
  <h2>${esc(p.name)}</h2>${steps(p.stage)}<p class="turn">Na potezu → ${esc(turn(p).replace('Klijent', 'Vi'))}</p>
  ${p.preview_url ? `<section><a href="${esc(p.preview_url)}" target="_blank" rel="noopener">Otvori pregled sajta</a>
    ${p.approval === 'ceka' ? `<textarea id="n${p.id}" placeholder="Šta treba izmeniti?"></textarea>
    <button onclick="decide('${p.id}',true)">Odobravam dizajn</button><button class="alt" onclick="decide('${p.id}',false)">Tražim izmenu</button>`
    : `<p>${p.approval === 'odobreno' ? 'Dizajn ste odobrili.' : 'Izmene su poslate: ' + esc(p.comment)}</p>`}</section>` : ''}
  ${p.materials.map(m => `<details><summary>${m.done ? '✓' : '○'} ${esc(m.title)}</summary>
    <textarea id="t${m.id}" placeholder="Upišite tekst">${esc(m.answer)}</textarea><input type="file" id="u${m.id}" aria-label="Fajl">
    ${m.file_path ? '<p>Fajl je poslat.</p>' : ''}<button onclick="send(this,'${p.id}','${m.id}')">Pošalji</button></details>`).join('')}`).join('')
  : '<section>Nalog je spreman. WP Studio će uskoro otvoriti vaš projekat.</section>');
}
async function send(btn, pid, mid) {
  const file = document.getElementById('u' + mid).files[0];
  const txt = document.getElementById('t' + mid).value;
  if (!file && !txt.trim()) return say('Upišite tekst ili izaberite fajl.');
  btn.disabled = true;
  try {
    let path = null;
    if (file) {
      path = `${pid}/${mid}/${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`;
      await run(db.storage.from('materijali').upload(path, file));
    }
    await run(db.rpc('submit_material', { mid, txt, path }), 'Poslato.');
    await render();
  } finally { btn.disabled = false; }
}
async function decide(pid, ok) {
  const note = document.getElementById('n' + pid).value.trim();
  if (!ok && !note) return say('Napišite šta treba izmeniti.');
  await run(db.rpc('decide', { pid, ok, note }), ok ? 'Dizajn je odobren.' : 'Izmene su poslate.');
  render();
}
db.auth.getSession().then(({ data }) => data.session ? render() : authScreen(true));
