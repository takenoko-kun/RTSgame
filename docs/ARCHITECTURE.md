# 技術設計（初期案）
TypeScript/ECSでシミュレーションを描画から分離。Three.js/WebGL描画、HTML/CSS UI、Vite、Tone.js、IndexedDB、Vitest。Web Workersで重い処理を分散する候補。
モジュール案：core（ECS・時間）、world（チャンク・領土）、systems（移動・戦闘・経済・研究・AI）、render、audio、ui、input、save、data、debug。
A*＋階層経路探索、空間索引、インスタンシング、LOD、遠方簡易処理。カメラ位置で結果が不当に変化しない設計。
固定時間刻みと描画補間を候補とし、10倍速・停止中命令・保存整合性を検証。データ定義をWikiと共有。保存形式に版番号を付け移行する。詳細APIとディレクトリは実装時確定。
