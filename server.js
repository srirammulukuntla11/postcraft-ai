import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '25mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    analysis: {
      type: Type.OBJECT,
      properties: {
        topicType: {
          type: Type.STRING,
          description: 'Short label for the post type, e.g. Project Launch, Personal Story, Tech Breakdown, Career Milestone.'
        },
        keyTakeaway: {
          type: Type.STRING,
          description: 'One concise sentence summarizing the core value of the user input.'
        }
      },
      required: ['topicType', 'keyTakeaway']
    },
    versions: {
      type: Type.ARRAY,
      description: 'Exactly 3 distinct high-reach LinkedIn post versions.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.INTEGER, description: '1, 2, or 3' },
          styleName: {
            type: Type.STRING,
            description: 'e.g. Story / Journey, Fast Breakdown, or Bold Hook / Result-First'
          },
          bestFor: {
            type: Type.STRING,
            description: 'Short phrase describing when this style works well.'
          },
          content: {
            type: Type.STRING,
            description: 'Full ready-to-post LinkedIn text including hook, short scannable lines, value, CTA question, and 3-5 hashtags at the bottom. Do NOT put external URLs in this field.'
          }
        },
        required: ['id', 'styleName', 'bestFor', 'content']
      }
    },
    recommendedId: {
      type: Type.INTEGER,
      description: 'The id (1, 2, or 3) of the single best version recommended for maximum reach based on the user content.'
    },
    recommendationReason: {
      type: Type.STRING,
      description: '1-2 simple, clear sentences explaining why the recommended version fits this specific content and audience best.'
    },
    firstComment: {
      type: Type.STRING,
      description: 'A clean, ready-to-paste first comment containing all provided links (GitHub, Live Demo, etc.) formatted nicely. Empty string if no links were provided.'
    }
  },
  required: ['analysis', 'versions', 'recommendedId', 'recommendationReason', 'firstComment']
};

function buildPrompt({ rawInfo, links, audience, goal, length, feedback, imageCount }) {
  const lengthGuide = {
    short: 'Target length per post: SHORT & PUNCHY (around 600 to 800 characters).',
    medium: 'Target length per post: MEDIUM / BALANCED (around 900 to 1,300 characters) with slightly more context and detail.',
    long: 'Target length per post: DETAILED / LONG-FORM (around 1,400 to 1,900 characters) with deeper storytelling, clear problem/solution detail, and key takeaways.'
  }[length] || '';

  return `You are an expert LinkedIn growth strategist and copywriter.
Analyze the user's raw information${imageCount ? ` and the ${imageCount} attached image(s)` : ''} and generate the TOP 3 high-reach LinkedIn post versions, then recommend which 1 of the 3 is the best fit for this specific content.

USER INPUT:
- Raw Info & Notes:
${rawInfo}

- Attached Images:
${imageCount ? `${imageCount} image(s) attached. Inspect every image carefully for UI features, metrics, diagrams, text, or context, and weave those insights naturally into the posts (you can also reference the visual if appropriate, e.g. "Check out the flow in the screenshot 👇").` : 'None'}

- Links (GitHub, Live Demo, etc.):
${links || 'None provided'}

- Target Audience:
${audience || 'General tech / professional network'}

- Post Goal:
${goal || 'Maximum reach, engagement, and profile/project clicks'}
${lengthGuide ? `\n- Length Preference:\n${lengthGuide}` : ''}${feedback ? `\n- User Adjustment Request (MUST follow this):\n${feedback}` : ''}

STRICT LINKEDIN HIGH-REACH RULES:
1. Hook (First 1-2 lines): Must stop scrolling and make people click "...see more". Never start with "I'm excited to announce".
2. Readability: Use short sentences, plenty of white space (blank lines), and bullet points (• or →) where helpful. No walls of text.
3. No External Links in Post Body: Never place URLs inside the main post "content". If links were provided, mention naturally at the end of the post (e.g. "Links to GitHub & Live Demo in the comments 👇") and put the actual formatted links into "firstComment".
4. Call to Action (CTA): End every post with a simple, easy-to-answer question to drive comments.
5. Hashtags: Include 3 to 5 relevant hashtags at the very bottom of each post.
6. Bold Emphasis: Wrap the main hook (first 1-2 lines) and 2-4 key phrases, features, or metrics per post in **double asterisks** (e.g., **like this**) so they stand out. Keep it tasteful—do not bold entire paragraphs.

THE 3 VERSIONS MUST BE DISTINCT:
- Version 1: Story / Journey Style (personal, relatable, problem -> struggle/insight -> solution).
- Version 2: Fast Breakdown Style (punchy hook + clean scannable bullet points of features, tech, or lessons).
- Version 3: Bold Hook / Result-First Style (attention-grabbing opener focused on the biggest impact or a contrarian/surprising insight).

RECOMMENDATION RULE:
Evaluate the user's actual content, tone, and audience, then pick the single strongest version (recommendedId: 1, 2, or 3) and explain why in 1-2 simple sentences (recommendationReason).`;
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    hasEnvKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here')
  });
});

