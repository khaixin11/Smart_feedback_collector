require("dotenv").config({ quiet: true });
const express = require("express");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const { analyseFeedback } = require("./sentiment");

const PORT = process.env.PORT || 3000;
const MAX_LENGTH = 1000;
const DATA_FILE = path.join(__dirname, "data", "feedback.json");

// ---------- Storage: one JSON file ----------

function readFeedback() {
  if (!fs.existsSync(DATA_FILE)) return [];
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeFeedback(items) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2));
}

// ---------- Web server ----------

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Return all feedback, newest first.
app.get("/api/feedback", (req, res) => {
  res.json(readFeedback().filter((item) => !item.deletedAt).reverse());
});

// Save new feedback, then ask the AI for a sentiment and a category.
app.post("/api/feedback", async (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text) {
    return res.status(400).json({ error: "Please write some feedback first." });
  }
  if (text.length > MAX_LENGTH) {
    return res.status(400).json({ error: `Please keep it under ${MAX_LENGTH} characters.` });
  }

  // 1. Save first, so the feedback is never lost if the AI call fails.
  const item = {
    id: randomUUID(),
    text,
    createdAt: new Date().toISOString(),
    sentiment: "Unanalysed",
    category: "Uncategorised",
    reason: "",
  };
  writeFeedback([...readFeedback(), item]);

  // 2. Ask Gemini to classify it, then update the saved record.
  try {
    const result = await analyseFeedback(text);
    item.sentiment = result.sentiment;
    item.category = result.category;
    item.reason = result.reason;
    writeFeedback(readFeedback().map((saved) => (saved.id === item.id ? { ...saved, ...item } : saved)));
  } catch (error) {
    console.error("AI analysis failed:", error.message);
  }

  res.status(201).json(item);
});

// Delete one feedback by its ID.
app.delete("/api/feedback/:id", (req, res) => {
  const items = readFeedback();
  const item = items.find((saved) => saved.id === req.params.id && !saved.deletedAt);
  if (!item) {
    return res.status(404).json({ error: "This feedback no longer exists." });
  }
  item.deletedAt = new Date().toISOString(); // hide it, but keep the record
  writeFeedback(items);
  console.log("Feedback deleted:", item.id);
  res.status(204).end(); // 204 means it worked, with nothing to send back
});

app.listen(PORT, () => {
  console.log(`Customer Feedback Collector is running at http://localhost:${PORT}`);
  if (!process.env.GEMINI_API_KEY) {
    console.log("No GEMINI_API_KEY found, so new feedback will be saved as Unanalysed.");
  }
});
