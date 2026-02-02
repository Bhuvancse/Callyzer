import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput,
  Modal, Alert, RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { api } from '../services/api';
import { CallLogService } from '../services/callLogService';
import { colors, spacing, borderRadius, fonts, shadows } from '../utils/theme';
import { formatDuration, formatRelativeTime, getCallTypeColor } from '../utils/helpers';

const CALL_TYPES = ['all', 'incoming', 'outgoing', 'missed', 'rejected'];

export default function CallsScreen() {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [formData, setFormData] = useState({
    contact_name: '', contact_number: '', call_type: 'outgoing', duration: '', notes: '',
  });

  useEffect(() => { loadCalls(); }, [filter]);

  const loadCalls = async () => {
    try {
      const params = filter !== 'all' ? { call_type: filter } : {};
      const response = await api.getCalls(params);
      setCalls(response.data);
    } catch (error) {
      console.error('Failed to load calls:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSyncFromDevice = async () => {
    setSyncing(true);
    try {
      const result = await CallLogService.syncCallLogs(api.createCall);
      Alert.alert('Sync Complete', result.message);
      loadCalls();
    } catch (error) {
      Alert.alert('Sync Failed', error.message || 'Could not sync calls. Make sure permissions are granted.');
    } finally {
      setSyncing(false);
    }
  };

  const handleAddCall = async () => {
    if (!formData.contact_name || !formData.contact_number) {
      Alert.alert('Error', 'Please fill in contact name and number');
      return;
    }
    try {
      await api.createCall({ ...formData, duration: parseInt(formData.duration, 10) || 0 });
      setShowAddModal(false);
      setFormData({ contact_name: '', contact_number: '', call_type: 'outgoing', duration: '', notes: '' });
      loadCalls();
    } catch (error) {
      Alert.alert('Error', 'Failed to add call');
    }
  };

  const handleDeleteCall = (id) => {
    Alert.alert('Delete Call', 'Delete this call?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await api.deleteCall(id); loadCalls(); } catch (e) { Alert.alert('Error', 'Failed to delete'); }
      }},
    ]);
  };

  const filteredCalls = calls.filter(call => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return call.contact_name.toLowerCase().includes(q) || call.contact_number.includes(q);
  });

  const getCallIcon = (type) => ({ incoming: 'phone-incoming', outgoing: 'phone-outgoing', missed: 'phone-missed', rejected: 'phone-off' }[type] || 'phone');

  const renderCallItem = ({ item }) => (
    <TouchableOpacity style={styles.callItem} onLongPress={() => handleDeleteCall(item.id)}>
      <View style={[styles.callTypeIcon, { backgroundColor: `${getCallTypeColor(item.call_type)}15` }]}>
        <Feather name={getCallIcon(item.call_type)} size={18} color={getCallTypeColor(item.call_type)} />
      </View>
      <View style={styles.callInfo}>
        <Text style={styles.contactName}>{item.contact_name}</Text>
        <Text style={styles.contactNumber}>{item.contact_number}</Text>
      </View>
      <View style={styles.callMeta}>
        <Text style={styles.callDuration}>{formatDuration(item.duration)}</Text>
        <Text style={styles.callTime}>{formatRelativeTime(item.created_at)}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Call Logs</Text>
          <Text style={styles.subtitle}>Track your call history</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.syncButton} onPress={handleSyncFromDevice} disabled={syncing}>
            {syncing ? <ActivityIndicator size="small" color={colors.primary} /> : <Feather name="refresh-cw" size={20} color={colors.primary} />}
          </TouchableOpacity>
          <TouchableOpacity style={styles.addButton} onPress={() => setShowAddModal(true)}>
            <Feather name="plus" size={20} color={colors.white} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Feather name="search" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search..."
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <View style={styles.filterContainer}>
        {CALL_TYPES.map(type => (
          <TouchableOpacity key={type} style={[styles.filterTab, filter === type && styles.filterTabActive]} onPress={() => setFilter(type)}>
            <Text style={[styles.filterText, filter === type && styles.filterTextActive]}>{type.charAt(0).toUpperCase() + type.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredCalls}
        keyExtractor={item => item.id}
        renderItem={renderCallItem}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadCalls(); }} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="phone" size={48} color={colors.textMuted} />
            <Text style={styles.emptyText}>No calls found</Text>
            <TouchableOpacity style={styles.emptyButton} onPress={handleSyncFromDevice}>
              <Text style={styles.emptyButtonText}>Sync from device</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Log New Call</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}><Feather name="x" size={24} color={colors.text} /></TouchableOpacity>
            </View>
            <TextInput style={styles.modalInput} placeholder="Contact Name" placeholderTextColor={colors.textMuted} value={formData.contact_name} onChangeText={t => setFormData({...formData, contact_name: t})} />
            <TextInput style={styles.modalInput} placeholder="Phone Number" placeholderTextColor={colors.textMuted} value={formData.contact_number} onChangeText={t => setFormData({...formData, contact_number: t})} keyboardType="phone-pad" />
            <View style={styles.typeSelector}>
              {['incoming', 'outgoing', 'missed', 'rejected'].map(type => (
                <TouchableOpacity key={type} style={[styles.typeOption, formData.call_type === type && styles.typeOptionActive]} onPress={() => setFormData({...formData, call_type: type})}>
                  <Feather name={getCallIcon(type)} size={16} color={formData.call_type === type ? colors.white : getCallTypeColor(type)} />
                </TouchableOpacity>
              ))}
            </View>
            <TextInput style={styles.modalInput} placeholder="Duration (seconds)" placeholderTextColor={colors.textMuted} value={formData.duration} onChangeText={t => setFormData({...formData, duration: t})} keyboardType="numeric" />
            <TextInput style={[styles.modalInput, { height: 80, textAlignVertical: 'top' }]} placeholder="Notes (optional)" placeholderTextColor={colors.textMuted} value={formData.notes} onChangeText={t => setFormData({...formData, notes: t})} multiline />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setShowAddModal(false)}><Text style={styles.cancelButtonText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.submitButton} onPress={handleAddCall}><Text style={styles.submitButtonText}>Log Call</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.xl, paddingBottom: spacing.base },
  title: { fontSize: fonts.sizes.xl, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: fonts.sizes.base, color: colors.textSecondary, marginTop: spacing.xs },
  headerActions: { flexDirection: 'row', gap: spacing.sm },
  syncButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
  addButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, marginHorizontal: spacing.xl, paddingHorizontal: spacing.base, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border },
  searchInput: { flex: 1, height: 44, marginLeft: spacing.sm, fontSize: fonts.sizes.base, color: colors.text },
  filterContainer: { flexDirection: 'row', paddingHorizontal: spacing.xl, paddingVertical: spacing.md, gap: spacing.sm },
  filterTab: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.full, backgroundColor: colors.white },
  filterTabActive: { backgroundColor: colors.primary },
  filterText: { fontSize: fonts.sizes.sm, color: colors.textMuted, fontWeight: '500' },
  filterTextActive: { color: colors.white },
  listContent: { padding: spacing.xl, paddingTop: spacing.sm },
  callItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, padding: spacing.base, borderRadius: borderRadius.xl, marginBottom: spacing.md, ...shadows.sm },
  callTypeIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  callInfo: { flex: 1, marginLeft: spacing.md },
  contactName: { fontSize: fonts.sizes.base, fontWeight: '600', color: colors.text },
  contactNumber: { fontSize: fonts.sizes.sm, color: colors.textMuted, marginTop: 2 },
  callMeta: { alignItems: 'flex-end' },
  callDuration: { fontSize: fonts.sizes.base, fontWeight: '500', color: colors.text },
  callTime: { fontSize: fonts.sizes.xs, color: colors.textMuted, marginTop: 2 },
  emptyState: { alignItems: 'center', padding: spacing['3xl'] },
  emptyText: { fontSize: fonts.sizes.md, color: colors.textMuted, marginTop: spacing.md },
  emptyButton: { marginTop: spacing.lg, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: colors.primaryLight, borderRadius: borderRadius.full },
  emptyButtonText: { fontSize: fonts.sizes.base, fontWeight: '500', color: colors.primary },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.white, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.xl, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xl },
  modalTitle: { fontSize: fonts.sizes.lg, fontWeight: '600', color: colors.text },
  modalInput: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.lg, padding: spacing.base, fontSize: fonts.sizes.base, color: colors.text, marginBottom: spacing.md },
  typeSelector: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.md, gap: spacing.sm },
  typeOption: { flex: 1, paddingVertical: spacing.md, borderRadius: borderRadius.lg, backgroundColor: colors.background, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  typeOptionActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  modalActions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  cancelButton: { flex: 1, paddingVertical: spacing.md, borderRadius: borderRadius.full, backgroundColor: colors.background, alignItems: 'center' },
  cancelButtonText: { fontSize: fonts.sizes.base, fontWeight: '500', color: colors.textSecondary },
  submitButton: { flex: 1, paddingVertical: spacing.md, borderRadius: borderRadius.full, backgroundColor: colors.primary, alignItems: 'center' },
  submitButtonText: { fontSize: fonts.sizes.base, fontWeight: '600', color: colors.white },
});
