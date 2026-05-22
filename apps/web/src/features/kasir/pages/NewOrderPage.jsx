import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/useToast';
import LaundryOrderForm from '../components/LaundryOrderForm';

export default function NewOrderPage() {
  const navigate = useNavigate();
  const toast    = useToast();

  function handleSuccess(order) {
    toast.success(`Order ${order.order_number} berhasil dibuat`);
    navigate(`/kasir/order/${order.id}`);
  }

  return <LaundryOrderForm onSuccess={handleSuccess} />;
}
