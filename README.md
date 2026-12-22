# read-next-effort

Claude Code のメインスレッドの effort を、Claude 自身の見積もりで切り替える mod です。
Claude が返事の最後の行に `next_effort:medium` のように書くと、次のターンをその effort で動かします。重くない作業で effort を下げ、使用量を節約するのが目的です。

## 何をするか

| 場面 | 次のターンの effort | 入力欄の上の表示 |
|---|---|---|
| 前の返事の最後の行が `next_effort:<段階>` | その段階 | `effort: <段階>` |
| 前の返事に行が無い/セッションの最初の依頼/`/clear` のあと | 設定どおり(書き換えない) | なし |
| off にしている | 設定どおり(書き換えない) | `read-next-effort: off` |
| サブエージェントのターン/effort を取らないモデル | 触らない | 変えない |

読むのは、空行を除いた最後の行だけです。返事の途中(例やコードブロックの中)に同じ形の文字があっても使いません。段階は `low` / `medium` / `high` / `xhigh` / `max` を読みます。コロンのあとの空白と、前後のバッククォート(`` `next_effort:medium` ``)は許します。

## CLAUDE.md に足す1行

この mod は、Claude が書いた行を読むだけです。Claude に書かせるには、`~/.claude/CLAUDE.md` に次の1行を足してください。

```
- 返事の最後の行に、人の次の返事で始まる作業に要る考える量を、`next_effort:<low|medium|high>` の形で1行だけ書く(read-next-effort の mod が読んで、次のターンの effort を切り替えるため)
```

| 変えたいこと | CLAUDE.md の書き方 | 備考 |
|---|---|---|
| 使う段階の範囲 | `<low\|medium\|high>` の所を書き換える(例:`<low\|medium\|high\|xhigh>`) | mod は書かれた段階をそのまま使い、範囲を絞りません |
| 見積もりの目安 | 段階ごとの目安を書き足す | 書かなければ、Claude がその場で見積もります |

足していないとき・Claude が書き忘れたときは、何も知らせずに設定どおりの effort で動きます。

## 使い方

```
/read-next-effort on    # 切り替えを始める(入れた直後は on)
/read-next-effort off   # やめる。off の間は effort に触らない
/read-next-effort       # 今の状態を表示する
```

on / off は次のセッションにも残ります。on にし直したときは、次に `next_effort` の行がある返事が来てから切り替えます。

## やらないこと

| やらないこと | 代わりに |
|---|---|
| 人が `/effort` で決めた値を優先する | on の間は、前の返事の値で毎ターン書き換えます。自分で決めたいときは、先に `/read-next-effort off` にしてください |
| 今のターンの途中で effort を変える | ターンの途中で effort を変えても、そのターンには効かないため、Claude が書けるのは次のターンの値だけです |
| おすすめ以外の選択肢を選んだときに見積もり直す | Claude はおすすめの作業で見積もるので、ほかを選ぶと見積もりとずれることがあります |
| サブエージェントの effort を変える | サブエージェントのターンには触りません |

## 入れ方

このリポジトリをマーケットプレイスとして登録して入れます。

```
claude plugin marketplace add AndoYuto87/read-next-effort
claude plugin install read-next-effort@read-next-effort
```

## テスト

リポジトリの直下で:

```
claude plugin validate ./read-next-effort
claude plugin test ./read-next-effort
```

## ライセンス

MIT(LICENSE を参照)
