const express = require("express");
const Kuroshiro = require("kuroshiro").default;
const KuromojiAnalyzer = require("kuroshiro-analyzer-kuromoji");

const app = express();
app.use(express.json());

let kuroshiro;

async function init() {
  kuroshiro = new Kuroshiro();
  await kuroshiro.init(new KuromojiAnalyzer());
  console.log("Kuroshiro initialized");
}

// Health check
app.get("/", (req, res) => {
  res.json({ status: "ok", service: "romaji-api" });
});

// POST: Convert to romaji
app.post("/romaji", async (req, res) => {
  try {
    const { text, mode = "spaced", romajiSystem = "hepburn" } = req.body;

    if (!text) return res.status(400).json({ error: "text is required" });
    if (!["normal", "spaced", "okurigana", "furigana"].includes(mode)) {
      return res.status(400).json({ error: "mode must be normal, spaced, okurigana, or furigana" });
    }
    if (!["hepburn", "nippon", "passport"].includes(romajiSystem)) {
      return res.status(400).json({ error: "romajiSystem must be hepburn, nippon, or passport" });
    }

    const result = await kuroshiro.convert(text, {
      to: "romaji",
      mode,
      romajiSystem
    });

    res.json({ result, original: text, mode, romajiSystem });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET: Convert to romaji
app.get("/romaji", async (req, res) => {
  try {
    const { text, mode = "spaced", romajiSystem = "hepburn" } = req.query;
    if (!text) return res.status(400).json({ error: "text query parameter is required" });

    const result = await kuroshiro.convert(text, {
      to: "romaji",
      mode,
      romajiSystem
    });

    res.json({ result, original: text, mode, romajiSystem });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST: Batch convert
app.post("/romaji/batch", async (req, res) => {
  try {
    const { texts, mode = "spaced", romajiSystem = "hepburn" } = req.body;
    if (!texts || !Array.isArray(texts)) return res.status(400).json({ error: "texts array is required" });
    if (texts.length > 100) return res.status(400).json({ error: "Maximum 100 texts per batch" });

    const results = await Promise.all(
      texts.map(async (text) => ({
        result: await kuroshiro.convert(text, { to: "romaji", mode, romajiSystem }),
        original: text
      }))
    );

    res.json({ results, mode, romajiSystem });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;

init().then(() => {
  app.listen(PORT, () => console.log(`Romaji API running on port ${PORT}`));
});
