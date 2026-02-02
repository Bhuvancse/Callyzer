import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { CallLogService } from '../services/callLogService';
import { colors, spacing, borderRadius, fonts, shadows } from '../utils/theme';
import { getInitials } from '../utils/helpers';

export default function SettingsScreen() {
  const { user, logout } = useAuth();
  const [callLogPermission, setCallLogPermission] = useState(false);
  const [notifications, setNotifications] = useState({ missedCalls: true, dailyReport: true });

  useEffect(() => { checkPermissions(); }, []);

  const checkPermissions = async () => {
    const has = await CallLogService.checkPermissions();
    setCallLogPermission(has);
  };

  const handleRequestPermission = async () => {
    const granted = await CallLogService.requestPermissions();
    setCallLogPermission(granted);
    if (!granted) Alert.alert('Permission Denied', 'Enable call log access in settings to use auto-sync.');
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}><Text style={styles.title}>Settings</Text></View>

        <View style={styles.profileCard}>
          <View style={styles.profileAvatar}><Text style={styles.profileAvatarText}>{getInitials(user?.name)}</Text></View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
            <View style={styles.roleBadge}><Text style={styles.roleBadgeText}>{user?.role === 'admin' ? 'Team Admin' : 'Member'}</Text></View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Permissions</Text>
          <View style={styles.sectionContent}>
            <TouchableOpacity style={styles.settingRow} onPress={handleRequestPermission}>
              <View style={styles.settingIcon}><Feather name="phone" size={20} color={colors.primary} /></View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>Call Log Access</Text>
                <Text style={styles.settingSubtitle}>{callLogPermission ? 'Enabled - Auto-sync available' : 'Tap to enable auto-sync'}</Text>
              </View>
              <View style={[styles.permissionBadge, callLogPermission && styles.permissionBadgeActive]}>
                <Feather name={callLogPermission ? 'check' : 'x'} size={14} color={callLogPermission ? colors.white : colors.textMuted} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <View style={styles.sectionContent}>
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}><Feather name="phone-missed" size={20} color={colors.primary} /></View>
              <View style={styles.settingInfo}><Text style={styles.settingTitle}>Missed Call Alerts</Text></View>
              <Switch value={notifications.missedCalls} onValueChange={v => setNotifications({...notifications, missedCalls: v})} trackColor={{ false: colors.border, true: colors.primaryLight }} thumbColor={notifications.missedCalls ? colors.primary : colors.textMuted} />
            </View>
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}><Feather name="calendar" size={20} color={colors.primary} /></View>
              <View style={styles.settingInfo}><Text style={styles.settingTitle}>Daily Report</Text></View>
              <Switch value={notifications.dailyReport} onValueChange={v => setNotifications({...notifications, dailyReport: v})} trackColor={{ false: colors.border, true: colors.primaryLight }} thumbColor={notifications.dailyReport ? colors.primary : colors.textMuted} />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.sectionContent}>
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}><Feather name="info" size={20} color={colors.primary} /></View>
              <View style={styles.settingInfo}><Text style={styles.settingTitle}>Version</Text><Text style={styles.settingSubtitle}>1.0.0</Text></View>
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Feather name="log-out" size={20} color={colors.danger} /><Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.xl, paddingBottom: spacing['3xl'] },
  header: { marginBottom: spacing.xl },
  title: { fontSize: fonts.sizes.xl, fontWeight: '700', color: colors.text },
  profileCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: borderRadius.xl, padding: spacing.lg, marginBottom: spacing.xl, ...shadows.sm },
  profileAvatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
  profileAvatarText: { fontSize: fonts.sizes.xl, fontWeight: '600', color: colors.primary },
  profileInfo: { flex: 1, marginLeft: spacing.base },
  profileName: { fontSize: fonts.sizes.lg, fontWeight: '600', color: colors.text },
  profileEmail: { fontSize: fonts.sizes.sm, color: colors.textMuted, marginTop: 2 },
  roleBadge: { alignSelf: 'flex-start', backgroundColor: colors.primaryLight, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: borderRadius.full, marginTop: spacing.sm },
  roleBadgeText: { fontSize: fonts.sizes.xs, fontWeight: '500', color: colors.primary },
  section: { marginBottom: spacing.xl },
  sectionTitle: { fontSize: fonts.sizes.base, fontWeight: '600', color: colors.textSecondary, marginBottom: spacing.md, marginLeft: spacing.xs },
  sectionContent: { backgroundColor: colors.white, borderRadius: borderRadius.xl, ...shadows.sm },
  settingRow: { flexDirection: 'row', alignItems: 'center', padding: spacing.base, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  settingIcon: { width: 40, height: 40, borderRadius: borderRadius.lg, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
  settingInfo: { flex: 1, marginLeft: spacing.md },
  settingTitle: { fontSize: fonts.sizes.base, fontWeight: '500', color: colors.text },
  settingSubtitle: { fontSize: fonts.sizes.sm, color: colors.textMuted, marginTop: 2 },
  permissionBadge: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.borderLight, justifyContent: 'center', alignItems: 'center' },
  permissionBadgeActive: { backgroundColor: colors.success },
  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.white, borderRadius: borderRadius.xl, padding: spacing.base, borderWidth: 1, borderColor: colors.danger, ...shadows.sm },
  logoutButtonText: { fontSize: fonts.sizes.base, fontWeight: '600', color: colors.danger },
});
