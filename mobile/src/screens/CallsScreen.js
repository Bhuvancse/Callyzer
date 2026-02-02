import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import {api} from '../services/api';
import {CallLogService} from '../services/callLogService';
import {colors, spacing, borderRadius, fonts, shadows} from '../utils/theme';
import {formatDuration, formatRelativeTime, getCallTypeColor} from '../utils/helpers';

const CALL_TYPES = ['all', 'incoming', 'outgoing', 'missed', 'rejected'];

const CallsScreen = () => {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [formData, setFormData] = useState({
    contact_name: '',
    contact_number: '',
    call_type: 'outgoing',
    duration: '',
    notes: '',
  });

  useEffect(() => {
    loadCalls();
  }, [filter]);

  const loadCalls = async () => {
    try {
      const params = filter !== 'all' ? {call_type: filter} : {};
      const response = await api.getCalls(params);
      setCalls(response.data);
    } catch (error) {
      console.error('Failed to load calls:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCalls();
  };

  const handleSyncFromDevice = async () => {
    setSyncing(true);
    try {
      const result = await CallLogService.syncCallLogs(async (data) => {
        await api.createCall(data);
      });
      Alert.alert(
        'Sync Complete',
        `Synced ${result.synced} calls. ${result.failed} failed.`,
      );
      loadCalls();
    } catch (error) {
      Alert.alert('Sync Failed', error.message);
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
      await api.createCall({
        ...formData,
        duration: parseInt(formData.duration, 10) || 0,
      });
      setShowAddModal(false);
      setFormData({
        contact_name: '',
        contact_number: '',
        call_type: 'outgoing',
        duration: '',
        notes: '',
      });
      loadCalls();
    } catch (error) {
      Alert.alert('Error', 'Failed to add call');
    }
  };

  const handleDeleteCall = (id) => {
    Alert.alert('Delete Call', 'Are you sure you want to delete this call?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteCall(id);
            loadCalls();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete call');
          }
        },
      },
    ]);
  };

  const filteredCalls = calls.filter((call) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      call.contact_name.toLowerCase().includes(query) ||
      call.contact_number.includes(query)
    );
  });

  const getCallIcon = (type) => {
    const icons = {
      incoming: 'phone-incoming',
      outgoing: 'phone-outgoing',
      missed: 'phone-missed',
      rejected: 'phone-off',
    };
    return icons[type] || 'phone';
  };

  const renderCallItem = ({item}) => (
    <TouchableOpacity
      style={styles.callItem}
      onLongPress={() => handleDeleteCall(item.id)}>
      <View
        style={[
          styles.callTypeIcon,
          {backgroundColor: `${getCallTypeColor(item.call_type)}15`},
        ]}>
        <Icon
          name={getCallIcon(item.call_type)}
          size={18}
          color={getCallTypeColor(item.call_type)}
        />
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
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Call Logs</Text>
          <Text style={styles.subtitle}>Track your call history</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.syncButton}
            onPress={handleSyncFromDevice}
            disabled={syncing}>
            {syncing ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Icon name="refresh-cw" size={20} color={colors.primary} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowAddModal(true)}>
            <Icon name="plus" size={20} color={colors.white} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Icon name="search" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or number..."
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        {CALL_TYPES.map((type) => (
          <TouchableOpacity
            key={type}
            style={[styles.filterTab, filter === type && styles.filterTabActive]}
            onPress={() => setFilter(type)}>
            <Text
              style={[
                styles.filterText,
                filter === type && styles.filterTextActive,
              ]}>
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Call List */}
      <FlatList
        data={filteredCalls}
        keyExtractor={(item) => item.id}
        renderItem={renderCallItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="phone" size={48} color={colors.textMuted} />
            <Text style={styles.emptyText}>No calls found</Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => setShowAddModal(true)}>
              <Text style={styles.emptyButtonText}>Log your first call</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Add Call Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Log New Call</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Icon name="x" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder="Contact Name"
              placeholderTextColor={colors.textMuted}
              value={formData.contact_name}
              onChangeText={(text) =>
                setFormData({...formData, contact_name: text})
              }
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Phone Number"
              placeholderTextColor={colors.textMuted}
              value={formData.contact_number}
              onChangeText={(text) =>
                setFormData({...formData, contact_number: text})
              }
              keyboardType="phone-pad"
            />

            <View style={styles.typeSelector}>
              {['incoming', 'outgoing', 'missed', 'rejected'].map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeOption,
                    formData.call_type === type && styles.typeOptionActive,
                  ]}
                  onPress={() => setFormData({...formData, call_type: type})}>
                  <Icon
                    name={getCallIcon(type)}
                    size={16}
                    color={
                      formData.call_type === type
                        ? colors.white
                        : getCallTypeColor(type)
                    }
                  />
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder="Duration (seconds)"
              placeholderTextColor={colors.textMuted}
              value={formData.duration}
              onChangeText={(text) =>
                setFormData({...formData, duration: text})
              }
              keyboardType="numeric"
            />
            <TextInput
              style={[styles.modalInput, styles.modalInputMultiline]}
              placeholder="Notes (optional)"
              placeholderTextColor={colors.textMuted}
              value={formData.notes}
              onChangeText={(text) => setFormData({...formData, notes: text})}
              multiline
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowAddModal(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleAddCall}>
                <Text style={styles.submitButtonText}>Log Call</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.xl,
    paddingBottom: spacing.base,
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
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  syncButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    marginHorizontal: spacing.xl,
    paddingHorizontal: spacing.base,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    height: 44,
    marginLeft: spacing.sm,
    fontSize: fonts.sizes.base,
    color: colors.text,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  filterTab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.white,
  },
  filterTabActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    fontSize: fonts.sizes.sm,
    color: colors.textMuted,
    fontWeight: '500',
  },
  filterTextActive: {
    color: colors.white,
  },
  listContent: {
    padding: spacing.xl,
    paddingTop: spacing.sm,
  },
  callItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    padding: spacing.base,
    borderRadius: borderRadius.xl,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  callTypeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  contactName: {
    fontSize: fonts.sizes.base,
    fontWeight: '600',
    color: colors.text,
  },
  contactNumber: {
    fontSize: fonts.sizes.sm,
    color: colors.textMuted,
    marginTop: 2,
  },
  callMeta: {
    alignItems: 'flex-end',
  },
  callDuration: {
    fontSize: fonts.sizes.base,
    fontWeight: '500',
    color: colors.text,
  },
  callTime: {
    fontSize: fonts.sizes.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing['3xl'],
  },
  emptyText: {
    fontSize: fonts.sizes.md,
    color: colors.textMuted,
    marginTop: spacing.md,
  },
  emptyButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.full,
  },
  emptyButtonText: {
    fontSize: fonts.sizes.base,
    fontWeight: '500',
    color: colors.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.xl,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  modalTitle: {
    fontSize: fonts.sizes.lg,
    fontWeight: '600',
    color: colors.text,
  },
  modalInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    fontSize: fonts.sizes.base,
    color: colors.text,
    marginBottom: spacing.md,
  },
  modalInputMultiline: {
    height: 80,
    textAlignVertical: 'top',
  },
  typeSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  typeOption: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.background,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeOptionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: fonts.sizes.base,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  submitButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: fonts.sizes.base,
    fontWeight: '600',
    color: colors.white,
  },
});

export default CallsScreen;
