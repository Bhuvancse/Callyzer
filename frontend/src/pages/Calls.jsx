import { useState, useEffect } from 'react';
import { Layout } from '../components/layout/Layout';
import { Header } from '../components/layout/Header';
import { callsApi, formatDuration, formatDate } from '../lib/api';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { 
  Phone, 
  PhoneIncoming, 
  PhoneOutgoing, 
  PhoneMissed, 
  PhoneOff,
  MoreVertical,
  Trash2,
  Search,
  Filter,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

const callTypeIcons = {
  incoming: PhoneIncoming,
  outgoing: PhoneOutgoing,
  missed: PhoneMissed,
  rejected: PhoneOff,
};

const callTypeColors = {
  incoming: 'badge-incoming',
  outgoing: 'badge-outgoing',
  missed: 'badge-missed',
  rejected: 'badge-rejected',
};

export default function Calls() {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    contact_name: '',
    contact_number: '',
    call_type: 'outgoing',
    duration: 0,
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadCalls();
  }, [filter]);

  const loadCalls = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter !== 'all') params.call_type = filter;
      
      const response = await callsApi.getAll(params);
      setCalls(response.data);
    } catch (error) {
      toast.error('Failed to load calls');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCall = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      await callsApi.create({
        ...formData,
        duration: parseInt(formData.duration) || 0,
      });
      toast.success('Call logged successfully');
      setShowAddDialog(false);
      setFormData({
        contact_name: '',
        contact_number: '',
        call_type: 'outgoing',
        duration: 0,
        notes: '',
      });
      loadCalls();
    } catch (error) {
      toast.error('Failed to log call');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCall = async (id) => {
    try {
      await callsApi.delete(id);
      toast.success('Call deleted');
      loadCalls();
    } catch (error) {
      toast.error('Failed to delete call');
    }
  };

  const filteredCalls = calls.filter(call => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      call.contact_name.toLowerCase().includes(query) ||
      call.contact_number.includes(query)
    );
  });

  return (
    <Layout>
      <Header 
        title="Call Logs"
        subtitle="Track and manage your call history"
        onAddNew={() => setShowAddDialog(true)}
        addNewLabel="Log Call"
      />
      
      <div className="p-6 space-y-6">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search by name or number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="calls-search-input"
            />
          </div>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-full sm:w-40" data-testid="calls-filter-select">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Calls</SelectItem>
              <SelectItem value="incoming">Incoming</SelectItem>
              <SelectItem value="outgoing">Outgoing</SelectItem>
              <SelectItem value="missed">Missed</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Calls Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
            </div>
          ) : filteredCalls.length === 0 ? (
            <div className="p-12 text-center">
              <Phone className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No calls found</p>
              <Button 
                onClick={() => setShowAddDialog(true)}
                className="mt-4"
                variant="outline"
              >
                Log your first call
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full" data-testid="calls-table">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Duration
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Agent
                    </th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCalls.map((call) => {
                    const Icon = callTypeIcons[call.call_type] || Phone;
                    return (
                      <tr 
                        key={call.id} 
                        className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors"
                      >
                        <td className="py-4 px-4">
                          <span className={cn(
                            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
                            callTypeColors[call.call_type]
                          )}>
                            <Icon className="w-3.5 h-3.5" />
                            {call.call_type}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div>
                            <p className="font-medium text-slate-900">{call.contact_name}</p>
                            <p className="text-sm text-slate-500">{call.contact_number}</p>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-slate-600">
                          {formatDuration(call.duration)}
                        </td>
                        <td className="py-4 px-4 text-sm text-slate-500">
                          {formatDate(call.created_at)}
                        </td>
                        <td className="py-4 px-4 text-sm text-slate-600">
                          {call.user_name}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" data-testid={`call-menu-${call.id}`}>
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem 
                                onClick={() => handleDeleteCall(call.id)}
                                className="text-red-600"
                              >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add Call Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-['Outfit']">Log New Call</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddCall} className="space-y-4">
            <div className="space-y-2">
              <Label>Contact Name</Label>
              <Input
                value={formData.contact_name}
                onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                placeholder="John Doe"
                required
                data-testid="add-call-name"
              />
            </div>
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <Input
                value={formData.contact_number}
                onChange={(e) => setFormData({ ...formData, contact_number: e.target.value })}
                placeholder="+1 234 567 8900"
                required
                data-testid="add-call-number"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Call Type</Label>
                <Select 
                  value={formData.call_type} 
                  onValueChange={(v) => setFormData({ ...formData, call_type: v })}
                >
                  <SelectTrigger data-testid="add-call-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="incoming">Incoming</SelectItem>
                    <SelectItem value="outgoing">Outgoing</SelectItem>
                    <SelectItem value="missed">Missed</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Duration (seconds)</Label>
                <Input
                  type="number"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  placeholder="0"
                  min="0"
                  data-testid="add-call-duration"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Input
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Add any notes..."
                data-testid="add-call-notes"
              />
            </div>
            <div className="flex gap-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowAddDialog(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                className="flex-1 bg-primary"
                disabled={submitting}
                data-testid="add-call-submit"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Log Call'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
