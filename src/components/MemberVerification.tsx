/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Search, 
  UserCheck, 
  UserX, 
  AlertCircle, 
  Sparkles, 
  Database, 
  HelpCircle,
  LogIn,
  UserPlus,
  ArrowRight,
  Briefcase,
  Contact,
  CreditCard,
  User,
  ArrowLeft
} from 'lucide-react';
import { Member } from '../types';
import { mockMembers } from '../data/mockMembers';
import { verifyMemberInDb } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';

interface MemberVerificationProps {
  onVerified: (
    member: Member | null, 
    isNewCandidate: boolean, 
    candidateData?: { name: string; nik: string; isEmployee: boolean }
  ) => void;
  verifiedMember?: Member | null;
  isNewCandidate?: boolean;
  onGoToRegistration?: () => void;
}

export function MemberVerification({ 
  onVerified,
  verifiedMember: initiallyVerifiedMember,
  isNewCandidate: initiallyIsNewCandidate,
  onGoToRegistration
}: MemberVerificationProps) {
  const [activeFormMode, setActiveFormMode] = useState<'login' | 'register'>('login');
  const [searchValue, setSearchValue] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'wiraswasta' | 'pegawai'>('wiraswasta');
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  
  // Registration form states for "Daftar Baru"
  const [namaCalonForm, setNamaCalonForm] = useState('');
  const [nomorKtpForm, setNomorKtpForm] = useState('');
  const [whatsappForm, setWhatsappForm] = useState('');
  const [regCategory, setRegCategory] = useState<'wiraswasta' | 'pegawai'>('wiraswasta');

  // OTP Verification states
  const [showOtpScreen, setShowOtpScreen] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [userInputOtp, setUserInputOtp] = useState('');
  const [otpPhoneNumber, setOtpPhoneNumber] = useState('');
  const [otpTimer, setOtpTimer] = useState(60);
  const [otpError, setOtpError] = useState('');
  const [verificationData, setVerificationData] = useState<{
    member: Member | null;
    isNewCandidate: boolean;
    candidateData?: { name: string; nik: string; isEmployee: boolean };
  } | null>(null);

  // OTP Countdown timer trigger
  React.useEffect(() => {
    let interval: any;
    if (showOtpScreen && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [showOtpScreen, otpTimer]);

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    if (!trimmed) return;

    setIsSearching(true);
    setErrorMessage('');

    try {
      const isNik = /^\d+$/.test(trimmed) && trimmed.length >= 12;
      const method = isNik ? 'nik' : 'id';
      
      const found = await verifyMemberInDb(trimmed, method);

      let finalFound = found;
      if (!finalFound) {
        const fallbackMethod = method === 'id' ? 'nik' : 'id';
        finalFound = await verifyMemberInDb(trimmed, fallbackMethod);
      }

      setIsSearching(false);

      if (finalFound && finalFound.isActive) {
        // Automatically detect category based on member's occupation
        const isPeg = finalFound.occupation ? (
          finalFound.occupation.toLowerCase().includes('pegawai') || 
          finalFound.occupation.toLowerCase().includes('karyawan') || 
          finalFound.occupation.toLowerCase().includes('pns') || 
          finalFound.occupation.toLowerCase().includes('asn') || 
          finalFound.occupation.toLowerCase().includes('bumn') ||
          finalFound.occupation.toLowerCase().includes('guru') ||
          finalFound.occupation.toLowerCase().includes('staf')
        ) : false;

        setSelectedCategory(isPeg ? 'pegawai' : 'wiraswasta');

        // Generate simulated WhatsApp OTP
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        setOtpCode(code);
        setOtpPhoneNumber(finalFound.phone || '081234567890');
        setVerificationData({
          member: finalFound,
          isNewCandidate: false,
          candidateData: {
            name: finalFound.name,
            nik: finalFound.nik,
            isEmployee: isPeg
          }
        });
        setOtpTimer(60);
        setUserInputOtp('');
        setOtpError('');
        setShowOtpScreen(true);
      } else {
        setErrorMessage(
          `ID Anggota / NIK "${searchValue}" tidak ditemukan di basis data KOSSUMA. Jika Anda adalah anggota baru, silakan gunakan menu "Daftar Baru" di bawah.`
        );
        onVerified(null, false);
      }
    } catch (err) {
      setIsSearching(false);
      setErrorMessage('Terjadi kegagalan komunikasi dengan server verifikasi.');
      onVerified(null, false);
    }
  };

  const handleRegisterAsCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaCalonForm.trim() || nomorKtpForm.length !== 16) return;

    // Generate simulated WhatsApp OTP
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setOtpCode(code);
    setOtpPhoneNumber(whatsappForm);
    setVerificationData({
      member: null,
      isNewCandidate: true,
      candidateData: {
        name: namaCalonForm.trim(),
        nik: nomorKtpForm,
        isEmployee: regCategory === 'pegawai'
      }
    });
    setOtpTimer(60);
    setUserInputOtp('');
    setOtpError('');
    setShowOtpScreen(true);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (userInputOtp === otpCode) {
      if (verificationData) {
        onVerified(
          verificationData.member,
          verificationData.isNewCandidate,
          verificationData.candidateData
        );
        // Reset state
        setShowOtpScreen(false);
        setVerificationData(null);
        setOtpError('');
      }
    } else {
      setOtpError('Kode OTP tidak cocok. Silakan cek pesan WhatsApp simulasi atau kirim kembali.');
    }
  };

  const handleResendOtp = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setOtpCode(code);
    setOtpTimer(60);
    setUserInputOtp('');
    setOtpError('');
  };

  const cancelOtpScreen = () => {
    setShowOtpScreen(false);
    setVerificationData(null);
    setOtpError('');
  };

  const resetSearch = () => {
    setSearchValue('');
    setErrorMessage('');
    setNamaCalonForm('');
    setNomorKtpForm('');
    setWhatsappForm('');
    setShowOtpScreen(false);
    setVerificationData(null);
    onVerified(null, false);
  };

  const isAlreadyLoggedIn = initiallyVerifiedMember || initiallyIsNewCandidate;

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden" id="card-verifikasi-nasabah">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-kossuma-green-700 to-kossuma-green-600 px-6 py-4.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl text-white">
            <Database className="w-5 h-5 text-kossuma-gold-500" />
          </div>
          <div>
            <h3 className="text-white font-bold text-sm tracking-wide uppercase">
              {isAlreadyLoggedIn ? 'Akses Terverifikasi' : 'Portal Masuk & Verifikasi'}
            </h3>
            <p className="text-emerald-50 text-[10px] uppercase font-semibold tracking-wider">
              Koneksi Keanggotaan Dan Sistem Administrasi Pembiayaan Syariah
            </p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold text-emerald-50 uppercase tracking-widest">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
          Keamanan Terjamin
        </div>
      </div>

      {/* Body Content */}
      <div className="p-6">
        <AnimatePresence mode="wait">
          {!isAlreadyLoggedIn ? (
            showOtpScreen ? (
              <motion.div
                key="otp-screen"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
                className="space-y-5 max-w-sm mx-auto"
              >
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto text-emerald-600 border border-emerald-200">
                    <span className="text-xl">📱</span>
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-sm uppercase">Verifikasi WhatsApp OTP</h3>
                  <p className="text-[11px] text-slate-500 leading-normal">
                    Masukkan 6-digit kode keamanan yang telah dikirimkan ke nomor WhatsApp <strong className="text-slate-700 font-mono">+62{otpPhoneNumber.replace(/^0/, '')}</strong>
                  </p>
                </div>

                {/* Simulated WhatsApp Notification Toaster Bubble inside App */}
                <div className="bg-emerald-50/90 rounded-2xl p-4 border border-emerald-150 text-[11px] text-emerald-950 shadow-xs space-y-2 relative overflow-hidden text-left">
                  <div className="flex items-center gap-2 pb-1.5 border-b border-emerald-200/50">
                    <span className="text-sm">💬</span>
                    <strong className="text-emerald-900 font-bold uppercase tracking-wider text-[10px]">SIMULASI WHATSAPP KOSSUMA:</strong>
                    <span className="ml-auto text-[9px] bg-emerald-200 text-emerald-800 px-1.5 py-0.2 rounded font-bold uppercase">Simulasi</span>
                  </div>
                  <p className="leading-relaxed text-slate-700 font-medium pt-1">
                    Assalamu'alaikum Wr. Wb. Yth. <strong className="text-emerald-950 font-extrabold">{verificationData?.member?.name || verificationData?.candidateData?.name || 'Calon Anggota'}</strong>, kode OTP keamanan Anda untuk memverifikasi akun KOSSUMA Pekalongan adalah: <strong className="bg-emerald-200 text-emerald-950 px-2 py-0.5 rounded font-mono font-black text-sm tracking-wider">{otpCode}</strong>. Demi kemudahan dan kelancaran transaksi syariah Anda, jangan pernah memberikan kode ini kepada orang lain.
                  </p>
                  <div className="pt-1.5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setUserInputOtp(otpCode)}
                      className="inline-flex items-center gap-1.5 text-[10px] font-extrabold text-white bg-kossuma-green-600 hover:bg-emerald-700 select-none px-3 py-1.5 rounded-lg shadow-sm cursor-pointer transition-all active:scale-97"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Isi Otomatis (Auto-fill)</span>
                    </button>
                  </div>
                </div>

                {/* OTP Error Messages */}
                {otpError && (
                  <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 flex gap-2 text-[11px] leading-relaxed text-left">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{otpError}</span>
                  </div>
                )}

                {/* Verification Form */}
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-widest block text-center">
                      6-Digit Kode OTP
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="XXXXXX"
                      value={userInputOtp}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        setUserInputOtp(val);
                        if (val.length === 6) {
                          setOtpError('');
                        }
                      }}
                      className="w-full text-center py-3 bg-slate-50 border border-slate-200 rounded-xl text-lg font-black font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white text-slate-800 animate-fade-in"
                      required
                      autoFocus
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={userInputOtp.length !== 6}
                    className="w-full py-3 bg-kossuma-green-600 hover:bg-kossuma-green-700 active:scale-99 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer uppercase tracking-wider"
                  >
                    <span>Lanjutkan Verifikasi</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 mt-2 text-xs">
                    {otpTimer > 0 ? (
                      <span className="text-slate-400 font-medium">Kirim ulang dalam <strong className="font-mono">{otpTimer}s</strong></span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        className="text-kossuma-green-700 hover:text-kossuma-green-800 font-extrabold flex items-center gap-1 active:scale-98 cursor-pointer hover:underline text-[11px]"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Kirim Ulang OTP
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={cancelOtpScreen}
                      className="text-slate-500 hover:text-slate-700 font-bold flex items-center gap-1 cursor-pointer transition-colors text-[11px]"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Kembali
                    </button>
                  </div>
                </form>
              </motion.div>
            ) : (
              <motion.div
                key={activeFormMode}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
              >
                {/* Form Tabs */}
                <div className="mb-6 flex justify-center p-0.5 bg-slate-100 rounded-xl max-w-sm mx-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFormMode('login');
                      setErrorMessage('');
                    }}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      activeFormMode === 'login'
                        ? 'bg-white text-kossuma-green-700 shadow-xs'
                        : 'text-slate-500 hover:text-kossuma-green-600'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Masuk Anggota
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFormMode('register');
                      setErrorMessage('');
                    }}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      activeFormMode === 'register'
                        ? 'bg-white text-kossuma-green-700 shadow-xs'
                        : 'text-slate-500 hover:text-kossuma-green-600'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Daftar Baru
                  </button>
                </div>

                {/* Error Alert */}
                {errorMessage && (
                  <div className="mb-5 bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 flex gap-3 text-xs leading-relaxed animate-shake">
                    <AlertCircle className="w-4.5 h-4.5 text-red-600 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Mode: LOGIN */}
                {activeFormMode === 'login' && (
                  <form onSubmit={handleLogin} className="space-y-5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                        No. Anggota / NIK KTP
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Contoh: KSM.2023.00481 atau NIK KTP Anda"
                          value={searchValue}
                          onChange={(e) => setSearchValue(e.target.value)}
                          disabled={isSearching}
                          className="w-full pl-4 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white font-mono tracking-wider"
                          required
                          id="login-search-input"
                        />
                        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                          <Contact className="w-5 h-5" />
                        </div>
                      </div>
                    </div>

                    {/* Kategori */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                        Kategori Keanggotaan
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <div
                          onClick={() => setSelectedCategory('wiraswasta')}
                          className={`border rounded-xl p-3.5 flex flex-col items-center gap-2 text-center cursor-pointer transition-all select-none hover:bg-slate-50 ${
                            selectedCategory === 'wiraswasta'
                              ? 'border-kossuma-green-600 bg-emerald-50/40 text-kossuma-green-900 ring-2 ring-kossuma-green-600/20'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          <Briefcase className={`w-5 h-5 ${selectedCategory === 'wiraswasta' ? 'text-kossuma-green-600' : 'text-slate-400'}`} />
                          <div>
                            <p className="text-xs font-extrabold">Wiraswasta / UMKM</p>
                            <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Batik, Konveksi, Toko</p>
                          </div>
                        </div>

                        <div
                          onClick={() => setSelectedCategory('pegawai')}
                          className={`border rounded-xl p-3.5 flex flex-col items-center gap-2 text-center cursor-pointer transition-all select-none hover:bg-slate-50 ${
                            selectedCategory === 'pegawai'
                              ? 'border-kossuma-green-600 bg-emerald-50/40 text-kossuma-green-900 ring-2 ring-kossuma-green-600/20'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          <CreditCard className={`w-5 h-5 ${selectedCategory === 'pegawai' ? 'text-kossuma-green-600' : 'text-slate-400'}`} />
                          <div>
                            <p className="text-xs font-extrabold">Pegawai (Potong Gaji)</p>
                            <p className="text-[10px] text-slate-500 mt-0.5 font-medium">PNS, ASN, Swasta</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSearching || !searchValue.trim()}
                      className="w-full py-3 bg-kossuma-green-600 hover:bg-kossuma-green-700 active:scale-99 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-150 flex items-center justify-center gap-2 transition-all cursor-pointer uppercase tracking-wider"
                      id="btn-login-submit"
                    >
                      {isSearching ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <span>Masuk & Verifikasi</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    <div className="pt-2 text-center">
                      <p className="text-xs text-slate-500">
                        Belum menjadi anggota aktif?{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setActiveFormMode('register');
                            setErrorMessage('');
                          }}
                          className="text-kossuma-green-700 font-extrabold hover:underline"
                        >
                          Daftar Baru Di Sini
                        </button>
                      </p>
                    </div>
                  </form>
                )}

                {/* Mode: REGISTER / DAFTAR BARU */}
                {activeFormMode === 'register' && (
                  <form onSubmit={handleRegisterAsCandidate} className="space-y-4">
                    {onGoToRegistration && (
                      <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                        <div className="text-emerald-900">
                          <strong className="block text-[11px] uppercase tracking-wide">Pendaftaran Anggota Resmi KOSSUMA</strong>
                          <span className="text-[11px] text-emerald-700">
                            Ingin mendaftar resmi menjadi anggota penuh (Simpanan Pokok/Wajib & Nomor Anggota)?
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={onGoToRegistration}
                          className="shrink-0 px-3.5 py-2 bg-kossuma-green-600 hover:bg-kossuma-green-700 text-white font-bold text-[11px] rounded-xl cursor-pointer transition-all flex items-center gap-1"
                        >
                          <span>Buka Formulir Resmi</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                        Nama Lengkap Sesuai KTP
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Contoh: Muhammad Akhsan"
                          value={namaCalonForm}
                          onChange={(e) => setNamaCalonForm(e.target.value)}
                          className="w-full pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                          required
                          id="reg-name-input"
                        />
                        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                          <User className="w-4.5 h-4.5" />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                        NIK KTP (16 Digit)
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          maxLength={16}
                          placeholder="Contoh: 3326123456780001"
                          value={nomorKtpForm}
                          onChange={(e) => setNomorKtpForm(e.target.value.replace(/\D/g, ''))}
                          className="w-full pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white font-semibold font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                          required
                          id="reg-nik-input"
                        />
                        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                          <Contact className="w-4.5 h-4.5" />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                        Nomor WhatsApp Aktif
                      </label>
                      <div className="relative">
                        <input
                          type="tel"
                          placeholder="Contoh: 085642111000"
                          value={whatsappForm}
                          onChange={(e) => setWhatsappForm(e.target.value.replace(/\D/g, ''))}
                          className="w-full pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 focus:bg-white"
                          required
                          id="reg-wa-input"
                        />
                        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                          <span className="text-xs font-bold text-slate-400 font-mono">+62</span>
                        </div>
                      </div>
                    </div>

                    {/* Kategori */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                        Pilih Kategori Anda
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <div
                          onClick={() => setRegCategory('wiraswasta')}
                          className={`border rounded-xl p-3 flex flex-col items-center gap-1.5 text-center cursor-pointer transition-all select-none hover:bg-slate-50 ${
                            regCategory === 'wiraswasta'
                              ? 'border-kossuma-green-600 bg-emerald-50/40 text-kossuma-green-900 ring-2 ring-kossuma-green-600/20'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          <Briefcase className={`w-4 h-4 ${regCategory === 'wiraswasta' ? 'text-kossuma-green-600' : 'text-slate-400'}`} />
                          <div>
                            <p className="text-2xs font-extrabold uppercase">Wiraswasta / UMKM</p>
                            <p className="text-[9px] text-slate-500 font-medium">Batik, Toko, Warung</p>
                          </div>
                        </div>

                        <div
                          onClick={() => setRegCategory('pegawai')}
                          className={`border rounded-xl p-3 flex flex-col items-center gap-1.5 text-center cursor-pointer transition-all select-none hover:bg-slate-50 ${
                            regCategory === 'pegawai'
                              ? 'border-kossuma-green-600 bg-emerald-50/40 text-kossuma-green-900 ring-2 ring-kossuma-green-600/20'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          <CreditCard className={`w-4 h-4 ${regCategory === 'pegawai' ? 'text-kossuma-green-600' : 'text-slate-400'}`} />
                          <div>
                            <p className="text-2xs font-extrabold uppercase">Pegawai (Potong Gaji)</p>
                            <p className="text-[9px] text-slate-500 font-medium">Instansi, PNS, Karyawan</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={!namaCalonForm.trim() || nomorKtpForm.length !== 16 || !whatsappForm}
                      className="w-full py-3 bg-kossuma-green-600 hover:bg-kossuma-green-700 active:scale-99 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-150 flex items-center justify-center gap-2 transition-all cursor-pointer uppercase tracking-wider"
                      id="btn-register-submit"
                    >
                      <span>Daftar Baru & Mulai Simulasi</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <div className="pt-1 text-center">
                      <p className="text-xs text-slate-500">
                        Sudah menjadi anggota?{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setActiveFormMode('login');
                            setErrorMessage('');
                          }}
                          className="text-kossuma-green-700 font-extrabold hover:underline"
                        >
                          Masuk Ke Akun
                        </button>
                      </p>
                    </div>
                  </form>
                )}
              </motion.div>
            )
          ) : (
            /* VERIFIED / LOGGED IN SESSION DISPLAY */
            <motion.div
              key="logged-in-session"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
            >
              {initiallyVerifiedMember ? (
                /* Verified Member State */
                <div className="space-y-4">
                  <div className="bg-emerald-50 rounded-2xl p-4.5 border border-emerald-200 flex items-start gap-3.5">
                    <UserCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5 animate-pulse" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-extrabold text-emerald-900 text-sm">Anggota Terverifikasi!</h4>
                        <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-extrabold rounded-full uppercase tracking-wider border border-emerald-200">
                          Aktif
                        </span>
                      </div>
                      <p className="text-xs text-emerald-700 mt-1 leading-normal">
                        Koneksi aman ke database KOSSUMA Pekalongan aktif. Data simpanan, profil keuangan, dan kecocokan skim pembiayaan ditarik otomatis.
                      </p>
                    </div>
                    <button
                      onClick={resetSearch}
                      className="text-xs font-bold text-emerald-800 hover:text-emerald-900 flex items-center gap-1 hover:underline cursor-pointer"
                      id="btn-logout"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Ganti Akun
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4.5 rounded-2xl border border-slate-100 text-xs">
                    <div className="space-y-2 px-1">
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[10px]">Nomor Anggota</span>
                        <span className="font-mono text-slate-800 font-extrabold text-[13px]">{initiallyVerifiedMember.id}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[10px]">Nama Lengkap</span>
                        <span className="text-slate-800 font-black text-sm leading-snug">{initiallyVerifiedMember.name}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[10px]">NIK KTP</span>
                        <span className="font-mono text-slate-800 font-extrabold">{initiallyVerifiedMember.nik}</span>
                      </div>
                    </div>

                    <div className="space-y-2 px-1 border-t md:border-t-0 md:border-l border-slate-200/50 pt-3 md:pt-0 md:pl-5">
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[10px]">Wilayah Anggota</span>
                        <span className="text-slate-800 font-extrabold leading-normal">{initiallyVerifiedMember.address}, Kec. {initiallyVerifiedMember.subdistrict}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[10px]">Kategori Pekerjaan</span>
                        <span className="text-slate-800 font-bold">{initiallyVerifiedMember.occupation}</span>
                      </div>
                      <div className="bg-kossuma-gold-50 p-2 rounded-lg border border-kossuma-gold-100 flex justify-between items-center mt-2">
                        <div>
                          <span className="text-slate-500 font-semibold block text-[9px] uppercase">Simpanan Sukarela</span>
                          <span className="font-black text-kossuma-gold-700 text-xs">{formatRupiah(initiallyVerifiedMember.savingsSukarela)}</span>
                        </div>
                        <Sparkles className="w-4 h-4 text-kossuma-gold-500 anim-spin" />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Registered Candidate State */
                <div className="space-y-4">
                  <div className="bg-sky-50 rounded-2xl p-4.5 border border-sky-200 flex items-start gap-3.5">
                    <UserPlus className="w-6 h-6 text-sky-600 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-extrabold text-sky-900 text-sm">Registrasi Calon Anggota Sukses!</h4>
                        <span className="px-2.5 py-0.5 bg-sky-100 text-sky-800 text-[9px] font-extrabold rounded-full uppercase tracking-wider border border-sky-200">
                          Calon Baru
                        </span>
                      </div>
                      <p className="text-xs text-sky-700 mt-1 leading-normal">
                        Anda telah masuk sebagai calon anggota baru. Berkas keanggotaan Anda akan diproses bersamaan saat Anda mengirimkan pengajuan pembiayaan di bawah.
                      </p>
                    </div>
                    <button
                      onClick={resetSearch}
                      className="text-xs font-bold text-sky-800 hover:text-sky-900 flex items-center gap-1 hover:underline cursor-pointer"
                      id="btn-re-register"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Ganti Akun
                    </button>
                  </div>

                  <div className="bg-slate-50 p-4.5 rounded-2xl border border-slate-100 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="px-1">
                        <span className="text-slate-400 font-bold block uppercase text-[10px]">Nama Lengkap Calon</span>
                        <span className="text-slate-800 font-black text-sm uppercase leading-snug">{namaCalonForm || 'Calon Anggota'}</span>
                      </div>
                      <div className="px-1 border-t md:border-t-0 md:border-l border-slate-200/50 pt-3 md:pt-0 md:pl-5 font-mono">
                        <span className="text-slate-400 font-bold block uppercase text-[10px]">NIK KTP Pemohon</span>
                        <span className="text-slate-800 font-extrabold text-sm">{nomorKtpForm || '3326XXXXXXXXXXXXXXXX'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick Database Tips help section */}
        <div className="mt-5 flex items-start gap-2 px-3.5 py-4 bg-slate-50 border border-slate-100 rounded-xl text-[11px] text-slate-500 leading-normal">
          <HelpCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong className="text-slate-700">Simulasi database aktif KOSSUMA:</strong> 
            <p className="text-slate-500 text-[10px]">Silakan masukkan ID Anggota di bawah ini pada kolom pencarian untuk masuk:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-2 gap-y-1 pt-1 font-medium">
              <div>• Anggota Wiraswasta: <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-kossuma-green-700 font-bold">KSM.2023.00481</code></div>
              <div>• Anggota Pegawai: <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-kossuma-green-700 font-bold">KSM.2025.03224</code></div>
              <div>• Akun Admin: <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-amber-600 font-bold">KSM.2020.00001</code></div>
              <div>• Akun Pengurus: <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-amber-600 font-bold">KSM.2020.00002</code></div>
              <div>• Akun Pengelola: <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-amber-600 font-bold">KSM.2020.00003</code></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
