// テストしやすいように、外部APIに依存しない純粋な処理をここにまとめる。
// server.js からも、tests からも読み込んで使う。

// Geminiの出力に ```json ... ``` フェンスが混ざる場合があるので取り除く
export function stripCodeFence(text) {
  return String(text ?? "")
    .replace(/^\s*```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();
}

// /api/themes の返却データを、想定した形に最低限そろえる（themesは最大3件）
export function normalizeThemesResult(data) {
  const obj = data ?? {};
  return {
    summary: obj.summary ?? null,
    themes: Array.isArray(obj.themes) ? obj.themes.slice(0, 3) : [],
  };
}
