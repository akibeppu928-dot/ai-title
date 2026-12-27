import { test } from "node:test";
import assert from "node:assert/strict";
import { addHistory, collect, parseHistory, parseInput, type Entry } from "./titles.ts";

const input = { theme: "梱包", reader: "新人", tone: "標準", maxLength: 32 };

test("入力の検査", () => {
  assert.deepEqual(parseInput({ ...input, theme: " 梱包 ", extra: 1 }), input);
  for (const bad of [null, { ...input, theme: " " }, { ...input, reader: "あ".repeat(101) }, { ...input, tone: "x" }, { ...input, maxLength: 99 }]) {
    assert.equal(parseInput(bad), null);
  }
});
test("表記ゆれも重複とみなす", () => {
  const out = collect([], ["梱包のコツ10選", "梱包の コツ１０選！", "【梱包】のコツ10選", "梱包の基本"], 32);
  assert.deepEqual(out, ["梱包のコツ10選", "梱包の基本"]);
});
test("文字数超えと空は除き、10個で止める", () => {
  assert.deepEqual(collect([], ["", "  ", "あ".repeat(33)], 32), []);
  const many = Array.from({ length: 15 }, (_, i) => `案${i}`);
  assert.equal(collect(["元の案"], many, 32).length, 10);
});
test("履歴は新しい順に20件", () => {
  let list: Entry[] = [];
  for (let i = 0; i < 25; i++) list = addHistory(list, { ...input, id: String(i), createdAt: i, titles: ["a"] });
  assert.equal(list.length, 20);
  assert.equal(list[0].id, "24");
});
test("壊れた保存データは空にする", () => {
  for (const bad of [null, "x", "{}", "[1]", '[{"id":"1"}]']) assert.deepEqual(parseHistory(bad), []);
});
