// 会議・テーマ発 リサーチレポートアプリ — サーバー（フェーズ1）
// Web検索なし・Geminiの知識のみでテーマ提案とレポート生成を行う。
import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { stripCodeFence, normalizeThemesResult } from "./lib.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = "gemini-2.5-flash";

app.use(express.json({ limit: "1mb" }));
app.use(express.static("public"));

// APIキーが無ければ起動時に気づけるようにしておく
if (!process.env.GEMINI_API_KEY) {
  console.warn("⚠  .env に GEMINI_API_KEY が設定されていません。/api 呼び出しはエラーになります。");
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Geminiにテキスト生成を依頼する共通関数
async function generate(systemInstruction, userText) {
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: userText,
    config: { systemInstruction },
  });
  return response.text ?? "";
}

// POST /api/themes — 入力から調査テーマ候補を3つ提案する
app.post("/api/themes", async (req, res) => {
  try {
    const { mode, text } = req.body ?? {};
    if (!text || !text.trim()) {
      return res.status(400).json({ error: "入力テキストが空です。" });
    }

    const systemInstruction = `あなたは優秀な調査ディレクターです。ユーザーの入力から、調査価値の高いテーマ候補を必ず3つ提案してください。
- modeが "transcript"（会議の文字起こし）の場合は、先に「決定事項」「タスク」「未確認事項」を箇条書きで整理してから、テーマ候補を出してください。
- modeが "theme"（調査テーマ直接入力）の場合は、summary は null にしてください。
- 出力は JSON のみ。前置き・説明文・コードフェンス（\`\`\`）は一切書かないこと。
- JSONの形式は必ず次の通り：
{"summary": {"decisions": ["..."], "tasks": ["..."], "open_questions": ["..."]} または null, "themes": [{"title": "...", "reason": "..."}, {"title": "...", "reason": "..."}, {"title": "...", "reason": "..."}]}
- reason は「なぜこのテーマを調べる価値があるか」を1〜2文で書くこと。`;

    const userText = `mode: ${mode === "transcript" ? "transcript" : "theme"}\n\n入力テキスト:\n${text}`;

    const raw = await generate(systemInstruction, userText);
    const cleaned = stripCodeFence(raw);

    let data;
    try {
      data = JSON.parse(cleaned);
    } catch {
      return res.status(502).json({ error: "AIの応答を解析できませんでした。もう一度お試しください。" });
    }

    // 形を最低限そろえる
    res.json(normalizeThemesResult(data));
  } catch (err) {
    console.error("[/api/themes]", err);
    res.status(500).json({ error: "テーマ候補の生成中にエラーが発生しました。時間をおいて再度お試しください。" });
  }
});

// POST /api/research — 選ばれたテーマについて6セクションのレポートを生成する
app.post("/api/research", async (req, res) => {
  try {
    const { theme, context } = req.body ?? {};
    if (!theme || !theme.trim()) {
      return res.status(400).json({ error: "調査テーマが指定されていません。" });
    }

    const systemInstruction = `あなたは信頼される調査アナリストです。指定された調査テーマについて、日本語のMarkdownレポートを作成してください。
必ず次の6セクションを、この見出し・この順番で作成すること：

## 1. 結論
（3行以内で要点をまとめる）

## 2. 事実
（確かだと言える事実を箇条書き）

## 3. 出典URL
（※フェーズ2で検索接地を追加予定）

## 4. 解釈
（あなたの分析・考察。事実とは明確に区別して書く）

## 5. 未確認
（確証が持てない点、調査が必要な点を箇条書き）

## 6. 次のアクション
（具体的な次の一手を3つ以内で）

重要なルール：
- 知らないこと・確証のないことは推測で「事実」に書かず、必ず「未確認」に入れること。
- フェーズ1ではWeb検索を行わないため、「3. 出典URL」には「※フェーズ2で検索接地を追加予定」とだけ書くこと。
- Markdownのみを出力し、前置きや締めの挨拶は書かないこと。
- 全体を簡潔にまとめること。各箇条書きは1〜2文まで、各セクションは要点のみ。冗長な言い回し・重複は避け、意味が伝わる最小限の分量にすること。`;

    const userText = `調査テーマ: ${theme}\n\n元の入力（参考コンテキスト）:\n${context ?? "（なし）"}`;

    const report = await generate(systemInstruction, userText);
    res.json({ report: report.trim() });
  } catch (err) {
    console.error("[/api/research]", err);
    res.status(500).json({ error: "レポートの生成中にエラーが発生しました。時間をおいて再度お試しください。" });
  }
});

app.listen(PORT, () => {
  console.log(`✅ サーバー起動: http://localhost:${PORT}`);
});
