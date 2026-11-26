
const STORAGE_KEY = "rutech_leads_v1";

let leads = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

const $ = (id) => document.getElementById(id);

const modal = $("leadModal");
const form = $("leadForm");

function saveLeads() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
}

function updateDashboard() {
  $("totalLeads").textContent = leads.length;
  $("newLeads").textContent = leads.filter(l => l.status === "Novo").length;
  $("interestedLeads").textContent = leads.filter(
    l => ["Interessado", "Negociando"].includes(l.status)
  ).length;
  $("closedLeads").textContent = leads.filter(l => l.status === "Cliente").length;

  $("pipelineNew").textContent = leads.filter(l => l.status === "Novo").length;
  $("pipelineContact").textContent = leads.filter(l => l.status === "Contatado").length;
  $("pipelineInterest").textContent = leads.filter(
    l => ["Interessado", "Negociando"].includes(l.status)
  ).length;
  $("pipelineWon").textContent = leads.filter(l => l.status === "Cliente").length;

  renderLeads();
}

function renderLeads() {
  const query = $("searchInput").value.toLowerCase().trim();
  const status = $("statusFilter").value;

  const filtered = leads.filter(lead => {
    const matchesQuery =
      lead.company.toLowerCase().includes(query) ||
      (lead.owner || "").toLowerCase().includes(query) ||
      (lead.phone || "").toLowerCase().includes(query);

    return matchesQuery && (status === "all" || lead.status === status);
  });

  const table = $("leadsTable");

  if (!filtered.length) {
    table.innerHTML = `<tr><td colspan="5" class="empty">Nenhum cliente encontrado.</td></tr>`;
    return;
  }

  table.innerHTML = filtered.map(lead => {
    const safe = escapeHTML(lead.company);
    const phone = escapeHTML(lead.phone || "Não informado");
    const owner = escapeHTML(lead.owner || "Não informado");
    const segment = escapeHTML(lead.segment);

    return `
      <tr>
        <td>
          <span class="company-name">${safe}</span><br>
          <small>${owner}</small>
        </td>
        <td>${segment}</td>
        <td>${phone}</td>
        <td>
          <select class="action-select" data-status-id="${lead.id}">
            ${["Novo","Contatado","Interessado","Negociando","Cliente","Sem interesse"]
              .map(s => `<option ${lead.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </td>
        <td><button class="secondary-button" data-delete-id="${lead.id}">Excluir</button></td>
      </tr>
    `;
  }).join("");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function openModal() {
  modal.classList.add("open");
}

function closeModal() {
  modal.classList.remove("open");
  form.reset();
}

$("newLeadButton").addEventListener("click", openModal);
$("closeModal").addEventListener("click", closeModal);

modal.addEventListener("click", event => {
  if (event.target === modal) closeModal();
});

form.addEventListener("submit", event => {
  event.preventDefault();

  const data = new FormData(form);

  const lead = {
    id: Date.now().toString(),
    company: data.get("company").trim(),
    segment: data.get("segment"),
    phone: data.get("phone").trim(),
    owner: data.get("owner").trim(),
    status: data.get("status"),
    notes: data.get("notes").trim(),
    createdAt: new Date().toISOString()
  };

  if (!lead.company) return;

  leads.unshift(lead);
  saveLeads();
  updateDashboard();
  closeModal();
});

$("searchInput").addEventListener("input", renderLeads);
$("statusFilter").addEventListener("change", renderLeads);

$("leadsTable").addEventListener("change", event => {
  const id = event.target.dataset.statusId;
  if (!id) return;

  const lead = leads.find(l => l.id === id);
  if (!lead) return;

  lead.status = event.target.value;
  saveLeads();
  updateDashboard();
});

$("leadsTable").addEventListener("click", event => {
  const id = event.target.dataset.deleteId;
  if (!id) return;

  if (!confirm("Deseja realmente excluir este cliente?")) return;

  leads = leads.filter(l => l.id !== id);
  saveLeads();
  updateDashboard();
});

$("exportButton").addEventListener("click", () => {
  if (!leads.length) {
    alert("Cadastre pelo menos um cliente antes de exportar.");
    return;
  }

  const columns = ["Estabelecimento","Segmento","WhatsApp","Responsável","Status","Observações"];

  const rows = leads.map(l => [
    l.company, l.segment, l.phone, l.owner, l.status, l.notes
  ]);

  const csv = [columns, ...rows]
    .map(row => row.map(value =>
      '"' + String(value ?? "").replace(/"/g, '""') + '"'
    ).join(";"))
    .join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "ru-tech-clientes.csv";
  link.click();
  URL.revokeObjectURL(url);
});

$("menuButton").addEventListener("click", () => {
  $("sidebar").classList.toggle("show");
});

document.querySelectorAll(".nav-item").forEach(link => {
  link.addEventListener("click", () => {
    $("sidebar").classList.remove("show");
  });
});

updateDashboard();
