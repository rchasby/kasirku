const MODULE_REGISTRY = {
  laundry: {
    label: 'Laundry',
    orderStatuses: ['new', 'received', 'washing', 'drying', 'folding', 'ready', 'picked_up'],
    defaultServices: ['Cuci Kiloan', 'Cuci Express', 'Cuci Sepatu', 'Antar-jemput'],
    defaultServiceDetails: [
      { name: 'Cuci Kiloan',  pricing_type: 'per_kg',   base_price: 5000,  unit_label: 'kg',     duration_minutes: 1440 },
      { name: 'Cuci Express', pricing_type: 'per_kg',   base_price: 8000,  unit_label: 'kg',     duration_minutes: 360  },
      { name: 'Cuci Sepatu',  pricing_type: 'per_item', base_price: 25000, unit_label: 'pasang', duration_minutes: 2880 },
      { name: 'Antar-jemput', pricing_type: 'flat',     base_price: 10000, unit_label: null,     duration_minutes: null },
    ],
    metadataFields: ['weight_kg', 'pickup_requested', 'pickup_address', 'item_notes'],
    pricingTypes: ['per_kg', 'per_item', 'flat'],
  },
  bengkel: {
    label: 'Bengkel Motor',
    orderStatuses: ['new', 'received', 'diagnosing', 'repairing', 'test_drive', 'ready', 'picked_up'],
    defaultServices: ['Ganti Oli', 'Servis Ringan', 'Servis Besar', 'Tambal Ban'],
    defaultServiceDetails: [
      { name: 'Ganti Oli',    pricing_type: 'flat', base_price: 50000,  unit_label: null, duration_minutes: 30  },
      { name: 'Servis Ringan',pricing_type: 'flat', base_price: 80000,  unit_label: null, duration_minutes: 90  },
      { name: 'Servis Besar', pricing_type: 'flat', base_price: 200000, unit_label: null, duration_minutes: 240 },
      { name: 'Tambal Ban',   pricing_type: 'flat', base_price: 25000,  unit_label: null, duration_minutes: 30  },
    ],
    metadataFields: ['vehicle_type', 'license_plate', 'complaint', 'mechanic_id', 'spare_parts'],
    pricingTypes: ['flat', 'per_item'],
  },
  salon: {
    label: 'Salon / Barbershop',
    orderStatuses: ['booked', 'confirmed', 'in_service', 'done', 'paid'],
    defaultServices: ['Potong Rambut', 'Keramas', 'Creambath', 'Pewarnaan'],
    defaultServiceDetails: [
      { name: 'Potong Rambut', pricing_type: 'flat', base_price: 35000,  unit_label: null, duration_minutes: 30 },
      { name: 'Keramas',       pricing_type: 'flat', base_price: 25000,  unit_label: null, duration_minutes: 20 },
      { name: 'Creambath',     pricing_type: 'flat', base_price: 65000,  unit_label: null, duration_minutes: 60 },
      { name: 'Pewarnaan',     pricing_type: 'flat', base_price: 150000, unit_label: null, duration_minutes: 90 },
    ],
    metadataFields: ['stylist_id', 'booking_time', 'queue_number'],
    pricingTypes: ['flat', 'per_hour'],
  },
  kafe: {
    label: 'Kafe / Warung Makan',
    orderStatuses: ['new', 'preparing', 'ready', 'done'],
    defaultServices: ['Kopi Manual', 'Kopi Susu', 'Makanan Ringan', 'Paket Nasi'],
    defaultServiceDetails: [
      { name: 'Kopi Manual',     pricing_type: 'flat', base_price: 25000, unit_label: null, duration_minutes: 10 },
      { name: 'Kopi Susu',       pricing_type: 'flat', base_price: 20000, unit_label: null, duration_minutes: 5  },
      { name: 'Makanan Ringan',  pricing_type: 'flat', base_price: 15000, unit_label: null, duration_minutes: 10 },
      { name: 'Paket Nasi',      pricing_type: 'flat', base_price: 35000, unit_label: null, duration_minutes: 15 },
    ],
    metadataFields: ['table_number', 'customer_notes'],
    pricingTypes: ['flat', 'per_item'],
  },
};

module.exports = MODULE_REGISTRY;
