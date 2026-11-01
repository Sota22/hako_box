# duema: デュエマ・デッキビルダー頭脳

公式カード検索から全カードを取得し、デッキ構築支援用のデータベースを作る。

```
python3 scrape.py list    # カードID一覧(ids.json)
python3 scrape.py detail  # 詳細ページを raw/ に保存(約1件/秒、途中から再開可)
python3 scrape.py build   # cards.db(SQLite) と cards.jsonl を作る
```

カードデータ(raw/、cards.db、cards.jsonl)は個人使用の範囲に留めるため、このリポジトリには含めない。
