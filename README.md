sabap

## GitHub運用ルール

### 1. ブランチ管理
- `main` は動作確認済みのコードを管理する。
- 開発作業は各自の `feature/` ブランチで行う。
- `main` への直接プッシュは禁止する。

### 2. コミット・プッシュ
- 機能の追加や修正を行ったらコミットする。
- コミットメッセージには変更内容を簡潔に記載する。

### 3. Pull Request
- 作業が完了したら `main` に向けてPull Requestを作成する。
- ほかのメンバーに変更内容を確認してもらう。
- 問題がなければマージする。

### 4. 最新コードの取得
- 作業開始前に最新の `main` の変更を確認する。
- マージ後は各自で最新の変更を取り込む。

### 5. 注意事項
- パスワードなどの秘密情報をGitHubにアップロードしない。
- `.env` はコミットせず、`.env.example` を共有する。
- 競合（コンフリクト）が発生した場合は、関係する担当者と相談して解決する。





---

## データベース接続方法

本システムでは、PostgreSQL 18を使用する。
開発時は、大学のVPS上に構築した共有DB、または各自のDocker上のローカルDBを利用できる。

### 1. データベース接続情報

| 項目 | 共有DB | ローカルDB |
| --- | --- | --- |
| ホスト | 127.0.0.1 | 127.0.0.1 |
| 接続ポート | 5434 | 5433 |
| データベース名 | lost_item_db | lost_item_db |
| ユーザー名 | lost_item_user | lost_item_user |
| パスワード | 別途共有 | 各自で設定 |

### 2. 共有DBへの接続手順

#### 2-1. 事前準備

- PuTTYをインストールする。
- 学外から接続する場合は、大学のVPNに接続する。
- VPSの接続情報およびパスワードは別途共有する。

#### 2-2. PuTTYの接続設定

1. PuTTYを起動する。
2. SessionのHost NameにVPSのIPアドレスを入力する。
3. Portを22、Connection typeをSSHに設定する。
4. Connection → SSH → Tunnelsを開く。
5. 以下の内容を入力する。

   - Source port：5434
   - Destination：127.0.0.1:5432
   - Localを選択
   - Autoを選択

6. Addを押す。
7. Sessionに戻る。
8. Saved Sessionsに「lost-item-vps」と入力し、Saveを押す。
9. Openを押してVPSに接続する。
10. ユーザー名とパスワードを入力してログインする。

※共有DBを利用している間は、PuTTYを閉じないこと。
※共有DBを利用する場合、Dockerの起動は不要。

#### 2-3. SSHトンネルの接続確認

WindowsのPowerShellで以下のコマンドを実行する。

```powershell
Test-NetConnection -ComputerName 127.0.0.1 -Port 5434
```

TcpTestSucceededがTrueであれば、ローカルポートへの接続確認は完了。

#### 2-4. Eclipseの環境変数設定

1. Eclipseでbackendプロジェクトを開く。
2. 「実行」→「実行の構成」を開く。
3. BackendApplicationの実行構成を選択する。
4. 「環境」タブを開く。
5. 「追加」から以下の環境変数を設定する。

| 変数名 | 値 |
| --- | --- |
| DB_PORT | 5434 |
| DB_PASSWORD | 共有DBのパスワード |

6. 「共通」タブでローカル・ファイルとして保存する設定になっていることを確認する。
7. 「適用」を押す。
8. PuTTYが接続されている状態で「実行」を押す。

#### 2-5. Spring Bootの起動確認

コンソールに以下のログが表示されれば、起動およびDB接続は成功。

```text
HikariPool-1 - Start completed.
Started BackendApplication
```

接続先が以下になっていることも確認する。

```text
jdbc:postgresql://127.0.0.1:5434/lost_item_db
```

### 3. ローカルDBへの接続手順

1. プロジェクト直下に.envファイルを用意する。
2. DB_PASSWORDにローカルDB用のパスワードを設定する。
3. Dockerを起動する。
4. プロジェクト直下で以下のコマンドを実行する。

```bash
docker compose up -d
```

5. Eclipseの実行構成に以下の環境変数を設定する。

| 変数名 | 値 |
| --- | --- |
| DB_PORT | 5433 |
| DB_PASSWORD | ローカルDBのパスワード |

6. Spring Bootを起動する。

### 4. 注意事項

- VPSやデータベースのパスワードをGitHubにアップロードしない。
- パスワードをソースコードに直接記述しない。
- 共有DBには実在する個人の情報を登録しない。
- 共有DBのデータを削除・変更する際は、ほかのメンバーへの影響を考慮する。
- テーブル構造を変更する場合は、事前にメンバーと相談する。
- 共有DBのテーブルは構築済みのため、各自でschema.sqlを実行する必要はない。
- 作業終了時はSpring Bootを停止してからPuTTYを閉じる。
