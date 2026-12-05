/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  UserCheck,
  Briefcase,
  CreditCard,
  MapPin,
  Wallet,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Search,
  FileDown,
  ShieldCheck,
  Clock,
  XCircle,
  HeartHandshake,
  Check,
  Building2,
  Phone,
  Contact,
  Info
} from 'lucide-react';
import {
  MemberRegistration as MemberRegistrationType,
  MemberRegistrationStatus
} from '../types';
import { PEKALONGAN_SUBDISTRICTS } from '../data/mockMembers';
import {
  checkNikRegistrationAvailability,
  submitMemberRegistrationToDb
} from '../lib/firebase';
import { SignaturePad } from './SignaturePad';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';

interface MemberRegistrationProps {
  registrations: MemberRegistrationType[];
  onRegistrationComplete: (registration: MemberRegistrationType) => void;
  onContinueAsCandidate: (candidateData: { name: string; nik: string; isEmployee: boolean }) => void;
  onGoToLoginWithId: () => void;
}

export function MemberRegistration({
  registrations,
  onRegistrationComplete,
  onContinueAsCandidate,
  onGoToLoginWithId
}: MemberRegistrationProps) {
  const [viewMode, setViewMode] = useState<'form' | 'status'>('form');

  // Form states - Personal Identity
  const [fullName, setFullName] = useState('');
  const [nik, setNik] = useState('');
  const [birthPlace, setBirthPlace] = useState('Pekalongan');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [maritalStatus, setMaritalStatus] = useState<'Belum Menikah' | 'Menikah' | 'Cerai Hidup/Mati'>('Menikah');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Form states - Address & Employment
  const [address, setAddress] = useState('');
  const [subdistrict, setSubdistrict] = useState(PEKALONGAN_SUBDISTRICTS[0]);
  const [isEmployee, setIsEmployee] = useState(false);
  const [occupation, setOccupation] = useState('');
  const [workplaceName, setWorkplaceName] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState<number>(0);

  // Form states - Savings Commitment
  const simpananPokok = 100000;
  const [simpananWajib, setSimpananWajib] = useState<number>(25000);
  const [simpananSukarela, setSimpananSukarela] = useState<number>(50000);
  const [paymentMethod, setPaymentMethod] = useState<
    'Transfer Bank Syariah' | 'Tunai di Kantor KOSSUMA' | 'Jemput Bola Petugas'
  >('Transfer Bank Syariah');

  // Form states - Emergency Contact / Heir
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactRelation, setEmergencyContactRelation] = useState('Pasangan (Suami/Istri)');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  // Form states - Documents & Signature
  const [uploadedDocs, setUploadedDocs] = useState<{ [key: string]: boolean }>({});
  const [applicantSignature, setApplicantSignature] = useState<string | null>(null);
  const [agreedTerms, setAgreedTerms] = useState(false);

  // NIK Availability Check
  const [nikCheckStatus, setNikCheckStatus] = useState<{
    checking: boolean;
    error?: string;
  }>({ checking: false });

  // OTP Step & Submission States
  const [showOtpStep, setShowOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [userInputOtp, setUserInputOtp] = useState('');
  const [otpTimer, setOtpTimer] = useState(60);
  const [otpError, setOtpError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [completedRegistration, setCompletedRegistration] = useState<MemberRegistrationType | null>(null);

  // Status Lookup state
  const [statusSearchQuery, setStatusSearchQuery] = useState('');

  useEffect(() => {
    let interval: any;
    if (showOtpStep && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [showOtpStep, otpTimer]);

  // Check NIK duplication when 16 digits entered
  useEffect(() => {
    let cancelled = false;
    if (nik.length === 16) {
      setNikCheckStatus({ checking: true });
      checkNikRegistrationAvailability(nik)
        .then((res) => {
          if (cancelled) return;
          if (res.existsAsMember) {
            setNikCheckStatus({
              checking: false,
              error: `NIK ini sudah terdaftar sebagai Anggota Aktif KOSSUMA (No. Anggota: ${res.existingMemberId}). Silakan masuk melalui Portal Anggota.`
            });
          } else if (res.existsAsRegistration) {
            setNikCheckStatus({
              checking: false,
              error: `NIK ini sudah memiliki berkas pendaftaran (${res.existingRegistration?.id}) dengan status "${res.existingRegistration?.status}". Cek di tab Status Pendaftaran.`
            });
          } else {
            setNikCheckStatus({ checking: false });
          }
        })
        .catch(() => {
          if (!cancelled) setNikCheckStatus({ checking: false });
        });
    } else {
      setNikCheckStatus({ checking: false });
    }
    return () => {
      cancelled = true;
    };
  }, [nik]);

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(value);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const totalInitialDeposit = simpananPokok + simpananWajib + simpananSukarela;

  const isDocsComplete = uploadedDocs['ktp'] && uploadedDocs['selfie_ktp'] && uploadedDocs['kk'];

  const isFormValid = () => {
    return (
      fullName.trim().length >= 3 &&
      nik.length === 16 &&
      !nikCheckStatus.error &&
      !nikCheckStatus.checking &&
      birthPlace.trim().length >= 2 &&
      birthDate.length > 0 &&
      phone.length >= 10 &&
      address.trim().length >= 6 &&
      occupation.trim().length >= 2 &&
      monthlyIncome > 0 &&
      emergencyContactName.trim().length >= 3 &&
      emergencyContactPhone.length >= 10 &&
      isDocsComplete &&
      !!applicantSignature &&
      agreedTerms
    );
  };

  const handleProceedToOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid()) return;
    setSubmitError('');
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setOtpCode(code);
    setUserInputOtp('');
    setOtpTimer(60);
    setOtpError('');
    setShowOtpStep(true);
  };

  const handleConfirmOtpAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (userInputOtp !== otpCode) {
      setOtpError('Kode OTP tidak sesuai. Silakan periksa pesan WhatsApp simulasi atau klik Isi Otomatis.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    const now = new Date();
    const regId = `KSM-REG-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${Math.floor(100 + Math.random() * 900)}`;

    const registration: MemberRegistrationType = {
      id: regId,
      nik,
      fullName: fullName.trim(),
      birthPlace: birthPlace.trim(),
      birthDate,
      gender,
      maritalStatus,
      phone,
      email: email.trim() || undefined,
      address: address.trim(),
      subdistrict,
      isEmployee,
      occupation: occupation.trim(),
      workplaceName: workplaceName.trim() || undefined,
      monthlyIncome: Number(monthlyIncome),
      simpananPokok,
      simpananWajib,
      simpananSukarela,
      totalInitialDeposit,
      paymentMethod,
      emergencyContactName: emergencyContactName.trim(),
      emergencyContactRelation,
      emergencyContactPhone,
      applicantSignature: applicantSignature || undefined,
      status: MemberRegistrationStatus.PENDING,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    try {
      await submitMemberRegistrationToDb(registration);
      setCompletedRegistration(registration);
      setShowOtpStep(false);
      onRegistrationComplete(registration);
    } catch (err) {
      setSubmitError('Gagal menyimpan data pendaftaran anggota. Silakan coba beberapa saat lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFullName('');
    setNik('');
    setBirthPlace('Pekalongan');
    setBirthDate('');
    setPhone('');
    setEmail('');
    setAddress('');
    setOccupation('');
    setWorkplaceName('');
    setMonthlyIncome(0);
    setSimpananWajib(25000);
    setSimpananSukarela(50000);
    setEmergencyContactName('');
    setEmergencyContactPhone('');
    setUploadedDocs({});
    setApplicantSignature(null);
    setAgreedTerms(false);
    setCompletedRegistration(null);
    setShowOtpStep(false);
  };

  const handleDownloadRegistrationPDF = (reg: MemberRegistrationType) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const primaryGreen = [16, 108, 65];
    const goldColor = [180, 130, 20];
    const darkText = [30, 41, 59];
    const mutedText = [100, 116, 139];

    // Header
    doc.setFillColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
    doc.rect(0, 0, 210, 28, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('KSPPS KOSSUMA PEKALONGAN', 15, 12);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('Formulir Resmi Pendaftaran Anggota Baru & Komitmen Simpanan Syariah', 15, 18);
    doc.text('Perumahan Griya Sarana Mukti Gg. Kenanga III C.33, Kajen, Kab. Pekalongan', 15, 23);

    doc.setFillColor(goldColor[0], goldColor[1], goldColor[2]);
    doc.rect(0, 28, 210, 1.5, 'F');

    // Registration Box
    doc.setTextColor(darkText[0], darkText[1], darkText[2]);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('BUKTI PENDAFTARAN ANGGOTA BARU', 15, 39);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`ID Pendaftaran : ${reg.id}`, 15, 46);
    doc.text(`Tanggal Daftar : ${formatDate(reg.createdAt)}`, 15, 51);
    doc.text(`Status Berkas  : ${reg.status}`, 15, 56);
    if (reg.assignedMemberId) {
      doc.setFont('Helvetica', 'bold');
      doc.setTextColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
      doc.text(`Nomor Anggota  : ${reg.assignedMemberId}`, 15, 61);
      doc.setTextColor(darkText[0], darkText[1], darkText[2]);
      doc.setFont('Helvetica', 'normal');
    }

    let y = 70;
    const drawSection = (title: string, rows: [string, string][]) => {
      doc.setFillColor(241, 245, 249);
      doc.rect(15, y, 180, 7, 'F');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(primaryGreen[0], primaryGreen[1], primaryGreen[2]);
      doc.text(title, 18, y + 5);
      y += 11;

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(darkText[0], darkText[1], darkText[2]);
      rows.forEach(([label, value]) => {
        doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
        doc.text(label, 18, y);
        doc.setTextColor(darkText[0], darkText[1], darkText[2]);
        doc.text(`: ${value}`, 72, y);
        y += 5.5;
      });
      y += 4;
    };

    drawSection('I. IDENTITAS CALON ANGGOTA', [
      ['Nama Lengkap', reg.fullName],
      ['NIK KTP', reg.nik],
      ['Tempat, Tanggal Lahir', `${reg.birthPlace}, ${reg.birthDate}`],
      ['Jenis Kelamin / Status', `${reg.gender} / ${reg.maritalStatus}`],
      ['Nomor WhatsApp', reg.phone],
      ['Alamat Domisili', `${reg.address}, Kec. ${reg.subdistrict}`]
    ]);

    drawSection('II. PROFIL PEKERJAAN & PENGHASILAN', [
      ['Kategori Keanggotaan', reg.isEmployee ? 'Pegawai (Potong Gaji)' : 'Wirausaha / UMKM'],
      ['Pekerjaan / Usaha', reg.occupation],
      ['Instansi / Nama Usaha', reg.workplaceName || '-'],
      ['Penghasilan Bulanan', formatRupiah(reg.monthlyIncome)]
    ]);

    drawSection('III. KOMITMEN SIMPANAN AWAL SYARIAH', [
      ['Simpanan Pokok (1x)', formatRupiah(reg.simpananPokok)],
      ['Simpanan Wajib Awal', formatRupiah(reg.simpananWajib)],
      ['Simpanan Sukarela Awal', formatRupiah(reg.simpananSukarela)],
      ['Total Setoran Awal', formatRupiah(reg.totalInitialDeposit)],
      ['Metode Penyetoran', reg.paymentMethod]
    ]);

    drawSection('IV. KONTAK DARURAT / AHLI WARIS', [
      ['Nama Ahli Waris', `${reg.emergencyContactName} (${reg.emergencyContactRelation})`],
      ['Nomor Telepon / WA', reg.emergencyContactPhone]
    ]);

    // Signature
    if (y < 245) {
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(`Pekalongan, ${new Date(reg.createdAt).toLocaleDateString('id-ID')}`, 135, y + 4);
      doc.text('Pemohon / Calon Anggota,', 135, y + 9);
      if (reg.applicantSignature) {
        try {
          doc.addImage(reg.applicantSignature, 'PNG', 135, y + 11, 45, 18);
        } catch {
          // ignore if image fails
        }
      }
      doc.setFont('Helvetica', 'bold');
      doc.text(reg.fullName, 135, y + 33);
    }

    doc.setFont('Helvetica', 'italic');
    doc.setFontSize(7);
    doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
    doc.text(
      'Dokumen ini diterbitkan secara elektronik oleh Sistem Pendaftaran Anggota KSPPS KOSSUMA Pekalongan.',
      15,
      286
    );

    doc.save(`KOSSUMA_Pendaftaran_Anggota_${reg.fullName.replace(/\s+/g, '_')}_${reg.id}.pdf`);
  };

  // Filtered registrations for Status Lookup tab
  const matchedLookupRegistrations = registrations.filter((r) => {
    const q = statusSearchQuery.trim().toLowerCase();
    if (!q) return false;
    return (
      r.id.toLowerCase().includes(q) ||
      r.nik.includes(q) ||
      r.fullName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6" id="member-registration-page">
      {/* Hero / Top Switcher Card */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="bg-gradient-to-r from-kossuma-green-700 to-kossuma-green-600 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-white/10 rounded-2xl text-white">
              <UserPlus className="w-6 h-6 text-kossuma-gold-500" />
            </div>
            <div>
              <h2 className="text-white font-extrabold text-base tracking-wide uppercase">
                Pendaftaran Anggota Baru KOSSUMA
              </h2>
              <p className="text-emerald-50 text-xs mt-0.5">
                Bergabung menjadi bagian keluarga besar KSPPS KOSSUMA Pekalongan berbasis prinsip syariah
              </p>
            </div>
          </div>

          <div className="flex bg-white/15 p-1 rounded-xl self-start sm:self-center">
            <button
              type="button"
              onClick={() => setViewMode('form')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'form'
                  ? 'bg-white text-kossuma-green-800 shadow-sm'
                  : 'text-emerald-50 hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Formulir Daftar
            </button>
            <button
              type="button"
              onClick={() => setViewMode('status')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'status'
                  ? 'bg-white text-kossuma-green-800 shadow-sm'
                  : 'text-emerald-50 hover:text-white'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              Cek Status ({registrations.length})
            </button>
          </div>
        </div>

        {/* Membership Benefits Ribbon */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-emerald-50/50 border-b border-emerald-100/80 text-xs">
          <div className="flex items-start gap-2.5 p-2">
            <ShieldCheck className="w-4 h-4 text-kossuma-green-600 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-800 block">Akad Syariah Murni</strong>
              <span className="text-[11px] text-slate-500">Simpanan Wadiah & pembiayaan bebas riba sesuai DSN-MUI.</span>
            </div>
          </div>
          <div className="flex items-start gap-2.5 p-2">
            <Wallet className="w-4 h-4 text-kossuma-gold-600 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-800 block">Hak Sisa Hasil Usaha (SHU)</strong>
              <span className="text-[11px] text-slate-500">Anggota aktif berhak atas pembagian SHU tahunan koperasi.</span>
            </div>
          </div>
          <div className="flex items-start gap-2.5 p-2">
            <HeartHandshake className="w-4 h-4 text-kossuma-green-600 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-800 block">Akses Pembiayaan Prioritas</strong>
              <span className="text-[11px] text-slate-500">Kemudahan pengajuan modal UMKM & fasilitas potong gaji pegawai.</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            {viewMode === 'status' ? (
              <motion.div
                key="status-lookup"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-5 max-w-2xl mx-auto py-2"
              >
                <div className="text-center space-y-1">
                  <h3 className="text-sm font-extrabold text-slate-800 uppercase">
                    Cek Status Pendaftaran Keanggotaan
                  </h3>
                  <p className="text-xs text-slate-500">
                    Masukkan Nomor Pendaftaran (<code className="font-mono">KSM-REG-...</code>), NIK KTP (16 digit), atau Nama Lengkap Anda.
                  </p>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Contoh: 3326101507940008 atau KSM-REG-202612-101"
                    value={statusSearchQuery}
                    onChange={(e) => setStatusSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                  />
                </div>

                {statusSearchQuery.trim() === '' ? (
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 text-center text-xs text-slate-500 space-y-2">
                    <Info className="w-5 h-5 text-slate-400 mx-auto" />
                    <p>
                      Ketik NIK KTP atau Nomor Pendaftaran Anda pada kolom di atas untuk memeriksa status verifikasi dan Nomor Anggota resmi Anda.
                    </p>
                  </div>
                ) : matchedLookupRegistrations.length === 0 ? (
                  <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5 text-center text-xs text-amber-800">
                    Data pendaftaran dengan kata kunci <strong>"{statusSearchQuery}"</strong> tidak ditemukan.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {matchedLookupRegistrations.map((reg) => (
                      <div
                        key={reg.id}
                        className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3">
                          <div>
                            <span className="font-mono text-xs font-bold text-kossuma-green-800 bg-emerald-100/70 px-2 py-0.5 rounded">
                              {reg.id}
                            </span>
                            <h4 className="font-extrabold text-sm text-slate-800 mt-1 uppercase">
                              {reg.fullName}
                            </h4>
                          </div>
                          <div>
                            {reg.status === MemberRegistrationStatus.PENDING && (
                              <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold rounded-full inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {reg.status}
                              </span>
                            )}
                            {reg.status === MemberRegistrationStatus.APPROVED && (
                              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold rounded-full inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {reg.status}
                              </span>
                            )}
                            {reg.status === MemberRegistrationStatus.REJECTED && (
                              <span className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 text-xs font-semibold rounded-full inline-flex items-center gap-1">
                                <XCircle className="w-3.5 h-3.5" />
                                {reg.status}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                          <div>
                            <strong>NIK:</strong> <span className="font-mono">{reg.nik}</span>
                          </div>
                          <div>
                            <strong>Kategori:</strong> {reg.isEmployee ? 'Pegawai (Potong Gaji)' : 'Wirausaha / UMKM'}
                          </div>
                          <div>
                            <strong>Total Simpanan Awal:</strong> {formatRupiah(reg.totalInitialDeposit)}
                          </div>
                          <div>
                            <strong>Tanggal Daftar:</strong> {formatDate(reg.createdAt)}
                          </div>
                        </div>

                        {reg.assignedMemberId && (
                          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="text-xs text-emerald-900">
                              <span className="block text-[10px] uppercase font-bold text-emerald-700">
                                Nomor Anggota Resmi Anda:
                              </span>
                              <strong className="font-mono text-base font-black text-emerald-950">
                                {reg.assignedMemberId}
                              </strong>
                            </div>
                            <button
                              type="button"
                              onClick={onGoToLoginWithId}
                              className="px-3.5 py-2 bg-kossuma-green-600 hover:bg-kossuma-green-700 text-white text-xs font-bold rounded-lg cursor-pointer transition-all"
                            >
                              Masuk Portal Anggota
                            </button>
                          </div>
                        )}

                        {reg.officerNotes && (
                          <div className="text-[11px] bg-white border border-slate-200 rounded-xl p-3 text-slate-700">
                            <strong>Catatan Petugas:</strong> {reg.officerNotes}
                          </div>
                        )}

                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleDownloadRegistrationPDF(reg)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-100 text-kossuma-green-700 border border-emerald-200 rounded-xl text-xs font-bold cursor-pointer transition-all"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            Unduh Bukti Pendaftaran (PDF)
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            ) : completedRegistration ? (
              /* SUCCESS SCREEN */
              <motion.div
                key="reg-success"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-2xl mx-auto py-4 space-y-6"
              >
                <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-6 text-center space-y-3">
                  <div className="w-14 h-14 bg-kossuma-green-600 text-white rounded-2xl flex items-center justify-center mx-auto shadow-md">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-extrabold text-emerald-950">
                    Pendaftaran Anggota Baru Berhasil Dikirim!
                  </h3>
                  <p className="text-xs text-emerald-800 leading-relaxed max-w-md mx-auto">
                    Terima kasih, <strong>{completedRegistration.fullName}</strong>. Berkas pendaftaran Anda telah masuk ke sistem Komite Keanggotaan KSPPS KOSSUMA Pekalongan.
                  </p>
                  <div className="inline-block bg-white px-4 py-2 rounded-xl border border-emerald-200 shadow-xs">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Nomor Registrasi</span>
                    <span className="font-mono font-black text-base text-kossuma-green-700">
                      {completedRegistration.id}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
                  <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[11px]">
                    Rincian Komitmen Setoran Awal ({completedRegistration.paymentMethod})
                  </h4>
                  <div className="space-y-1.5 text-slate-600">
                    <div className="flex justify-between">
                      <span>Simpanan Pokok (Dibayar 1x):</span>
                      <strong className="font-mono text-slate-800">{formatRupiah(completedRegistration.simpananPokok)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Simpanan Wajib Awal:</span>
                      <strong className="font-mono text-slate-800">{formatRupiah(completedRegistration.simpananWajib)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Simpanan Sukarela Awal:</span>
                      <strong className="font-mono text-slate-800">{formatRupiah(completedRegistration.simpananSukarela)}</strong>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-200 font-extrabold text-sm text-kossuma-green-800">
                      <span>Total Setoran Awal:</span>
                      <span className="font-mono">{formatRupiah(completedRegistration.totalInitialDeposit)}</span>
                    </div>
                  </div>
                  {completedRegistration.paymentMethod === 'Transfer Bank Syariah' && (
                    <div className="bg-white border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600 space-y-1 mt-2">
                      <strong className="text-slate-800 block">Rekening Resmi KSPPS KOSSUMA Pekalongan:</strong>
                      <div>Bank Syariah Indonesia (BSI): <strong className="font-mono text-slate-900">7123-4567-89</strong> a.n. KSPPS KOSSUMA Pekalongan</div>
                      <div className="text-[10px] text-slate-500">Sertakan ID <code className="font-mono">{completedRegistration.id}</code> pada berita transfer.</div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    type="button"
                    onClick={() => handleDownloadRegistrationPDF(completedRegistration)}
                    className="px-5 py-3 bg-white hover:bg-slate-50 text-kossuma-green-700 border border-emerald-300 font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <FileDown className="w-4 h-4" />
                    Unduh Bukti Pendaftaran (PDF)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onContinueAsCandidate({
                        name: completedRegistration.fullName,
                        nik: completedRegistration.nik,
                        isEmployee: completedRegistration.isEmployee
                      })
                    }
                    className="px-5 py-3 bg-kossuma-green-600 hover:bg-kossuma-green-700 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <span>Lanjut Simulasi Pembiayaan</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 hover:underline cursor-pointer"
                  >
                    Daftarkan Anggota Baru Lainnya
                  </button>
                </div>
              </motion.div>
            ) : showOtpStep ? (
              /* OTP VERIFICATION STEP */
              <motion.div
                key="reg-otp-step"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-w-sm mx-auto space-y-5 py-4"
              >
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto text-emerald-600 border border-emerald-200">
                    <Phone className="w-6 h-6" />
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-sm uppercase">
                    Konfirmasi WhatsApp Pendaftaran
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Masukkan 6-digit kode OTP yang dikirim ke nomor WhatsApp{' '}
                    <strong className="font-mono text-slate-700">+62{phone.replace(/^0/, '')}</strong>
                  </p>
                </div>

                <div className="bg-emerald-50/90 rounded-2xl p-4 border border-emerald-200/70 text-[11px] text-emerald-950 space-y-2">
                  <div className="flex items-center justify-between pb-1.5 border-b border-emerald-200/60">
                    <strong className="text-[10px] uppercase tracking-wider text-emerald-900">
                      SIMULASI WHATSAPP KOSSUMA
                    </strong>
                    <span className="text-[9px] bg-emerald-200 text-emerald-800 px-1.5 py-0.5 rounded font-bold uppercase">
                      Simulasi
                    </span>
                  </div>
                  <p className="leading-relaxed text-slate-700">
                    Assalamu&apos;alaikum Wr. Wb. Yth. <strong>{fullName}</strong>, kode OTP pendaftaran anggota baru KSPPS KOSSUMA Anda adalah:{' '}
                    <strong className="bg-emerald-200 text-emerald-950 px-2 py-0.5 rounded font-mono font-black text-sm">
                      {otpCode}
                    </strong>
                  </p>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setUserInputOtp(otpCode);
                        setOtpError('');
                      }}
                      className="inline-flex items-center gap-1.5 text-[10px] font-extrabold text-white bg-kossuma-green-600 hover:bg-emerald-700 px-3 py-1.5 rounded-lg shadow-sm cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Isi Otomatis (Auto-fill)
                    </button>
                  </div>
                </div>

                {(otpError || submitError) && (
                  <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 flex gap-2 text-[11px]">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{otpError || submitError}</span>
                  </div>
                )}

                <form onSubmit={handleConfirmOtpAndSubmit} className="space-y-4">
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="XXXXXX"
                    value={userInputOtp}
                    onChange={(e) => {
                      setUserInputOtp(e.target.value.replace(/\D/g, ''));
                      setOtpError('');
                    }}
                    className="w-full text-center py-3 bg-slate-50 border border-slate-200 rounded-xl text-lg font-black font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                    required
                    autoFocus
                  />

                  <button
                    type="submit"
                    disabled={userInputOtp.length !== 6 || isSubmitting}
                    className="w-full py-3 bg-kossuma-green-600 hover:bg-kossuma-green-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
                  >
                    {isSubmitting ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Kirim Pendaftaran Anggota</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    {otpTimer > 0 ? (
                      <span className="text-slate-400">
                        Kirim ulang dalam <strong className="font-mono">{otpTimer}s</strong>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setOtpCode(Math.floor(100000 + Math.random() * 900000).toString());
                          setOtpTimer(60);
                          setUserInputOtp('');
                        }}
                        className="text-kossuma-green-700 font-extrabold hover:underline cursor-pointer flex items-center gap-1 text-[11px]"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Kirim Ulang OTP
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowOtpStep(false)}
                      className="text-slate-500 hover:text-slate-700 font-bold flex items-center gap-1 cursor-pointer text-[11px]"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Ubah Data
                    </button>
                  </div>
                </form>
              </motion.div>
            ) : (
              /* MAIN REGISTRATION FORM */
              <motion.form
                key="reg-form"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleProceedToOtp}
                className="space-y-8"
              >
                {/* SECTION 1: IDENTITAS PRIBADI */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <span className="w-6 h-6 rounded-full bg-kossuma-green-600 text-white text-xs font-extrabold flex items-center justify-center">
                      1
                    </span>
                    <h3 className="font-extrabold text-sm text-slate-800 uppercase tracking-wide">
                      Data Identitas Pribadi (Sesuai e-KTP)
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        Nama Lengkap Sesuai KTP <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Muhammad Akhsan"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        NIK KTP (16 Digit) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          maxLength={16}
                          placeholder="Contoh: 3326123456780001"
                          value={nik}
                          onChange={(e) => setNik(e.target.value.replace(/\D/g, ''))}
                          className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-xs font-mono tracking-wider focus:outline-none focus:ring-2 focus:bg-white ${
                            nikCheckStatus.error
                              ? 'border-red-300 focus:ring-red-500'
                              : 'border-slate-200 focus:ring-kossuma-green-600'
                          }`}
                          required
                        />
                        <Contact className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                      </div>
                      {nikCheckStatus.checking && (
                        <p className="text-[10px] text-slate-400">Memeriksa ketersediaan NIK...</p>
                      )}
                      {nikCheckStatus.error && (
                        <p className="text-[11px] text-red-600 font-semibold flex items-start gap-1 mt-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{nikCheckStatus.error}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        Tempat Lahir <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Pekalongan"
                        value={birthPlace}
                        onChange={(e) => setBirthPlace(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        Tanggal Lahir <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">Jenis Kelamin</label>
                      <div className="grid grid-cols-2 gap-2">
                        {(['Laki-laki', 'Perempuan'] as const).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setGender(g)}
                            className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                              gender === g
                                ? 'border-kossuma-green-600 bg-emerald-50 text-kossuma-green-900'
                                : 'border-slate-200 bg-slate-50 text-slate-600'
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">Status Pernikahan</label>
                      <select
                        value={maritalStatus}
                        onChange={(e) => setMaritalStatus(e.target.value as any)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                      >
                        <option value="Menikah">Menikah</option>
                        <option value="Belum Menikah">Belum Menikah</option>
                        <option value="Cerai Hidup/Mati">Cerai Hidup/Mati</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        Nomor WhatsApp Aktif <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        placeholder="Contoh: 085642111000"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">Email (Opsional)</label>
                      <input
                        type="email"
                        placeholder="contoh@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 2: DOMISILI & PEKERJAAN */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <span className="w-6 h-6 rounded-full bg-kossuma-green-600 text-white text-xs font-extrabold flex items-center justify-center">
                      2
                    </span>
                    <h3 className="font-extrabold text-sm text-slate-800 uppercase tracking-wide">
                      Alamat Domisili & Profil Pekerjaan
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2 space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        Alamat Lengkap Domisili <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Jalan, Nomor Rumah, RT/RW, Desa/Kelurahan"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                          required
                        />
                        <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        Kecamatan (Wilayah Kab. Pekalongan)
                      </label>
                      <select
                        value={subdistrict}
                        onChange={(e) => setSubdistrict(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                      >
                        {PEKALONGAN_SUBDISTRICTS.map((sub) => (
                          <option key={sub} value={sub}>
                            Kec. {sub}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">Kategori Keanggotaan</label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setIsEmployee(false)}
                          className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition-all ${
                            !isEmployee
                              ? 'border-kossuma-green-600 bg-emerald-50/70 text-kossuma-green-900 ring-1 ring-kossuma-green-600/30'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          <Briefcase className="w-4 h-4 shrink-0" />
                          <div>
                            <span className="text-[11px] font-extrabold block">Wirausaha / UMKM</span>
                            <span className="text-[9px] text-slate-500">Batik, Toko, Jasa</span>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEmployee(true)}
                          className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition-all ${
                            isEmployee
                              ? 'border-kossuma-green-600 bg-emerald-50/70 text-kossuma-green-900 ring-1 ring-kossuma-green-600/30'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          <CreditCard className="w-4 h-4 shrink-0" />
                          <div>
                            <span className="text-[11px] font-extrabold block">Pegawai</span>
                            <span className="text-[9px] text-slate-500">PNS, ASN, Swasta</span>
                          </div>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        Pekerjaan / Bidang Usaha <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder={
                          isEmployee
                            ? 'Contoh: Staf Administrasi / Guru / PNS Pemkab'
                            : 'Contoh: Pengrajin Batik / Pedagang Pasar'
                        }
                        value={occupation}
                        onChange={(e) => setOccupation(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {isEmployee ? 'Nama Instansi / Perusahaan' : 'Nama Usaha / Toko (Opsional)'}
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder={isEmployee ? 'Contoh: Pemkab Pekalongan' : 'Contoh: Batik Sekar Jaya'}
                          value={workplaceName}
                          onChange={(e) => setWorkplaceName(e.target.value)}
                          className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                        />
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        Penghasilan Bulanan Rata-rata (Rp) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={100000}
                        placeholder="Contoh: 5000000"
                        value={monthlyIncome || ''}
                        onChange={(e) => setMonthlyIncome(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                        required
                      />
                      {monthlyIncome > 0 && (
                        <span className="text-[10px] text-emerald-700 font-bold block">
                          {formatRupiah(monthlyIncome)} / bulan
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* SECTION 3: KOMITMEN SIMPANAN SYARIAH */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <span className="w-6 h-6 rounded-full bg-kossuma-green-600 text-white text-xs font-extrabold flex items-center justify-center">
                      3
                    </span>
                    <h3 className="font-extrabold text-sm text-slate-800 uppercase tracking-wide">
                      Komitmen Simpanan Pokok & Wajib Keanggotaan
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Simpanan Pokok (Sekali)
                      </span>
                      <span className="text-base font-black font-mono text-slate-800 block">
                        {formatRupiah(simpananPokok)}
                      </span>
                      <p className="text-[10px] text-slate-500">
                        Dibayarkan 1x selama menjadi anggota koperasi.
                      </p>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Simpanan Wajib Awal (Rp 25rb/bln)
                      </span>
                      <div className="flex gap-1.5">
                        {[
                          { label: '1 Bln', val: 25000 },
                          { label: '3 Bln', val: 75000 },
                          { label: '6 Bln', val: 150000 }
                        ].map((opt) => (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => setSimpananWajib(opt.val)}
                            className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg border cursor-pointer transition-all ${
                              simpananWajib === opt.val
                                ? 'bg-kossuma-green-600 text-white border-kossuma-green-600'
                                : 'bg-white text-slate-700 border-slate-200'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <span className="text-xs font-extrabold font-mono text-kossuma-green-800 block">
                        {formatRupiah(simpananWajib)}
                      </span>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Simpanan Sukarela Awal (Opsional)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {[0, 50000, 100000, 250000].map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setSimpananSukarela(val)}
                            className={`px-2 py-1 text-[10px] font-bold rounded-lg border cursor-pointer transition-all ${
                              simpananSukarela === val
                                ? 'bg-kossuma-gold-500 text-kossuma-green-950 border-kossuma-gold-500'
                                : 'bg-white text-slate-600 border-slate-200'
                            }`}
                          >
                            {val === 0 ? 'Rp 0' : `${val / 1000}rb`}
                          </button>
                        ))}
                      </div>
                      <input
                        type="number"
                        min={0}
                        step={10000}
                        value={simpananSukarela}
                        onChange={(e) => setSimpananSukarela(Math.max(0, Number(e.target.value)))}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-emerald-700 block">
                        Total Setoran Simpanan Awal
                      </span>
                      <span className="text-xl font-black font-mono text-emerald-950">
                        {formatRupiah(totalInitialDeposit)}
                      </span>
                    </div>
                    <div className="space-y-1 min-w-[240px]">
                      <label className="text-[10px] font-bold uppercase text-emerald-800 block">
                        Metode Penyetoran Awal
                      </label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as any)}
                        className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-semibold text-slate-800"
                      >
                        <option value="Transfer Bank Syariah">Transfer Bank Syariah (BSI / Bank Jateng Syariah)</option>
                        <option value="Tunai di Kantor KOSSUMA">Setor Tunai di Kantor KOSSUMA Kajen</option>
                        <option value="Jemput Bola Petugas">Penjemputan Setoran oleh Petugas Lapangan</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* SECTION 4: AHLI WARIS & DOKUMEN */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <span className="w-6 h-6 rounded-full bg-kossuma-green-600 text-white text-xs font-extrabold flex items-center justify-center">
                      4
                    </span>
                    <h3 className="font-extrabold text-sm text-slate-800 uppercase tracking-wide">
                      Ahli Waris & Unggah Dokumen Persyaratan
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        Nama Ahli Waris / Kontak Darurat <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Nama lengkap keluarga"
                        value={emergencyContactName}
                        onChange={(e) => setEmergencyContactName(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">Hubungan</label>
                      <select
                        value={emergencyContactRelation}
                        onChange={(e) => setEmergencyContactRelation(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                      >
                        <option value="Pasangan (Suami/Istri)">Pasangan (Suami/Istri)</option>
                        <option value="Orang Tua">Orang Tua</option>
                        <option value="Anak Kandung">Anak Kandung</option>
                        <option value="Saudara Kandung">Saudara Kandung</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        No. WhatsApp Ahli Waris <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        placeholder="Contoh: 081234567890"
                        value={emergencyContactPhone}
                        onChange={(e) => setEmergencyContactPhone(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                        required
                      />
                    </div>
                  </div>

                  {/* Document Uploads */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    {[
                      { key: 'ktp', label: 'Foto e-KTP Pemohon' },
                      { key: 'selfie_ktp', label: 'Swafoto (Selfie) + e-KTP' },
                      { key: 'kk', label: 'Foto Kartu Keluarga (KK)' }
                    ].map((docItem) => {
                      const isDone = !!uploadedDocs[docItem.key];
                      return (
                        <div
                          key={docItem.key}
                          onClick={() => setUploadedDocs((prev) => ({ ...prev, [docItem.key]: true }))}
                          className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all select-none ${
                            isDone
                              ? 'border-emerald-400 bg-emerald-50/70 text-emerald-900'
                              : 'border-slate-200 bg-slate-50 hover:border-kossuma-green-500 text-slate-500'
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-1.5" />
                          ) : (
                            <UploadCloud className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                          )}
                          <p className="text-xs font-bold text-slate-700">{docItem.label}</p>
                          <span className="text-[10px] font-semibold block mt-1">
                            {isDone ? '✓ Berkas Terunggah' : 'Klik untuk unggah berkas'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* SECTION 5: IKRAR & TANDA TANGAN */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                    <span className="w-6 h-6 rounded-full bg-kossuma-green-600 text-white text-xs font-extrabold flex items-center justify-center">
                      5
                    </span>
                    <h3 className="font-extrabold text-sm text-slate-800 uppercase tracking-wide">
                      Ikrar Keanggotaan & Tanda Tangan Digital
                    </h3>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Dengan ini saya mengajukan permohonan untuk menjadi Anggota KSPPS KOSSUMA Pekalongan, bersedia mematuhi Anggaran Dasar & Anggaran Rumah Tangga (AD/ART), menyetujui ketentuan transaksi syariah bebas riba, serta menjamin kebenaran seluruh data yang saya isikan.
                    </p>
                    <label className="flex items-start gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={agreedTerms}
                        onChange={(e) => setAgreedTerms(e.target.checked)}
                        className="mt-0.5 rounded text-kossuma-green-600 focus:ring-kossuma-green-600"
                      />
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                        Saya menyetujui Ikrar Keanggotaan KSPPS KOSSUMA Pekalongan
                        {agreedTerms && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                      </span>
                    </label>
                  </div>

                  <div className="max-w-md">
                    <SignaturePad
                      label="Tanda Tangan Calon Anggota (Wajib)"
                      onChange={setApplicantSignature}
                    />
                  </div>
                </div>

                {/* SUBMIT BUTTON */}
                <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-100">
                  <div className="text-[11px] text-slate-500">
                    {!isFormValid() ? (
                      <span>
                        Lengkapi seluruh data wajib bertanda (<span className="text-red-500">*</span>), unggah 3 dokumen, setujui ikrar, dan bubuhkan tanda tangan.
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-bold">
                        ✓ Seluruh persyaratan pendaftaran lengkap. Siap verifikasi WhatsApp OTP.
                      </span>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={!isFormValid()}
                    className="w-full sm:w-auto px-6 py-3.5 bg-kossuma-green-600 hover:bg-kossuma-green-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all uppercase tracking-wider"
                    id="btn-submit-member-registration"
                  >
                    <span>Verifikasi OTP & Daftar Anggota</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
