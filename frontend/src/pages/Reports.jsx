import { useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { Header } from '../components/layout/Header';
import { exportApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Calendar } from '../components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../components/ui/popover';
import { 
  FileSpreadsheet, 
  FileText,
  Download,
  Calendar as CalendarIcon,
  Phone,
  UserCircle
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

export default function Reports() {
  const { isAdmin } = useAuth();
  const [dateFrom, setDateFrom] = useState(null);
  const [dateTo, setDateTo] = useState(null);

  const handleExportCalls = () => {
    const params = {};
    if (dateFrom) params.date_from = format(dateFrom, 'yyyy-MM-dd');
    if (dateTo) params.date_to = format(dateTo, 'yyyy-MM-dd');
    
    exportApi.callsCsv(params);
    toast.success('Call report download started');
  };

  const handleExportLeads = () => {
    exportApi.leadsCsv();
    toast.success('Leads report download started');
  };

  const reportTypes = [
    {
      id: 'calls',
      title: 'Call Logs Export',
      description: 'Export all call records with details including contact info, duration, and call type',
      icon: Phone,
      color: 'bg-blue-50 text-blue-600',
      action: handleExportCalls,
      showDateFilter: true,
    },
    {
      id: 'leads',
      title: 'Leads Export',
      description: 'Export all leads with contact information, status, and call history summary',
      icon: UserCircle,
      color: 'bg-purple-50 text-purple-600',
      action: handleExportLeads,
      showDateFilter: false,
    },
  ];

  return (
    <Layout>
      <Header 
        title="Reports"
        subtitle="Export your data and generate reports"
      />
      
      <div className="p-6 space-y-6">
        {/* Date Filter */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 font-['Outfit'] mb-4">
            Date Range Filter
          </h3>
          <p className="text-sm text-slate-500 mb-4">
            Select a date range to filter your call reports
          </p>
          <div className="flex flex-wrap gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">From Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-[200px] justify-start text-left font-normal',
                      !dateFrom && 'text-muted-foreground'
                    )}
                    data-testid="date-from-button"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateFrom ? format(dateFrom, 'PPP') : 'Pick a date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateFrom}
                    onSelect={setDateFrom}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">To Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-[200px] justify-start text-left font-normal',
                      !dateTo && 'text-muted-foreground'
                    )}
                    data-testid="date-to-button"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateTo ? format(dateTo, 'PPP') : 'Pick a date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateTo}
                    onSelect={setDateTo}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            {(dateFrom || dateTo) && (
              <div className="flex items-end">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setDateFrom(null);
                    setDateTo(null);
                  }}
                  className="text-slate-500"
                >
                  Clear
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Export Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reportTypes.map((report) => (
            <div
              key={report.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-4">
                <div className={cn('p-3 rounded-xl', report.color)}>
                  <report.icon className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-slate-900 font-['Outfit']">
                    {report.title}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 mb-4">
                    {report.description}
                  </p>
                  <div className="flex items-center gap-3">
                    <Button
                      onClick={report.action}
                      className="bg-primary hover:bg-primary/90"
                      data-testid={`export-${report.id}-csv`}
                    >
                      <FileSpreadsheet className="w-4 h-4 mr-2" />
                      Export CSV
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Report Info */}
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 font-['Outfit'] mb-4">
            Report Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-slate-900 mb-2">Call Logs Export Includes:</h4>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• Date and time of each call</li>
                <li>• Contact name and phone number</li>
                <li>• Call type (incoming/outgoing/missed/rejected)</li>
                <li>• Call duration in seconds</li>
                <li>• Agent who handled the call</li>
                <li>• Any notes added to the call</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-slate-900 mb-2">Leads Export Includes:</h4>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• Lead name and contact details</li>
                <li>• Company information</li>
                <li>• Current lead status</li>
                <li>• Total number of calls made</li>
                <li>• Last contacted date</li>
                <li>• Notes and comments</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        {isAdmin && (
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="text-lg font-semibold text-slate-900 font-['Outfit'] mb-4">
              Export Tips
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                  1
                </div>
                <div>
                  <h4 className="font-medium text-slate-900">Set Date Range</h4>
                  <p className="text-sm text-slate-500">Filter data by selecting start and end dates</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                  2
                </div>
                <div>
                  <h4 className="font-medium text-slate-900">Choose Format</h4>
                  <p className="text-sm text-slate-500">CSV format works with Excel, Google Sheets</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                  3
                </div>
                <div>
                  <h4 className="font-medium text-slate-900">Download & Analyze</h4>
                  <p className="text-sm text-slate-500">Use pivot tables for deeper insights</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