app.post('/api/generate', async (req, res) => {
  try {
    const { rawInfo, links, audience, goal, apiKey, length, feedback, images } = req.body || {};

    if (!rawInfo || !rawInfo.trim()) {
      return res.status(400).json({ error: 'Please paste your project info or post notes first.' });
    }

    const activeKey = (apiKey && apiKey.trim()) || process.env.GEMINI_API_KEY?.trim();
    if (!activeKey || activeKey === 'your_gemini_api_key_here') {
      return res.status(400).json({
        error: 'Gemini API key is missing. Add GEMINI_API_KEY to your .env file or paste it in the API Key field.'
      });
    }

    const safeImages = Array.isArray(images)
      ? images.filter((img) => img && img.mimeType && img.data).slice(0, 5)
      : [];

    const promptText = buildPrompt({
      rawInfo: rawInfo.trim(),
      links: links?.trim(),
      audience: audience?.trim(),
      goal: goal?.trim(),
      length: length?.trim(),
      feedback: feedback?.trim(),
      imageCount: safeImages.length
    });

    const contents = [
      promptText,
      ...safeImages.map((img) => ({
        inlineData: {
          mimeType: img.mimeType,
          data: img.data
        }
      }))
    ];

    const ai = new GoogleGenAI({ apiKey: activeKey });

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents,
      config: {
        responseMimeType: 'application/json',
        responseSchema,
        temperature: 0.75
      }
    });

    const parsed = JSON.parse(response.text);
    return res.json(parsed);
  } catch (err) {
    console.error('Generation error:', err);
    const message = err?.message || 'Failed to generate posts. Please check your Gemini API key and try again.';
    return res.status(500).json({ error: message });
  }
});

const hooksSchema = {
  type: Type.OBJECT,
  properties: {
    hooks: {
      type: Type.ARRAY,
      description: 'Exactly 5 distinct, scroll-stopping LinkedIn opening hooks (1-2 short lines each).',
      items: { type: Type.STRING }
    }
  },
  required: ['hooks']
};

app.post('/api/hooks', async (req, res) => {
  try {
    const { postContent, rawInfo, apiKey } = req.body || {};

    if (!postContent || !postContent.trim()) {
      return res.status(400).json({ error: 'Post content is required to generate hooks.' });
    }

    const activeKey = (apiKey && apiKey.trim()) || process.env.GEMINI_API_KEY?.trim();
    if (!activeKey || activeKey === 'your_gemini_api_key_here') {
      return res.status(400).json({
        error: 'Gemini API key is missing. Add GEMINI_API_KEY to .env or paste it in API Settings.'
      });
    }

    const ai = new GoogleGenAI({ apiKey: activeKey });
    const prompt = `You are a LinkedIn copywriting expert.
Generate 5 completely different, scroll-stopping opening hooks (1-2 short lines each) for the LinkedIn post below.
Each hook should make people click "...see more". Never start with "I'm excited to announce".
Wrap the strongest phrase in **double asterisks** so it stands out.

POST CONTENT:
${postContent.trim()}

${rawInfo ? `EXTRA CONTEXT:\n${rawInfo.trim()}` : ''}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: hooksSchema,
        temperature: 0.9
      }
    });

    const parsed = JSON.parse(response.text);
    return res.json(parsed);
  } catch (err) {
    console.error('Hook generation error:', err);
    return res.status(500).json({ error: err?.message || 'Failed to generate hooks.' });
  }
});

app.listen(PORT, () => {
  console.log(`LinkedIn Post Writer running at http://localhost:${PORT}`);
});
