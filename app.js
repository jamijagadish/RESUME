// ---------------- STATE ----------------
const state = {
  fullName: "",
  title: "",
  email: "",
  phone: "",
  location: "",
  website: "",
  summary: "",
  skills: [],
  tools: [],
  awards: "",
  experience: [],
  education: [],
  projects: [],
};

// ---------------- DOM ----------------
const $ = (id) => document.getElementById(id);

const form = $("resumeForm");
const pagesEl = $("pages");

const metrics = {
  words: $("metricWords"),
  chars: $("metricChars"),
  letters: $("metricLetters"),
  paragraphs: $("metricParagraphs"),
  reading: $("metricReading"),
};

// ---------------- HELPERS ----------------
const createEl = (tag, className = "", text = "") => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
};

const getValue = (data, key) => data.get(key)?.trim() || "";

// ---------------- REPEAT HANDLING ----------------
function addRepeatItem(type, values = {}) {
  const section = document.querySelector(`[data-repeat="${type}"]`);
  const list = section.querySelector(".repeat-list");
  const template = document.getElementById(`${type}Template`);

  const fragment = template.content.cloneNode(true);
  const item = fragment.querySelector(".repeat-item");

  item.querySelectorAll("input, textarea").forEach((input) => {
    input.value = values[input.name] || "";
    input.addEventListener("input", syncState);
  });

  item.querySelector("[data-action='remove']").onclick = () => {
    item.remove();
    syncState();
  };

  list.appendChild(fragment);
  syncState();
}

function collectRepeats(type) {
  return [...document.querySelectorAll(`[data-repeat="${type}"] .repeat-item`)]
    .map((item) => {
      const obj = {};
      item.querySelectorAll("input, textarea").forEach((input) => {
        obj[input.name] = input.value.trim();
      });
      return obj;
    })
    .filter((item) => Object.values(item).some(Boolean)); // remove empty entries
}

// ---------------- STATE SYNC ----------------
function syncState() {
  const data = new FormData(form);

  // Simple fields
  Object.keys(state).forEach((key) => {
    if (!["experience", "education", "projects", "skills", "tools"].includes(key)) {
      state[key] = getValue(data, key);
    }
  });

  // Skills (remove duplicates)
  state.skills = getValue(data, "skills")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  state.tools = getValue(data, "tools")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  // Remove duplicates
  state.skills = [...new Set(state.skills)];
  state.tools = [...new Set(state.tools)];

  // Repeats
  state.experience = collectRepeats("experience");
  state.education = collectRepeats("education");
  state.projects = collectRepeats("projects");

  renderPreview();
  updateAnalytics();
}

// ---------------- PREVIEW ----------------
function renderPreview() {
  const container = createEl("div", "resume-content");

  [
    buildHeader,
    buildSummary,
    buildExperience,
    buildProjects,
    buildEducation,
    buildSkills,
    buildAwards,
  ].forEach((fn) => {
    const section = fn();
    if (section) container.appendChild(section);
  });

  paginate(container);
}

// ---------------- SECTION BUILDER ----------------
function createSection(title, children = []) {
  if (!children.length) return null;

  const section = createEl("div", "section");
  section.appendChild(createEl("h2", "", title));

  children.forEach((child) => section.appendChild(child));
  return section;
}

// ---------------- BUILD SECTIONS ----------------
function buildHeader() {
  const wrap = createEl("div", "resume-header");

  const left = createEl("div");
  left.append(
    createEl("h1", "", state.fullName || "Your Name"),
    createEl("p", "", state.title || "Your Title")
  );

  const right = createEl("div", "contact");
  [state.email, state.phone, state.location, state.website]
    .filter(Boolean)
    .forEach((line) => right.appendChild(createEl("div", "", line)));

  wrap.append(left, right);
  return wrap;
}

function buildSummary() {
  if (!state.summary) return null;
  return createSection("Summary", [createEl("p", "", state.summary)]);
}

function buildExperience() {
  const entries = state.experience.map((exp) => {
    const el = createEl("div", "entry");

    el.append(
      createEl("strong", "", `${exp.role || "Role"} • ${exp.company || "Company"}`),
      createEl("span", "", exp.dates || "")
    );

    if (exp.city) el.appendChild(createEl("p", "", exp.city));

    if (exp.highlights) {
      const ul = createEl("ul");
      exp.highlights.split("\n").forEach((line) => {
        const clean = line.trim();
        if (clean) ul.appendChild(createEl("li", "", clean));
      });
      el.appendChild(ul);
    }

    return el;
  });

  return createSection("Experience", entries);
}

function buildProjects() {
  const entries = state.projects.map((proj) => {
    const el = createEl("div", "entry");

    el.append(
      createEl("strong", "", proj.name || "Project"),
      createEl("span", "", proj.dates || "")
    );

    if (proj.stack) el.appendChild(createEl("p", "", proj.stack));
    if (proj.description) el.appendChild(createEl("p", "", proj.description));
    if (proj.link) el.appendChild(createEl("p", "", proj.link));

    return el;
  });

  return createSection("Projects", entries);
}

function buildEducation() {
  const entries = state.education.map((edu) => {
    const el = createEl("div", "entry");

    el.append(
      createEl("strong", "", edu.degree || "Degree"),
      createEl("span", "", edu.dates || "")
    );

    if (edu.school) el.appendChild(createEl("p", "", edu.school));
    if (edu.highlights) el.appendChild(createEl("p", "", edu.highlights));

    return el;
  });

  return createSection("Education", entries);
}

function buildSkills() {
  const allSkills = [...state.skills, ...state.tools];
  if (!allSkills.length) return null;

  const tags = allSkills.map((skill) => createEl("span", "tag", skill));
  const wrap = createEl("div", "tag-list");
  tags.forEach((tag) => wrap.appendChild(tag));

  return createSection("Skills", [wrap]);
}

function buildAwards() {
  if (!state.awards) return null;
  return createSection("Awards", [createEl("p", "", state.awards)]);
}

// ---------------- ANALYTICS ----------------
function updateAnalytics() {
  const text = Object.values(state)
    .flat()
    .join(" ");

  const words = text.split(/\s+/).filter(Boolean).length;

  metrics.words.textContent = words;
  metrics.chars.textContent = text.replace(/\s/g, "").length;
  metrics.letters.textContent = text.length;
  metrics.paragraphs.textContent = text.split("\n").length;
  metrics.reading.textContent = `${Math.max(1, Math.ceil(words / 200))} min`;
}

// ---------------- PAGINATION ----------------
function paginate(content) {
  pagesEl.innerHTML = "";

  const page = createEl("div", "page");
  page.appendChild(content);

  pagesEl.appendChild(page);
}

// ---------------- EVENTS ----------------
function bindEvents() {
  form.addEventListener("input", syncState);

  document.querySelectorAll("[data-action='add']").forEach((btn) => {
    btn.onclick = () => {
      const type = btn.closest("[data-repeat]").dataset.repeat;
      addRepeatItem(type);
    };
  });

  $("clearAll").onclick = () => {
    form.reset();
    document.querySelectorAll(".repeat-item").forEach((el) => el.remove());
    syncState();
  };
}

// ---------------- INIT ----------------
bindEvents();
["experience", "education", "projects"].forEach((type) =>
  addRepeatItem(type)
);
syncState();