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

### どの行を読むか

読むのは、空行を除いた最後の行だけです。

| 返事の最後の行 | 読むか | 備考 |
|---|---|---|
| `next_effort:low`/`next_effort:medium`/`next_effort:high` | ○ | ふつうはこの3つです。指示でこの3つから選ばせるので、上限は high です |
| `next_effort: medium`/`` `next_effort:medium` `` | ○ | コロンのあとの空白と、前後のバッククォートは許します |
| `next_effort:xhigh`/`next_effort:max` | ○ | 指示では選ばせませんが、Claude が指示を守らずに書いたときは、そのまま使います |
| 返事の途中(例やコードブロックの中)にだけある | × | 最後の行でなければ使いません |

## Claude への指示

on の間、mod が Claude への指示(システムプロンプト)の最後に、次の文を足します。CLAUDE.md を直す必要はありません。

```
返事の最後の行に、人の次の返事で始まる作業に要る考える量を、`next_effort:<low|medium|high>` の形で1行だけ書く。選択肢を出したときは、おすすめの選択肢の作業で見積もる。この行は read-next-effort の mod が読み、次のターンの effort を切り替える。サブエージェントとして動いているときは書かない。
```

| 場面 | 指示の文 | 備考 |
|---|---|---|
| on | 足す | Claude が返事の最後に行を書きます。書き忘れたときは、何も知らせずに設定どおりの effort で動きます |
| off | 足さない | Claude も行を書きません。切り替えた直後の1回は、会話のキャッシュが効かないことがあります |
| 見積もりの目安を決めたい | 足す(変わらない) | CLAUDE.md に段階ごとの目安を書き足してください。書かなければ、Claude がその場で見積もります |

### システムプロンプトを変えられないとき

会社の設定などで、mod がシステムプロンプトに指示を足せないことがあります。on なのに返事の最後に `next_effort` の行が付かないときは、`~/.claude/CLAUDE.md` に次の1行を足してください。mod は行を読むだけなので、指示が CLAUDE.md にあっても同じように切り替わります。

```
- 返事の最後の行に、人の次の返事で始まる作業に要る考える量を、`next_effort:<low|medium|high>` の形で1行だけ書く。選択肢を出したときは、おすすめの選択肢の作業で見積もる。この行は read-next-effort の mod が読み、次のターンの effort を切り替える。サブエージェントとして動いているときは書かない
```

| 場面 | CLAUDE.md の1行 | 備考 |
|---|---|---|
| mod が指示を足せる(返事に行が付く) | 要らない | 足しても、同じ指示が2回届くだけです |
| mod が指示を足せない(返事に行が付かない) | 足す | off にしても CLAUDE.md の指示は残るので、Claude は行を書き続けます(effort は変わりません) |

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

## 更新のしかた

GitHub の新しい版に入れ替えます。入れ替えたあとは、Claude Code を起動し直してください。

```
claude plugin marketplace update read-next-effort
claude plugin update read-next-effort@read-next-effort
```

## テスト

リポジトリの直下で:

```
claude plugin validate ./read-next-effort
claude plugin test ./read-next-effort
```

## ライセンス

MIT(LICENSE を参照)
