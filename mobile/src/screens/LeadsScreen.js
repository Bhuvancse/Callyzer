import React, {useState, useEffect} from 'react';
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
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import {api} from '../services/api';
import {colors, spacing, borderRadius, fonts, shadows} from '../utils/theme';
import {getLeadStatusColor, getInitials, formatRelativeTime} from '../utils/helpers';

const STATUSES = ['all', 'new', 'contacted', 'qualified', 'converted', 'lost'];

const LeadsScreen = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    status: 'new',
    notes: '',
  });

  useEffect(() => {
    loadLeads();
  }, [filter]);

  const loadLeads = async () => {
    try {
      const params = filter !== 'all' ? {status: filter} : {};
      const response = await api.getLeads(params);
      setLeads(response.data);
    } catch (error) {
      console.error('Failed to load leads:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadLeads();
  };

  const openAddModal = () => {
    setEditingLead(null);
    setFormData({
      name: '',
      email: '',
      phone: '',
      company: '',
      status: 'new',
      notes: '',
    });
    setShowModal(true);
  };

  const openEditModal = (lead) => {
    setEditingLead(lead);
    setFormData({
      name: lead.name,
      email: lead.email || '',
      phone: lead.phone,
      company: lead.company || '',
      status: lead.status,
      notes: lead.notes || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.phone) {
      Alert.alert('Error', 'Please fill in name and phone');
      return;
    }

    try {
      if (editingLead) {
        await api.updateLead(editingLead.id, formData);
      } else {
        await api.createLead(formData);
      }
      setShowModal(false);
      loadLeads();
    } catch (error) {
      Alert.alert('Error', 'Failed to save lead');
    }
  };

  const handleDelete = (id) => {
    Alert.alert('Delete Lead', 'Are you sure you want to delete this lead?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteLead(id);
            loadLeads();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete lead');
          }
        },
      },
    ]);
  };

  const filteredLeads = leads.filter((lead) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      lead.name.toLowerCase().includes(query) ||
      lead.phone.includes(query) ||
      lead.company?.toLowerCase().includes(query)
    );
  });

  const renderLeadItem = ({item}) => (
    <TouchableOpacity
      style={styles.leadCard}
      onPress={() => openEditModal(item)}
      onLongPress={() => handleDelete(item.id)}>
      <View style={styles.leadHeader}>
        <View style={styles.leadAvatar}>
          <Text style={styles.leadAvatarText}>{getInitials(item.name)}</Text>
        </View>
        <View style={styles.leadInfo}>
          <Text style={styles.leadName}>{item.name}</Text>
          {item.company && (
            <Text style={styles.leadCompany}>{item.company}</Text>
          )}
        </View>
        <View
          style={[
            styles.statusBadge,
            {backgroundColor: `${getLeadStatusColor(item.status)}15`},
          ]}>
          <Text
            style={[styles.statusText, {color: getLeadStatusColor(item.status)}]}>
            {item.status}
          </Text>
        </View>
      </View>

      <View style={styles.leadDetails}>
        <View style={styles.detailItem}>
          <Icon name="phone" size={14} color={colors.textMuted} />
          <Text style={styles.detailText}>{item.phone}</Text>
        </View>
        {item.email && (
          <View style={styles.detailItem}>
            <Icon name="mail" size={14} color={colors.textMuted} />
            <Text style={styles.detailText}>{item.email}</Text>
          </View>
        )}
      </View>

      <View style={styles.leadFooter}>
        <View style={styles.callCount}>
          <Icon name="phone" size={12} color={colors.textMuted} />
          <Text style={styles.callCountText}>{item.call_count} calls</Text>
        </View>
        {item.last_contacted && (
          <Text style={styles.lastContacted}>
            Last: {formatRelativeTime(item.last_contacted)}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Leads</Text>
          <Text style={styles.subtitle}>Manage your leads</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
          <Icon name="plus" size={20} color={colors.white} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Icon name="search" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search leads..."
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Filter */}
      <FlatList
        horizontal
        data={STATUSES}
        keyExtractor={(item) => item}
        renderItem={({item}) => (
          <TouchableOpacity
            style={[styles.filterTab, filter === item && styles.filterTabActive]}
            onPress={() => setFilter(item)}>
            <Text
              style={[
                styles.filterText,
                filter === item && styles.filterTextActive,
              ]}>
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.filterList}
        showsHorizontalScrollIndicator={false}
      />

      {/* Leads List */}
      <FlatList
        data={filteredLeads}
        keyExtractor={(item) => item.id}
        renderItem={renderLeadItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="users" size={48} color={colors.textMuted} />
            <Text style={styles.emptyText}>No leads found</Text>
            <TouchableOpacity style={styles.emptyButton} onPress={openAddModal}>
              <Text style={styles.emptyButtonText}>Add your first lead</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Add/Edit Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingLead ? 'Edit Lead' : 'Add New Lead'}
              </Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Icon name="x" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder="Name *"
              placeholderTextColor={colors.textMuted}
              value={formData.name}
              onChangeText={(text) => setFormData({...formData, name: text})}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Phone *"
              placeholderTextColor={colors.textMuted}
              value={formData.phone}
              onChangeText={(text) => setFormData({...formData, phone: text})}
              keyboardType="phone-pad"
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Email"
              placeholderTextColor={colors.textMuted}
              value={formData.email}
              onChangeText={(text) => setFormData({...formData, email: text})}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Company"
              placeholderTextColor={colors.textMuted}
              value={formData.company}
              onChangeText={(text) => setFormData({...formData, company: text})}
            />

            <Text style={styles.statusLabel}>Status</Text>
            <View style={styles.statusSelector}>
              {['new', 'contacted', 'qualified', 'converted', 'lost'].map(
                (status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusOption,
                      formData.status === status && {
                        backgroundColor: getLeadStatusColor(status),
                      },
                    ]}
                    onPress={() => setFormData({...formData, status})}>
                    <Text
                      style={[
                        styles.statusOptionText,
                        formData.status === status && {color: colors.white},
                      ]}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ),
              )}
            </View>

            <TextInput
              style={[styles.modalInput, styles.modalInputMultiline]}
              placeholder="Notes"
              placeholderTextColor={colors.textMuted}
              value={formData.notes}
              onChangeText={(text) => setFormData({...formData, notes: text})}
              multiline
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowModal(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleSubmit}>
                <Text style={styles.submitButtonText}>
                  {editingLead ? 'Update' : 'Add Lead'}
                </Text>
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
  filterList: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  filterTab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.white,
    marginRight: spacing.sm,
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
  leadCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    padding: spacing.base,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  leadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  leadAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  leadAvatarText: {
    fontSize: fonts.sizes.lg,
    fontWeight: '600',
    color: colors.primary,
  },
  leadInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  leadName: {
    fontSize: fonts.sizes.md,
    fontWeight: '600',
    color: colors.text,
  },
  leadCompany: {
    fontSize: fonts.sizes.sm,
    color: colors.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  statusText: {
    fontSize: fonts.sizes.xs,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  leadDetails: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: spacing.sm,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailText: {
    fontSize: fonts.sizes.sm,
    color: colors.textSecondary,
  },
  leadFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  callCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  callCountText: {
    fontSize: fonts.sizes.xs,
    color: colors.textMuted,
  },
  lastContacted: {
    fontSize: fonts.sizes.xs,
    color: colors.textMuted,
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
    maxHeight: '85%',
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
  statusLabel: {
    fontSize: fonts.sizes.base,
    fontWeight: '500',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  statusSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statusOption: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusOptionText: {
    fontSize: fonts.sizes.sm,
    color: colors.textSecondary,
    fontWeight: '500',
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

export default LeadsScreen;
