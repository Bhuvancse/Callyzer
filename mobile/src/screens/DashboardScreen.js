import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import {LineChart} from 'react-native-chart-kit';
import {useAuth} from '../context/AuthContext';
import {api} from '../services/api';
import {colors, spacing, borderRadius, fonts, shadows} from '../utils/theme';
import {formatDuration, formatShortDate} from '../utils/helpers';
import MetricCard from '../components/MetricCard';

const screenWidth = Dimensions.get('window').width;

const DashboardScreen = () => {
  const {user, isAdmin} = useAuth();
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [topCallers, setTopCallers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, chartRes, callersRes] = await Promise.all([
        api.getDashboardStats(),
        api.getChartData(7),
        api.getTopCallers(5),
      ]);

      setStats(statsRes.data);
      setChartData(chartRes.data);
      setTopCallers(callersRes.data);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const getChartConfig = () => ({
    backgroundGradientFrom: colors.white,
    backgroundGradientTo: colors.white,
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(0, 102, 255, ${opacity})`,
    labelColor: () => colors.textMuted,
    style: {borderRadius: 16},
    propsForDots: {
      r: '4',
      strokeWidth: '2',
      stroke: colors.primary,
    },
  });

  const formatChartData = () => {
    if (!chartData.length) {
      return {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{data: [0, 0, 0, 0, 0, 0, 0]}],
      };
    }

    return {
      labels: chartData.slice(-7).map(d => formatShortDate(d.date)),
      datasets: [
        {
          data: chartData.slice(-7).map(d => d.incoming + d.outgoing),
          color: () => colors.primary,
          strokeWidth: 2,
        },
      ],
    };
  };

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
            <Text style={styles.greeting}>
              Welcome back, {user?.name?.split(' ')[0]}!
            </Text>
            <Text style={styles.subtitle}>
              {isAdmin ? 'Team Overview' : 'Your Call Analytics'}
            </Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.name?.charAt(0).toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Main Metrics */}
        <View style={styles.metricsGrid}>
          <MetricCard
            title="Total Calls"
            value={stats?.total_calls || 0}
            subtitle={`${formatDuration(stats?.total_duration || 0)} total`}
            icon="phone"
            color={colors.primary}
          />
          <MetricCard
            title="Incoming"
            value={stats?.incoming_calls || 0}
            icon="phone-incoming"
            color={colors.incoming}
          />
          <MetricCard
            title="Outgoing"
            value={stats?.outgoing_calls || 0}
            icon="phone-outgoing"
            color={colors.outgoing}
          />
          <MetricCard
            title="Connected"
            value={`${stats?.connected_rate || 0}%`}
            icon="trending-up"
            color={colors.success}
          />
        </View>

        {/* Secondary Metrics */}
        <View style={styles.metricsGrid}>
          <MetricCard
            title="Missed"
            value={stats?.missed_calls || 0}
            icon="phone-missed"
            color={colors.missed}
            small
          />
          <MetricCard
            title="Rejected"
            value={stats?.rejected_calls || 0}
            icon="phone-off"
            color={colors.rejected}
            small
          />
          <MetricCard
            title="Avg Duration"
            value={formatDuration(Math.round(stats?.avg_duration || 0))}
            icon="clock"
            color={colors.info}
            small
          />
          <MetricCard
            title="Leads"
            value={stats?.total_leads || 0}
            icon="user-check"
            color={colors.primary}
            small
          />
        </View>

        {/* Chart */}
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Call Trends</Text>
          <Text style={styles.chartSubtitle}>Last 7 days activity</Text>
          <LineChart
            data={formatChartData()}
            width={screenWidth - spacing.xl * 2 - spacing.base * 2}
            height={200}
            chartConfig={getChartConfig()}
            bezier
            style={styles.chart}
          />
        </View>

        {/* Top Callers */}
        <View style={styles.topCallersContainer}>
          <Text style={styles.chartTitle}>Top Performers</Text>
          <Text style={styles.chartSubtitle}>
            {isAdmin ? 'Team members by calls' : 'Your ranking'}
          </Text>
          {topCallers.length === 0 ? (
            <View style={styles.emptyState}>
              <Icon name="phone" size={32} color={colors.textMuted} />
              <Text style={styles.emptyText}>No call data yet</Text>
            </View>
          ) : (
            topCallers.map((caller, index) => (
              <View key={caller.user_id} style={styles.callerItem}>
                <View style={styles.callerRank}>
                  {index < 3 ? (
                    <Icon
                      name="award"
                      size={20}
                      color={
                        index === 0
                          ? '#FFD700'
                          : index === 1
                          ? '#C0C0C0'
                          : '#CD7F32'
                      }
                    />
                  ) : (
                    <Text style={styles.rankNumber}>{index + 1}</Text>
                  )}
                </View>
                <View style={styles.callerAvatar}>
                  <Text style={styles.callerAvatarText}>
                    {caller.user_name?.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.callerInfo}>
                  <Text style={styles.callerName}>{caller.user_name}</Text>
                  <Text style={styles.callerStats}>
                    {caller.total_calls} calls • {formatDuration(caller.total_duration)}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  greeting: {
    fontSize: fonts.sizes.xl,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: fonts.sizes.base,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: fonts.sizes.lg,
    fontWeight: '600',
    color: colors.primary,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -spacing.sm,
    marginBottom: spacing.md,
  },
  chartContainer: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    padding: spacing.base,
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  chartTitle: {
    fontSize: fonts.sizes.lg,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  chartSubtitle: {
    fontSize: fonts.sizes.sm,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  chart: {
    borderRadius: borderRadius.lg,
    marginLeft: -spacing.md,
  },
  topCallersContainer: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    padding: spacing.base,
    ...shadows.sm,
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    fontSize: fonts.sizes.base,
    color: colors.textMuted,
    marginTop: spacing.md,
  },
  callerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  callerRank: {
    width: 28,
    alignItems: 'center',
  },
  rankNumber: {
    fontSize: fonts.sizes.base,
    color: colors.textMuted,
    fontWeight: '500',
  },
  callerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  callerAvatarText: {
    fontSize: fonts.sizes.base,
    fontWeight: '600',
    color: colors.primary,
  },
  callerInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  callerName: {
    fontSize: fonts.sizes.base,
    fontWeight: '500',
    color: colors.text,
  },
  callerStats: {
    fontSize: fonts.sizes.sm,
    color: colors.textMuted,
    marginTop: 2,
  },
});

export default DashboardScreen;
