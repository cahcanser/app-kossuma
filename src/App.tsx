/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Coins, 
  Search, 
  HelpCircle, 
  CheckCircle2, 
  Sparkles, 
  BookOpen, 
  ChevronRight, 
  MapPin, 
  ShieldCheck, 
  Clock, 
  Calendar, 
  TrendingUp, 
  Info,
  Database,
  Check,
  X,
  Bell
} from 'lucide-react';
import { Member, AkadType, SimulationResult, CooperativeFinancingSubmission, SubmissionStatus, MemberRegistration } from './types';
import { MemberVerification } from './components/MemberVerification';
import { FinancingSimulator } from './components/FinancingSimulator';
import { ApplicationForm } from './components/ApplicationForm';
import { SubmissionTracker } from './components/SubmissionTracker';
import { MemberRegistration as MemberRegistrationPage } from './components/MemberRegistration';
import { KossumaLogo } from './components/KossumaLogo';
import {
  seedInitialMembersIfRequired, 
  verifyMemberInDb, 
  submitFinancingToDb, 
  getSubmissionsFromDb, 
  updateSubmissionInDb, 
  subscribeSubmissions,
  subscribeMemberRegistrations,
  approveMemberRegistrationInDb,
  rejectMemberRegistrationInDb,
  isMockMode 
} from './lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import kossumaHeader from './assets/images/kossuma_header_1781590813829.jpg';

