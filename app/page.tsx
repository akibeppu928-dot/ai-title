"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { FIELD_MAX, LENGTHS, TONES, addHistory, parseHistory, type Entry } from "@/lib/titles";

const KEY = "ai-title-history";
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  window.addEventListener("storage", f);
  return () => {
    listeners.delete(f);
    window.removeEventListener("storage", f);
  };
};
function readRaw() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
function save(list: Entry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    listeners.forEach((f) => f());
    return true;
  } catch {
    return false;
  }
}

const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base";

export default function Page() {
  const [theme, setTheme] = useState("");
  const [reader, setReader] = useState("");
  const [tone, setTone] = useState<string>(TONES[0]);
  const [maxLength, setMaxLength] = useState<number>(32);
  const [passcode, setPasscode] = useState("");
  const [result, setResult] = useState<Entry | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const history = useMemo(() => parseHistory(raw), [raw]);

  function notify(message: string) {
    clearTimeout(timer.current);
    setToast(message);
    timer.current = setTimeout(() => setToast(""), 2000);
  }

  async function copy(title: string) {
    try {
      await navigator.clipboard.writeText(title);
      notify("コピーしました");
    } catch {
      notify("コピーできませんでした");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const input = { theme: theme.trim(), reader: reader.trim(), tone, maxLength };
    try {
      const res = await fetch("/api/titles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, passcode }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.titles) throw new Error(data?.message ?? "作成に失敗しました。");
      const entry: Entry = { ...input, id: crypto.randomUUID(), createdAt: Date.now(), titles: data.titles };
      setResult(entry);
      if (!save(addHistory(parseHistory(readRaw()), entry))) setError("このブラウザには履歴を保存できませんでした。");
    } catch (err) {
      setError(err instanceof TypeError ? "通信できませんでした。" : (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 p-4 pb-20">
      <header>
        <h1 className="text-lg font-bold">タイトル案メーカー(サンプル)</h1>
        <p className="text-sm text-slate-500">記事のタイトル案を10個作ります。個人情報は入力しないでください。</p>
      </header>

      <form onSubmit={submit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <label className="block text-sm">
          テーマ
          <input required maxLength={FIELD_MAX} value={theme} onChange={(e) => setTheme(e.target.value)} placeholder="例: 出荷ミスを減らす方法" className={field} />
        </label>
        <label className="block text-sm">
          想定読者
          <input required maxLength={FIELD_MAX} value={reader} onChange={(e) => setReader(e.target.value)} placeholder="例: 倉庫の新人担当者" className={field} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            トーン
            <select value={tone} onChange={(e) => setTone(e.target.value)} className={field}>
              {TONES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            最大文字数
            <select value={maxLength} onChange={(e) => setMaxLength(Number(e.target.value))} className={field}>
              {LENGTHS.map((n) => (
                <option key={n} value={n}>{`${n}文字`}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-sm">
          合言葉
          <input type="password" autoComplete="off" value={passcode} onChange={(e) => setPasscode(e.target.value)} className={field} />
        </label>
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-3 text-white disabled:opacity-40">
          {busy ? "作成中…" : "タイトル案を作る"}
        </button>
        <p role="alert" className="text-sm text-red-700 empty:hidden">{error}</p>
      </form>

      {result && (
        <section aria-label="作成結果">
          <h2 className="mb-2 font-bold">タイトル案(押すとコピー)</h2>
          {result.tone === "数字を入れる" && (
            <p className="mb-2 text-sm text-slate-600"><span className="inline-block">数字が入った案を使うときは、</span><span className="inline-block">記事の中身もその数に</span><span className="inline-block">合わせてください。</span></p>
          )}
          <Titles titles={result.titles} onCopy={copy} />
        </section>
      )}

      <section aria-label="履歴">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-bold">履歴({history.length}/20件)</h2>
          {history.length > 0 && (
            <button type="button" onClick={() => save([])} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              履歴を消す
            </button>
          )}
        </div>
        {history.length === 0 && <p className="text-sm text-slate-500">まだありません。このブラウザの中に保存します。</p>}
        <div className="space-y-2">
          {history.map((h) => (
            <details key={h.id} className="rounded-xl border border-slate-200 bg-white p-3">
              <summary className="cursor-pointer break-words text-sm">
                {h.theme}
                <span className="block text-xs text-slate-500">
                  {new Date(h.createdAt).toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })} / 読者: {h.reader} / {h.tone}
                </span>
              </summary>
              <div className="mt-2">
                <Titles titles={h.titles} onCopy={copy} />
              </div>
            </details>
          ))}
        </div>
      </section>

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-4 flex justify-center">
        {toast && <p className="rounded-full bg-slate-900 px-5 py-2 text-sm text-white">{toast}</p>}
      </div>
    </main>
  );
}

function Titles({ titles, onCopy }: { titles: string[]; onCopy: (title: string) => void }) {
  return (
    <ol className="space-y-2">
      {titles.map((t) => (
        <li key={t}>
          <button type="button" onClick={() => onCopy(t)} className="w-full break-words rounded-lg border border-slate-200 bg-white px-3 py-3 text-left hover:bg-slate-100">
            {t}
          </button>
        </li>
      ))}
    </ol>
  );
}
