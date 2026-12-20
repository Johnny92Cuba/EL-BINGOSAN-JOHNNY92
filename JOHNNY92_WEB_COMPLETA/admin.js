const loginPanel = document.getElementById("login-panel");
const adminPanel = document.getElementById("admin-panel");
const loginMessage = document.getElementById("login-message");
const publishMessage = document.getElementById("publish-message");
const dateInput = document.getElementById("fecha");
dateInput.value = new Date().toLocaleDateString("en-CA");

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: {"Content-Type":"application/json", ...(options.headers || {})}
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok !== true) throw new Error(data.error || `Error HTTP ${response.status}`);
  return data;
}
function showAdmin() { loginPanel.classList.add("hidden"); adminPanel.classList.remove("hidden"); cargarAdmin(); }
async function comprobarSesion() {
  try { await api("/api/login", {method:"GET"}); showAdmin(); }
  catch { loginPanel.classList.remove("hidden"); adminPanel.classList.add("hidden"); }
}
document.getElementById("login-form").addEventListener("submit", async event => {
  event.preventDefault(); loginMessage.textContent = "Verificando…"; loginMessage.className = "form-message";
  try {
    await api("/api/login", {method:"POST", body:JSON.stringify({password:document.getElementById("password").value})});
    document.getElementById("password").value = ""; showAdmin();
  } catch(error) { loginMessage.textContent = error.message; loginMessage.className = "form-message error"; }
});
document.getElementById("publish-form").addEventListener("submit", async event => {
  event.preventDefault(); publishMessage.textContent = "Publicando…"; publishMessage.className = "form-message";
  const payload = {
    fecha: dateInput.value,
    categoria: document.getElementById("categoria").value,
    numeros: document.getElementById("numeros").value.trim(),
    tipo: document.getElementById("tipo").value
  };
  try {
    await api("/api/pronosticos", {method:"POST", body:JSON.stringify(payload)});
    publishMessage.textContent = "¡Pronóstico publicado correctamente!";
    document.getElementById("numeros").value = "";
    await cargarAdmin();
  } catch(error) { publishMessage.textContent = "No se pudo publicar: " + error.message; publishMessage.className = "form-message error"; }
});
document.getElementById("logout").addEventListener("click", async () => {
  try { await api("/api/logout", {method:"POST", body:"{}"}); } catch {}
  adminPanel.classList.add("hidden"); loginPanel.classList.remove("hidden");
});
async function cargarAdmin() {
  const box = document.getElementById("admin-list");
  box.textContent = "Cargando…";
  try {
    const data = await api("/api/pronosticos");
    box.innerHTML = data.pronosticos.length ? data.pronosticos.map(p => `
      <div class="admin-item"><div><strong>${safe(p.categoria)} · ${safe(p.fecha)}</strong><small>${safe(p.numeros).replace(/\n/g," · ")} · ${safe(p.tipo)}</small></div><button class="delete" data-id="${Number(p.id)}">Eliminar</button></div>`).join("") : "<p class='muted'>Todavía no hay publicaciones.</p>";
    box.querySelectorAll("button[data-id]").forEach(button => button.addEventListener("click", async () => {
      if (!confirm("¿Eliminar este pronóstico?")) return;
      try { await api("/api/pronosticos", {method:"DELETE", body:JSON.stringify({id:Number(button.dataset.id)})}); await cargarAdmin(); }
      catch(error) { alert("No se pudo eliminar: " + error.message); }
    }));
  } catch(error) { box.textContent = "Error al cargar: " + error.message; }
}
function safe(value) { return String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
comprobarSesion();