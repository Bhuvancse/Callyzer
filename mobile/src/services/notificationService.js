import {Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Note: This requires 'react-native-push-notification' package
// and proper configuration for both Android and iOS

const NOTIFICATION_STORAGE_KEY = 'notification_preferences';

export const NotificationService = {
  // Initialize push notifications
  initialize: () => {
    // In actual implementation:
    // import PushNotification from 'react-native-push-notification';
    // PushNotification.configure({...});
    
    console.log('Notification service initialized');
  },

  // Request notification permissions
  requestPermissions: async () => {
    // Android 13+ requires POST_NOTIFICATIONS permission
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      // Request POST_NOTIFICATIONS permission
    }
    return true;
  },

  // Create notification channel (Android)
  createChannel: () => {
    // In actual implementation:
    // PushNotification.createChannel({
    //   channelId: 'callyzer-calls',
    //   channelName: 'Call Notifications',
    //   channelDescription: 'Notifications for call activities',
    //   importance: 4,
    //   vibrate: true,
    // });
  },

  // Show local notification
  showNotification: (title, message, data = {}) => {
    // In actual implementation:
    // PushNotification.localNotification({
    //   channelId: 'callyzer-calls',
    //   title,
    //   message,
    //   data,
    //   smallIcon: 'ic_notification',
    //   largeIcon: 'ic_launcher',
    //   vibrate: true,
    //   playSound: true,
    // });
    console.log('Notification:', title, message);
  },

  // Schedule notification
  scheduleNotification: (title, message, date, data = {}) => {
    // In actual implementation:
    // PushNotification.localNotificationSchedule({
    //   channelId: 'callyzer-calls',
    //   title,
    //   message,
    //   date,
    //   data,
    // });
    console.log('Scheduled notification:', title, date);
  },

  // Cancel all notifications
  cancelAllNotifications: () => {
    // PushNotification.cancelAllLocalNotifications();
  },

  // Save notification preferences
  savePreferences: async (preferences) => {
    try {
      await AsyncStorage.setItem(
        NOTIFICATION_STORAGE_KEY,
        JSON.stringify(preferences),
      );
    } catch (error) {
      console.error('Error saving notification preferences:', error);
    }
  },

  // Load notification preferences
  loadPreferences: async () => {
    try {
      const stored = await AsyncStorage.getItem(NOTIFICATION_STORAGE_KEY);
      return stored
        ? JSON.parse(stored)
        : {
            missedCalls: true,
            dailyReport: true,
            weeklyReport: true,
            leadReminders: true,
          };
    } catch (error) {
      console.error('Error loading notification preferences:', error);
      return {
        missedCalls: true,
        dailyReport: true,
        weeklyReport: true,
        leadReminders: true,
      };
    }
  },

  // Notify about missed call
  notifyMissedCall: (contactName, contactNumber) => {
    NotificationService.showNotification(
      'Missed Call',
      `You missed a call from ${contactName || contactNumber}`,
      {type: 'missed_call', contactNumber},
    );
  },

  // Notify daily summary
  notifyDailySummary: (stats) => {
    const message = `Today: ${stats.total} calls, ${stats.connected} connected, ${stats.missed} missed`;
    NotificationService.showNotification('Daily Summary', message, {
      type: 'daily_summary',
    });
  },
};

export default NotificationService;
