import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import {useAuth} from '../context/AuthContext';
import {CallLogService} from '../services/callLogService';
import {NotificationService} from '../services/notificationService';
import {colors, spacing, borderRadius, fonts, shadows} from '../utils/theme';
import {getInitials} from '../utils/helpers';

const SettingsScreen = () => {
  const {user, logout} = useAuth();
  const [notifications, setNotifications] = useState({
    missedCalls: true,
    dailyReport: true,
    weeklyReport: true,
    leadReminders: true,
  });
  const [callLogPermission, setCallLogPermission] = useState(false);

  useEffect(() => {
    loadPreferences();
    checkPermissions();
  }, []);

  const loadPreferences = async () => {
    const prefs = await NotificationService.loadPreferences();
    setNotifications(prefs);
  };

  const checkPermissions = async () => {
    const hasPermission = await CallLogService.checkPermissions();
    setCallLogPermission(hasPermission);
  };

  const handleNotificationChange = async (key, value) => {
    const newPrefs = {...notifications, [key]: value};
    setNotifications(newPrefs);
    await NotificationService.savePreferences(newPrefs);
  };

  const handleRequestCallLogPermission = async () => {
    const granted = await CallLogService.requestPermissions();
    setCallLogPermission(granted);
    if (!granted) {
      Alert.alert(
        'Permission Denied',
        'Please enable call log access in your device settings to use automatic call sync.',
      );
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Logout', style: 'destructive', onPress: logout},
    ]);
  };

  const SettingRow = ({icon, title, subtitle, value, onValueChange, type = 'switch'}) => (
    <View style={styles.settingRow}>
      <View style={styles.settingIcon}>
        <Icon name={icon} size={20} color={colors.primary} />
      </View>
      <View style={styles.settingInfo}>
        <Text style={styles.settingTitle}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      {type === 'switch' && (
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{false: colors.border, true: colors.primaryLight}}
          thumbColor={value ? colors.primary : colors.textMuted}
        />
      )}
      {type === 'arrow' && (
        <Icon name="chevron-right" size={20} color={colors.textMuted} />
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>Manage your preferences</Text>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileAvatar}>
            <Text style={styles.profileAvatarText}>{getInitials(user?.name)}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>
                {user?.role === 'admin' ? 'Team Admin' : 'Team Member'}
              </Text>
            </View>
          </View>
        </View>

        {/* Permissions Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Permissions</Text>
          <View style={styles.sectionContent}>
            <TouchableOpacity
              style={styles.settingRow}
              onPress={handleRequestCallLogPermission}>
              <View style={styles.settingIcon}>
                <Icon name="phone" size={20} color={colors.primary} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Call Log Access</Text>
                <Text style={styles.settingSubtitle}>
                  {callLogPermission
                    ? 'Enabled - Auto-sync calls from device'
                    : 'Tap to enable automatic call syncing'}
                </Text>
              </View>
              <View
                style={[
                  styles.permissionBadge,
                  callLogPermission && styles.permissionBadgeActive,
                ]}>
                <Icon
                  name={callLogPermission ? 'check' : 'x'}
                  size={14}
                  color={callLogPermission ? colors.white : colors.textMuted}
                />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Notifications Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <View style={styles.sectionContent}>
            <SettingRow
              icon="phone-missed"
              title="Missed Call Alerts"
              subtitle="Get notified about missed calls"
              value={notifications.missedCalls}
              onValueChange={(v) => handleNotificationChange('missedCalls', v)}
            />
            <SettingRow
              icon="calendar"
              title="Daily Report"
              subtitle="Receive daily call summary"
              value={notifications.dailyReport}
              onValueChange={(v) => handleNotificationChange('dailyReport', v)}
            />
            <SettingRow
              icon="bar-chart-2"
              title="Weekly Report"
              subtitle="Weekly performance summary"
              value={notifications.weeklyReport}
              onValueChange={(v) => handleNotificationChange('weeklyReport', v)}
            />
            <SettingRow
              icon="bell"
              title="Lead Reminders"
              subtitle="Follow-up reminders for leads"
              value={notifications.leadReminders}
              onValueChange={(v) => handleNotificationChange('leadReminders', v)}
            />
          </View>
        </View>

        {/* About Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.sectionContent}>
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <Icon name="info" size={20} color={colors.primary} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Version</Text>
                <Text style={styles.settingSubtitle}>1.0.0</Text>
              </View>
            </View>
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <Icon name="award" size={20} color={colors.primary} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>License</Text>
                <Text style={styles.settingSubtitle}>Enterprise</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Icon name="log-out" size={20} color={colors.danger} />
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: spacing['3xl'],
  },
  header: {
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: fonts.sizes.xl,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: fonts.sizes.base,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    ...shadows.sm,
  },
  profileAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileAvatarText: {
    fontSize: fonts.sizes.xl,
    fontWeight: '600',
    color: colors.primary,
  },
  profileInfo: {
    flex: 1,
    marginLeft: spacing.base,
  },
  profileName: {
    fontSize: fonts.sizes.lg,
    fontWeight: '600',
    color: colors.text,
  },
  profileEmail: {
    fontSize: fonts.sizes.sm,
    color: colors.textMuted,
    marginTop: 2,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    marginTop: spacing.sm,
  },
  roleBadgeText: {
    fontSize: fonts.sizes.xs,
    fontWeight: '500',
    color: colors.primary,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: fonts.sizes.base,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.md,
    marginLeft: spacing.xs,
  },
  sectionContent: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    ...shadows.sm,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.base,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  settingTitle: {
    fontSize: fonts.sizes.base,
    fontWeight: '500',
    color: colors.text,
  },
  settingSubtitle: {
    fontSize: fonts.sizes.sm,
    color: colors.textMuted,
    marginTop: 2,
  },
  permissionBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionBadgeActive: {
    backgroundColor: colors.success,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.danger,
    ...shadows.sm,
  },
  logoutButtonText: {
    fontSize: fonts.sizes.base,
    fontWeight: '600',
    color: colors.danger,
  },
});

export default SettingsScreen;
