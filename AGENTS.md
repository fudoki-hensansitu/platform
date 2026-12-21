# platform

風土記や補助金など、fudoki-hensansitu のサービスに共通するアカウントの頁。Cloudflare Worker を1つ作り `platform.fudoki.dev` で出す。持つ機能は Google ログインと、API キーの発行・一覧・失効で、どちらも WorkOS（AuthKit と、user scope の API Keys widget）に任せる。退会は WorkOS の利用者削除で行う。fudoki 以外のサービスのキーも同じ頁で発行するので、fudoki とは別の repo にしている。platform は repo とドメインの名前で、利用者向けには「風土記」と書く。

設計の正本は home の wiki の[公開 API の認証](https://github.com/fudoki-hensansitu/home/blob/main/wiki/product/public-api-auth.md)。

## ディレクトリ構造

```
.
├── pages/           # 頁（React）。ログイン前の案内、API キー（API Keys widget）、アカウント（退会）
├── components/      # 左の sidebar の枠（app-shell）と shadcn/ui の部品（ui/）
├── hooks/           # shadcn/ui の部品が使う hook
├── routes/          # Void の route。ログイン（/login・/callback）・/logout・/account/delete・/widget-token と、fudoki-api が service binding で呼ぶ /internal/api-keys/verify
├── middleware/      # 全応答の header（CSP・iframe に埋めさせない・検索に載せない）と、ログインが要る道の検査
├── lib/             # WorkOS の client とセッションの cookie（__Host-）・POST の Origin の検査
├── env.ts           # WorkOS の値の schema（値は fnox と Void の secret）
├── void.config.ts   # Worker 名（platform）と公開先（本番は platform.fudoki.dev の Custom Domain、preview は workers.dev）
└── vite.config.ts
```

## セットアップ

ツールは mise で管理している。

```bash
mise install
mise exec -- bun install
mise exec -- bun run dev     # vite dev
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
- `PLATFORM_INTERNAL_SECRET` は fudoki-api（Worker）が `/internal/api-keys/verify` を呼ぶときに `x-internal-secret` header で送る共有の値。platform と fudoki-api の両方に同じ値を Worker secret で置く（本番は `void secret put PLATFORM_INTERNAL_SECRET`）。`/internal/` は公開の hostname からも届くので、値が無い・違う・POST 以外は 404 にする。未設定でも頁は動き、検証だけが 404 になる。fudoki-api には preview が無く、本番の platform を呼ぶので、fudoki-api からの通しの確認は本番に secret を置いた後にする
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
