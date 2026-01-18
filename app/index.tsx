import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NotificationService } from '../lib/notificationService';

const CHECK_IN_KEY = '@lastCheckIn';
const CONTACTS_KEY = '@emergencyContacts';

export default function IndexScreen() {
  const router = useRouter();
  const [lastCheckIn, setLastCheckIn] = useState<Date | null>(null);
  const [hoursPassed, setHoursPassed] = useState(0);
  const [contactsCount, setContactsCount] = useState(0);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    await NotificationService.requestPermissions();
    await NotificationService.setupNotificationChannel();
    await loadData();
    await NotificationService.scheduleCheckInReminder();
  };

  const loadData = async () => {
    try {
      const lastCheckInStr = await AsyncStorage.getItem(CHECK_IN_KEY);
      if (lastCheckInStr) {
        const date = new Date(lastCheckInStr);
        setLastCheckIn(date);
        const hours = await NotificationService.getHoursSinceLastCheckIn();
        setHoursPassed(hours);
      }

      const contactsStr = await AsyncStorage.getItem(CONTACTS_KEY);
      if (contactsStr) {
        const contacts = JSON.parse(contactsStr);
        setContactsCount(contacts.length);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleCheckIn = async () => {
    try {
      await NotificationService.saveCheckIn();
      const now = new Date();
      setLastCheckIn(now);
      setHoursPassed(0);

      Alert.alert(
        '安否確認完了',
        '本日もお元気ですね！',
        [{ text: 'OK', style: 'default' }]
      );
    } catch (error) {
      console.error('Error saving check-in:', error);
    }
  };

  const getStatusMessage = () => {
    if (!lastCheckIn) {
      return 'まだ安否確認していません';
    }
    if (hoursPassed < 24) {
      return `${hoursPassed}時間前に確認`;
    }
    const days = Math.floor(hoursPassed / 24);
    return `${days}日前に確認`;
  };

  const getStatusColor = () => {
    if (!lastCheckIn) return '#999';
    if (hoursPassed < 24) return '#4CAF50';
    if (hoursPassed < 48) return '#FF9800';
    return '#F44336';
  };

  const getNextCheckInTime = () => {
    if (!lastCheckIn) return ' --:--';
    const tomorrow = new Date(lastCheckIn);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    return ` 明日 ${tomorrow.getHours()}:${tomorrow.getMinutes().toString().padStart(2, '0')} まで`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Demumu</Text>
        <Text style={styles.subtitle}>安否確認アプリ</Text>
      </View>

      <View style={styles.statusCard}>
        <View style={[styles.statusIndicator, { backgroundColor: getStatusColor() }]} />
        <Text style={styles.statusText}>{getStatusMessage()}</Text>
        <Text style={styles.nextCheckIn}>
          次の確認期限:{getNextCheckInTime()}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.checkInButton}
        onPress={handleCheckIn}
        activeOpacity={0.8}
      >
        <Text style={styles.checkInButtonText}>生きてる！</Text>
        <Text style={styles.checkInButtonSubtext}>タップして安否確認</Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.footerButton}
          onPress={() => router.push('/contacts')}
        >
          <Text style={styles.footerButtonText}>
            緊急連絡先 ({contactsCount}人)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.footerButton}
          onPress={() => router.push('/settings')}
        >
          <Text style={styles.footerButtonText}>設定</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.warningText}>
        ※48時間以上操作がない場合、緊急連絡先に通知が送信されます
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginTop: 60,
    marginBottom: 40,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
  },
  statusCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginBottom: 12,
  },
  statusText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
  },
  nextCheckIn: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  checkInButton: {
    backgroundColor: '#4CAF50',
    width: 200,
    height: 200,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 40,
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  checkInButtonText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFF',
  },
  checkInButtonSubtext: {
    fontSize: 14,
    color: '#FFF',
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 24,
  },
  footerButton: {
    padding: 16,
  },
  footerButtonText: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '600',
  },
  warningText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
});
