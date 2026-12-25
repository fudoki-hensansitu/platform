# platform

風土記や補助金など、fudoki-hensansitu のサービスに共通するアカウントの頁。Cloudflare Worker を1つ作り `platform.fudoki.dev` で出す。持つ機能は Google ログインと、API キーの発行・一覧・失効で、どちらも WorkOS（AuthKit と、user scope の API Keys widget）に任せる。API と MCP の回数は WorkOS の organization ごとに platform の D1 で数え、使用量の頁で見せる。月の上限はどの組織も同じで、API と MCP で分け合う。退会は WorkOS の利用者削除で行う。fudoki 以外のサービスのキーも同じ頁で発行するので、fudoki とは別の repo にしている。platform は repo とドメインの名前で、利用者向けには「風土記」と書く。

設計の正本は home の wiki の[公開 API の認証](https://github.com/fudoki-hensansitu/home/blob/main/wiki/product/public-api-auth.md)。

## ディレクトリ構造

```
.
├── pages/           # 頁（React）。ログイン前の案内、API キー（API Keys widget）、使用量、アカウント（退会）
├── components/      # 左の sidebar の枠（app-shell）と shadcn/ui の部品（ui/）
├── hooks/           # shadcn/ui の部品が使う hook
├── routes/          # Void の route。ログイン（/login・/callback）・/logout・/account/delete・/widget-token
├── middleware/      # 全応答の header（CSP・iframe に埋めさせない・検索に載せない）と、ログインが要る道の検査
├── lib/             # WorkOS の client とセッションの cookie（__Host-）・POST の Origin の検査・API キーと MCP の token の確認（答えは verdict.ts が5分覚える）・利用者の organization を引く、無ければ作る処理。回数は usage/ が domain（月の上限と区切り）・repository（D1。上限の中なら足す1文）・usecase（RPC の口が呼ぶ）に分けて持つ
├── db/              # D1 の表（schema.ts）と migration（`bunx void db generate` で作る）
├── worker.exports.ts # fudoki-api が service binding の RPC で呼ぶ口。Usage（`countCall` が API キーか MCP の token を確かめて1回数え、`refundCall` が取り消す。`verifyAccessToken` は token を確かめるだけ。メソッド名と結果の `code` は AIP の形にそろえる）と ApiKeys（キーの確認だけ。Usage への切り替えが済んだら消す）。外の URL を持たないので共有の secret は要らない
├── env.ts           # WorkOS の値の schema（値は fnox と Void の secret）。`WORKOS_AUTHKIT_ISSUER`（token の発行元）か `MCP_RESOURCE`（token の宛先）が無い間は、MCP の token だけを UNAVAILABLE で断る
├── void.config.ts   # Worker 名（platform）と公開先（本番は platform.fudoki.dev の Custom Domain、preview は workers.dev）、D1（本番は platform-prod、preview は platform-preview）
└── vite.config.ts
```

## セットアップ

ツールは mise で管理している。

```bash
mise install
mise exec -- bun install
mise exec -- bun run dev     # vite dev
mise exec -- bun run lint:md # md は1本2000字まで（コードブロックと URL を除き、半角は0.5字）
mise exec -- bun run check   # 型検査
mise exec -- bun run test    # unit テスト（bun test）
mise exec -- bun run deploy  # 本番へ。main に merge すると deploy workflow も同じことをする
```

依存は exact ピン留めにし、公開から7日未満の版は `bunfig.toml`（`minimumReleaseAge`）で解決から外す。セキュリティ修正は cooldown の例外として直ちに入れ、例外を解除できる日時を PR 本文に書く。

## secret

- 手元で使う secret は root の `fnox.toml` に age で暗号化して commit する（[fnox](https://fnox.jdx.dev/)）。鍵は platform 専用にし、個人の age 鍵を recipient に入れない。鍵の作り方・メンバーや agent の追加・値の登録と rotate は home repo（`fudoki-hensansitu/home`）の secrets skill に従う
- repo は public なので、secret だけでなく WorkOS の organization ID・permission 名・client ID などの設定値も平文では tracked なファイルに入れない。実行時に env（Worker の secret・var）で受ける
- `fnox.toml` には preview（staging）の WorkOS の値だけを入れる。本番の key・client secret は入れず、Cloudflare の Worker secret に置く。WorkOS のアカウント・環境・secret は yuito が持つ
- deploy workflow は GitHub secret の `CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID` で Cloudflare に出す。Worker secret は deploy で消えない
- PR ごとに deploy-preview workflow が Worker Preview を workers.dev（`https://pr-<番号>-platform.<subdomain>.workers.dev`）に出して PR に URL を comment し、閉じたら消す。preview は Cloudflare Access（platform previews）の内側にある。preview の secret は本番と別で、Previews の base config に staging の値を置く（`bunx wrangler preview base-config secret put <名前> --worker-name platform`）

## 技術スタック

- Bun + TypeScript
- [Void](https://void.cloud)（Cloudflare Worker `platform`）。`void.lock.json` は Void が生成したら commit する
- WorkOS AuthKit（`@workos-inc/node`、セッションは封じた cookie）・API Keys widget（`@workos-inc/widgets`、user scope）
- Void の pages（`@void/react`）
- Tailwind CSS v4 と shadcn/ui（base-nova、Base UI）。色・角丸・文字は fudoki の DESIGN.md の値を `pages/index.css` に置く。`@radix-ui/themes` は API Keys widget の peer dependency なので、widget の頁でだけ読む

## Skills

- Void でアプリを作る・CLI を使うとき → `.agents/skills/void/`（`voidzero-dev/void` から skillctrl で取得。取得元と hash は `skills-lock.json`・`.agents/skillctrl/`）。Claude Code へは `.claude/skills/` の相対 symlink で渡す
- WorkOS（AuthKit・API キー・セッション）を触るとき → `.agents/skills/workos/`、API Keys widget を触るとき → `.agents/skills/workos-widgets/`（どちらも `workos/skills` から skillctrl で取得。取得元と hash は同上、license は `THIRD_PARTY_NOTICES.md`）
