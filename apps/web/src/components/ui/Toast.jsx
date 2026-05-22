import useNotifStore from '@/store/notifStore';

const TYPE_STYLE = {
  success: 'bg-green-50 border-green-400 text-green-800',
  error:   'bg-red-50 border-red-400 text-red-800',
  warning: 'bg-yellow-50 border-yellow-400 text-yellow-800',
  info:    'bg-blue-50 border-blue-400 text-blue-800',
};

const TYPE_ICON = {
  success: '✅',
  error:   '❌',
  warning: '⚠️',
  info:    'ℹ️',
};

export default function Toast() {
  const { toasts, dismiss } = useNotifStore();

  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`flex items-start gap-3 px-4 py-3 rounded-lg border shadow-md text-sm pointer-events-auto
            ${TYPE_STYLE[t.type] ?? TYPE_STYLE.info}`}
        >
          <span>{TYPE_ICON[t.type]}</span>
          <p className="flex-1">{t.message}</p>
          <button onClick={() => dismiss(t.id)} className="opacity-60 hover:opacity-100">✕</button>
        </div>
      ))}
    </div>
  );
}
