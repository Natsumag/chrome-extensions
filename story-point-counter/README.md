# Jira Story Point Counter

- Jira のバックログページを開いた状態でポップアップを起動すると、スプリント毎のストーリーポイント合計と正味 SP を集計・表示する Chrome 拡張機能。

## 機能

- スプリントの SP 合計を自動集計
  - 「ビジネスタスク」「Backlog」を含むスプリントは集計から除外
- 着手済み SP を入力フィールドで除外し、正味 SP を即時計算
- 入力値は `chrome.storage.local` に自動保存（次回起動時に復元）

## 技術スタック

| 項目 | 内容 |
|------|------|
| 言語 | TypeScript |
| ビルド | esbuild |
| 対象ブラウザ | Chrome (Manifest V3) |

## ディレクトリ構成

```
chrome-extensions/
└── story-point-counter/
    ├── src/
    │   ├── constants.ts  # 共有定数
    │   ├── content.ts    # Jira REST API でデータ取得
    │   └── popup.ts      # ポップアップ UI のロジック
    ├── public/
    │   ├── manifest.json
    │   ├── popup.html
    │   └── popup.css
    ├── dist/             # ビルド成果物（Chrome に読み込ませるディレクトリ）
    ├── build.mjs
    ├── eslint.config.mjs
    ├── package.json
    ├── tsconfig.json
    ├── .env
    └── .env.example
```

## セットアップ

```bash
cp .env.example .env
```

`.env` を編集して環境変数を設定する。

| 変数名 | 説明 |
|--------|------|
| `JIRA_SP_FIELD` | JiraのストーリーポイントカスタムフィールドID（例: `customfield_xxxxx`） |

```bash
npm install
```

## Chrome への読み込み方

1. `npm run build` を実行
2. Chrome で `chrome://extensions` を開く
3. 右上の「デベロッパーモード」を有効にする
4. 「パッケージ化されていない拡張機能を読み込む」をクリック
5. `dist/` ディレクトリを選択

## 使い方

1. Jira Cloud のバックログページ（`*.atlassian.net/jira/software/.../backlog`）を開く
2. Chrome ツールバーの拡張機能アイコンをクリック
3. スプリントごとの SP が自動集計される
4. 「着手分 SP（除外）」欄に着手済みの SP を入力（`30+10` のように `+` 区切りで合算可）
5. 「再集計」ボタンで最新データを再取得
