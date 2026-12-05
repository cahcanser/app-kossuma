/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Member, FinancingProduct, AkadType } from '../types';

export const PEKALONGAN_SUBDISTRICTS = [
  'Kandangserang',
  'Paninggaran',
  'Kajen',
  'Kesesi',
  'Bojong',
  'Sragi',
  'Wiradesa',
  'Siwalan',
  'Wonokerto',
  'Tirto',
  'Buaran',
  'Kedungwuni',
  'Karangdadap',
  'Wonopringgo',
  'Doro',
  'Talun',
  'Karanganyar',
  'Lebakbarang',
  'Petungkriyono'
];

export const mockMembers: Member[] = [
  {
    id: 'KSM.2023.00481',
    nik: '3326150408850002',
    name: 'Hj. Siti Aminah',
    phone: '081234567890',
    address: 'Jl. Raya Kedungwuni No. 45, Capgawen',
    subdistrict: 'Kedungwuni',
    occupation: 'Pengrajin & Eksportir Batik',
    monthlyIncome: 18500000,
    savingsSukarela: 12500000,
    joinedAt: '2023-04-12',
    isActive: true
  },
  {
    id: 'KSM.2024.01520',
    nik: '3326161209900001',
    name: 'Ahmad Fauzi',
    phone: '085742111002',
    address: 'Desa Kertijayan Gg. 3, Buaran',
    subdistrict: 'Buaran',
    occupation: 'Juragan Konveksi Jins & Celana',
    monthlyIncome: 12000000,
    savingsSukarela: 6400000,
    joinedAt: '2024-02-15',
    isActive: true
  },
  {
    id: 'KSM.2022.00095',
    nik: '3375011402800005',
    name: 'Budi Raharjo',
    phone: '081903445588',
    address: 'Perumahan Binagriya Gg. B7, Wiradesa',
    subdistrict: 'Wiradesa',
    occupation: 'Pemilik Toko Grosir Batik Pasar Setono',
    monthlyIncome: 25000000,
    savingsSukarela: 45000000,
    joinedAt: '2022-01-20',
    isActive: true
  },
  {
    id: 'KSM.2025.03224',
    nik: '3326090505880003',
    name: 'Hendrik Setiawan',
    phone: '081390901234',
    address: 'Jl. Merbabu No. 12, Kajen',
    subdistrict: 'Kajen',
    occupation: 'Pegawai Negeri Sipil (PNS) Pemkab',
    monthlyIncome: 6500000,
    savingsSukarela: 1500000,
    joinedAt: '2025-05-10',
    isActive: true
  },
  {
    id: 'KSM.2024.02988',
    nik: '3375034811950004',
    name: 'Nailul Ridho',
    phone: '087834551122',
    address: 'Desa Tegaldowo, Krapyak, Wonokerto',
    subdistrict: 'Wonokerto',
    occupation: 'Nelayan & Pedagang Ikan',
    monthlyIncome: 5500000,
    savingsSukarela: 850000,
    joinedAt: '2024-09-01',
    isActive: true
  },
  {
    id: 'KSM.2021.00012',
    nik: '3326122204780001',
    name: 'Dewi Lestari',
    phone: '081225557766',
    address: 'Desa Pekajangan Kidul No. 124, Wiradesa',
    subdistrict: 'Wiradesa',
    occupation: 'Guru Yayasan Pendidikan',
    monthlyIncome: 4200000,
    savingsSukarela: 3200000,
    joinedAt: '2021-08-11',
    isActive: true
  },
  {
    id: 'KSM.2020.00001',
    nik: '3326010101010001',
    name: 'Bambang Triyono (Admin)',
    phone: '081234560001',
    address: 'Perumahan Griya Sarana Mukti',
    subdistrict: 'Kajen',
    occupation: 'Administrator KOSSUMA',
    monthlyIncome: 7500000,
    savingsSukarela: 5000000,
    joinedAt: '2020-01-01',
    isActive: true
  },
  {
    id: 'KSM.2020.00002',
    nik: '3326010101010002',
    name: 'Drs. H. Ahmad Dahlan (Pengurus)',
    phone: '081234560002',
    address: 'Kajen Mas, Kajen',
    subdistrict: 'Kajen',
    occupation: 'Pengurus Syariah KOSSUMA',
    monthlyIncome: 8500000,
    savingsSukarela: 12000000,
    joinedAt: '2020-01-01',
    isActive: true
  },
  {
    id: 'KSM.2020.00003',
    nik: '3326010101010003',
    name: 'H. M. Yusuf (Pengelola)',
    phone: '081234560003',
    address: 'Kedungwuni Timur, Kedungwuni',
    subdistrict: 'Kedungwuni',
    occupation: 'Pengelola Pembiayaan KOSSUMA',
    monthlyIncome: 8000000,
    savingsSukarela: 7500000,
    joinedAt: '2020-01-01',
    isActive: true
  }
];

