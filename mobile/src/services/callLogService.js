import {PermissionsAndroid, Platform} from 'react-native';

// Note: This requires the 'react-native-call-log' package
// and proper Android permissions configuration

export const CallLogService = {
  // Request call log permissions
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

      const callLogGranted =
        granted[PermissionsAndroid.PERMISSIONS.READ_CALL_LOG] ===
        PermissionsAndroid.RESULTS.GRANTED;
      const phoneStateGranted =
        granted[PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE] ===
        PermissionsAndroid.RESULTS.GRANTED;

      return callLogGranted && phoneStateGranted;
    } catch (err) {
      console.error('Permission request error:', err);
      return false;
    }
  },

  // Check if permissions are granted
  checkPermissions: async () => {
    if (Platform.OS !== 'android') return false;

    try {
      const callLogPermission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
      );
      const phoneStatePermission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
      );

      return callLogPermission && phoneStatePermission;
    } catch (err) {
      console.error('Permission check error:', err);
      return false;
    }
  },

  // Get call logs from device
  // This is a mock implementation - actual implementation requires react-native-call-log
  getCallLogs: async (limit = 100) => {
    try {
      const hasPermission = await CallLogService.checkPermissions();
      if (!hasPermission) {
        const granted = await CallLogService.requestPermissions();
        if (!granted) {
          throw new Error('Call log permission denied');
        }
      }

      // In actual implementation, use react-native-call-log:
      // import CallLogs from 'react-native-call-log';
      // const logs = await CallLogs.loadAll();
      
      // Mock data structure for development
      return [];
    } catch (error) {
      console.error('Error getting call logs:', error);
      throw error;
    }
  },

  // Convert device call log to app format
  convertToAppFormat: (deviceLog) => {
    // Call types from Android: 1=incoming, 2=outgoing, 3=missed, 5=rejected
    const typeMap = {
      1: 'incoming',
      2: 'outgoing',
      3: 'missed',
      5: 'rejected',
    };

    return {
      contact_name: deviceLog.name || 'Unknown',
      contact_number: deviceLog.phoneNumber,
      call_type: typeMap[deviceLog.type] || 'outgoing',
      duration: parseInt(deviceLog.duration, 10) || 0,
      notes: '',
      device_timestamp: deviceLog.dateTime,
    };
  },

  // Sync device call logs to server
  syncCallLogs: async (apiCreateCall, lastSyncTime = null) => {
    try {
      const deviceLogs = await CallLogService.getCallLogs(50);
      
      // Filter new calls since last sync
      const newLogs = lastSyncTime
        ? deviceLogs.filter(log => new Date(log.dateTime) > new Date(lastSyncTime))
        : deviceLogs;

      const results = [];
      for (const log of newLogs) {
        try {
          const appFormat = CallLogService.convertToAppFormat(log);
          const result = await apiCreateCall(appFormat);
          results.push({success: true, data: result});
        } catch (error) {
          results.push({success: false, error: error.message, log});
        }
      }

      return {
        synced: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
        results,
      };
    } catch (error) {
      console.error('Sync error:', error);
      throw error;
    }
  },
};

export default CallLogService;
