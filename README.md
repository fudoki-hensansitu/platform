# platform

fudoki-hensansitu のサービス（風土記など）に共通するアカウントの頁です。Google かメールアドレスとパスワードでログインし、各サービスの API キーを発行・一覧・失効し、API と MCP の今月の使用量を見られます。認証とキーの管理は WorkOS に任せます。

## QuickStart

```bash
mise install
mise exec -- bun install
fnox exec -P platform --if-missing error -- mise exec -- bun run dev
```

`env.ts` の値（preview の WorkOS）は home repo（`fudoki-hensansitu/home`）の `fnox.toml` に暗号化してあり、`fnox exec -P platform` で起動すると env に入ります。home を `~/src/github.com/fudoki-hensansitu/home` に clone し、main にしておきます。WorkOS の Dashboard には、Redirect URI（`<origin>/callback`）・Initiate login URI（`<origin>/login`。メールの確認やパスワードの再設定の後に戻る先）・sign-out の戻り先（`<origin>/`）と、widget の CORS に頁の origin を登録します。

## WorkOS の準備

- AuthKit の認証方法は Google とパスワードだけを有効にし、メールアドレスの確認を必須のままにする
- organization は利用者ごとに作る（初めてログインしたときか MCP をつないだときに、利用者 ID を external ID にして作り、その利用者を入れる）。退会で一緒に消す
- organization の member の role に、自分の API キーを管理する widget の permission を与える
- 各サービスの api が受ける API キーの permission を作る（名前は非公開の手順書に置く）

## License

[MIT](LICENSE)
