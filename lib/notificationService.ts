import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CHECK_IN_KEY = '@lastCheckIn';
const CONTACTS_KEY = '@emergencyContacts';
const NOTIFICATION_SCHEDULED_KEY = '@notificationScheduled';

// 通知ハンドラーの設定
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface Contact {
  id: string;
  name: string;
  email: string;
}

export class NotificationService {
  // 通知権限のリクエスト
  static async requestPermissions(): Promise<boolean> {
    if (!Device.isDevice) {
      console.log('通知は物理デバイスでのみ動作します');
      return false;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('通知権限が拒否されました');
      return false;
    }

    return true;
  }

  // 通知チャンネルの設定（Android用）
  static async setupNotificationChannel(): Promise<void> {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }
  }

  // 最終チェックイン時間を取得
  static async getLastCheckIn(): Promise<Date | null> {
    try {
      const lastCheckInStr = await AsyncStorage.getItem(CHECK_IN_KEY);
      return lastCheckInStr ? new Date(lastCheckInStr) : null;
    } catch (error) {
      console.error('Error getting last check-in:', error);
      return null;
    }
  }

  // 最終チェックイン時間を保存
  static async saveCheckIn(): Promise<void> {
    try {
      await AsyncStorage.setItem(CHECK_IN_KEY, new Date().toISOString());
      // 通知スケジュールをリセット
      await this.cancelScheduledNotifications();
      await this.scheduleCheckInReminder();
    } catch (error) {
      console.error('Error saving check-in:', error);
    }
  }

  // 緊急連絡先を取得
  static async getEmergencyContacts(): Promise<Contact[]> {
    try {
      const contactsStr = await AsyncStorage.getItem(CONTACTS_KEY);
      return contactsStr ? JSON.parse(contactsStr) : [];
    } catch (error) {
      console.error('Error getting contacts:', error);
      return [];
    }
  }

  // チェックインリマインダー通知をスケジュール
  // 毎日指定した時間に通知を送る
  static async scheduleCheckInReminder(): Promise<void> {
    try {
      // 既存の通知をキャンセル
      await this.cancelScheduledNotifications();

      // 毎日9時に通知をスケジュール
      const trigger: Notifications.NotificationTriggerInput = {
        type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
        hour: 9,
        minute: 0,
        repeats: true,
      };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Demumu - 安否確認',
          body: '本日も元気ですか？安否確認ボタンを押してください',
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger,
      });

      await AsyncStorage.setItem(NOTIFICATION_SCHEDULED_KEY, 'true');
    } catch (error) {
      console.error('Error scheduling reminder:', error);
    }
  }

  // 48時間警告通知をスケジュール
  static async schedule48HourWarning(): Promise<void> {
    try {
      const lastCheckIn = await this.getLastCheckIn();
      if (!lastCheckIn) return;

      // 48時間後のタイミングで通知
      const warningTime = new Date(lastCheckIn);
      warningTime.setHours(warningTime.getHours() + 48);

      const trigger: Notifications.NotificationTriggerInput = {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: warningTime,
      };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Demumu - 警告',
          body: '48時間以上安否確認がありません。緊急連絡先に通知されます。',
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.HIGH,
          categoryIdentifier: 'emergency',
        },
        trigger,
      });
    } catch (error) {
      console.error('Error scheduling 48h warning:', error);
    }
  }

  // スケジュールされた通知をキャンセル
  static async cancelScheduledNotifications(): Promise<void> {
    try {
      const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
      for (const notification of scheduledNotifications) {
        await Notifications.cancelScheduledNotificationAsync(notification.identifier);
      }
      await AsyncStorage.removeItem(NOTIFICATION_SCHEDULED_KEY);
    } catch (error) {
      console.error('Error canceling notifications:', error);
    }
  }

  // 経過時間を計算（時間単位）
  static async getHoursSinceLastCheckIn(): Promise<number> {
    const lastCheckIn = await this.getLastCheckIn();
    if (!lastCheckIn) return -1;
    return Math.floor((Date.now() - lastCheckIn.getTime()) / (1000 * 60 * 60));
  }

  // 緊急状態のチェック
  static async isEmergencyState(): Promise<boolean> {
    const hours = await this.getHoursSinceLastCheckIn();
    return hours >= 48;
  }
}
