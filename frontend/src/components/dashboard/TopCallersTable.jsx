import { formatDuration } from '../../lib/api';
import { Trophy, Phone, Clock } from 'lucide-react';

export const TopCallersTable = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500">
        <Phone className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p>No call data available</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto" data-testid="top-callers-table">
      <table className="w-full">
        <thead>
          <tr className="border-b border-slate-100">
            <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
              Rank
            </th>
            <th className="text-left py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
              User
            </th>
            <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
              Total Calls
            </th>
            <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
              Duration
            </th>
            <th className="text-center py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">
              In/Out
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((caller, index) => (
            <tr 
              key={caller.user_id} 
              className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors"
            >
              <td className="py-4 px-4">
                <div className="flex items-center gap-2">
                  {index === 0 && <Trophy className="w-5 h-5 text-yellow-500" />}
                  {index === 1 && <Trophy className="w-5 h-5 text-slate-400" />}
                  {index === 2 && <Trophy className="w-5 h-5 text-amber-600" />}
                  {index > 2 && <span className="w-5 text-center text-slate-500">{index + 1}</span>}
                </div>
              </td>
              <td className="py-4 px-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-primary font-medium text-sm">
                      {caller.user_name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <span className="font-medium text-slate-900">{caller.user_name}</span>
                </div>
              </td>
              <td className="py-4 px-4 text-center">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-full text-sm font-medium text-slate-700">
                  <Phone className="w-3.5 h-3.5" />
                  {caller.total_calls}
                </span>
              </td>
              <td className="py-4 px-4 text-center">
                <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDuration(caller.total_duration)}
                </span>
              </td>
              <td className="py-4 px-4 text-center">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-sm text-[#0066FF]">{caller.incoming}↓</span>
                  <span className="text-slate-300">/</span>
                  <span className="text-sm text-[#10B981]">{caller.outgoing}↑</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
