export const ROLES = {
  SUPERADMIN: 'superadmin',
  OWNER:      'owner',
  KASIR:      'kasir',
};

export const TENANT_STATUS = {
  TRIAL:     'trial',
  ACTIVE:    'active',
  SUSPENDED: 'suspended',
  EXPIRED:   'expired',
};

export const TIER = {
  BASIC:    'basic',
  PRO:      'pro',
  BUSINESS: 'business',
};

export const MODULE_TYPE = {
  LAUNDRY: 'laundry',
  BENGKEL: 'bengkel',
  SALON:   'salon',
  KAFE:    'kafe',
};

export const MODULE_TYPE_LABEL = {
  laundry: 'Laundry',
  bengkel: 'Bengkel',
  salon:   'Salon / Barbershop',
  kafe:    'Kafe / Warung Makan',
};

export const ORDER_STATUS = {
  laundry: ['new', 'received', 'washing', 'drying', 'folding', 'ready', 'picked_up'],
  bengkel: ['new', 'received', 'diagnosing', 'repairing', 'test_drive', 'ready', 'picked_up'],
  salon:   ['booked', 'confirmed', 'in_service', 'done', 'paid'],
  universal: ['cancelled', 'on_hold'],
};

export const ORDER_STATUS_LABEL = {
  new:        'Order Masuk',
  received:   'Diterima',
  washing:    'Dicuci',
  drying:     'Dikeringkan',
  folding:    'Dilipat',
  ready:      'Siap Diambil',
  picked_up:  'Selesai',
  diagnosing: 'Diagnosa',
  repairing:  'Diperbaiki',
  test_drive: 'Test Drive',
  booked:     'Booking',
  confirmed:  'Dikonfirmasi',
  in_service: 'Dalam Layanan',
  done:       'Selesai',
  paid:       'Lunas',
  cancelled:  'Dibatalkan',
  on_hold:    'Ditahan',
};

export const PAYMENT_STATUS_LABEL = {
  unpaid:  'Belum Bayar',
  partial: 'Bayar Sebagian',
  paid:    'Lunas',
};

export const PRICING_TYPE_LABEL = {
  per_kg:   'Per Kg',
  per_item: 'Per Item',
  flat:     'Harga Tetap',
  per_hour: 'Per Jam',
};
