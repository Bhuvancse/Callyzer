import { cn } from '../../lib/utils';
import { TrendingUp, TrendingDown } from 'lucide-react';

const variants = {
  incoming: {
    border: 'border-l-4 border-l-[#0066FF]',
    bg: 'metric-bg-blue',
    icon: 'text-[#0066FF]',
  },
  outgoing: {
    border: 'border-l-4 border-l-[#10B981]',
    bg: 'metric-bg-green',
    icon: 'text-[#10B981]',
  },
  missed: {
    border: 'border-l-4 border-l-[#EF4444]',
    bg: 'metric-bg-red',
    icon: 'text-[#EF4444]',
  },
  rejected: {
    border: 'border-l-4 border-l-[#F59E0B]',
    bg: 'metric-bg-orange',
    icon: 'text-[#F59E0B]',
  },
  default: {
    border: 'border-l-4 border-l-slate-300',
    bg: '',
    icon: 'text-slate-600',
  },
};

export const MetricCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'default',
  trend,
  trendValue,
  className,
  'data-testid': testId,
}) => {
  const styles = variants[variant] || variants.default;

  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-slate-200 shadow-sm p-6 card-hover',
        styles.border,
        styles.bg,
        className
      )}
      data-testid={testId}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
          <p className="text-3xl font-bold text-slate-900 font-['Outfit']">{value}</p>
          {subtitle && (
            <p className="text-sm text-slate-500 mt-1">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={cn('p-3 rounded-xl bg-slate-50', styles.icon)}>
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>
      
      {trend !== undefined && (
        <div className="flex items-center gap-1 mt-4 pt-4 border-t border-slate-100">
          {trend >= 0 ? (
            <TrendingUp className="w-4 h-4 text-green-500" />
          ) : (
            <TrendingDown className="w-4 h-4 text-red-500" />
          )}
          <span className={cn(
            'text-sm font-medium',
            trend >= 0 ? 'text-green-600' : 'text-red-600'
          )}>
            {trend >= 0 ? '+' : ''}{trendValue || trend}%
          </span>
          <span className="text-sm text-slate-500 ml-1">vs last period</span>
        </div>
      )}
    </div>
  );
};
