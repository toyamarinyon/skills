# Toyamarinyon Skills

Toyamarinyon が普段使っている作業手順をまとめた、Codex と Claude Code 向けのスキル集です。

## スキル

| スキル | できること |
| --- | --- |
| [html-to-markdown](skills/html-to-markdown/SKILL.md) | HTMLをMarkdownに変換し、必要に応じて判定をデバッグします。 |
| [portless-dev](skills/portless-dev/SKILL.md) | Portless で開発サーバーを起動し、Codex App では画面をブラウザで開きます。 |
| [portless-stop](skills/portless-stop/SKILL.md) | Portless の開発サーバーをまとめて停止し、proxy は稼働させたままにします。 |
| [pr-check-and-merge](skills/pr-check-and-merge/SKILL.md) | GitHub の PR を作成または再利用し、CI の指摘に対応して、必要なチェックとレビューを満たしたらマージします。 |
| [push-main](skills/push-main/SKILL.md) | 変更をコミットし、メインのワークツリーで `main` に早送りマージして `origin/main` に push します。Claude Code で別のワークツリーから実行する場合は、必要に応じて `origin/main` に rebase して直接 push し、メインのワークツリーでの `git pull` を案内します。 |
| [repo-skill-install](skills/repo-skill-install/SKILL.md) | GitHub のスキルを対象の Git ワークツリーに追加し、Codex と Claude Code の両方で使えるようにします。 |
| [writing-like-toyamarinyon](skills/writing-like-toyamarinyon/SKILL.md) | Toyamarinyon の文体で、日本語の技術記事の構成づくり、執筆、推敲、講評を行います。 |

`pr-check-and-merge` は GitHub にアクセスできる作業環境で使います。GitHub CLI を使う場合は、事前に `gh auth login` を済ませ、対象リポジトリで PR の作成やマージに必要な権限を確認してください。

## インストール

任意の作業ディレクトリから実行できます。

**Codex**

```sh
codex plugin marketplace add toyamarinyon/skills
codex plugin add toyamarinyon-skills@toyamarinyon-skills
```

新しいチャットでプラグインを選択し、「この変更の PR を作成し、CI の指摘に対応してからマージしてください」のように依頼します。

**Claude Code**

```sh
claude plugin marketplace add toyamarinyon/skills
claude plugin install toyamarinyon-skills@toyamarinyon-skills
```

新しいセッションで `/toyamarinyon-skills:pr-check-and-merge` を呼び出します。

## スキルを追加する

1. `skills/<skill-name>/SKILL.md` に、いつ使うかと作業手順を書きます。補足資料があれば同じスキルのディレクトリに置きます。
2. この README の一覧を更新し、両方のクライアントで試します。
3. リリース時はルートの `plugin.json` と `.claude-plugin/plugin.json` のバージョンを揃えます。

両クライアントは同じ `skills/` を読み込みます。ルートの `plugin.json` が OpenAI 用、`.claude-plugin/plugin.json` が Claude Code 用です。インストール元のカタログは `.claude-plugin/marketplace.json` を共有しています。

## 配布と公式ディレクトリ

このリポジトリは [MIT ライセンス](LICENSE) で配布しています。ローカルの変更を試す場合は、登録先の `toyamarinyon/skills` を作業コピーの絶対パスに置き換えてください。

公式ディレクトリへの掲載には、各サービスへの提出と審査が必要です。OpenAI 側は Skills only としてパッケージを提出できます。Claude 側は `claude plugin validate --profile directory .claude-plugin/plugin.json` で提出前の検査を実行できます。

- [OpenAI のパッケージ仕様](https://developers.openai.com/plugins/build/plugins)
- [OpenAI の提出手順](https://developers.openai.com/plugins/deploy/submission)
- [Claude Code のマーケットプレイス仕様](https://code.claude.com/docs/en/plugins/create-marketplace)
