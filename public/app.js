const form = document.getElementById("form");
const textBox = document.getElementById("text");
const count = document.getElementById("count");
const button = document.getElementById("submit");
const error = document.getElementById("error");
const result = document.getElementById("result");
const message = document.getElementById("message");
const filterBy = document.getElementById("filter-by");
const filterType = document.getElementById("filter-type");
const listError = document.getElementById("list-error");
const list = document.getElementById("list");
const empty = document.getElementById("empty");

// Every label and its emoji. The second filter is also built from this list.
const LABELS = {
  sentiment: {
    Positive: "😊", Negative: "😞", Neutral: "😐", Mixed: "🤔", Unanalysed: "⏳",
  },
  category: {
    Product: "📦", Delivery: "🚚", Service: "💬", Price: "💰", Website: "💻", Other: "📝",
    Uncategorised: "❔",
  },
};

let allFeedback = []; // everything the server sent, before filtering

// ---------- Show the list ----------

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text; // textContent shows user input as plain text, never as HTML
  return element;
}

function createCard(item) {
  const card = createElement("li", "card", "");
  const top = createElement("div", "card-top", "");
  top.append(
    createElement("span", `badge ${item.sentiment.toLowerCase()}`, `${LABELS.sentiment[item.sentiment]} ${item.sentiment}`),
    createElement("span", "badge category", `${LABELS.category[item.category]} ${item.category}`),
    createElement("time", "", new Date(item.createdAt).toLocaleString())
  );
  card.append(top, createElement("p", "feedback", item.text));

  const bottom = createElement("div", "card-bottom", "");
  if (item.reason) bottom.append(createElement("p", "reason", `AI reason: ${item.reason}`));
  const deleteButton = createElement("button", "delete", "Delete");
  deleteButton.addEventListener("click", () => deleteFeedback(item));
  bottom.append(deleteButton);
  card.append(bottom);
  return card;
}

function showFeedback() {
  const field = filterBy.value; // "", "sentiment" or "category"
  const items = field
    ? allFeedback.filter((item) => item[field] === filterType.value)
    : allFeedback;

  list.replaceChildren(...items.map(createCard));
  empty.hidden = items.length > 0;
  empty.textContent = allFeedback.length
    ? "No feedback matches this filter."
    : "No feedback yet. Yours will be the first.";
}

async function loadFeedback() {
  const response = await fetch("/api/feedback");
  if (!response.ok) throw new Error("Could not load the feedback list.");
  const items = await response.json();
  // Feedback saved before categories were added has no category.
  allFeedback = items.map((item) => ({ ...item, category: item.category || "Uncategorised" }));
  showFeedback();
}

// ---------- Delete feedback ----------

async function deleteFeedback(item) {
  if (!confirm(`Delete this feedback?\n\n"${item.text}"`)) return;
  listError.textContent = "";
  try {
    const response = await fetch(`/api/feedback/${item.id}`, { method: "DELETE" });
    if (!response.ok) throw new Error("Could not delete this feedback. Please refresh and try again.");
    await loadFeedback();
  } catch (problem) {
    listError.textContent = problem.message;
  }
}

// ---------- Filters ----------

// Fill the second dropdown to match the first. It stays grey until a filter is chosen.
function updateFilterTypes() {
  const labels = LABELS[filterBy.value] || {};
  filterType.replaceChildren(
    ...Object.entries(labels).map(([name, emoji]) => new Option(`${emoji} ${name}`, name))
  );
  filterType.disabled = !filterBy.value;
  if (filterType.disabled) filterType.append(new Option("Choose a filter first"));
}

filterBy.addEventListener("change", () => {
  updateFilterTypes();
  showFeedback();
});
filterType.addEventListener("change", showFeedback);

// ---------- Submit feedback ----------

function updateCount() {
  count.textContent = `${textBox.value.length} / 1000`;
}

textBox.addEventListener("input", updateCount);

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // stop the browser from reloading the page
  button.disabled = true;
  button.textContent = "Analysing...";
  error.textContent = "";
  result.hidden = true;

  try {
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: textBox.value }),
    });
    const saved = await response.json();
    if (!response.ok) throw new Error(saved.error);

    form.reset();
    updateCount();
    message.textContent =
      saved.sentiment === "Unanalysed"
        ? "Saved. The AI labels are not available right now."
        : `Saved as ${saved.sentiment}, ${saved.category}.`;
    result.hidden = false;

    filterBy.value = ""; // clear the filter so the new feedback is visible
    updateFilterTypes();
    await loadFeedback();
  } catch (problem) {
    error.textContent = problem.message;
  } finally {
    button.disabled = false;
    button.textContent = "Submit feedback";
  }
});

// ---------- Start ----------

updateFilterTypes();
loadFeedback().catch((problem) => {
  error.textContent = problem.message;
});
