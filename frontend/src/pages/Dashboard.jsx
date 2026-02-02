import { useState, useEffect } from 'react';
import { Layout } from '../components/layout/Layout';
import { Header } from '../components/layout/Header';
import { MetricCard } from '../components/dashboard/MetricCard';
import { CallChart } from '../components/dashboard/CallChart';
import { TopCallersTable } from '../components/dashboard/TopCallersTable';
import { analyticsApi, formatDuration } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { 
  Phone, 
  PhoneIncoming, 
  PhoneOutgoing, 
  PhoneMissed, 
  PhoneOff,
  Clock,
  Users,
  UserCheck,
  TrendingUp
} from 'lucide-react';
import { Skeleton } from '../components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [topCallers, setTopCallers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('7');

  useEffect(() => {
    loadDashboardData();
  }, [period]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [statsRes, chartRes, callersRes] = await Promise.all([
        analyticsApi.getDashboard(),
        analyticsApi.getChart(parseInt(period)),
        analyticsApi.getTopCallers(5),
      ]);
      
      setStats(statsRes.data);
      setChartData(chartRes.data);
      setTopCallers(callersRes.data);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const LoadingSkeleton = () => (
    <div className="space-y-6 p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map(i => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );

  return (
    <Layout>
      <Header 
        title={`Welcome back, ${user?.name?.split(' ')[0]}!`}
        subtitle={isAdmin ? 'Team Overview' : 'Your Call Analytics'}
      />
      
      {loading ? (
        <LoadingSkeleton />
      ) : (
        <div className="p-6 space-y-6 animate-fade-in">
          {/* Period Selector */}
          <div className="flex justify-end">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-40" data-testid="period-selector">
                <SelectValue placeholder="Select period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="14">Last 14 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Main Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <MetricCard
              title="Total Calls"
              value={stats?.total_calls || 0}
              subtitle={`${formatDuration(stats?.total_duration || 0)} total time`}
              icon={Phone}
              variant="default"
              data-testid="metric-total-calls"
            />
            <MetricCard
              title="Incoming"
              value={stats?.incoming_calls || 0}
              icon={PhoneIncoming}
              variant="incoming"
              data-testid="metric-incoming"
            />
            <MetricCard
              title="Outgoing"
              value={stats?.outgoing_calls || 0}
              icon={PhoneOutgoing}
              variant="outgoing"
              data-testid="metric-outgoing"
            />
            <MetricCard
              title="Connected Rate"
              value={`${stats?.connected_rate || 0}%`}
              icon={TrendingUp}
              variant="default"
              data-testid="metric-connect-rate"
            />
          </div>

          {/* Secondary Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <MetricCard
              title="Missed Calls"
              value={stats?.missed_calls || 0}
              icon={PhoneMissed}
              variant="missed"
              data-testid="metric-missed"
            />
            <MetricCard
              title="Rejected Calls"
              value={stats?.rejected_calls || 0}
              icon={PhoneOff}
              variant="rejected"
              data-testid="metric-rejected"
            />
            <MetricCard
              title="Avg. Duration"
              value={formatDuration(Math.round(stats?.avg_duration || 0))}
              icon={Clock}
              variant="default"
              data-testid="metric-avg-duration"
            />
            <MetricCard
              title="Total Leads"
              value={stats?.total_leads || 0}
              icon={UserCheck}
              variant="default"
              data-testid="metric-total-leads"
            />
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Call Trends Chart */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 font-['Outfit']">
                    Call Trends
                  </h3>
                  <p className="text-sm text-slate-500">
                    Call activity over the last {period} days
                  </p>
                </div>
              </div>
              <CallChart data={chartData} />
            </div>

            {/* Top Callers */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="p-6 border-b border-slate-100">
                <h3 className="text-lg font-semibold text-slate-900 font-['Outfit']">
                  Top Performers
                </h3>
                <p className="text-sm text-slate-500">
                  {isAdmin ? 'Team members by call count' : 'Your ranking'}
                </p>
              </div>
              <TopCallersTable data={topCallers} />
            </div>
          </div>

          {/* Quick Stats */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h3 className="text-lg font-semibold text-slate-900 font-['Outfit'] mb-4">
              Quick Stats
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="text-center p-4 bg-slate-50 rounded-xl">
                <Users className="w-8 h-8 text-primary mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900">{stats?.unique_contacts || 0}</p>
                <p className="text-sm text-slate-500">Unique Contacts</p>
              </div>
              <div className="text-center p-4 bg-slate-50 rounded-xl">
                <Clock className="w-8 h-8 text-primary mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900">{formatDuration(stats?.total_duration || 0)}</p>
                <p className="text-sm text-slate-500">Total Talk Time</p>
              </div>
              <div className="text-center p-4 bg-slate-50 rounded-xl">
                <PhoneIncoming className="w-8 h-8 text-[#0066FF] mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900">
                  {stats?.total_calls > 0 
                    ? Math.round((stats.incoming_calls / stats.total_calls) * 100) 
                    : 0}%
                </p>
                <p className="text-sm text-slate-500">Incoming Rate</p>
              </div>
              <div className="text-center p-4 bg-slate-50 rounded-xl">
                <PhoneOutgoing className="w-8 h-8 text-[#10B981] mx-auto mb-2" />
                <p className="text-2xl font-bold text-slate-900">
                  {stats?.total_calls > 0 
                    ? Math.round((stats.outgoing_calls / stats.total_calls) * 100) 
                    : 0}%
                </p>
                <p className="text-sm text-slate-500">Outgoing Rate</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
