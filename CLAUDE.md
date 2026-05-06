# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Goal

モダンで先進的な UI/UX のぷよぷよ（落ちものパズルゲーム）アプリ。

## Commands

```bash
npm run dev      # 開発サーバー起動 (http://localhost:3000)
npm run build    # プロダクションビルド
npm run start    # プロダクションサーバー起動
npm run lint     # ESLint 実行
```

## Important: This Next.js Version Has Breaking Changes

This project uses **Next.js 16.2.4** with **React 19** — APIs and conventions differ from older versions in training data. **Before writing any Next.js-specific code, read the relevant guide in `node_modules/next/dist/docs/`.** Heed deprecation notices.

Key docs:
- `node_modules/next/dist/docs/01-app/01-getting-started/` — routing, layouts, server/client components, data fetching
- `node_modules/next/dist/docs/01-app/03-api-reference/` — file conventions, directives, functions

## Architecture

**Stack**: Next.js 16 App Router / React 19 / TypeScript 5 / Tailwind CSS 4 / ESLint 9

All routes live under `app/`. The root layout is `app/layout.tsx` (uses Geist fonts). Pages and layouts are **Server Components by default** — add `'use client'` only when state, event handlers, lifecycle hooks, or browser APIs are needed (game logic and input handling will require it).

Tailwind CSS v4 is configured via `postcss.config.mjs` with `@tailwindcss/postcss`. There is no `tailwind.config.*` file — v4 uses CSS-based configuration in `app/globals.css`.

Route groups `(group)` and private folders `_folder` can be used to organize code without affecting URLs.

---

## 要件定義

### ゲーム概要

6列×12行のボードに2個セットのぷよ（ツモ）を落とし、同色4個以上が隣接すると消える落ちものパズルゲーム。連鎖（チェーン）が得点とゲームの核心。

### ゲームルール

| 項目 | 仕様 |
|------|------|
| ボードサイズ | 6列 × 12行（上部に非表示の1行バッファあり） |
| ぷよの色数 | 4色（赤・緑・青・黄）+ おじゃまぷよ |
| ツモ | 2個1組（軸ぷよ＋子ぷよ）が列3・4に出現 |
| 消去条件 | 同色4個以上が上下左右に連結 |
| 連鎖 | 消去後に落下 → 再消去を繰り返す。最大連鎖数に上限なし |
| おじゃまぷよ | 同色接続では消えない。隣接した色ぷよが消えると一緒に消える |
| ゲームオーバー | 出現位置（3列目上部）にぷよが積み重なった場合 |

### 操作仕様

**キーボード**

| キー | 操作 |
|------|------|
| `←` / `→` | 左右移動 |
| `↑` | 時計回り回転 |
| `Z` | 反時計回り回転 |
| `↓` | ソフトドロップ（加速落下） |
| `Space` | ハードドロップ（即落下） |

**タッチ（モバイル）**

| ジェスチャー | 操作 |
|-------------|------|
| スワイプ左右 | 左右移動 |
| タップ左半分 / 右半分 | 左/右回転 |
| スワイプ下 | ソフトドロップ |
| フリック下 | ハードドロップ |

### スコア計算

```
連鎖ボーナス = 連鎖数に応じた倍率（1連鎖=0, 2連鎖=8, 3連鎖=16, 4連鎖=32, ...）
色ボーナス   = 同時に消した色数に応じた加算
消去得点     = 消したぷよ数 × (10 + 連鎖ボーナス + 色ボーナス)
```

レベルは一定得点ごとに上昇し、落下速度が増加する。

### ゲームモード

- **エンドレスモード**: ゲームオーバーまで続けてハイスコアを狙う（初期実装対象）
- **タイムアタックモード**: 制限時間内のスコア競争（将来拡張）
- **対戦モード**: おじゃまぷよを相手に送るCPU/ローカル対戦（将来拡張）

### UI/UX 要件

**画面構成**

```
┌──────────────────────────────────┐
│  [ネクスト]   [ゲームボード]   [スコア] │
│  次のツモ2種  6×12グリッド    現在点数 │
│             ゴーストぷよ表示   レベル  │
│                               連鎖数  │
└──────────────────────────────────┘
```

**アニメーション・エフェクト（モダンUI の核心）**

- ぷよの落下・着地にスプリング物理アニメーション
- 消去時にパーティクルエフェクト（色に対応したグロー）
- 連鎖発生時に画面揺れ（shake）＋連鎖数フロートテキスト
- ゴーストぷよ（落下先のプレビュー）表示
- ぷよに目のキャラクターアニメーション（アイドル・驚き・消去）
- レベルアップ演出

**視覚デザイン**

- ダークテーマをベース。ボードにグラスモーフィズム / ネオン発光演出
- ぷよは円形グラデーション＋光沢ハイライト
- レスポンシブ：デスクトップ（横並びレイアウト）/ モバイル（縦並び＋タッチボタン）

### 技術実装方針

- ゲームロジック（ボード状態・物理・連鎖計算）は純粋な TypeScript クラス／関数で実装し、React と分離する（`app/_lib/game/` 以下）
- ゲームループは `useGameLoop` カスタムフックで `requestAnimationFrame` を管理
- ボード描画は `<canvas>` または CSS Grid + Tailwind のいずれかで実装（パフォーマンス優先なら canvas）
- アニメーションは CSS アニメーション / Framer Motion を検討
- 状態管理は React `useState` / `useReducer` で完結させ、外部ライブラリは不要な範囲で避ける
- ハイスコアは `localStorage` に保存
