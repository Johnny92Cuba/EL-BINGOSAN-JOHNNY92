const list = document.getElementById("pronosticos");
const statusBox = document.getElementById("status");
document.getElementById("year").textContent = new Date().getFullYear();

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
async function cargar() {
  statusBox.className = "notice";
  statusBox.textContent = "Cargando pronósticos…";
  try {
    const response = await fetch("/api/pronosticos", {headers:{Accept:"application/json"}});
    const data = await response.json();
    if (!response.ok || data.ok !== true) throw new Error(data.error || `Error HTTP ${response.status}`);
    const items = Array.isArray(data.pronosticos) ? data.pronosticos : [];
    list.innerHTML = items.map(p => `
      <article class="card">
        <div class="card-top"><span>${escapeHtml(p.fecha)}</span><span class="tag">${escapeHtml(p.tipo === "vip" ? "VIP" : "PÚBLICO")}</span></div>
        <h3>${escapeHtml(p.categoria)}</h3>
        <div class="numbers">${escapeHtml(p.numeros)}</div>
      </article>`).join("");
    statusBox.textContent = items.length ? `${items.length} publicación(es)` : "Todavía no hay pronósticos publicados.";
    if (items.length) statusBox.style.display = "none"; else statusBox.style.display = "block";
  } catch (error) {
    statusBox.className = "notice error";
    statusBox.style.display = "block";
    statusBox.textContent = "No se pudieron cargar los pronósticos: " + error.message;
  }
}
document.getElementById("refresh").addEventListener("click", cargar);
cargar();