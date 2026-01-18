import { View, Text, StyleSheet, TouchableOpacity, Switch, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const SETTINGS_KEY = '@settings';

interface Settings {
  notificationEnabled: boolean;
  reminderTime: string;
}

const DEFAULT_SETTINGS: Settings = {
  notificationEnabled: true,
  reminderTime: '09:00',
};

export default function SettingsScreen() {
  const router = useRouter();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [lastCheckIn, setLastCheckIn] = useState<Date | null>(null);

  useEffect(() => {
    loadSettings();
    loadLastCheckIn();
  }, []);

  const loadSettings = async () => {
    try {
      const settingsStr = await AsyncStorage.getItem(SETTINGS_KEY);
      if (settingsStr) {
        setSettings(JSON.parse(settingsStr));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const loadLastCheckIn = async () => {
    try {
      const lastCheckInStr = await AsyncStorage.getItem('@lastCheckIn');
      if (lastCheckInStr) {
        setLastCheckIn(new Date(lastCheckInStr));
      }
    } catch (error) {
      console.error('Error loading last check-in:', error);
    }
  };

  const updateSetting = async (key: keyof Settings, value: any) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  };

  const clearAllData = () => {
    Alert.alert(
      'データ削除',
      'すべてのデータを削除しますか？この操作は取り消せません。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove([
                '@lastCheckIn',
                '@emergencyContacts',
                SETTINGS_KEY,
              ]);
              setSettings(DEFAULT_SETTINGS);
              setLastCheckIn(null);
              Alert.alert('完了', 'データを削除しました');
            } catch (error) {
              console.error('Error clearing data:', error);
            }
          },
        },
      ]
    );
  };

  const SettingItem = ({
    icon,
    title,
    subtitle,
    rightElement,
  }: {
    icon: string;
    title: string;
    subtitle?: string;
    rightElement: React.ReactNode;
  }) => (
    <View style={styles.settingItem}>
      <View style={styles.settingLeft}>
        <View style={styles.iconContainer}>
          <Ionicons name={icon as any} size={24} color="#4CAF50" />
        </View>
        <View>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {rightElement}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={32} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>設定</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>通知</Text>
        <SettingItem
          icon="notifications-outline"
          title="通知を有効にする"
          subtitle="安否確認のリマインダー通知"
          rightElement={
            <Switch
              value={settings.notificationEnabled}
              onValueChange={(value) => updateSetting('notificationEnabled', value)}
              trackColor={{ false: '#CCC', true: '#4CAF50' }}
              thumbColor="#FFF"
            />
          }
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>データ</Text>
        <SettingItem
          icon="time-outline"
          title="最終安否確認"
          subtitle={lastCheckIn ? lastCheckIn.toLocaleString('ja-JP') : '未確認'}
          rightElement={<Ionicons name="chevron-forward" size={20} color="#CCC" />}
        />
        <TouchableOpacity onPress={clearAllData}>
          <SettingItem
            icon="trash-outline"
            title="データを削除"
            subtitle="すべてのデータを消去します"
            rightElement={<Ionicons name="chevron-forward" size={20} color="#CCC" />}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>アプリについて</Text>
        <SettingItem
          icon="information-circle-outline"
          title="Demumu"
          subtitle="バージョン 1.0.0"
          rightElement={<Ionicons name="chevron-forward" size={20} color="#CCC" />}
        />
      </View>

      <Text style={styles.footerText}>
        48時間以上安否確認がない場合、緊急連絡先に通知が送信されます。
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 48,
  },
  section: {
    marginTop: 16,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    alignItems: 'center',
  },
  settingTitle: {
    fontSize: 16,
    color: '#333',
  },
  settingSubtitle: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 32,
    paddingVertical: 24,
  },
});
