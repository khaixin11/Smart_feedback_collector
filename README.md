# Customer Feedback Collector

A small web app that collects customer feedback, saves it, and uses Gemini AI to classify it:

- **Sentiment:** Positive, Negative, Neutral or Mixed, with a short reason
- **Category:** Product, Delivery, Service, Price, Website or Other

The list can be filtered by sentiment or category, and feedback can be deleted. This is a soft delete: the feedback is hidden from the page but stays in `feedback.json` with a `deletedAt` time. Open "Try an example sentence" to fill the box with a sample. Hover over the words in the sidebar to see what each label means.

Built as an internship interview prototype. Use sample data only.

## How it works

```mermaid
flowchart LR
    A[Browser<br>HTML, CSS, JavaScript] -->|1. send feedback| B[Node.js + Express]
    B -->|2. save, then update| C[(feedback.json)]
    B -->|3. ask for labels| D[Gemini API]
    B -->|4. return the result| A
```

Feedback is saved **before** Gemini is called. If Gemini is busy (error 503), the app tries again up to two more times. If it still fails, the feedback is kept and shown as **Unanalysed** and **Uncategorised**. Feedback saved before categories were added also shows as Uncategorised.

| File | What it does |
| --- | --- |
| `public/` | The page: layout, design and browser code |
| `server.js` | Checks input, saves feedback and returns the list |
| `sentiment.js` | All the Gemini code |
| `Dockerfile` | Steps to package the app |

## Set up the Gemini key (optional)

The app also runs without a key. New feedback is then saved as Unanalysed.

1. Get a key from [Google AI Studio](https://aistudio.google.com/apikey).
2. Copy `.env.example` to a new file named `.env`.
3. Paste the key after `GEMINI_API_KEY=`, without quotes.

`.env` is ignored by Git and Docker, so the key is not uploaded or built into the image.

## Run with Node.js

Needs Node.js 18 or newer.

```
npm install
npm start
```

Open http://localhost:3000

## Run with Docker

```
docker build -t smart-feedback .
docker run --name feedback -p 3000:3000 --env-file .env -v feedback-data:/app/data smart-feedback
```

Open http://localhost:3000. Without a key, leave out `--env-file .env`.

- `-p 3000:3000` connects port 3000 on the laptop to port 3000 in the container.
- `--env-file .env` passes the key in when the container starts.
- `-v feedback-data:/app/data` keeps the feedback after the container is removed.

To stop and remove the container, run `docker rm -f feedback` in another terminal.

## What is missing, and how I would build it

- **Database:** a JSON file is easy to read but not suited to many users. I would move to SQLite.
- **AI accuracy test:** run labelled examples, including sarcasm, and count how many sentiments and categories match.
- **Restore:** add a page where authorised staff can bring back deleted feedback or remove it permanently.
- **Retry:** a button to analyse Unanalysed or Uncategorised feedback again.
- **Private AI:** Gemini sends feedback to an outside service. I would change `sentiment.js` to call a model hosted on the company's own server.
- **Login:** anyone who can open the app can read and add feedback.

## AI tools used

- **Gemini** labels the feedback while the app is running.
- **ChatGPT** helped me write the first project plan.
- **Claude** helped me reduce the scope and wrote the code and README.