export const financingProducts: FinancingProduct[] = [
  {
    type: AkadType.MURABAHAH,
    title: 'Pembiayaan Murabahah (Murabahah Financing)',
    shortDesc: 'Jual beli barang modal/konsumsi dengan margin laba yang disetujui, dicicil tetap.',
    longDesc: 'Koperasi membelikan barang yang Anda butuhkan (seperti kendaraan, mesin konveksi, bahan baku batik, atau peralatan usaha) dan menjualnya kepada Anda dengan harga perolehan ditambah margin keuntungan yang disepakati bersama. Cicilan bersifat tetap sampai lunas.',
    marginRatePercent: 12.0, // 1% flat per bulan = 12% per tahun
    repaymentBasis: 'Margin Jual Beli (Flat)',
    minAmount: 2000000,
    maxAmount: 150000000,
    minTenor: 6,
    maxTenor: 36,
    requiredDocuments: [
      'KTP Pemohon & Pasutri (jika menikah)',
      'Kartu Keluarga (KK)',
      'Nota Pembelian / Invoice Barang yang diajukan',
      'Slip Gaji atau Laporan Keuangan Toko',
      'Dokumen Kepunyaan Agunan (BPKB/Sertifikat)'
    ]
  },
  {
    type: AkadType.MUDHARABAH,
    title: 'Pembiayaan Mudharabah (Mudharabah Capital)',
    shortDesc: 'Pembiayaan modal kerja usaha 100% dari koperasi, sistem bagi hasil syariah.',
    longDesc: 'Kerja sama usaha antara Koperasi sebagai pemilik modal (Shahibul Maal) yang memberikan 100% pendanaan, dan Anda sebagai pengelola usaha (Mudharib). Keuntungan usaha dibagi berdasarkan nisbah bagi hasil yang disepakati, sedangkan risiko rugi (bukan karena kelalaian) ditanggung oleh koperasi.',
    marginRatePercent: 14.0, // Indikasi setara rate bagi hasil per tahun
    repaymentBasis: 'Nisbah Bagi Hasil Usaha',
    minAmount: 10000000,
    maxAmount: 250000000,
    minTenor: 12,
    maxTenor: 24,
    requiredDocuments: [
      'KTP Pemohon & Pasutri',
      'Kartu Keluarga (KK)',
      'Rencana Anggaran Biaya (RAB) Usaha',
      'Surat Keterangan Usaha (SKU) dari Kelurahan',
      'Laporan Keuangan/Buku Catatan Penjualan 3 Bulan Terakhir'
    ]
  },
  {
    type: AkadType.MUSYARAKAH,
    title: 'Pembiayaan Musyarakah (Partnership Financing)',
    shortDesc: 'Pembiayaan kongsi modal usaha untuk ekspansi, porsi bagi hasil proporsional.',
    longDesc: 'Pembiayaan di mana Koperasi dan Anda menggabungkan modal masing-masing untuk menjalankan suatu usaha atau proyek batik/konveksi. Pendapatan usaha akan dibagi sesuai porsi modal atau kesepakatan nisbah, sedangkan kerugian akan dibagi sesuai proporsi modal masing-masing.',
    marginRatePercent: 13.0,
    repaymentBasis: 'Proporsi Profit & Loss Sharing',
    minAmount: 15000000,
    maxAmount: 300000000,
    minTenor: 12,
    maxTenor: 36,
    requiredDocuments: [
      'KTP Pemohon & Ahli Waris',
      'Kartu Keluarga (KK)',
      'Surat Perjanjian Proyek / SPK (jika pembiayaan berbasis proyek)',
      'Rincian Kontribusi Modal Anggota & Koperasi',
      'Legalitas Usaha (NIB/SKU/SIUP)'
    ]
  },
  {
    type: AkadType.IJARAH,
    title: 'Pembiayaan Ijarah Multijasa (Leasing/Service)',
    shortDesc: 'Pembiayaan atas manfaat jasa non-riba (Pendidikan, RS, Renovasi, Sewa Toko).',
    longDesc: 'Pembiayaan untuk memperoleh kegunaan jasa (seperti biaya kuliah anak, sewa ruko batik, tagihan rumah sakit, atau renovasi rumah) tanpa perpindahan status kepemilikan. Koperasi menyewakan jasa kepada Anda dengan ujrah (uang sewa jasa/ujrah) yang disepakati.',
    marginRatePercent: 10.0,
    repaymentBasis: 'Ujrah Jasa Tetap',
    minAmount: 5000000,
    maxAmount: 75000000,
    minTenor: 6,
    maxTenor: 24,
    requiredDocuments: [
      'KTP Pemohon',
      'Kartu Keluarga (KK)',
      'Brosur Biaya Sekolah/Kuliah atau Perjanjian Sewa Ruko',
      'Rencana Anggaran Biaya (RAB) Renovasi',
      'Pendapatan Bulanan Terverifikasi'
    ]
  },
  {
    type: AkadType.QARDH,
    title: 'Pembiayaan Qardhul Hasan (Benevolent Loan)',
    shortDesc: 'Pinjaman kebajikan tanpa tambahan margin/bagi hasil untuk kebutuhan darurat.',
    longDesc: 'Pinjaman murni dari dana sosial koperasi khusus bagi anggota yang membutuhkan bantuan keuangan mendesak. Anggota hanya berkewajiban mengembalikan pokok pinjaman saja tanpa kompensasi bunga atau bagi hasil (0% riba) dalam jangka waktu tertentu.',
    marginRatePercent: 0.0, // Pinjaman kebajikan tanpa margin bunga/bagi hasil
    repaymentBasis: 'Uang Pokok Saja (0% Tambahan)',
    minAmount: 500000,
    maxAmount: 5000000,
    minTenor: 3,
    maxTenor: 12,
    requiredDocuments: [
      'KTP Pemohon',
      'Kartu Keluarga (KK)',
      'Bukti Kebutuhan Mendesak (surat dokter / tunggakan SPP dll)',
      'Rekomendasi dari minimal 1 Pengurus Kelompok/Anggota Senior'
    ]
  }
];
