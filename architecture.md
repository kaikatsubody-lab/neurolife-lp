# ニューロライフLP 構成

React 19 / TypeScript / Vite 7 / Tailwind CSS 4。`client/src/App.tsx` のwouterルートで `/` のHomeと `/lp-v1` のHomeLpV1を提供。両ページ内に写真スライダーが実装されている。共通CTAButton・FormModalを利用する。

現在のManusプレビューは `pnpm dev` で `server/_core/index.ts` を起動し、ポート3000でExpressとViteを提供。既存Gitと未コミット変更を保持する。

Netlifyは既存の外部ホスティング用 `vite.config.vercel.ts` を再利用して `dist/public` に静的ビルドする。新しい `netlify.toml` に公開ディレクトリ・Functions・SPAリライトを定義する。フォームはNetlify Functionsで `/api/submit` を処理し、GAS_WEBAPP_URLを実行時に参照する。Google SheetsとLINEを既存の保存・登録先として継続する。旧tRPCのDB保存・通知は現在のフォーム経路では使用されておらず、Netlify移行では新たに依存させない。

既存のベージュ系と白・ネイビー・オレンジ系の配色、文字、アニメーション、漫画配置を維持し、画像参照だけサイト内の同梱画像へ変更する。Meta Pixelの外部スクリプトとLINE遷移は継続する。

Netlify上の既存サイトは変更せず、新しいサイトへ保存する。Netlify保存の確認前にManusのコード・DB・公開サイトを削除しない。
