# Demumu - 安否確認アプリ

「死了么」の日本版。単身者向けの安否確認アプリです。

## 機能

- **安否確認ボタン**: 毎日タップして生存を確認
- **緊急連絡先管理**: メール通知先の登録・編集
- **通知機能**: 毎日リマインダー通知
- **48時間ルール**: 2日間操作がなければ緊急連絡先に自動通知

## 技術スタック

- **Frontend**: React Native (Expo) + TypeScript
- **Navigation**: Expo Router
- **Backend**: Firebase
  - Firestore (データベース)
  - Cloud Functions (メール通知)
  - Authentication (認証)
- **Notifications**: Expo Notifications

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. Firebase プロジェクトの作成

1. [Firebase Console](https://console.firebase.google.com/) でプロジェクト作成
2. Authentication を有効化（匿名認証またはメール/パスワード）
3. Firestore を有効化
4. プロジェクト設定から設定ファイルを取得

### 3. 環境変数の設定

`.env` ファイルを作成:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### 4. Firebase Tools のインストール

```bash
npm install -g firebase-tools
firebase login
```

### 5. アプリの実行

```bash
npm start
```

## Cloud Functions のデプロイ

```bash
cd functions
npm install
cd ..
firebase deploy --only functions
```

## 画面構成

- **index.tsx**: メイン画面（安否確認ボタン）
- **contacts.tsx**: 緊急連絡先管理
- **settings.tsx**: 設定画面

## ライセンス

MIT
