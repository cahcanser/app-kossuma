/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum AkadType {
  MURABAHAH = 'Murabahah',   // Jual beli barang modal/konsumsi dengan margin laba yang disepakati
  MUDHARABAH = 'Mudharabah', // Pembiayaan modal usaha 100% dari Koperasi, bagi hasil keuntungan
  MUSYARAKAH = 'Musyarakah', // Kerja sama permodalan porsi tertentu, bagi hasil keuntungan & risiko
  IJARAH = 'Ijarah',         // Pembiayaan atas sewa manfaat barang atau jasa (misal: pendidikan/kesehatan)
  QARDH = 'Qardh',           // Pinjaman kebajikan tanpa margin, pengembalian pokok saja (darurat/sosial)
}

export enum SubmissionStatus {
  PENDING = 'Menunggu Verifikasi',
  SURVEY = 'Tahap Survei & Analisis',
  APPROVED = 'Disetujui',
  REJECTED = 'Ditolak',
}

export interface Member {
  id: string; // Nomor Anggota (KSM.XXXXX)
  nik: string; // NIK KTP (16 digits)
  name: string;
  phone: string;
  address: string;
  subdistrict: string; // Kecamatan (e.g. Kedungwuni, Buaran, Pekalongan Barat)
  occupation: string; // Pekerjaan (e.g. Pengrajin Batik, Pedagang Pasar, PNS)
  monthlyIncome: number; // Pendapatan bulanan dalam Rp
  savingsSukarela: number; // Simpanan sukarela untuk indikasi reputasi finansial
  joinedAt: string;
  isActive: boolean;
}

export interface FinancingProduct {
  type: AkadType;
  title: string;
  shortDesc: string;
  longDesc: string;
  marginRatePercent: number; // Persentase margin per tahun (flat)
  repaymentBasis: string; // "Margin Jual Beli", "Bagi Hasil", "Ujrah Jasa", atau "Tanpa Margin"
  minAmount: number;
  maxAmount: number;
  minTenor: number; // dalam bulan
  maxTenor: number; // dalam bulan
  requiredDocuments: string[];
}

export interface CooperativeFinancingSubmission {
  id: string; // e.g. REQ-202606-001
  memberId?: string; // Kosong jika calon anggota
  nik: string;
  fullName: string;
  phone: string;
  address: string;
  subdistrict: string;
  occupation: string;
  monthlyIncome: number;
  otherIncome: number;
  spouseIncome?: number;
  spouseName?: string;
  spousePhone?: string;
  spouseOccupation?: string;
  spouseCompanyName?: string;
  spouseCompanyAddress?: string;
  spouseCompanyPhone?: string;
  relativeName?: string;
  relativePhone?: string;
  companyName?: string;
  companyAddress?: string;
  companyPhone?: string;
  applicantSignature?: string; // Base64 data URL
  spouseSignature?: string;    // Base64 data URL
  isEmployee?: boolean;
  householdExpenses?: number;
  housingType?: string;
  landBuildingUnits?: number;
  carUnits?: number;
  motorcycleUnits?: number;
  debtBankSisa?: number;
  debtBankAngsuran?: number;
  debtLeasingSisa?: number;
  debtLeasingAngsuran?: number;
  debtOthersSisa?: number;
  debtOthersAngsuran?: number;
  debtTotalSisa?: number;
  debtTotalAngsuran?: number;
  akadType: AkadType;
  amountRequested: number;
  tenorMonths: number;
  monthlyRepayment: number;
  purpose: string;
  collateralType: 'Sertifikat Tanah' | 'BPKB Kendaraan' | 'Deposito' | 'Emas' | 'Tanpa Jaminan';
  collateralDetail: string;
  status: SubmissionStatus;
  createdAt: string;
  updatedAt: string;
  officerNotes?: string; // Catatan verifikator/petugas koperasi
  statusHistory?: StatusHistoryEntry[];
  nisbahKoperasi?: number;
  nisbahNasabah?: number;
  proyeksiProfit?: number;
}

export interface StatusHistoryEntry {
  status: SubmissionStatus;
  updatedAt: string;
  note?: string;
  officerName?: string;
}

export enum MemberRegistrationStatus {
  PENDING = 'Menunggu Verifikasi',
  APPROVED = 'Disetujui / Aktif',
  REJECTED = 'Ditolak',
}

export interface MemberRegistration {
  id: string; // e.g. KSM-REG-202612-001
  nik: string;
  fullName: string;
  birthPlace: string;
  birthDate: string;
  gender: 'Laki-laki' | 'Perempuan';
  maritalStatus: 'Belum Menikah' | 'Menikah' | 'Cerai Hidup/Mati';
  phone: string;
  email?: string;
  address: string;
  subdistrict: string;
  isEmployee: boolean;
  occupation: string;
  workplaceName?: string;
  monthlyIncome: number;
  simpananPokok: number;
  simpananWajib: number;
  simpananSukarela: number;
  totalInitialDeposit: number;
  paymentMethod: 'Transfer Bank Syariah' | 'Tunai di Kantor KOSSUMA' | 'Jemput Bola Petugas';
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  applicantSignature?: string;
  status: MemberRegistrationStatus;
  assignedMemberId?: string;
  officerNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SimulationResult {
  akadType: AkadType;
  amount: number;
  tenor: number;
  monthlyPrincipal: number; // Angsuran Pokok
  monthlyMargin: number;    // Angsuran Margin/Bagi Hasil/Ujrah
  monthlyTotal: number;     // Total Angsuran per Bulan
  totalRepayment: number;   // Total Pengembalian
  marginRateApplied: number;
  explanation: string;
  isEmployee?: boolean;
  nisbahKoperasi?: number;
  nisbahNasabah?: number;
  proyeksiProfit?: number;
}
