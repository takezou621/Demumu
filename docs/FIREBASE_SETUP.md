# Firebase 本番環境設定手順

このドキュメントは、Demumu アプリを本番環境で動作させるための Firebase 設定手順です。

## 目次

1. [Firebase プロジェクト作成](#1-firebase-プロジェクト作成)
2. [Authentication の有効化](#2-authentication-の有効化)
3. [Firestore の有効化](#3-firestore-の有効化)
4. [設定ファイルの取得](#4-設定ファイルの取得)
5. [Firebase CLI の設定](#5-firebase-cli-の設定)
6. [Firestore ルールのデプロイ](#6-firestore-ルールのデプロイ)
7. [Cloud Functions の設定](#7-cloud-functions-の設定)
8. [動作確認](#8-動作確認)

---

## 1. Firebase プロジェクト作成

1. [Firebase Console](https://console.firebase.google.com/) にアクセス
2. 「プロジェクトを追加」をクリック
3. 以下を入力して「続行」:
   - プロジェクト名: `Demumu`（任意）
   - プロジェクト ID: 自動生成（例: `demumu-xxxxx`）
4. Google アナリティクス: 今回は無効でOK（後で有効化可能）

---

## 2. Authentication の有効化

```
Firebase Console > Build > Authentication > 使ってみる
```

- 「メール/パスワード」を有効化
- テスト用に「匿名」も有効化可能

---

## 3. Firestore の有効化

```
Firebase Console > Build > Firestore Database > データベースの作成
```

- ロケーション: `asia-northeast1`(東京) または `us-central1`
- 「テストモードで開始」を選択
- 後で `firestore.rules` の内容で上書き

---

## 4. 設定ファイルの取得

### 4.1 Firebase 設定の取得

```
Firebase Console > プロジェクトの設定（歯車アイコン）> 全般 > マイアプリ > Webアプリ
```

### 4.2 `.env` ファイルの作成

プロジェクトルートで `.env` ファイルを作成：

```bash
cp .env.example .env
```

`.env` を編集して、Firebase Console から取得した値を入力：

```env
# Firebase Configuration
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXX
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=demumu-xxxxx.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=demumu-xxxxx
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=demumu-xxxxx.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
```

---

## 5. Firebase CLI の設定

### 5.1 Firebase CLI のインストール

```bash
npm install -g firebase-tools
```

### 5.2 Firebase へのログイン

```bash
firebase login
```

ブラウザが開き、Google アカウントで認証します。

### 5.3 プロジェクトの紐付け

```bash
cd /path/to/Demumu
firebase init
# または既存プロジェクトを紐付け
firebase use --add
```

---

## 6. Firestore ルールのデプロイ

```bash
cd /path/to/Demumu
firebase deploy --only firestore:rules
```

または Firebase Console から直接設定：

```
Firestore Database > ルール > ルールを公開
```

`firestore.rules` の内容をコピー＆ペースト：

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      match /checkIns/{checkInId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      match /contacts/{contactId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

---

## 7. Cloud Functions の設定

### 7.1 Gmail アプリパスワードの取得

メール通知送信のために Gmail のアプリパスワードを取得します：

1. [Google アカウントのセキュリティ設定](https://myaccount.google.com/security) にアクセス
2. 2段階認証プロセスが有効になっていることを確認
3. 「アプリパスワード」を選択
4. 新しいアプリパスワードを生成（例: 「Demumu」）
5. 表示された16文字のパスワードをコピー

### 7.2 functions 環境変数の設定

`functions/.env` ファイルを作成：

```bash
# functions/.env
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

または Firebase CLI で設定：

```bash
firebase functions:config:set email.user="your-email@gmail.com" email.pass="your-app-password"
```

### 7.3 依存関係のインストール

```bash
cd functions
npm install
cd ..
```

### 7.4 Cloud Functions のデプロイ

```bash
firebase deploy --only functions
```

デプロイされる関数：

| 関数名 | 説明 |
|--------|------|
| `checkAndNotifyEmergencyContacts` | 48時間以上安否確認がないユーザーをチェックし、緊急連絡先にメール送信 |
| `recordCheckIn` | 安否確認を記録 |
| `addEmergencyContact` | 緊急連絡先を追加 |
| `deleteEmergencyContact` | 緊急連絡先を削除 |

### 7.5 スケジュールされた関数の確認

```
Firebase Console > Build > Functions > スケジュールされたタスク
```

`checkAndNotifyEmergencyContacts` が60分ごとに実行されていることを確認。

---

## 8. 動作確認

### 8.1 アプリの起動

```bash
cd /path/to/Demumu
npm start
```

### 8.2 テスト手順

1. **安否確認ボタンをタップ**
   - 「安否確認完了」というアラートが表示される

2. **緊急連絡先を追加**
   - 連絡先画面から名前とメールアドレスを入力
   - Firestore Console で `users/{userId}/contacts` にデータが保存されることを確認

3. **通知の確認**
   - 毎日9時にリマインダー通知が届く
   - 48時間以上操作がない場合、緊急連絡先にメールが送信される

### 8.3 Firestore データ構造

```
users/{userId}
  ├── contacts/{contactId}
  │   ├── name: string
  │   ├── email: string
  │   └── createdAt: timestamp
  └── checkIns/{checkInId}
      ├── timestamp: timestamp
      ├── userName: string
      └── emergencyNotified: boolean
```

---

## トラブルシューティング

### Cloud Functions がデプロイされない

```bash
# プロジェクトの紐付けを確認
firebase projects:list

# デフォルトプロジェクトを設定
firebase use default
```

### メールが送信されない

- Gmail のアプリパスワードが正しいか確認
- Firebase Functions のログを確認：
  ```
  Firebase Console > Build > Functions > ログ
  ```

### Firestore ルールエラー

- Firebase Console でルールをテスト：
  ```
  Firestore Database > ルール > テスト
  ```

---

## コスト見積もり

| サービス | 無料枠 | 超過時の料金 |
|----------|--------|-------------|
| Firestore | 50K read/日, 20K write/日 | $0.06/100K operations |
| Cloud Functions | 125K 呼び出し/月 | $0.40/M 呼び出し |
| Authentication | 無制限 | 無料 |

小〜中規模（1,000ユーザー以下）であれば無料枠で運用可能です。

---

## 参考リンク

- [Firebase ドキュメント](https://firebase.google.com/docs)
- [Cloud Functions ドキュメント](https://firebase.google.com/docs/functions)
- [Firestore セキュリティルール](https://firebase.google.com/docs/firestore/security)
- [Expo + Firebase](https://docs.expo.dev/guides/using-firebase/)
