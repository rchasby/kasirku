import { ORDER_STATUS, ORDER_STATUS_LABEL } from '@/lib/constants';
import { formatDateTime } from '@/lib/format';

export default function StatusStepper({ moduleType, currentStatus, statusLogs = [] }) {
  const flow = ORDER_STATUS[moduleType] ?? [];

  // Map to_status → earliest log entry for that status
  const logMap = {};
  statusLogs.forEach(log => {
    if (log.to_status && !logMap[log.to_status]) logMap[log.to_status] = log;
  });

  const currentIdx = flow.indexOf(currentStatus);
  const isTerminalSide = currentStatus === 'cancelled' || currentStatus === 'on_hold';

  return (
    <div>
      {currentStatus === 'cancelled' && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-sm text-red-700 text-center font-medium">
          Order Dibatalkan
        </div>
      )}
      {currentStatus === 'on_hold' && (
        <div className="mb-4 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2 text-sm text-yellow-700 text-center font-medium">
          Order Ditahan
        </div>
      )}

      <ol className="relative border-l-2 border-gray-200 ml-2 space-y-5">
        {flow.map((status, idx) => {
          const isTerminalStatus = ['picked_up', 'paid'].includes(status);
          const isDone   = !isTerminalSide && (idx < currentIdx || (idx === currentIdx && isTerminalStatus));
          const isActive = !isTerminalSide && idx === currentIdx && !isTerminalStatus;
          const log      = logMap[status];

          let dotClass = 'bg-gray-300';
          if (isDone)   dotClass = 'bg-brand-600';
          if (isActive) dotClass = 'bg-brand-600 ring-4 ring-brand-100';

          return (
            <li key={status} className="ml-5">
              <span className={`absolute -left-[9px] flex items-center justify-center w-4 h-4 rounded-full ${dotClass}`}>
                {isDone && (
                  <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </span>

              <p className={`text-sm leading-tight ${
                isActive ? 'font-semibold text-gray-900' :
                isDone   ? 'text-gray-600' : 'text-gray-400'
              }`}>
                {ORDER_STATUS_LABEL[status] ?? status}
              </p>

              {log && (
                <p className="text-xs text-gray-400 mt-0.5">
                  {formatDateTime(log.created_at)}
                  {log.changed_by_name && <> · {log.changed_by_name}</>}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
