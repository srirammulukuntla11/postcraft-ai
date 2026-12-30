# PostCraft AI — LinkedIn Post Writer

> Turn raw project info, links, and screenshots into **Top 3 high-reach LinkedIn posts** with an AI **Best Pick** recommendation, **Unicode bold hooks**, and a **ready-to-paste First Comment**.

**Live Demo:** [https://postcraft-ai-3kz1.onrender.com/](https://postcraft-ai-3kz1.onrender.com/)

---

## Why PostCraft AI?

Writing a high-reach LinkedIn post after shipping a project takes time. Most people end up with a wall of text or paste external links inside the post body (which can hurt LinkedIn reach).

**PostCraft AI** solves this in a clean 2-step studio:
1. **Drop everything in** — project details, links (Live Demo, GitHub), target audience, goal, and up to 5 screenshots.
2. **Pick & post** — Google Gemini analyzes your text and visuals, generates 3 distinct high-reach post styles, recommends the best one for your content, and separates your links into a ready-to-paste First Comment.

---

## Key Features

- **Top 3 High-Reach Styles:** Generates 3 distinct versions for every input:
  - **Story / Journey Style** — relatable problem-to-solution narrative.
  - **Fast Breakdown Style** — scannable bullet points for features & tech stack.
  - **Bold Hook / Result-First Style** — scroll-stopping opener focused on impact.
- **AI Best Pick Recommendation:** Analyzes your content and audience to highlight which of the 3 versions will perform best—and explains why.
- **Multimodal Image Support:** Upload, drag & drop, or press `Ctrl+V` to paste up to **5 screenshots or diagrams**. Gemini reads UI details and text directly from your images.
- **Unicode Bold Formatting:** Automatically converts highlighted hooks and key phrases into LinkedIn-safe Unicode bold (`𝘁𝗵𝗶𝘀`) so formatting stays bold when pasted onto LinkedIn.
- **5-Hook Swapper:** Click **Swap Hook** on any version to generate 5 fresh opening lines without rewriting the rest of the post.
- **LinkedIn Feed Preview:** Toggle between **Edit Mode** and **LinkedIn Preview** to see how your hook looks before the `...see more` fold.
- **First-Comment Link Separation:** Keeps GitHub/Demo URLs out of the main post body and formats them into a separate **First Comment** box.
- **Adjust & Regenerate:** Switch target length (**Short**, **Medium**, **Long**) or add custom feedback to generate 3 fresh versions anytime.
- **Local History & Session API Key:** Saves your last 15 generations in `localStorage` and supports both `.env` (`GEMINI_API_KEY`) and browser-session API keys.

---

## Tech Stack

- **Backend:** Node.js, Express
- **AI Engine:** Google Gemini (`@google/genai`, `gemini-3.5-flash-lite` with structured JSON schema)
- **Frontend:** Vanilla HTML, CSS (`Plus Jakarta Sans` + `Inter`), and JavaScript

---

## Run Locally

1. **Clone the repository**
   ```bash
   git clone https://github.com/srirammulukuntla11/postcraft-ai.git
   cd postcraft-ai
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Copy `.env.example` to `.env` and add your Gemini API key (or enter it in the UI under **Set API Key**):
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   PORT=3000
   ```

4. **Start the server**
   ```bash
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Project Structure

```text
linkedin-post-writer/
├── public/
│   ├── index.html      # 2-step UI (Content & Assets -> Generated Posts)
│   ├── styles.css      # Crisp Royal SaaS styling
│   └── app.js          # Client logic, preview mode, hook swapper, image upload, history
├── server.js           # Express server & Gemini structured-output endpoints (/api/generate, /api/hooks)
├── .env.example        # Environment variable template
└── package.json        # Dependencies and scripts
```
