const STORAGE_KEY = "achievement-records-v1";
const BASE_CATEGORIES = ["料理", "運動", "ゲーム", "学習", "仕事", "その他"];

const state = {
  records: loadRecords(),
  filter: "すべて",
  selectedId: null,
  editingId: null,
};

const elements = {
  newRecordButton: document.querySelector("#new-record-button"),
  categoryFilter: document.querySelector("#category-filter"),
  recordList: document.querySelector("#record-list"),
  recordCount: document.querySelector("#record-count"),
  activeFilter: document.querySelector("#active-filter"),
  detailPanel: document.querySelector("#detail-panel"),
  recordCardTemplate: document.querySelector("#record-card-template"),
  detailTemplate: document.querySelector("#detail-template"),
  emptyTemplate: document.querySelector("#empty-template"),
  formTemplate: document.querySelector("#form-template"),
};

elements.newRecordButton.addEventListener("click", () => openForm());
elements.categoryFilter.addEventListener("change", (event) => {
  state.filter = event.target.value;
  render();
});

render();

function loadRecords() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.warn("Failed to load records:", error);
    return [];
  }
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
}

function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createId() {
  return globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : String(Date.now());
}

function getCategories() {
  const savedCategories = state.records.map((record) => record.category);
  return ["すべて", ...new Set([...BASE_CATEGORIES, ...savedCategories])];
}

function getFilteredRecords() {
  const records = [...state.records].sort((a, b) => b.date.localeCompare(a.date));
  if (state.filter === "すべて") {
    return records;
  }
  return records.filter((record) => record.category === state.filter);
}

function render() {
  renderFilter();
  reconcileSelection();
  renderList();
  renderDetail();
}

function reconcileSelection() {
  if (state.editingId !== null) {
    return;
  }

  const records = getFilteredRecords();
  if (records.length === 0) {
    state.selectedId = null;
    return;
  }

  const selectedRecordIsVisible = records.some((record) => record.id === state.selectedId);
  if (!selectedRecordIsVisible) {
    state.selectedId = records[0].id;
  }
}

function renderFilter() {
  const categories = getCategories();
  elements.categoryFilter.replaceChildren();

  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    elements.categoryFilter.append(option);
  });

  if (!categories.includes(state.filter)) {
    state.filter = "すべて";
  }

  elements.categoryFilter.value = state.filter;
  elements.activeFilter.textContent = state.filter;
}

function renderList() {
  const records = getFilteredRecords();
  elements.recordList.replaceChildren();
  elements.recordCount.textContent = `${records.length}件`;

  if (records.length === 0) {
    elements.recordList.append(elements.emptyTemplate.content.cloneNode(true));
    return;
  }

  records.forEach((record) => {
    const card = elements.recordCardTemplate.content.cloneNode(true);
    const article = card.querySelector(".record-card");
    const mainButton = card.querySelector(".record-main");
    const editButton = card.querySelector(".edit-card-button");
    const deleteButton = card.querySelector(".delete-card-button");

    article.classList.toggle("is-active", record.id === state.selectedId);
    card.querySelector(".category-chip").textContent = record.category;
    card.querySelector(".record-title").textContent = record.title;
    card.querySelector(".record-date").textContent = record.date;
    card.querySelector(".record-preview").textContent = record.result;

    mainButton.addEventListener("click", () => selectRecord(record.id));
    editButton.addEventListener("click", () => openForm(record.id));
    deleteButton.addEventListener("click", () => deleteRecord(record.id));

    elements.recordList.append(card);
  });
}

function renderDetail() {
  elements.detailPanel.replaceChildren();

  if (state.editingId !== null) {
    renderForm();
    return;
  }

  const record = getFilteredRecords().find((item) => item.id === state.selectedId);

  if (!record) {
    const empty = elements.emptyTemplate.content.cloneNode(true);
    elements.detailPanel.append(empty);
    return;
  }

  const detail = elements.detailTemplate.content.cloneNode(true);
  detail.querySelector(".detail-category").textContent = record.category;
  detail.querySelector(".detail-date").textContent = record.date;
  detail.querySelector(".detail-title").textContent = record.title;
  detail.querySelector(".detail-goal").textContent = record.goal;
  detail.querySelector(".detail-result").textContent = record.result;
  detail.querySelector(".detail-improvement").textContent = record.improvement;
  detail.querySelector(".detail-edit-button").addEventListener("click", () => openForm(record.id));
  detail.querySelector(".detail-delete-button").addEventListener("click", () => deleteRecord(record.id));
  elements.detailPanel.append(detail);
}

function renderForm() {
  const formView = elements.formTemplate.content.cloneNode(true);
  const form = formView.querySelector("#record-form");
  const closeButton = formView.querySelector("#close-form-button");
  const cancelButton = formView.querySelector("#cancel-form-button");
  const title = formView.querySelector("#form-title");
  const categoryInput = formView.querySelector("#category-input");
  const titleInput = formView.querySelector("#title-input");
  const goalInput = formView.querySelector("#goal-input");
  const resultInput = formView.querySelector("#result-input");
  const improvementInput = formView.querySelector("#improvement-input");
  const dateInput = formView.querySelector("#date-input");
  const record = state.records.find((item) => item.id === state.editingId);

  title.textContent = record ? "記録を編集" : "新規記録";
  dateInput.value = record?.date ?? getToday();

  if (record) {
    categoryInput.value = record.category;
    titleInput.value = record.title;
    goalInput.value = record.goal;
    resultInput.value = record.result;
    improvementInput.value = record.improvement;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const savedRecord = {
      id: record?.id ?? createId(),
      category: formData.get("category").trim(),
      title: formData.get("title").trim(),
      goal: formData.get("goal").trim(),
      result: formData.get("result").trim(),
      improvement: formData.get("improvement").trim(),
      date: dateInput.value || getToday(),
    };

    if (record) {
      state.records = state.records.map((item) => (item.id === record.id ? savedRecord : item));
    } else {
      state.records = [savedRecord, ...state.records];
    }

    state.selectedId = savedRecord.id;
    state.editingId = null;
    saveRecords();
    render();
  });

  closeButton.addEventListener("click", closeForm);
  cancelButton.addEventListener("click", closeForm);

  elements.detailPanel.append(formView);
  titleInput.focus();
}

function selectRecord(id) {
  state.selectedId = id;
  state.editingId = null;
  render();
}

function openForm(id = null) {
  state.editingId = id ?? "new";
  render();
}

function closeForm() {
  state.editingId = null;
  render();
}

function deleteRecord(id) {
  const record = state.records.find((item) => item.id === id);
  if (!record) {
    return;
  }

  const confirmed = confirm(`「${record.title}」を削除しますか？`);
  if (!confirmed) {
    return;
  }

  state.records = state.records.filter((item) => item.id !== id);
  state.selectedId = state.records[0]?.id ?? null;
  state.editingId = null;
  saveRecords();
  render();
}
