const START = new Date(2026, 6, 1);
const END = new Date(2027, 6, 1);
const $ = id => document.getElementById(id);

function load(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

let subjects = load("subjects", []);
let records = load("records", []);
let holidays = load("holidays", [
  { date: "2026-08-15", name: "Independence Day" },
  { date: "2026-10-02", name: "Gandhi Jayanti" },
  { date: "2027-01-26", name: "Republic Day" }
]);
let currentMonth = new Date(2026, 6, 1);
let selectedDate = null;
const subjectSelect = $("subjectSelect");

function dateKey(year, month, day) {
  return [
    year,
    String(month + 1).padStart(2, "0"),
    String(day).padStart(2, "0")
  ].join("-");
}

function parseDate(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(key) {
  return parseDate(key).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function inAcademicYear(date) {
  return date >= START && date < END;
}

function isSunday(key) {
  return parseDate(key).getDay() === 0;
}

function getHoliday(key) {
  return holidays.find(holiday => holiday.date === key);
}

function saveData() {
  localStorage.setItem("subjects", JSON.stringify(subjects));
  localStorage.setItem("records", JSON.stringify(records));
  localStorage.setItem("holidays", JSON.stringify(holidays));
}

function addSubjectOption(subject) {
  const option = document.createElement("option");
  option.value = subject;
  option.textContent = subject;
  subjectSelect.appendChild(option);
}

$("subjectForm").addEventListener("submit", event => {
  event.preventDefault();
  const name = $("subjectName").value.trim();
  if (!name) return;

  if (subjects.some(subject => subject.toLowerCase() === name.toLowerCase())) {
    alert("This subject already exists.");
    return;
  }

  subjects.push(name);
  addSubjectOption(name);
  saveData();
  render();
  $("subjectForm").reset();
});

function getDateRecords(key) {
  return records.filter(record => record.date === key);
}

$("attendanceForm").addEventListener("submit", event => {
  event.preventDefault();

  if (!selectedDate) {
    alert("Please select a calendar date.");
    return;
  }

  const subject = subjectSelect.value;
  const status = $("status").value;
  if (!subject) {
    alert("Please select a subject.");
    return;
  }

  if (isSunday(selectedDate) || getHoliday(selectedDate)) {
    alert("Attendance cannot be marked on a holiday or Sunday.");
    return;
  }

  const existing = records.find(record =>
    record.subject === subject && record.date === selectedDate
  );
  if (existing) {
    if (!confirm("Attendance already exists. Do you want to update it?")) return;
    existing.status = status;
  } else {
    records.push({ subject, date: selectedDate, status });
  }

  saveData();
  render();
});

$("holidayForm").addEventListener("submit", event => {
  event.preventDefault();
  const date = $("holidayDate").value;
  const name = $("holidayName").value.trim();
  if (!date || !name) return;

  if (!inAcademicYear(parseDate(date))) {
    alert("Choose a date within July 2026 – June 2027.");
    return;
  }
  if (getHoliday(date)) {
    alert("A holiday already exists on this date.");
    return;
  }
  if (getDateRecords(date).length > 0) {
    alert("This date already has attendance records. Remove those records first.");
    return;
  }

  holidays.push({ date, name });
  saveData();
  render();
  $("holidayForm").reset();
});

function deleteHoliday(date) {
  if (!confirm("Remove this holiday?")) return;
  holidays = holidays.filter(holiday => holiday.date !== date);
  saveData();
  render();
}

function renderCalendar() {
  const calendar = $("calendar");
  calendar.innerHTML = "";
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  $("monthYear").textContent = currentMonth.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let index = 0; index < firstDay; index++) {
    const empty = document.createElement("div");
    empty.className = "day empty";
    empty.setAttribute("aria-hidden", "true");
    calendar.appendChild(empty);
  }

  const today = new Date();
  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate());

  for (let day = 1; day <= daysInMonth; day++) {
    const key = dateKey(year, month, day);
    const date = parseDate(key);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "day";
    button.setAttribute("aria-label", formatDate(key));
    button.setAttribute("aria-pressed", String(key === selectedDate));

    const number = document.createElement("span");
    number.className = "day-number";
    number.textContent = day;
    button.appendChild(number);

    let label = "";
    const holiday = getHoliday(key);
    const dayRecords = getDateRecords(key);

    if (holiday) {
      button.classList.add("holiday");
      label = "Holiday";
      button.title = holiday.name;
    } else if (isSunday(key)) {
      button.classList.add("sunday");
      label = "Sunday";
    } else if (dayRecords.length) {
      const hasPresent = dayRecords.some(record => record.status === "Present");
      const hasAbsent = dayRecords.some(record => record.status === "Absent");
      if (hasPresent && hasAbsent) {
        button.classList.add("present");
        label = "Mixed";
      } else if (hasPresent) {
        button.classList.add("present");
        label = "Present";
      } else {
        button.classList.add("absent");
        label = "Absent";
      }
    }

    if (key === todayKey) button.classList.add("today");
    if (key === selectedDate) button.classList.add("selected");

    if (!inAcademicYear(date)) {
      button.disabled = true;
    } else {
      button.addEventListener("click", () => {
        selectedDate = key;
        render();
      });
    }

    if (label) {
      const small = document.createElement("span");
      small.className = "day-label";
      small.textContent = label;
      button.appendChild(small);
    }
    calendar.appendChild(button);
  }

  const previous = new Date(year, month - 1, 1);
  const next = new Date(year, month + 1, 1);
  $("prevMonth").disabled = previous < START;
  $("nextMonth").disabled = next >= END;
}

$("prevMonth").addEventListener("click", () => {
  if ($("prevMonth").disabled) return;
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
  render();
});

$("nextMonth").addEventListener("click", () => {
  if ($("nextMonth").disabled) return;
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
  render();
});

function renderSelectedDate() {
  const heading = $("selectedDate");
  const container = $("dateRecords");
  const form = $("attendanceForm");
  container.innerHTML = "";

  if (!selectedDate) {
    heading.textContent = "Select a date from the calendar";
    return;
  }

  heading.textContent = formatDate(selectedDate);
  const holiday = getHoliday(selectedDate);
  if (holiday) {
    container.textContent = `Holiday: ${holiday.name}`;
    form.hidden = true;
    return;
  }
  if (isSunday(selectedDate)) {
    container.textContent = "Sunday – Weekly Holiday";
    form.hidden = true;
    return;
  }

  form.hidden = false;
  const dayRecords = getDateRecords(selectedDate);
  if (!dayRecords.length) {
    container.textContent = "No attendance marked yet.";
    return;
  }

  dayRecords.forEach(record => {
    const row = document.createElement("div");
    row.className = "record";
    const text = document.createElement("span");
    text.textContent = `${record.subject} – ${record.status}`;
    text.className = record.status === "Present" ? "present-text" : "absent-text";

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "text-button";
    remove.textContent = "Delete";
    remove.setAttribute("aria-label", `Delete ${record.subject} attendance`);
    remove.addEventListener("click", () => {
      records = records.filter(item =>
        !(item.subject === record.subject && item.date === record.date)
      );
      saveData();
      render();
    });

    row.append(text, remove);
    container.appendChild(row);
  });
}

function renderHolidays() {
  const list = $("holidayList");
  list.innerHTML = "";
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const monthHolidays = holidays
    .filter(holiday => {
      const date = parseDate(holiday.date);
      return date.getFullYear() === year && date.getMonth() === month;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  if (!monthHolidays.length) {
    list.textContent = "No holidays added for this month.";
    return;
  }

  monthHolidays.forEach(holiday => {
    const item = document.createElement("div");
    item.className = "holiday-item";
    const name = document.createElement("span");
    name.textContent = `${formatDate(holiday.date)} – ${holiday.name}`;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "text-button";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => deleteHoliday(holiday.date));
    item.append(name, remove);
    list.appendChild(item);
  });
}

function renderSummary() {
  const total = records.length;
  const present = records.filter(record => record.status === "Present").length;
  const percentage = total ? (present / total * 100).toFixed(1) : "0";
  $("total").textContent = total;
  $("present").textContent = present;
  $("percentage").textContent = `${percentage}%`;

  const list = $("subjectList");
  list.innerHTML = "";
  if (!subjects.length) list.textContent = "Add your first subject to get started.";
  subjects.forEach(subject => {
    const data = records.filter(record => record.subject === subject);
    const attended = data.filter(record => record.status === "Present").length;
    const percent = data.length ? (attended / data.length * 100).toFixed(1) : "0";
    const item = document.createElement("div");
    item.className = "subject-item";
    const name = document.createElement("span");
    name.textContent = subject;
    const summary = document.createElement("strong");
    summary.textContent = `${attended}/${data.length} · ${percent}%`;
    item.append(name, summary);
    list.appendChild(item);
  });

  const history = $("history");
  history.innerHTML = "";
  [...records]
    .sort((a, b) => b.date.localeCompare(a.date))
    .forEach(record => {
      const item = document.createElement("div");
      item.className = "record";
      const text = document.createElement("span");
      text.textContent = `${formatDate(record.date)} · ${record.subject} · ${record.status}`;
      text.className = record.status === "Present" ? "present-text" : "absent-text";
      item.appendChild(text);
      history.appendChild(item);
    });
  if (!records.length) history.textContent = "No attendance records yet.";
}

function render() {
  renderCalendar();
  renderSelectedDate();
  renderHolidays();
  renderSummary();
}

function initialize() {
  subjects.forEach(addSubjectOption);
  const today = new Date();
  const inYear = inAcademicYear(today);
  selectedDate = inYear
    ? dateKey(today.getFullYear(), today.getMonth(), today.getDate())
    : "2026-07-01";
  currentMonth = new Date(inYear ? today.getFullYear() : 2026, inYear ? today.getMonth() : 6, 1);
  $("holidayDate").min = "2026-07-01";
  $("holidayDate").max = "2027-06-30";
  render();
}

initialize();
