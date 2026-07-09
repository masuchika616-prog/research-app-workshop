// 追加パッケージなしで動く。実行: npm test （= node --test）
import test from "node:test";
import assert from "node:assert/strict";
import { stripCodeFence, normalizeThemesResult } from "../lib.js";

test("stripCodeFence: ```json フェンスを取り除く", () => {
  const input = '```json\n{"a":1}\n```';
  assert.equal(stripCodeFence(input), '{"a":1}');
});

test("stripCodeFence: 言語指定なしのフェンスも取り除く", () => {
  assert.equal(stripCodeFence("```\nhello\n```"), "hello");
});

test("stripCodeFence: フェンスが無ければそのまま（前後の空白は除去）", () => {
  assert.equal(stripCodeFence("  plain text  "), "plain text");
});

test("stripCodeFence: null/undefined でも落ちない", () => {
  assert.equal(stripCodeFence(null), "");
  assert.equal(stripCodeFence(undefined), "");
});

test("normalizeThemesResult: themes は最大3件に絞る", () => {
  const data = { summary: null, themes: [1, 2, 3, 4, 5].map((n) => ({ title: "t" + n, reason: "r" })) };
  const out = normalizeThemesResult(data);
  assert.equal(out.themes.length, 3);
});

test("normalizeThemesResult: themes が配列でなければ空配列にする", () => {
  const out = normalizeThemesResult({ summary: null, themes: "こわれたデータ" });
  assert.deepEqual(out.themes, []);
});

test("normalizeThemesResult: summary が無ければ null", () => {
  const out = normalizeThemesResult({ themes: [] });
  assert.equal(out.summary, null);
});

test("normalizeThemesResult: 入力が空でも落ちない", () => {
  const out = normalizeThemesResult(undefined);
  assert.deepEqual(out, { summary: null, themes: [] });
});
