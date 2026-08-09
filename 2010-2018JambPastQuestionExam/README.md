# QuizMaster — File Structure Guide

## Folder Layout

```
quizmaster/
  ├── quiz.css          ← Shared styles  (NEVER edit unless redesigning)
  ├── quiz.js           ← Shared logic   (NEVER edit unless fixing bugs)
  ├── students.json     ← All student IDs and names (shared across all years)
  │
  ├── 2020/
  │   ├── index.html    ← 10-line file, just change the 4 meta tags
  │   ├── questions.json
  │   └── diagrams/     ← (optional) image files for questions with diagrams
  │       └── q5.png
  │
  ├── 2021/
  │   ├── index.html
  │   ├── questions.json
  │   └── diagrams/
  │
  └── 2022/
      ├── index.html
      └── questions.json
```

---

## Adding a New Year

1. Copy any existing year folder (e.g. `2020/`) and rename it to the new year
2. Open `index.html` and change these 4 lines only:

```html
<meta name="quiz-title"   content="JAMB Biology — 2022">
<meta name="quiz-subject" content="Biology">
<meta name="quiz-year"    content="2022">
<meta name="quiz-data"    content="questions.json">
```

3. Replace `questions.json` with the new year's questions
4. Done ✓

---

## questions.json Format

```json
{
  "quizId": "jamb_biology_2022",
  "title": "JAMB Biology 2022",
  "questions": [
    {
      "id": 1,
      "category": "Biology",
      "question": "Your question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "B"
    },
    {
      "id": 2,
      "category": "Biology",
      "question": "[Refer to Diagram] Question that needs a diagram?",
      "image": "diagrams/q2.png",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "A"
    }
  ]
}
```

### Key rules:
- `"answer"` must be a **letter**: `"A"`, `"B"`, `"C"`, or `"D"` — not the option text
- `"image"` is optional — only add it if the question has a diagram
- If a question says `[Refer to Diagram]` but has no `"image"`, a notice is shown automatically
- Place diagram images in a `diagrams/` subfolder inside the year folder

---

## students.json Format

```json
{
  "students": [
    {"id": "STU2024001", "name": "John Doe"},
    {"id": "STU2024002", "name": "Jane Smith"}
  ]
}
```

This file sits at the root and is shared by all years. Add/remove students here.

---

## Running Locally

Open a terminal in the `quizmaster/` folder and run:

```bash
# Python
python -m http.server 8000

# Node.js
npx serve .
```

Then visit:
- `http://localhost:8000/2020/` → 2020 paper
- `http://localhost:8000/2021/` → 2021 paper

---

## Hosting (each year gets its own URL)

Upload the entire `quizmaster/` folder to any static host (Netlify, GitHub Pages, cPanel):

- `yoursite.com/2020/` → 2020 paper
- `yoursite.com/2021/` → 2021 paper
- `yoursite.com/2022/` → 2022 paper
