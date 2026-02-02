import { PermissionsAndroid, Platform, NativeModules } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LAST_SYNC_KEY = 'last_call_sync';

export const CallLogService = {
  // Request permissions for call log access
  requestPermissions: async () => {
    if (Platform.OS !== 'android') {
      console.log('Call log access is only available on Android');
      return false;
    }

    try {
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
        PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
      ]);

      return (
        granted[PermissionsAndroid.PERMISSIONS.READ_CALL_LOG] === PermissionsAndroid.RESULTS.GRANTED &&
        granted[PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE] === PermissionsAndroid.RESULTS.GRANTED
      );
    } catch (err) {
      console.error('Permission request error:', err);
      return false;
    }
  },

  // Check if permissions are granted
  checkPermissions: async () => {
    if (Platform.OS !== 'android') return false;

    try {
      const callLog = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CALL_LOG);
      const phoneState = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE);
      return callLog && phoneState;
    } catch (err) {
      console.error('Permission check error:', err);
      return false;
    }
  },

  // Get call logs from device using react-native-call-log
  getCallLogs: async (limit = 50) => {
    try {
      // Dynamic import to handle when module isn't available
      const CallLogs = require('react-native-call-log').default;
      
      const hasPermission = await CallLogService.checkPermissions();
      if (!hasPermission) {
        const granted = await CallLogService.requestPermissions();
        if (!granted) throw new Error('Permission denied');
      }

      // Get call logs from device
      const logs = await CallLogs.load(limit);
      return logs || [];
    } catch (error) {
      console.error('Error getting call logs:', error);
      // Return empty array if module not available or error
      return [];
    }
  },

  // Convert device call log format to app format
  convertToAppFormat: (deviceLog) => {
    // Android call types: 1=incoming, 2=outgoing, 3=missed, 5=rejected
    const typeMap = {
      'INCOMING': 'incoming',
      'OUTGOING': 'outgoing', 
      'MISSED': 'missed',
      'REJECTED': 'rejected',
      '1': 'incoming',
      '2': 'outgoing',
      '3': 'missed',
      '5': 'rejected',
    };

    return {
      contact_name: deviceLog.name || deviceLog.phoneNumber || 'Unknown',
      contact_number: deviceLog.phoneNumber || '',
      call_type: typeMap[deviceLog.type] || typeMap[deviceLog.rawType] || 'outgoing',
      duration: parseInt(deviceLog.duration, 10) || 0,
      notes: `Synced from device - ${deviceLog.dateTime || ''}`,
      device_timestamp: deviceLog.timestamp || deviceLog.dateTime,
    };
  },

  // Get last sync timestamp
  getLastSyncTime: async () => {
    try {
      const timestamp = await AsyncStorage.getItem(LAST_SYNC_KEY);
      return timestamp ? parseInt(timestamp, 10) : null;
    } catch (error) {
      return null;
    }
  },

  // Save last sync timestamp  
  saveLastSyncTime: async () => {
    try {
      await AsyncStorage.setItem(LAST_SYNC_KEY, Date.now().toString());
    } catch (error) {
      console.error('Error saving sync time:', error);
    }
  },

  // Sync device call logs to server
  syncCallLogs: async (createCallApi) => {
    try {
      const deviceLogs = await CallLogService.getCallLogs(100);
      
      if (!deviceLogs || deviceLogs.length === 0) {
        return { synced: 0, failed: 0, message: 'No calls found on device' };
      }

      const lastSync = await CallLogService.getLastSyncTime();
      
      // Filter calls since last sync
      let logsToSync = deviceLogs;
      if (lastSync) {
        logsToSync = deviceLogs.filter(log => {
          const logTime = log.timestamp || new Date(log.dateTime).getTime();
          return logTime > lastSync;
        });
      }

      if (logsToSync.length === 0) {
        return { synced: 0, failed: 0, message: 'No new calls to sync' };
      }

      let synced = 0;
      let failed = 0;

      for (const log of logsToSync.slice(0, 50)) { // Limit to 50 at a time
        try {
          const appFormat = CallLogService.convertToAppFormat(log);
          await createCallApi(appFormat);
          synced++;
        } catch (error) {
          console.error('Failed to sync call:', error);
          failed++;
        }
      }

      await CallLogService.saveLastSyncTime();

      return { 
        synced, 
        failed, 
        message: `Synced ${synced} calls${failed > 0 ? `, ${failed} failed` : ''}` 
      };
    } catch (error) {
      console.error('Sync error:', error);
      throw error;
    }
  },
};

export default CallLogService;
