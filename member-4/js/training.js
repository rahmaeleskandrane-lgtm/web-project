const API_URL = "http://127.0.0.1:3000/api/trainings";
const allowedText = /^[\p{L}\p{M}\p{N}\s.,;:!?&'"()\/+#%@_’–-]+$/u;

const addBtn = document.getElementById("addBtn");
const form = document.getElementById("trainingForm");
const list = document.getElementById("trainingList");
const saveBtn = form.querySelector('button[type="submit"]');

// Today's date as YYYY-MM-DD
function getToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}

// The date pickers do not allow dates after today
const today = getToday();
document.getElementById("startDate").max = today;
document.getElementById("endDate").max = today;

let records = [];
let editingIndex = null;

function closeForm() {
  form.reset();
  form.style.display = "none";
  editingIndex = null;
  saveBtn.textContent = "Save";
}

addBtn.addEventListener("click", function () {
  if (form.style.display === "none") {
    form.reset();
    editingIndex = null;
    saveBtn.textContent = "Save";
    form.style.display = "block";
  } else {
    closeForm();
  }
});

form.addEventListener("submit", async function (event) {
  event.preventDefault();

  const startDate = document.getElementById("startDate").value;
  const endDate = document.getElementById("endDate").value;

  if (endDate < startDate) {
    alert("End date must be after start date.");
    return;
  }

  if (startDate > today || endDate > today) {
    alert("Dates cannot be in the future.");
    return;
  }

  const textFields = ["title", "organization", "description", "skills"];

  for (const id of textFields) {
    const value = document.getElementById(id).value.trim();

    if (value !== "" && !allowedText.test(value)) {
      alert("Some characters are not allowed in: " + id);
      return;
    }
  }

  const record = {
    type: document.getElementById("type").value,
    title: document.getElementById("title").value,
    organization: document.getElementById("organization").value,
    startDate: startDate,
    endDate: endDate,
    description: document.getElementById("description").value,
    skills: document.getElementById("skills").value
  };

  if (editingIndex === null) {
    const response = await fetch(API_URL, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record)
    });

    if (!response.ok) {
      alert("Could not save.");
      return;
    }

    const savedRecord = await response.json();
    records.push(savedRecord);
  } else {
    const id = records[editingIndex].id;

    const response = await fetch(API_URL + "/" + id, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record)
    });

    if (!response.ok) {
      alert("Could not update.");
      return;
    }

    records[editingIndex] = await response.json();
  }

  closeForm();
  showRecords();
});

function showRecords() {
  list.innerHTML = "";

  records.forEach(function (record, index) {
    const card = document.createElement("div");
    card.className = "card";

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = record.type === "training" ? "Training Program" : "Internship";

    const title = document.createElement("h3");
    title.textContent = record.title;

    const org = document.createElement("p");
    const orgLabel = document.createElement("strong");
    orgLabel.textContent = "Organization: ";
    org.append(orgLabel, record.organization);

    const dates = document.createElement("p");
    const datesLabel = document.createElement("strong");
    datesLabel.textContent = "Duration: ";
    dates.append(datesLabel, record.startDate + "  →  " + record.endDate);

    const description = document.createElement("p");
    description.textContent = record.description;

    const skills = document.createElement("p");
    const skillsLabel = document.createElement("strong");
    skillsLabel.textContent = "Skills: ";
    skills.append(skillsLabel, record.skills);

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-secondary";
    editBtn.textContent = "Edit";

    editBtn.addEventListener("click", function () {
      document.getElementById("type").value = record.type;
      document.getElementById("title").value = record.title;
      document.getElementById("organization").value = record.organization;
      document.getElementById("startDate").value = record.startDate;
      document.getElementById("endDate").value = record.endDate;
      document.getElementById("description").value = record.description;
      document.getElementById("skills").value = record.skills;

      editingIndex = index;
      saveBtn.textContent = "Update";
      form.style.display = "block";
      form.scrollIntoView();
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-secondary";
    deleteBtn.textContent = "Delete";

    deleteBtn.addEventListener("click", async function () {
      if (confirm("Delete this record?")) {
        const response = await fetch(API_URL + "/" + record.id, {
          method: "DELETE",
          credentials: "include"
        });

        if (!response.ok) {
          alert("Could not delete.");
          return;
        }

        records.splice(index, 1);
        closeForm();
        showRecords();
      }
    });

    const actions = document.createElement("div");
    actions.className = "card-actions";
    actions.append(editBtn, deleteBtn);

    card.append(badge, title, org, dates, description, skills, actions);
    list.appendChild(card);
  });
}

async function loadRecords() {
  const response = await fetch(API_URL, { credentials: "include" });

  if (!response.ok) {
    records = [];
    showRecords();
    return;
  }

  records = await response.json();
  showRecords();
}

loadRecords();