export default function App() {
  const [activeTab, setActiveTab] = useState<'pengajuan' | 'daftar_anggota' | 'lacak' | 'edukasi'>('pengajuan');
  
  // Verification states
  const [verifiedMember, setVerifiedMember] = useState<Member | null>(null);
  const [isNewCandidate, setIsNewCandidate] = useState(false);
  const [candidateData, setCandidateData] = useState<{ name: string; nik: string; isEmployee: boolean } | undefined>(undefined);
  
  // Simulator states
  const [selectedAkad, setSelectedAkad] = useState<AkadType>(AkadType.MURABAHAH);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);

  // Submissions state
  const [submissions, setSubmissions] = useState<CooperativeFinancingSubmission[]>([]);
  const [memberRegistrations, setMemberRegistrations] = useState<MemberRegistration[]>([]);
  const [isLoadingSubmissions, setIsLoadingSubmissions] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSubmittedId, setLastSubmittedId] = useState<string | null>(null);

  // Real-time status change toasts
  interface ToastNotification {
    id: string;
    name: string;
    submissionId: string;
    oldStatus: SubmissionStatus;
    newStatus: SubmissionStatus;
    timestamp: Date;
  }
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const triggerToast = (
    name: string,
    submissionId: string,
    oldStatus: SubmissionStatus,
    newStatus: SubmissionStatus
  ) => {
    const newToast: ToastNotification = {
      id: Math.random().toString(36).substring(2, 9),
      name,
      submissionId,
      oldStatus,
      newStatus,
      timestamp: new Date()
    };
    
    // Play a friendly soft subtle audio ping for professional, warm haptic feedback
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5 note
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } catch (e) {
      // Ignore if blocked or unsupported
    }

    setToasts((prev) => [...prev, newToast]);
    
    // Auto-dismiss after 6 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
    }, 6000);
  };

  // Bootstrapping and loading with real-time stream subscription
  useEffect(() => {
    async function init() {
      // Seed Firestore members collection if running in live mode for the first time
      await seedInitialMembersIfRequired();
    }
    init();

    // Subscribe to real-time submission updates
    const unsubscribe = subscribeSubmissions(
      (newSubmissions) => {
        setSubmissions((prevSubmissions) => {
          // Compare with prior list to detect state changes on existing loans
          if (prevSubmissions.length > 0 && newSubmissions.length > 0) {
            newSubmissions.forEach((newSub) => {
              const oldSub = prevSubmissions.find((s) => s.id === newSub.id);
              if (oldSub && oldSub.status !== newSub.status) {
                triggerToast(
                  newSub.fullName,
                  newSub.id,
                  oldSub.status,
                  newSub.status
                );
              }
            });
          }
          return newSubmissions;
        });
        setIsLoadingSubmissions(false);
      },
      (error) => {
        console.error("Real-time submission subscription error:", error);
        setIsLoadingSubmissions(false);
      }
    );

    // Subscribe to real-time member registration updates
    const unsubscribeRegs = subscribeMemberRegistrations(
      (newRegs) => {
        setMemberRegistrations(newRegs);
      },
      (error) => {
        console.error("Real-time member registration subscription error:", error);
      }
    );

    return () => {
      unsubscribe();
      unsubscribeRegs();
    };
  }, []);

  const loadSubmissions = async () => {
    setIsLoadingSubmissions(true);
    try {
      const data = await getSubmissionsFromDb();
      setSubmissions(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingSubmissions(false);
    }
  };

  const handleMemberVerification = (
    member: Member | null, 
    isNewCandidate: boolean, 
    candidateInfo?: { name: string; nik: string; isEmployee: boolean }
  ) => {
    setVerifiedMember(member);
    setIsNewCandidate(isNewCandidate);
    if (candidateInfo) {
      setCandidateData(candidateInfo);
    } else {
      setCandidateData(undefined);
    }
  };

  const handleSubmittingForm = async (submission: CooperativeFinancingSubmission) => {
    setIsSubmitting(true);
    try {
      await submitFinancingToDb(submission);
      setLastSubmittedId(submission.id);
      
      // Reload submissions list
      await loadSubmissions();
      
      // Flash successes
      setTimeout(() => {
        setIsSubmitting(false);
        setActiveTab('lacak');
        // Reset states
        setVerifiedMember(null);
        setIsNewCandidate(false);
        setCandidateData(undefined);
      }, 1500);
    } catch (e) {
      setIsSubmitting(false);
      alert('Gagal mengirim pengajuan. Hubungi administrator.');
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: SubmissionStatus, notes?: string) => {
    try {
      const officerName = verifiedMember?.name || 'Petugas KOSSUMA';
      await updateSubmissionInDb(id, newStatus, notes, officerName);
      await loadSubmissions();
    } catch (e) {
      alert('Gagal mendata perubahan status.');
    }
  };

  const handleApproveRegistration = async (reg: MemberRegistration, notes?: string) => {
    try {
      const officerName = verifiedMember?.name || 'Petugas KOSSUMA';
      await approveMemberRegistrationInDb(reg, officerName, notes);
    } catch (e) {
      alert('Gagal menyetujui pendaftaran anggota.');
    }
  };

  const handleRejectRegistration = async (regId: string, notes?: string) => {
    try {
      const officerName = verifiedMember?.name || 'Petugas KOSSUMA';
      await rejectMemberRegistrationInDb(regId, officerName, notes);
    } catch (e) {
      alert('Gagal menolak pendaftaran anggota.');
    }
  };

  const offersSummary = [
    { title: 'Tolong-Menolong', val: 'Prinsip Ta\'awun bebas sanksi bunga ribawi' },
    { title: 'Verifikasi Instan', val: 'Pengecekan NIK & Rekening Anggota Real-Time' },
    { title: 'Bagi Hasil Adil', val: 'Sistem Kemitraan Syariah bebas gharar' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between" id="app-wrapper">
      
      {/* Upper Navigation Bar & Brand */}
      <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo Brand */}
          <KossumaLogo size="md" />

          {/* Navigation Tabs */}
          <nav className="flex flex-wrap justify-center bg-slate-100 p-0.5 rounded-xl border border-slate-200/50 gap-0.5">
            <button
              onClick={() => setActiveTab('pengajuan')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeTab === 'pengajuan'
                  ? 'bg-kossuma-green-600 text-white shadow-lg shadow-emerald-200'
                  : 'text-slate-500 hover:text-kossuma-green-600'
              }`}
            >
              Simulasi & Pembiayaan
            </button>
            <button
              onClick={() => setActiveTab('daftar_anggota')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'daftar_anggota'
                  ? 'bg-kossuma-green-600 text-white shadow-lg shadow-emerald-200'
                  : 'text-slate-500 hover:text-kossuma-green-600'
              }`}
              id="nav-tab-daftar-anggota"
            >
              Daftar Anggota Baru
            </button>
            <button
              onClick={() => setActiveTab('lacak')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'lacak'
                  ? 'bg-kossuma-green-600 text-white shadow-lg shadow-emerald-200'
                  : 'text-slate-500 hover:text-kossuma-green-600'
              }`}
            >
              Lacak Berkas
              {submissions.length + memberRegistrations.length > 0 && (
                <span className="bg-kossuma-gold-500 text-kossuma-green-950 px-1.5 py-0.1 text-[9px] rounded-full font-mono font-bold">
                  {submissions.length + memberRegistrations.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('edukasi')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeTab === 'edukasi'
                  ? 'bg-kossuma-green-600 text-white shadow-lg shadow-emerald-200'
                  : 'text-slate-500 hover:text-kossuma-green-600'
              }`}
            >
              Panduan Akad Syariah
            </button>
          </nav>
        </div>
      </header>

      {/* Main Container Stage */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Upper Promotional Banner Box */}
        <div className="relative rounded-3xl overflow-hidden shadow-md mb-8 border border-slate-200/60 bg-white">
          <img 
            src={kossumaHeader} 
            alt="Koperasi Kossuma Pekalongan - Pembiayaan Syariah" 
            className="w-full h-auto object-contain md:aspect-[4/1] sm:aspect-[2/1] aspect-[1.8/1]"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Database Status banner if running in Live Database versus Local Mode */}
        {isMockMode ? (
          <div className="bg-amber-100/60 border border-amber-300 rounded-xl p-3 text-[11px] text-amber-900 mb-6 flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 font-medium">
              <Database className="w-3.5 h-3.5 text-amber-600 animate-bounce" />
              <strong>Sandbox Simulasi Aktif:</strong> Data disimpan aman lewat LocalStorage peramban Anda. Untuk mengaktifkan sinkronisasi cloud multiperangkat Firestore, selesaikan penandatanganan Terms di sudut kanan platform.
            </span>
            <span className="px-2 py-0.5 bg-amber-200 text-amber-800 text-[9px] font-bold rounded">LOCAL PERSISTENCE</span>
          </div>
        ) : (
          <div className="bg-emerald-100/60 border border-emerald-300 rounded-xl p-3 text-[11px] text-emerald-950 mb-6 flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 font-medium">
              <Database className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              <strong>Koneksi Cloud Firestore Aktif:</strong> Berkas akan tersimpan secara langsung di basis data komite KOSSUMA Pekalongan.
            </span>
            <span className="px-2 py-0.5 bg-emerald-200 text-emerald-800 text-[9px] font-bold rounded">LIVE FIRESTORE</span>
          </div>
        )}

        {/* Last Submission Success Flash Notice */}
        {lastSubmittedId && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-6 bg-gradient-to-r from-emerald-850 to-emerald-950 text-white rounded-2xl p-5 border border-emerald-500 flex items-center gap-4 shadow-md"
            id="success-alert-box"
          >
            <div className="p-3 bg-white/15 rounded-xl text-emerald-400">
              <CheckCircle2 className="w-8 h-8 text-kossuma-gold-500" />
            </div>
            <div>
              <h4 className="font-extrabold text-[15px] text-white">Pengajuan Berhasil Terkirim!</h4>
              <p className="text-xs text-emerald-100 leading-normal mt-0.5">
                Pengajuan Anda terdaftar dengan ID <code className="font-mono bg-white/10 px-1 py-0.5 rounded text-kossuma-gold-500 font-bold">{lastSubmittedId}</code>. 
                Satu berkas telah aman dimasukkan ke dalam antrean review komite KOSSUMA Pekalongan. Kami telah mengarahkan Anda ke layar pemantauan di bawah.
              </p>
            </div>
            <button
              onClick={() => setLastSubmittedId(null)}
              className="ml-auto text-xs font-semibold text-emerald-300 hover:text-white"
            >
              Tutup
            </button>
          </motion.div>
        )}

        {/* Dynamic Tab Panel */}
        <AnimatePresence mode="wait">
          {activeTab === 'pengajuan' && (
            <motion.div
              key="pengajuan-stage"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              {/* Step 1: Verification */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-kossuma-green-800 uppercase tracking-widest block">Langkah 01</span>
                <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">Verifikasi Identitas Nasabah</h2>
                <MemberVerification 
                  onVerified={handleMemberVerification} 
                  verifiedMember={verifiedMember}
                  isNewCandidate={isNewCandidate}
                  onGoToRegistration={() => setActiveTab('daftar_anggota')}
                />
              </div>

              {/* Progress Flow Guard Details */}
              {(verifiedMember || isNewCandidate) && (() => {
                const isUserEmployee = verifiedMember 
                  ? (verifiedMember.occupation ? (
                      verifiedMember.occupation.toLowerCase().includes('pegawai') || 
                      verifiedMember.occupation.toLowerCase().includes('karyawan') || 
                      verifiedMember.occupation.toLowerCase().includes('pns') || 
                      verifiedMember.occupation.toLowerCase().includes('asn') || 
                      verifiedMember.occupation.toLowerCase().includes('bumn') ||
                      verifiedMember.occupation.toLowerCase().includes('guru') ||
                      verifiedMember.occupation.toLowerCase().includes('staf')
                    ) : false)
                  : (isNewCandidate && candidateData?.isEmployee) || false;

                const categoryLabel = isUserEmployee ? 'Pegawai (Potong Gaji)' : 'Wirausaha / UMKM';

                return (
                  <div className="space-y-6">
                    {/* Step 2: Simulator */}
                    <div className="space-y-2 pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-kossuma-green-800 uppercase tracking-widest block">Langkah 02</span>
                        <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-md uppercase tracking-wider ${
                          isUserEmployee 
                            ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          Kategori: {categoryLabel}
                        </span>
                      </div>
                      <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">
                        Simulasi Cicilan Syariah {isUserEmployee ? 'Pegawai' : 'Wirausaha'}
                      </h2>
                      <FinancingSimulator
                        selectedAkad={selectedAkad}
                        onAkadSelect={setSelectedAkad}
                        onSimulationChange={setSimulationResult}
                        member={verifiedMember}
                        isNewCandidate={isNewCandidate}
                        candidateData={candidateData}
                      />
                    </div>

                    {/* Step 3: Submission Details */}
                    {simulationResult && (
                      <div className="space-y-2 pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-kossuma-green-800 uppercase tracking-widest block">Langkah 03</span>
                          <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-md uppercase tracking-wider ${
                            isUserEmployee 
                              ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            Kategori: {categoryLabel}
                          </span>
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">
                          Lengkapi Syarat & Kirim Pengajuan {isUserEmployee ? 'Pegawai' : 'Wirausaha'}
                        </h2>
                        <ApplicationForm
                          member={verifiedMember}
                          isNewCandidate={isNewCandidate}
                          candidateData={candidateData}
                          simulation={simulationResult}
                          onSubmit={handleSubmittingForm}
                          isSubmitting={isSubmitting}
                        />
                      </div>
                    )}
                  </div>
                );
              })()}
            </motion.div>
          )}

          {activeTab === 'daftar_anggota' && (
            <motion.div
              key="daftar-anggota-stage"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
            >
              <MemberRegistrationPage
                registrations={memberRegistrations}
                onRegistrationComplete={(reg) => {
                  setMemberRegistrations((prev) => {
                    if (prev.some((r) => r.id === reg.id)) return prev;
                    return [reg, ...prev];
                  });
                }}
                onContinueAsCandidate={(cData) => {
                  setVerifiedMember(null);
                  setIsNewCandidate(true);
                  setCandidateData(cData);
                  setActiveTab('pengajuan');
                }}
                onGoToLoginWithId={() => setActiveTab('pengajuan')}
              />
            </motion.div>
          )}

          {activeTab === 'lacak' && (
            <motion.div
              key="lacak-stage"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-4"
            >
              <div className="space-y-1">
                <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">Lacak Berkas Pembiayaan & Keanggotaan</h2>
                <p className="text-xs text-slate-500">Melihat status pengajuan pembiayaan dan pendaftaran anggota baru secara real-time</p>
              </div>

              {isLoadingSubmissions ? (
                <div className="py-20 flex flex-col items-center justify-center gap-2.5 text-slate-500">
                  <div className="w-10 h-10 border-4 border-kossuma-green-800 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-xs font-semibold">Mengsinkronkan berkas dengan server...</span>
                </div>
              ) : (
                <SubmissionTracker 
                  submissions={submissions} 
                  onUpdateStatus={handleUpdateStatus} 
                  registrations={memberRegistrations}
                  onApproveRegistration={handleApproveRegistration}
                  onRejectRegistration={handleRejectRegistration}
                  verifiedMember={verifiedMember}
                  isNewCandidate={isNewCandidate}
                  candidateData={candidateData}
                  setActiveTab={setActiveTab}
                />
              )}
            </motion.div>
          )}

          {activeTab === 'edukasi' && (
            <motion.div
              key="edukasi-stage"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-xs space-y-8"
            >
              <div className="space-y-2 border-b border-slate-100 pb-5">
                <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
                  <BookOpen className="w-6 h-6 text-kossuma-gold-600" />
                  Memahami Akad Pembiayaan Syariah KOSSUMA
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  KOSSUMA Pekalongan berkomitmen penuh pada keadilan muamalah syariah sesuai regulasi DSN-MUI, membedakan kami secara esensial dari lembaga bank konvensional ribawi.
                </p>
              </div>

              {/* Akad specs comparative */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-700">
                <div className="space-y-4">
                  <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-150">
                    <h4 className="font-extrabold text-kossuma-green-900 text-sm">✓ Bebas Riba & Denda Berbunga</h4>
                    <p className="mt-1.5 leading-relaxed text-slate-600">
                      Berbeda dari pinjaman komersial konvensional, KOSSUMA tidak menarik denda keterlambatan yang berlipat ganda (riba). Bila Anda kesulitan, kami mengutamakan restrukturisasi berdasarkan rasa persaudaraan dan musyawarah.
                    </p>
                  </div>

                  <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-150">
                    <h4 className="font-extrabold text-kossuma-green-900 text-sm">✓ Jelas di Awal (No Gharar)</h4>
                    <p className="mt-1.5 leading-relaxed text-slate-600">
                      Dengan saksama diawali oleh proses penentuan akad (misal Murabahah untuk pembelian barang), porsi margin laba Koperasi, jumlah angsuran bulanan, dan jadwal penyelesaian telah transparan terkunci di lembar akad tanpa biaya tersembunyi.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-amber-50/70 rounded-2xl border border-amber-150">
                    <h4 className="font-extrabold text-amber-900 text-sm">Bagaimana Verifikasi Dilakukan?</h4>
                    <p className="mt-1.5 leading-relaxed text-slate-600">
                      Setiap No Anggota dikroscek secara ketat ke basis data keanggotaan Kossuma Pekalongan. Jika Anda nasabah baru, pengajuan akan berjalan di bawah status "Calon Anggota", di mana status akan diaktivasi berbarengan dengan pengesahan dana pembiayaan oleh komite survei lapangan.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-150">
                    <h4 className="font-extrabold text-slate-800 text-sm mb-2.5">Persyaratan Umum Dokumen Fisik</h4>
                    <ul className="space-y-2 text-slate-600 leading-relaxed text-[11px]">
                      <li className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-kossuma-gold-500 shrink-0 mt-0.5" />
                        <span>Fotokopi KTP Suami & Istri dan KK</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-kossuma-gold-500 shrink-0 mt-0.5" />
                        <span>Fotokopi Surat Nikah</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-kossuma-gold-500 shrink-0 mt-0.5" />
                        <span>Surat Keterangan Usaha (SKU) resmi dari kelurahan</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-kossuma-gold-500 shrink-0 mt-0.5" />
                        <span>Rekening koran atau bukti penjualan bulanan</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-kossuma-gold-500 shrink-0 mt-0.5" />
                        <span>Bukti fisik agunan jaminan (BPKB / SHM)</span>
                      </li>
                      <li className="flex items-start gap-2 border-t border-slate-200/60 pt-2 mt-1">
                        <Check className="w-3.5 h-3.5 text-kossuma-gold-500 shrink-0 mt-0.5" />
                        <span>SK Pegawai (bagi pegawai)</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-kossuma-gold-500 shrink-0 mt-0.5" />
                        <span>Slip gaji bulan terakhir (bagi pegawai)</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Sharia values infographic flow */}
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                <h4 className="text-center font-bold text-xs uppercase tracking-widest text-slate-500 mb-4">Prosedur Real-Time Alur Pembiayaan Digital</h4>
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-center">
                  <div className="flex-1 space-y-1">
                    <span className="w-7 h-7 rounded-full bg-kossuma-green-800 text-white font-bold text-xs inline-flex items-center justify-center">1</span>
                    <h5 className="font-bold text-xs mt-1 text-slate-800">Cek Database & Simulasi</h5>
                    <p className="text-[10px] text-slate-400 px-4">Masukkan Member ID atau mendaftar calon anggota baru, lalu setel tenor</p>
                  </div>
                  <ChevronRight className="hidden md:block w-5 h-5 text-slate-300" />
                  <div className="flex-1 space-y-1">
                    <span className="w-7 h-7 rounded-full bg-kossuma-green-800 text-white font-bold text-xs inline-flex items-center justify-center">2</span>
                    <h5 className="font-bold text-xs mt-1 text-slate-800">Verifikasi Dokumen</h5>
                    <p className="text-[10px] text-slate-400 px-4">Mengupload lembar dokumen digital pendukung akad secara cepat</p>
                  </div>
                  <ChevronRight className="hidden md:block w-5 h-5 text-slate-300" />
                  <div className="flex-1 space-y-1">
                    <span className="w-7 h-7 rounded-full bg-kossuma-green-800 text-white font-bold text-xs inline-flex items-center justify-center">3</span>
                    <h5 className="font-bold text-xs mt-1 text-slate-800">Survei & Fatwa Komite</h5>
                    <p className="text-[10px] text-slate-400 px-4">Tim survei Kossuma menemui lapangan untuk mencatat kelayakan fisik</p>
                  </div>
                  <ChevronRight className="hidden md:block w-5 h-5 text-slate-300" />
                  <div className="flex-1 space-y-1">
                    <span className="w-7 h-7 rounded-full bg-kossuma-gold-600 text-white font-bold text-xs inline-flex items-center justify-center">★</span>
                    <h5 className="font-bold text-xs mt-1 text-slate-800">Akad Jahri & Pencairan</h5>
                    <p className="text-[10px] text-slate-400 px-4">Pengesahan akad langsung di kantor pelayanan Kossuma di Pekalongan</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Trust Sign and Footer details */}
      <footer className="bg-slate-900 text-slate-400 py-10 mt-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 text-xs leading-normal">
            
            {/* Colon info heading */}
            <div className="space-y-3">
              <KossumaLogo size="md" lightText={true} />
              <p className="text-slate-500 font-light pr-4">
                Koperasi Kossuma Pekalongan. Izin Usaha Terdaftar & Diawasi oleh Kemeterian Koperasi dan UMKM Republik Indonesia.
              </p>
            </div>

            {/* Kantor / Location contacts */}
            <div className="space-y-2.5">
              <h4 className="text-white font-bold uppercase tracking-widest text-[10px]">Kantor Pelayanan Terpadu</h4>
              <p className="text-slate-500 flex items-start gap-2">
                <MapPin className="w-4 h-4 text-kossuma-gold-500 shrink-0 mt-0.5" />
                <span>Perumahan Griya Sarana Mukti (GSM) Gg. Kenanga III C.33, Kebonagung, Kajen, Kab. Pekalongan, Jawa Tengah 51161, Indonesia</span>
              </p>
              <p className="text-slate-500 flex flex-col gap-1 pl-6">
                <span><strong>Email:</strong> <a href="mailto:kossumapekalongan@gmail.com" className="hover:underline text-kossuma-gold-500">kossumapekalongan@gmail.com</a></span>
                <span><strong>CP / WA:</strong> <span className="text-slate-300 font-semibold font-mono">0856 0295 1412</span></span>
                <span className="mt-1 text-[10px]"><strong>Jam Operasional:</strong> Senin - Jumat (08:00 - 15:30 WIB)</span>
              </p>
            </div>

            {/* Sharia regulatory boards */}
            <div className="space-y-3">
              <h4 className="text-white font-bold uppercase tracking-widest text-[10px]">Kewatuhan Regulasi & Fatwa</h4>
              <p className="text-slate-500 font-light">
                Seluruh produk pembiayaan yang disimulasikan sesuai dengan Keputusan Majelis Ulama Indonesia dan berazaskan Fatwa DSN-MUI tentang Koperasi Jasa Keuangan Syariah.
              </p>
              <div className="pt-1 flex flex-wrap gap-2 text-[9px] font-mono">
                <span className="bg-slate-800 text-kossuma-gold-500 px-2 py-0.5 rounded font-black border border-slate-700">DSN-MUI COMPLIANT</span>
                <span className="bg-slate-800 text-kossuma-green-100 px-2 py-0.5 rounded font-black border border-slate-700">DEPKOP RI REGISTERED</span>
              </div>
            </div>
            
          </div>

          <hr className="my-8 border-slate-800" />

          {/* Copy info */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] text-slate-650">
            <span>
              &copy; {new Date().getFullYear()} KSPPS KOSSUMA Pekalongan. All Rights Reserved.
            </span>
            <span className="font-mono text-slate-600">
              Pengembangan Portal Keuangan Syariah KOSSUMA Digital No. App {process.env.APP_URL ? 'KSM-ONLINE' : 'MOCK-MODE'}
            </span>
          </div>
        </div>
      </footer>

      {/* Real-time Toast Notification Portal */}
      <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 max-w-sm w-full px-4 sm:px-0 pointer-events-none" id="kossuma-toast-portal">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.95, transition: { duration: 0.25 } }}
              id={`toast-${toast.id}`}
              className="pointer-events-auto bg-white/95 backdrop-blur-md rounded-2xl border-l-[5px] border-l-kossuma-gold-500 border border-slate-205 p-4 shadow-xl flex gap-3 relative overflow-hidden"
            >
              <div className="bg-kossuma-gold-50 h-8 w-8 rounded-full flex items-center justify-center shrink-0 text-kossuma-gold-600 mt-0.5 shadow-sm">
                <Bell className="w-4 h-4" style={{ transformOrigin: 'top center' }} />
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-extrabold uppercase tracking-widest text-kossuma-green-700">Pemberitahuan Sistem</span>
                  <span className="text-[8px] font-mono text-slate-400">Baru Saja</span>
                </div>
                <h4 className="font-bold text-slate-800 text-xs font-display">Status Pengajuan Terupdate</h4>
                <p className="text-[11px] text-slate-600 leading-normal">
                  Berkas <strong className="font-mono text-slate-800 text-[10px]">{toast.submissionId}</strong> a.n. <strong className="text-slate-900">{toast.name}</strong> berganti dari <span className="text-slate-500 font-semibold">{toast.oldStatus}</span> menjadi <span className="bg-emerald-50 text-kossuma-green-700 font-extrabold px-1.5 py-0.5 rounded text-[10px] border border-emerald-100">{toast.newStatus}</span>
                </p>
              </div>
              <button
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1 rounded-lg cursor-pointer pointer-events-auto shrink-0 self-start mt-0.5 transition-all"
                aria-label="Tutup"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

    </div>
  );
}
