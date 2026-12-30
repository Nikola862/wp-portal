async function render() {
  const list = await loadProjects();
  const clients = await run(db.from('profiles').select('*').eq('is_admin', false));
  app.innerHTML = head('Projekti') + `<section><form id="new"><select name="client_id" required><option value="">Izaberite klijenta</option>
  ${clients.map(c => `<option value="${c.id}">${esc(c.name || c.email)} (${esc(c.email)})</option>`).join('')}</select>
  <input name="name" placeholder="Naziv projekta" required><button>Otvori projekat</button></form></section>`
  + list.map(p => `<details data-id="${p.id}"><summary>${esc(p.name)}, ${esc(p.profiles?.name || p.profiles?.email)}: ${esc(turn(p))}</summary>
    ${p.comment && p.approval === 'izmene' ? `<p class="turn">${esc(p.comment)}</p>` : ''}
    <label>Faza<select onchange="save('${p.id}',{stage:+this.value})">${STEPS.map((s,i)=>`<option value="${i+1}" ${p.stage===i+1?'selected':''}>${s}</option>`).join('')}</select></label>
    <input id="l${p.id}" type="url" placeholder="https:// link za pregled" value="${esc(p.preview_url)}"><button onclick="preview('${p.id}')">Pošalji na odobrenje</button>
    ${p.materials.map(m => `<p>${m.done ? '✓' : '○'} <b>${esc(m.title)}</b> ${esc(m.answer)}
      ${m.file_path ? `<button class="alt" data-path="${esc(m.file_path)}" onclick="openFile(this.dataset.path)">Preuzmi fajl</button>` : ''}</p>`).join('')}
    <input id="a${p.id}" placeholder="Još jedan potreban materijal"><button class="alt" onclick="addItem('${p.id}')">Dodaj</button></details>`).join('');
  document.getElementById('new').onsubmit = async e => {
    e.preventDefault();
    await run(db.from('projects').insert(Object.fromEntries(new FormData(e.target))), 'Projekat je otvoren.');
    render();
  };
}
async function save(id, values) { await run(db.from('projects').update(values).eq('id', id), 'Sačuvano.'); render(); }
function preview(id) {
  const url = document.getElementById('l' + id).value.trim();
  if (!url.startsWith('https://')) return say('Link mora da počinje sa https://');
  save(id, { preview_url: url, approval: 'ceka', stage: 2 });
}
async function addItem(project_id) {
  const title = document.getElementById('a' + project_id).value.trim();
  if (!title) return;
  await run(db.from('materials').insert({ project_id, title }), 'Dodato.');
  render();
}
db.auth.getSession().then(async ({ data }) => {
  if (!data.session) return authScreen(false);
  if (await run(db.rpc('is_admin'))) return render();
  app.innerHTML = head('Nemate pristup');
});
