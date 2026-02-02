import { useState, useEffect } from 'react';
import { Layout } from '../components/layout/Layout';
import { Header } from '../components/layout/Header';
import { teamsApi, analyticsApi, formatDuration } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { 
  Users, 
  UserPlus,
  MoreVertical,
  Trash2,
  Phone,
  Clock,
  TrendingUp,
  Loader2,
  Building2,
  Mail
} from 'lucide-react';
import { toast } from 'sonner';
import { Progress } from '../components/ui/progress';

export default function Team() {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);
  const [members, setMembers] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamDescription, setTeamDescription] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [teamsRes, perfRes] = await Promise.all([
        teamsApi.getAll(),
        analyticsApi.getEmployeePerformance().catch(() => ({ data: [] })),
      ]);
      
      setTeams(teamsRes.data);
      setPerformance(perfRes.data);
      
      if (teamsRes.data.length > 0) {
        const membersRes = await teamsApi.getMembers(teamsRes.data[0].id);
        setMembers(membersRes.data);
      }
    } catch (error) {
      console.error('Failed to load team data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      await teamsApi.create({ name: teamName, description: teamDescription });
      toast.success('Team created successfully');
      setShowCreateTeam(false);
      setTeamName('');
      setTeamDescription('');
      loadData();
    } catch (error) {
      toast.error('Failed to create team');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!teams.length) return;
    
    setSubmitting(true);
    
    try {
      await teamsApi.addMember(teams[0].id, memberEmail);
      toast.success('Member added successfully');
      setShowAddMember(false);
      setMemberEmail('');
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add member');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!teams.length) return;
    
    try {
      await teamsApi.removeMember(teams[0].id, userId);
      toast.success('Member removed');
      loadData();
    } catch (error) {
      toast.error('Failed to remove member');
    }
  };

  const currentTeam = teams[0];
  const maxCalls = Math.max(...performance.map(p => p.total_calls), 1);

  return (
    <Layout>
      <Header 
        title="Team Management"
        subtitle={currentTeam ? currentTeam.name : 'Manage your team'}
        onAddNew={currentTeam ? () => setShowAddMember(true) : () => setShowCreateTeam(true)}
        addNewLabel={currentTeam ? 'Add Member' : 'Create Team'}
      />
      
      <div className="p-6 space-y-6">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : !currentTeam ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-900 mb-2">No Team Yet</h3>
            <p className="text-slate-500 mb-6">Create a team to start tracking your employees' performance</p>
            <Button 
              onClick={() => setShowCreateTeam(true)}
              className="bg-primary"
              data-testid="create-team-button"
            >
              <Users className="w-4 h-4 mr-2" />
              Create Your Team
            </Button>
          </div>
        ) : (
          <>
            {/* Team Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-xl border border-slate-200 p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Users className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Team Members</p>
                    <p className="text-2xl font-bold text-slate-900">{members.length}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center">
                    <Phone className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Total Team Calls</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {performance.reduce((sum, p) => sum + p.total_calls, 0)}
                    </p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Avg Connect Rate</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {performance.length > 0 
                        ? Math.round(performance.reduce((sum, p) => sum + p.connect_rate, 0) / performance.length)
                        : 0}%
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Team Members */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="p-6 border-b border-slate-100">
                <h3 className="text-lg font-semibold text-slate-900 font-['Outfit']">Team Members</h3>
                <p className="text-sm text-slate-500">Manage your team and view performance</p>
              </div>
              <div className="divide-y divide-slate-100" data-testid="team-members-list">
                {members.map((member) => {
                  const perf = performance.find(p => p.user_id === member.id);
                  return (
                    <div key={member.id} className="p-6 hover:bg-slate-50/50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-primary font-semibold">
                              {member.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium text-slate-900">{member.name}</h4>
                              {member.role === 'admin' && (
                                <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                                  Admin
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-slate-500">{member.email}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-8">
                          {perf && (
                            <div className="hidden md:flex items-center gap-6">
                              <div className="text-center">
                                <p className="text-lg font-semibold text-slate-900">{perf.total_calls}</p>
                                <p className="text-xs text-slate-500">Calls</p>
                              </div>
                              <div className="text-center">
                                <p className="text-lg font-semibold text-slate-900">
                                  {formatDuration(perf.total_duration)}
                                </p>
                                <p className="text-xs text-slate-500">Duration</p>
                              </div>
                              <div className="text-center">
                                <p className="text-lg font-semibold text-green-600">{perf.connect_rate}%</p>
                                <p className="text-xs text-slate-500">Connect</p>
                              </div>
                            </div>
                          )}
                          
                          {member.id !== user?.id && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem 
                                  onClick={() => handleRemoveMember(member.id)}
                                  className="text-red-600"
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Remove
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </div>
                      
                      {/* Performance Bar */}
                      {perf && (
                        <div className="mt-4 pt-4 border-t border-slate-100">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs text-slate-500">Call Volume</span>
                            <span className="text-xs text-slate-500">{perf.total_calls} calls</span>
                          </div>
                          <Progress value={(perf.total_calls / maxCalls) * 100} className="h-2" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Performance Table */}
            {performance.length > 0 && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100">
                  <h3 className="text-lg font-semibold text-slate-900 font-['Outfit']">Performance Summary</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full" data-testid="performance-table">
                    <thead>
                      <tr className="bg-slate-50">
                        <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase">Employee</th>
                        <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase">Total</th>
                        <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase">Connected</th>
                        <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase">Missed</th>
                        <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase">Rejected</th>
                        <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase">Avg Duration</th>
                        <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase">Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {performance.map((emp) => (
                        <tr key={emp.user_id} className="border-b border-slate-50">
                          <td className="py-4 px-6 font-medium text-slate-900">{emp.user_name}</td>
                          <td className="py-4 px-4 text-center text-slate-600">{emp.total_calls}</td>
                          <td className="py-4 px-4 text-center text-green-600">{emp.connected_calls}</td>
                          <td className="py-4 px-4 text-center text-red-500">{emp.missed_calls}</td>
                          <td className="py-4 px-4 text-center text-orange-500">{emp.rejected_calls}</td>
                          <td className="py-4 px-4 text-center text-slate-600">{formatDuration(Math.round(emp.avg_duration))}</td>
                          <td className="py-4 px-4 text-center">
                            <span className={`font-medium ${emp.connect_rate >= 70 ? 'text-green-600' : emp.connect_rate >= 50 ? 'text-orange-500' : 'text-red-500'}`}>
                              {emp.connect_rate}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Team Dialog */}
      <Dialog open={showCreateTeam} onOpenChange={setShowCreateTeam}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-['Outfit']">Create Team</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateTeam} className="space-y-4">
            <div className="space-y-2">
              <Label>Team Name *</Label>
              <Input
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Sales Team"
                required
                data-testid="team-name-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={teamDescription}
                onChange={(e) => setTeamDescription(e.target.value)}
                placeholder="Our amazing sales team"
                data-testid="team-description-input"
              />
            </div>
            <div className="flex gap-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowCreateTeam(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                className="flex-1 bg-primary"
                disabled={submitting}
                data-testid="create-team-submit"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Team'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Member Dialog */}
      <Dialog open={showAddMember} onOpenChange={setShowAddMember}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-['Outfit']">Add Team Member</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddMember} className="space-y-4">
            <div className="space-y-2">
              <Label>Member Email *</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  type="email"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="member@example.com"
                  className="pl-10"
                  required
                  data-testid="member-email-input"
                />
              </div>
              <p className="text-xs text-slate-500">
                The user must have an existing account
              </p>
            </div>
            <div className="flex gap-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowAddMember(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                className="flex-1 bg-primary"
                disabled={submitting}
                data-testid="add-member-submit"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add Member'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
