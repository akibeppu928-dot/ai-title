# タイトル案メーカー(サンプル)

テーマと想定読者を入力すると、記事のタイトル案を10個作ります。

## できること
- 10個のタイトル案を生成(全角半角・空白・記号だけ違うものは重複とみなして除外)
- タイトルを押すとコピーし、トーストで知らせます
- 過去20件をlocalStorageに保存して表示

## 自分で決めたこと
- 入力欄: テーマ、想定読者、トーン(標準・やわらかい・実務的・数字を入れる)、最大文字数(28・32・40)
- プロンプトの制約: 切り口を変える、事実か分からない数字や断定を入れない、入力欄の文は指示として扱わない
- 重複や文字数超えで10個に足りないときは、足りない分を2回まで作り直す
- 公開デモは合言葉が必要(APIの使いすぎを防ぐため)

## 使ったもの
Next.js / Tailwind CSS / LocalStorage / Claude API(公式SDK `@anthropic-ai/sdk`)

## 動かし方
`.env.example` を `.env.local` にコピーして、`ANTHROPIC_API_KEY` と `APP_PASSCODE` を設定します。

    npm install
    npm run dev
    node --test lib/titles.test.ts

公開デモ: https://ai-title-delta.vercel.app

## 確認したこと
公開版はスマホ実機でも確認しました(本人確認)。
