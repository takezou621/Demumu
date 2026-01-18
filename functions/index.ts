import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import * as nodemailer from 'nodemailer';

admin.initializeApp();

const db = admin.firestore();

// Gmailの設定（または別のSMTPサーバー）
// Gmailを使用する場合、アプリパスワードを設定する必要があります
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    pass: process.env.EMAIL_PASS || 'your-app-password',
  },
});

// 48時間以上安否確認がないユーザーをチェックし、緊急連絡先にメールを送信
export const checkAndNotifyEmergencyContacts = functions.pubsub
  .schedule('every 60 minutes')
  .onRun(async (context: functions.EventContext) => {
    const now = admin.firestore.Timestamp.now();
    const fortyEightHoursAgo = new Date(now.toDate().getTime() - 48 * 60 * 60 * 1000);

    try {
      // 48時間以上前のチェックインを持つユーザーを取得
      const snapshot = await db
        .collectionGroup('checkIns')
        .where('timestamp', '<', fortyEightHoursAgo)
        .get();

      const notifiedUsers = new Set<string>();

      for (const doc of snapshot.docs) {
        const userId = doc.ref.parent.parent?.id;
        if (!userId || notifiedUsers.has(userId)) continue;

        notifiedUsers.add(userId);

        // ユーザーの緊急連絡先を取得
        const contactsSnapshot = await db
          .collection('users')
          .doc(userId)
          .collection('contacts')
          .get();

        const lastCheckIn = doc.data();
        const userName = lastCheckIn.userName || '利用者';

        // 各連絡先にメールを送信
        const mailPromises = contactsSnapshot.docs.map((contactDoc: any) => {
          const contact = contactDoc.data();
          return sendEmergencyEmail(contact.email, contact.name, userName, lastCheckIn.timestamp);
        });

        await Promise.all(mailPromises);

        // 通知済みフラグを設定（重複通知を防ぐため）
        await db
          .collection('users')
          .doc(userId)
          .collection('checkIns')
          .doc(doc.id)
          .update({ emergencyNotified: true });
      }

      return null;
    } catch (error) {
      console.error('Error checking emergency contacts:', error);
      return null;
    }
  });

// 緊急メールを送信
async function sendEmergencyEmail(
  email: string,
  contactName: string,
  userName: string,
  lastCheckIn: admin.firestore.Timestamp
) {
  const mailOptions = {
    from: process.env.EMAIL_USER || 'Demumu <noreply@demumu.com>',
    to: email,
    subject: `【重要】${userName}さんの安否確認 - Demumu`,
    text: `
${contactName}様

${userName}さんから48時間以上安否確認がありません。

最終安否確認日時: ${lastCheckIn.toDate().toLocaleString('ja-JP')}

${userName}さんが登録されている緊急連絡先として、この通知をお送りしました。

可能であれば、${userName}さんの安否をご確認いただけますでしょうか。

---
Demumu - 安否確認アプリ
このメールはシステムより自動送信されています。
    `.trim(),
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #d32f2f;">【重要】${userName}さんの安否確認</h2>
        <p>${contactName}様</p>
        <p>${userName}さんから48時間以上安否確認がありません。</p>
        <p><strong>最終安否確認日時:</strong><br>
        ${lastCheckIn.toDate().toLocaleString('ja-JP')}</p>
        <p>${userName}さんが登録されている緊急連絡先として、この通知をお送りしました。</p>
        <p>可能であれば、${userName}さんの安否をご確認いただけますでしょうか。</p>
        <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;">
        <p style="font-size: 12px; color: #999;">
          Demumu - 安否確認アプリ<br>
          このメールはシステムより自動送信されています。
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Emergency email sent to ${email}`);
  } catch (error) {
    console.error(`Error sending email to ${email}:`, error);
  }
}

// 新しいチェックインを記録
export const recordCheckIn = functions.https.onCall(async (data: any, context: functions.https.CallableContext) => {
  const userId = context.auth?.uid;
  if (!userId) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'ユーザーが認証されていません'
    );
  }

  const { userName } = data;

  try {
    await db
      .collection('users')
      .doc(userId)
      .collection('checkIns')
      .add({
        timestamp: admin.firestore.Timestamp.now(),
        userName: userName || '利用者',
        emergencyNotified: false,
      });

    return { success: true };
  } catch (error) {
    throw new functions.https.HttpsError(
      'internal',
      'チェックインの記録に失敗しました'
    );
  }
});

// 緊急連絡先を追加
export const addEmergencyContact = functions.https.onCall(async (data: any, context: functions.https.CallableContext) => {
  const userId = context.auth?.uid;
  if (!userId) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'ユーザーが認証されていません'
    );
  }

  const { name, email } = data;

  if (!name || !email) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      '名前とメールアドレスは必須です'
    );
  }

  try {
    const docRef = await db
      .collection('users')
      .doc(userId)
      .collection('contacts')
      .add({
        name,
        email,
        createdAt: admin.firestore.Timestamp.now(),
      });

    return { success: true, id: docRef.id };
  } catch (error) {
    throw new functions.https.HttpsError(
      'internal',
      '連絡先の追加に失敗しました'
    );
  }
});

// 緊急連絡先を削除
export const deleteEmergencyContact = functions.https.onCall(async (data: any, context: functions.https.CallableContext) => {
  const userId = context.auth?.uid;
  if (!userId) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'ユーザーが認証されていません'
    );
  }

  const { contactId } = data;

  if (!contactId) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      '連絡先IDは必須です'
    );
  }

  try {
    await db
      .collection('users')
      .doc(userId)
      .collection('contacts')
      .doc(contactId)
      .delete();

    return { success: true };
  } catch (error) {
    throw new functions.https.HttpsError(
      'internal',
      '連絡先の削除に失敗しました'
    );
  }
});
