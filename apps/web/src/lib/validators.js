import { z } from 'zod';

export const loginSchema = z.object({
  phone:    z.string().regex(/^08\d{8,12}$/, 'Nomor HP harus diawali 08, 10–14 digit'),
  password: z.string().min(1, 'Password wajib diisi'),
});

export const registerSchema = z.object({
  name:        z.string().min(3, 'Nama usaha minimal 3 karakter'),
  module_type: z.string().min(1, 'Pilih jenis usaha'),
  phone:       z.string().regex(/^08\d{8,12}$/, 'Nomor HP harus diawali 08, 10–14 digit'),
  password:    z.string().min(8, 'Password minimal 8 karakter'),
});

export const serviceSchema = z.object({
  name:             z.string().min(2, 'Nama layanan minimal 2 karakter'),
  pricing_type:     z.enum(['per_kg', 'per_item', 'flat', 'per_hour']),
  base_price:       z.number({ invalid_type_error: 'Harga harus angka' }).min(0),
  unit_label:       z.string().optional(),
  duration_minutes: z.number().int().positive().optional().nullable(),
  description:      z.string().optional(),
});
