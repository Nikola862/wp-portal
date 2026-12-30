const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const say = t => document.getElementById('msg').textContent = t;
const STEPS = ['Dogovor', 'Izrada i pregled', 'Objava i podrška'];
const steps = n => `<ol class="steps">${STEPS.map((s,i)=>`<li class="${i<n?'on':''}">${s}</li>`).join('')}</ol>`;
async function run(promise, ok) {
  const { data, error } = await promise;
  if (error) { say('Greška: ' + error.message); throw error; }
  if (ok) say(ok);
  return data;
}
function turn(p) {
  const missing = p.materials.filter(m => !m.done).length;
  if (p.approval === 'izmene') return 'WP Studio: unosimo izmene';
  if (p.approval === 'ceka') return 'Klijent: pregled dizajna';
  if (missing) return `Klijent: nedostaje materijala (${missing})`;
  return p.stage === 3 ? 'Sajt je u fazi objave i podrške' : 'WP Studio: izrada';
}
const loadProjects = () => run(db.from('projects').select('*, materials(*), profiles(name,email)')
  .order('created_at', { ascending: false }).order('pos', { referencedTable: 'materials' }));
async function openFile(path) {
  const d = await run(db.storage.from('materijali').createSignedUrl(path, 60, { download: true }));
  location.href = d.signedUrl;
}
function authScreen(allowRegister) {
  app.innerHTML = `<section><h1>${allowRegister ? 'Vaš sajt, korak po korak' : 'Admin prijava'}</h1><form id="f">
  ${allowRegister ? '<input name="name" placeholder="Ime ili firma (samo za registraciju)">' : ''}
  <input name="email" type="email" placeholder="Email" required><input name="password" type="password" placeholder="Lozinka (najmanje 8 znakova)" minlength="8" required>
  <button value="in">Prijavi se</button>${allowRegister ? '<button class="alt" value="up">Registruj se</button>' : ''}</form></section>`;
  document.getElementById('f').onsubmit = async e => {
    e.preventDefault();
    const { name, email, password } = Object.fromEntries(new FormData(e.target));
    if (e.submitter?.value === 'up') {
      if (!name.trim()) return say('Upišite ime ili naziv firme.');
      await run(db.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: location.href } }), 'Proverite email i potvrdite nalog.');
    } else { await run(db.auth.signInWithPassword({ email, password })); location.reload(); }
  };
}
async function logout() { await db.auth.signOut(); location.reload(); }
const head = t => `<header><h1>${t}</h1><button class="alt" onclick="logout()">Odjavi se</button></header>`;
