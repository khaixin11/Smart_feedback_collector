const form = document.getElementById("form");
const textBox = document.getElementById("text");
const count = document.getElementById("count");
const button = document.getElementById("submit");
const message = document.getElementById("message");
const list = document.getElementById("list");
const empty = document.getElementById("empty");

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
    createElement("span", `badge ${item.sentiment.toLowerCase()}`, item.sentiment),
    createElement("time", "", new Date(item.createdAt).toLocaleString())
  );
  card.append(top, createElement("p", "feedback", item.text));
  if (item.reason) card.append(createElement("p", "reason", `AI reason: ${item.reason}`));
  return card;
}

async function loadFeedback() {
  const response = await fetch("/api/feedback");
  if (!response.ok) throw new Error("Could not load the feedback list.");
  const items = await response.json();
  list.replaceChildren(...items.map(createCard));
  empty.hidden = items.length > 0;
}

function updateCount() {
  count.textContent = `${textBox.value.length} / 1000`;
}

textBox.addEventListener("input", updateCount);

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // stop the browser from reloading the page
  button.disabled = true;
  button.textContent = "Analysing...";
  message.textContent = "";

  try {
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: textBox.value }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);

    form.reset();
    updateCount();
    message.textContent =
      result.sentiment === "Unanalysed"
        ? "Saved. The AI label is not available right now."
        : `Saved and labelled ${result.sentiment}.`;
    await loadFeedback();
  } catch (error) {
    message.textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = "Submit feedback";
  }
});

loadFeedback().catch((error) => {
  message.textContent = error.message;
});
