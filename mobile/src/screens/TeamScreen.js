import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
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
import {useAuth} from '../context/AuthContext';
import {colors, spacing, borderRadius, fonts, shadows} from '../utils/theme';
import {formatDuration, getInitials} from '../utils/helpers';

const TeamScreen = () => {
  const {user} = useAuth();
  const [teams, setTeams] = useState([]);
  const [members, setMembers] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamDescription, setTeamDescription] = useState('');
  const [memberEmail, setMemberEmail] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [teamsRes, perfRes] = await Promise.all([
        api.getTeams(),
        api.getEmployeePerformance().catch(() => ({data: []})),
      ]);

      setTeams(teamsRes.data);
      setPerformance(perfRes.data);

      if (teamsRes.data.length > 0) {
        const membersRes = await api.getTeamMembers(teamsRes.data[0].id);
        setMembers(membersRes.data);
      }
    } catch (error) {
      console.error('Failed to load team data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleCreateTeam = async () => {
    if (!teamName) {
      Alert.alert('Error', 'Please enter a team name');
      return;
    }

    try {
      await api.createTeam({name: teamName, description: teamDescription});
      setShowCreateTeam(false);
      setTeamName('');
      setTeamDescription('');
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to create team');
    }
  };

  const handleAddMember = async () => {
    if (!memberEmail || !teams.length) {
      Alert.alert('Error', 'Please enter member email');
      return;
    }

    try {
      await api.addTeamMember(teams[0].id, memberEmail);
      setShowAddMember(false);
      setMemberEmail('');
      loadData();
    } catch (error) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to add member');
    }
  };

  const handleRemoveMember = (userId, userName) => {
    if (userId === user?.id) return;

    Alert.alert(
      'Remove Member',
      `Remove ${userName} from the team?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.removeTeamMember(teams[0].id, userId);
              loadData();
            } catch (error) {
              Alert.alert('Error', 'Failed to remove member');
            }
          },
        },
      ],
    );
  };

  const currentTeam = teams[0];
  const maxCalls = Math.max(...performance.map(p => p.total_calls), 1);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Team</Text>
            <Text style={styles.subtitle}>
              {currentTeam ? currentTeam.name : 'Manage your team'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() =>
              currentTeam ? setShowAddMember(true) : setShowCreateTeam(true)
            }>
            <Icon name="plus" size={20} color={colors.white} />
          </TouchableOpacity>
        </View>

        {!currentTeam ? (
          <View style={styles.emptyState}>
            <Icon name="users" size={64} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>No Team Yet</Text>
            <Text style={styles.emptyText}>
              Create a team to start tracking your employees' performance
            </Text>
            <TouchableOpacity
              style={styles.createTeamButton}
              onPress={() => setShowCreateTeam(true)}>
              <Icon name="users" size={18} color={colors.white} />
              <Text style={styles.createTeamButtonText}>Create Your Team</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Stats Cards */}
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Icon name="users" size={24} color={colors.primary} />
                <Text style={styles.statValue}>{members.length}</Text>
                <Text style={styles.statLabel}>Members</Text>
              </View>
              <View style={styles.statCard}>
                <Icon name="phone" size={24} color={colors.success} />
                <Text style={styles.statValue}>
                  {performance.reduce((sum, p) => sum + p.total_calls, 0)}
                </Text>
                <Text style={styles.statLabel}>Total Calls</Text>
              </View>
              <View style={styles.statCard}>
                <Icon name="trending-up" size={24} color={colors.info} />
                <Text style={styles.statValue}>
                  {performance.length > 0
                    ? Math.round(
                        performance.reduce((sum, p) => sum + p.connect_rate, 0) /
                          performance.length,
                      )
                    : 0}%
                </Text>
                <Text style={styles.statLabel}>Connect Rate</Text>
              </View>
            </View>

            {/* Team Members */}
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionTitle}>Team Members</Text>
              {members.map((member) => {
                const perf = performance.find(p => p.user_id === member.id);
                const progressWidth = perf
                  ? (perf.total_calls / maxCalls) * 100
                  : 0;

                return (
                  <TouchableOpacity
                    key={member.id}
                    style={styles.memberCard}
                    onLongPress={() =>
                      handleRemoveMember(member.id, member.name)
                    }>
                    <View style={styles.memberHeader}>
                      <View style={styles.memberAvatar}>
                        <Text style={styles.memberAvatarText}>
                          {getInitials(member.name)}
                        </Text>
                      </View>
                      <View style={styles.memberInfo}>
                        <View style={styles.memberNameRow}>
                          <Text style={styles.memberName}>{member.name}</Text>
                          {member.role === 'admin' && (
                            <View style={styles.adminBadge}>
                              <Text style={styles.adminBadgeText}>Admin</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.memberEmail}>{member.email}</Text>
                      </View>
                      {perf && (
                        <View style={styles.memberStats}>
                          <Text style={styles.memberStatValue}>
                            {perf.total_calls}
                          </Text>
                          <Text style={styles.memberStatLabel}>calls</Text>
                        </View>
                      )}
                    </View>

                    {perf && (
                      <View style={styles.progressContainer}>
                        <View style={styles.progressBar}>
                          <View
                            style={[
                              styles.progressFill,
                              {width: `${progressWidth}%`},
                            ]}
                          />
                        </View>
                        <Text style={styles.progressText}>
                          {formatDuration(perf.total_duration)} •{' '}
                          {perf.connect_rate}% connect
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      {/* Create Team Modal */}
      <Modal visible={showCreateTeam} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Team</Text>
              <TouchableOpacity onPress={() => setShowCreateTeam(false)}>
                <Icon name="x" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder="Team Name *"
              placeholderTextColor={colors.textMuted}
              value={teamName}
              onChangeText={setTeamName}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Description (optional)"
              placeholderTextColor={colors.textMuted}
              value={teamDescription}
              onChangeText={setTeamDescription}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowCreateTeam(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleCreateTeam}>
                <Text style={styles.submitButtonText}>Create Team</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Member Modal */}
      <Modal visible={showAddMember} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Team Member</Text>
              <TouchableOpacity onPress={() => setShowAddMember(false)}>
                <Icon name="x" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder="Member Email *"
              placeholderTextColor={colors.textMuted}
              value={memberEmail}
              onChangeText={setMemberEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Text style={styles.hintText}>
              The user must have an existing account
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowAddMember(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleAddMember}>
                <Text style={styles.submitButtonText}>Add Member</Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: spacing['3xl'],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing['3xl'],
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    ...shadows.sm,
  },
  emptyTitle: {
    fontSize: fonts.sizes.lg,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.lg,
  },
  emptyText: {
    fontSize: fonts.sizes.base,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  createTeamButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.full,
  },
  createTeamButtonText: {
    fontSize: fonts.sizes.base,
    fontWeight: '600',
    color: colors.white,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    padding: spacing.base,
    alignItems: 'center',
    ...shadows.sm,
  },
  statValue: {
    fontSize: fonts.sizes.xl,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  statLabel: {
    fontSize: fonts.sizes.xs,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  sectionContainer: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    padding: spacing.base,
    ...shadows.sm,
  },
  sectionTitle: {
    fontSize: fonts.sizes.lg,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.md,
  },
  memberCard: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  memberAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  memberAvatarText: {
    fontSize: fonts.sizes.md,
    fontWeight: '600',
    color: colors.primary,
  },
  memberInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  memberNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  memberName: {
    fontSize: fonts.sizes.base,
    fontWeight: '600',
    color: colors.text,
  },
  adminBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  adminBadgeText: {
    fontSize: fonts.sizes.xs,
    fontWeight: '500',
    color: colors.primary,
  },
  memberEmail: {
    fontSize: fonts.sizes.sm,
    color: colors.textMuted,
    marginTop: 2,
  },
  memberStats: {
    alignItems: 'flex-end',
  },
  memberStatValue: {
    fontSize: fonts.sizes.lg,
    fontWeight: '600',
    color: colors.text,
  },
  memberStatLabel: {
    fontSize: fonts.sizes.xs,
    color: colors.textMuted,
  },
  progressContainer: {
    marginTop: spacing.md,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.borderLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  progressText: {
    fontSize: fonts.sizes.xs,
    color: colors.textMuted,
    marginTop: spacing.xs,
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
  hintText: {
    fontSize: fonts.sizes.sm,
    color: colors.textMuted,
    marginBottom: spacing.md,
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

export default TeamScreen;
