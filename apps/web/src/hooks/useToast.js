import useNotifStore from '@/store/notifStore';

export function useToast() {
  const { success, error, info, warning } = useNotifStore();
  return { success, error, info, warning };
}
