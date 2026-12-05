/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Calculator, Info, ShieldCheck, DollarSign, Calendar, TrendingUp, Download, Briefcase, UserCheck, Coins, Lock, Sparkles } from 'lucide-react';
import { AkadType, SimulationResult, Member } from '../types';
import { financingProducts } from '../data/mockMembers';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value);
}

interface FinancingSimulatorProps {
  onSimulationChange: (result: SimulationResult) => void;
  selectedAkad: AkadType;
  onAkadSelect: (akad: AkadType) => void;
  member?: Member | null;
  isNewCandidate?: boolean;
  candidateData?: { name: string; nik: string; isEmployee: boolean };
}

export function FinancingSimulator({ 
  onSimulationChange, 
  selectedAkad, 
  onAkadSelect,
  member,
  isNewCandidate,
  candidateData
}: FinancingSimulatorProps) {
  const activeProduct = financingProducts.find((p) => p.type === selectedAkad) || financingProducts[0];

  const [amount, setAmount] = useState<number>(15000000);
  const [tenor, setTenor] = useState<number>(12);
  const [customAmountText, setCustomAmountText] = useState<string>('15000000');

  // Employment group toggle tracking
  const [guestIsEmployee, setGuestIsEmployee] = useState<boolean>(false);

  // Determine if there is a logged in session and auto-detect category based on identity
  const isLoggedIn = !!member || !!isNewCandidate;
  const loggedInEmployee = member 
    ? (member.occupation ? (
        member.occupation.toLowerCase().includes('pegawai') || 
        member.occupation.toLowerCase().includes('karyawan') || 
        member.occupation.toLowerCase().includes('pns') || 
        member.occupation.toLowerCase().includes('asn') || 
        member.occupation.toLowerCase().includes('bumn') ||
        member.occupation.toLowerCase().includes('guru') ||
        member.occupation.toLowerCase().includes('staf')
      ) : false)
    : (isNewCandidate && candidateData?.isEmployee) || false;

  const isEmployee = isLoggedIn ? loggedInEmployee : guestIsEmployee;

  // Profit-and-loss sharing input states (for Mudharabah/Musyarakah)
  const [nisbahKoperasi, setNisbahKoperasi] = useState<number>(60);
  const [proyeksiProfit, setProyeksiProfit] = useState<number>(1500000);
  const [customProfitText, setCustomProfitText] = useState<string>('1.500.000');

  // Maintain fluid default proyeksi profit as a baseline of 10% / year for Pegawai and 15% / year for Wirausaha
  useEffect(() => {
    const yieldRate = isEmployee ? 0.10 : 0.15;
    const defaultProfit = Math.round((amount * yieldRate) / 12);
    setProyeksiProfit(defaultProfit);
    setCustomProfitText(defaultProfit.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
  }, [amount, isEmployee]);

  // Enforce min/max boundaries when active product changes
  useEffect(() => {
    let newAmount = amount;
    let newTenor = tenor;

    if (amount < activeProduct.minAmount) newAmount = activeProduct.minAmount;
    if (amount > activeProduct.maxAmount) newAmount = activeProduct.maxAmount;
    if (tenor < activeProduct.minTenor) newTenor = activeProduct.minTenor;
    if (tenor > activeProduct.maxTenor) newTenor = activeProduct.maxTenor;

    setAmount(newAmount);
    setCustomAmountText(newAmount.toString());
    setTenor(newTenor);
  }, [selectedAkad]);

  // Handle live math whenever amount, tenor, selectedAkad, or selected group changes
  const calculateResult = (): SimulationResult => {
    const monthlyPrincipal = amount / tenor;

    let monthlyMargin = 0;
    let appliedRate = 0;
    let explanation = '';

    if (selectedAkad === AkadType.MURABAHAH) {
      // Murabahah: Wirausaha = 30%, Pegawai = 12%
      appliedRate = isEmployee ? 12 : 30;
      monthlyMargin = (amount * (appliedRate / 100)) / 12;
      explanation = `Sesuai akad Murabahah, margin keuntungan yang disepakati adalah ${appliedRate}% flat per tahun untuk kategori ${isEmployee ? 'Pegawai (Potong Gaji)' : 'Wirausaha / UMKM'}.`;
    } else if (selectedAkad === AkadType.MUDHARABAH) {
      // Mudharabah: manual Nisbah against profit
      appliedRate = isEmployee ? 10 : 15; // Estimasi reference rate equivalent
      monthlyMargin = proyeksiProfit * (nisbahKoperasi / 100);
      explanation = `Berdasarkan nisbah bagi hasil yang disepakati (${nisbahKoperasi}% Koperasi : ${100 - nisbahKoperasi}% Nasabah) atas proyeksi keuntungan bulanan usaha ${formatRupiah(proyeksiProfit)}.`;
    } else if (selectedAkad === AkadType.MUSYARAKAH) {
      // Musyarakah: manual Nisbah against profit
      appliedRate = isEmployee ? 10 : 15; // Estimasi reference rate equivalent
      monthlyMargin = proyeksiProfit * (nisbahKoperasi / 100);
      explanation = `Kerja sama modal syirkah dengan nisbah porsi bagi hasil (${nisbahKoperasi}% Koperasi : ${100 - nisbahKoperasi}% Nasabah) atas proyeksi keuntungan bulanan usaha ${formatRupiah(proyeksiProfit)}.`;
    } else if (selectedAkad === AkadType.IJARAH) {
      // Ijarah: Wirausaha = 25%, Pegawai = 12%
      appliedRate = isEmployee ? 12 : 25;
      monthlyMargin = (amount * (appliedRate / 100)) / 12;
      explanation = `Ujrah sewa jasa/manfaat yang disepakati sejak awal adalah ${appliedRate}% flat per tahun untuk kategori ${isEmployee ? 'Pegawai' : 'Wirausaha / UMKM'}.`;
    } else if (selectedAkad === AkadType.QARDH) {
      appliedRate = 0;
      monthlyMargin = 0;
      explanation = 'Pinjaman Kebajikan Qardhul Hasan. Bebas margin & bunga riba, murni pengembalian pokok 100%.';
    }

    const monthlyTotal = monthlyPrincipal + monthlyMargin;
    const totalRepayment = monthlyTotal * tenor;

    return {
      akadType: selectedAkad,
      amount,
      tenor,
      monthlyPrincipal,
      monthlyMargin,
      monthlyTotal,
      totalRepayment,
      marginRateApplied: appliedRate,
      explanation,
      isEmployee,
      nisbahKoperasi,
      nisbahNasabah: 100 - nisbahKoperasi,
      proyeksiProfit
    };
  };

  const simulation = calculateResult();

  const handleDownloadPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const primaryColor = [6, 95, 70]; // #065f46 (kossuma-green-800)
    const secondaryColor = [217, 119, 6]; // #d97706 (kossuma-gold-600)
    const lightBg = [248, 250, 252]; // bg-slate-50
    const textColor = [30, 41, 59]; // slate-800
    const mutedColor = [100, 116, 139]; // slate-500

    // Top Header bar
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 8, 'F');

    // Brand Header (Kossuma Emblem Vector)
    const logoCenterY = 24;
    // 1. Four corner circles
    // Top-Left: Dark Violet
    doc.setFillColor(140, 79, 150);
    doc.circle(15, logoCenterY - 4.5, 1.0, 'F');
    // Bottom-Right: Dark Violet
    doc.circle(27, logoCenterY + 4.5, 1.0, 'F');
    // Top-Right: Light Violet
    doc.setFillColor(195, 147, 216);
    doc.circle(27, logoCenterY - 4.5, 1.0, 'F');
    // Bottom-Left: Light Violet
    doc.circle(15, logoCenterY + 4.5, 1.0, 'F');

    // 2. Green intersecting/decorative square rotated (as diamond) for arches
    doc.setFillColor(5, 150, 105);
    doc.triangle(21, logoCenterY - 6.5, 27.5, logoCenterY, 14.5, logoCenterY, 'F');
    doc.triangle(21, logoCenterY + 6.5, 27.5, logoCenterY, 14.5, logoCenterY, 'F');

    // 3. Central square rotated 45 degrees (Diamond)
    doc.setFillColor(140, 79, 150);
    doc.triangle(21, logoCenterY - 4.8, 25.8, logoCenterY, 16.2, logoCenterY, 'F');
    doc.triangle(21, logoCenterY + 4.8, 25.8, logoCenterY, 16.2, logoCenterY, 'F');

    // 4. Letter K in white
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.65);
    doc.line(19.8, logoCenterY - 2.0, 19.8, logoCenterY + 2.0); // Vertical
    doc.line(19.8, logoCenterY, 22.4, logoCenterY - 2.0); // Top leg
    doc.line(19.8, logoCenterY, 22.6, logoCenterY + 2.0); // Bottom leg

    // Text Header beside emblem
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14.5);
    doc.setTextColor(140, 79, 150); // Purple #8c4f96
    doc.text('KOPERASI KOSSUMA', 33, 19);

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(5, 150, 105); // Green #059669
    doc.text('PEKALONGAN', 33, 23);

    // Subtitle Address & Contact Info
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
    doc.text('Perumahan Griya Sarana Mukti (GSM) Gg. Kenanga III C.33, Kebonagung, Kajen, Kab. Pekalongan, Jawa Tengah 51161, Indonesia', 33, 27.5);
    doc.text('Email: kossumapekalongan@gmail.com | CP: 0856 0295 1412', 33, 31.5);

    // Decorative right-side sharia seal
    doc.setFillColor(254, 243, 199); // amber-100
    doc.roundedRect(150, 16, 45, 18, 2, 2, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text('TERVERIFIKASI', 155, 22);
    doc.setFontSize(8);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('DEWAN PENGAWAS', 155, 27);
    doc.text('SYARIAH (DPS)', 155, 31);

    // Separator Line
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.5);
    doc.line(15, 41, 195, 41);

    // Report Title
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text('RINGKASAN SIMULASI PEMBIAYAAN SYARIAH', 15, 50);

    // Printed date
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
    const todayStr = new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    doc.text(`Dicetak Pada: ${todayStr} WIB`, 15, 55);
    const refId = `KSSM-${Math.floor(Math.random() * 900000 + 100000)}`;
    doc.text(`ID Referensi: ${refId}`, 150, 55);

    // Under-title block: Akad category
    doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
    doc.roundedRect(15, 62, 180, 20, 2, 2, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('SPESIFIKASI AKAD & PRODUK', 20, 68);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text(`Tipe Akad: ${activeProduct.title} (Akad ${simulation.akadType})`, 20, 74);
    doc.text(`Kategori Keanggotaan: ${isEmployee ? 'Pegawai (Potong Gaji)' : 'Wirausaha / UMKM'} | Sifat: ${activeProduct.repaymentBasis}`, 20, 78);

    // Table calculations title
    let tableY = 88;
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text('RINCIAN PERHITUNGAN PEMBIAYAAN', 15, tableY);

    tableY += 4;
    // Table Header
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.roundedRect(15, tableY, 180, 8, 1, 1, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text('Komponen Perhitungan', 18, tableY + 5.5);
    doc.text('Nilai / Rumus Sharia', 120, tableY + 5.5);

    const drawRow = (label: string, value: string, isBig: boolean, yOffset: number) => {
      // Row background
      doc.setFillColor(isBig ? 240 : 255, isBig ? 245 : 255, isBig ? 241 : 255);
      doc.rect(15, yOffset, 180, isBig ? 12 : 9, 'F');
      // Border line
      doc.setDrawColor(241, 245, 249);
      doc.line(15, yOffset + (isBig ? 12 : 9), 195, yOffset + (isBig ? 12 : 9));

      doc.setFont('Helvetica', isBig ? 'bold' : 'normal');
      doc.setFontSize(isBig ? 10.5 : 9);
      doc.setTextColor(isBig ? primaryColor[0] : textColor[0], isBig ? primaryColor[1] : textColor[1], isBig ? primaryColor[2] : textColor[2]);
      doc.text(label, 18, yOffset + (isBig ? 7.5 : 6));
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(isBig ? 12 : 9.5);
      doc.text(value, 120, yOffset + (isBig ? 7.5 : 6));
    };

    let curY = tableY + 8;
    drawRow('Kategori Keanggotaan', isEmployee ? 'Pegawai (Potong Gaji)' : 'Wirausaha / UMKM', false, curY); curY += 9;
    drawRow('Total Plafon Pembiayaan', formatRupiah(simulation.amount), false, curY); curY += 9;
    drawRow('Jangka Waktu (Tenor)', `${simulation.tenor} Bulan` + ` (${Math.round((simulation.tenor / 12) * 10) / 10} Tahun)`, false, curY); curY += 9;
    
    if (selectedAkad === AkadType.MUDHARABAH || selectedAkad === AkadType.MUSYARAKAH) {
      drawRow('Nisbah Koperasi : Anggota', `${nisbahKoperasi}% : ${100 - nisbahKoperasi}%`, false, curY); curY += 9;
      drawRow('Proyeksi Pendapatan Usaha Bulanan', formatRupiah(proyeksiProfit), false, curY); curY += 9;
    }
    
    drawRow('Angsuran Pokok Bulanan (Plafon / Tenor)', formatRupiah(simulation.monthlyPrincipal), false, curY); curY += 9;
    
    let marginLabel = 'Bagi Hasil / Ujrah Bulanan';
    if (selectedAkad === AkadType.MURABAHAH) marginLabel = 'Margin Keuntungan / Bulan';
    else if (selectedAkad === AkadType.QARDH) marginLabel = 'Biaya Administrasi/Pelayanan';
    drawRow(marginLabel, simulation.monthlyMargin > 0 ? formatRupiah(simulation.monthlyMargin) : 'Rp0 (Bebas Margin Riba)', false, curY); curY += 9;
    
    // Highlighted Row: Total / Month
    let totalLabel = 'Total Angsuran Per Bulan (Pokok + Margin)';
    if (selectedAkad === AkadType.MUDHARABAH || selectedAkad === AkadType.MUSYARAKAH) {
      totalLabel = 'Estimasi Angsuran Per Bulan (Nisbah)';
    }
    drawRow(totalLabel, formatRupiah(simulation.monthlyTotal), true, curY); curY += 12;
    drawRow('Total Estimasi Pengembalian Pembayaran', formatRupiah(simulation.totalRepayment), false, curY); curY += 10;

    // Sharia notice block
    let certY = curY + 6;
    doc.setFillColor(255, 251, 235); // amber-50
    doc.setDrawColor(251, 191, 36); // amber-400
    doc.roundedRect(15, certY, 180, 24, 1.5, 1.5, 'FD');
    
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text('KETENTUAN SYARIAH & ANTI-RIBA KOSSUMA:', 18, certY + 5);
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    
    const splitText = doc.splitTextToSize(
      `${simulation.explanation} Pembiayaan KOSSUMA dijamin dan dipantau oleh Dewan Pengawas Syariah resmi untuk memastikan ketiadaan bunga ribawi, gharar, maysir, dan bebas penalti denda keterlambatan majemuk yang memberatkan nasabah.`,
      174
    );
    doc.text(splitText, 18, certY + 10);

    // Signature/Footer
    let footY = certY + 34;
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text('Diterbitkan Secara Otomatis oleh:', 15, footY);
    doc.setFont('Helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('KOSSUMA Digital Core Engine - Pekalongan', 15, footY + 4.5);

    // Signature Area
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
    doc.text('Tertanda,', 145, footY);
    
    // Abstract Signature visual simulation
    doc.setDrawColor(6, 95, 70);
    doc.setLineWidth(0.3);
    doc.line(145, footY + 8, 155, footY + 5);
    doc.line(150, footY + 10, 165, footY + 4);
    doc.line(158, footY + 4, 172, footY + 9);
    
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text('Rapat Komite Pembiayaan', 145, footY + 14);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('KSPPS KOSSUMA Pekalongan', 145, footY + 18);

    doc.save(`KOSSUMA_Simulasi_${selectedAkad}_${refId}.pdf`);
  };

  // Notify parent component of changes
  useEffect(() => {
    onSimulationChange(simulation);
  }, [amount, tenor, selectedAkad, isEmployee, nisbahKoperasi, proyeksiProfit]);

  const handleAmountChange = (val: number) => {
    setAmount(val);
    setCustomAmountText(val.toString());
  };

  const handleCustomAmountInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/\D/g, '');
    setCustomAmountText(rawVal);
    const num = parseInt(rawVal, 10);
    if (!isNaN(num)) {
      // Allow user to type freely, but clamp values on blur
      setAmount(num);
    } else {
      setAmount(0);
    }
  };

  const handleAmountBlur = () => {
    let num = parseInt(customAmountText, 10);
    if (isNaN(num) || num < activeProduct.minAmount) {
      num = activeProduct.minAmount;
    } else if (num > activeProduct.maxAmount) {
      num = activeProduct.maxAmount;
    }
    setAmount(num);
    setCustomAmountText(num.toString());
  };

  const amountPresets = [
    { label: '5 Juta', value: 5000000 },
    { label: '10 Juta', value: 10000000 },
    { label: '25 Juta', value: 25000000 },
    { label: '50 Juta', value: 50000000 },
    { label: '100 Juta', value: 100000000 },
  ];

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden" id="simulator-pembiayaan">
      {/* Tab Selectors for Akad */}
      <div className="border-b border-slate-150 bg-slate-50 p-4">
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 text-center sm:text-left">
          Pilih Akad Pembiayaan Syariah
        </label>
        <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
          {financingProducts.map((p) => {
            const isDisabled = p.type === AkadType.MUDHARABAH || p.type === AkadType.QARDH;
            return (
              <button
                key={p.type}
                type="button"
                disabled={isDisabled}
                onClick={() => !isDisabled && onAkadSelect(p.type)}
                className={`px-3 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 select-none ${
                  isDisabled
                    ? 'bg-slate-100/80 text-slate-450 border border-slate-200/50 cursor-not-allowed opacity-55'
                    : selectedAkad === p.type
                    ? 'bg-kossuma-green-600 text-white shadow-md shadow-emerald-250 cursor-pointer'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/60 cursor-pointer'
                }`}
              >
                {isDisabled && <Lock className="w-3 h-3 text-slate-400 shrink-0" />}
                <span className={isDisabled ? 'line-through decoration-slate-350 text-slate-400' : ''}>{p.type}</span>
                {isDisabled ? (
                  <span className="bg-slate-200 text-slate-600 font-extrabold px-1.5 py-0.5 rounded-sm text-[8px] uppercase select-none tracking-wide text-center">
                    Nonaktif
                  </span>
                ) : p.marginRatePercent === 0 ? (
                  <span className="bg-amber-400 text-kossuma-green-950 font-bold px-1.5 py-0.5 rounded-sm text-[8px] uppercase">
                    Bebas Margin
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        
        <div className="mt-3 text-[10px] text-amber-800 bg-amber-50/70 border border-amber-200/50 rounded-2xl p-3 flex items-start gap-2 leading-relaxed">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Pilihan Akad <strong>Mudharabah</strong> dan <strong>Qardh</strong> saat ini dinonaktifkan oleh Komite KOSSUMA Pekalongan untuk seluruh kategori keanggotaan (Pegawai & Wirausaha) guna penyesuaian regulasi likuiditas triwulanan.
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Input Parameters */}
        <div className="p-6 lg:border-r border-slate-100 lg:col-span-7 space-y-6" id="input-parameters-panel">
          
          {/* Category Selector (Wirausaha vs Pegawai) */}
          <div className="space-y-2.5 border-b border-slate-100 pb-5" id="category-employment-selector">
            <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider">
              Kategori Keanggotaan & Tarif Margin
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                onClick={() => {
                  if (!member && !isNewCandidate) {
                    setGuestIsEmployee(false);
                  }
                }}
                className={`p-3.5 rounded-2xl border text-left transition-all relative select-none ${
                  !isEmployee
                    ? 'border-kossuma-green-600 bg-kossuma-green-50/20 ring-1 ring-kossuma-green-600/20'
                    : 'border-slate-200 bg-slate-50/50 opacity-60'
                } ${(!member && !isNewCandidate) ? 'cursor-pointer hover:bg-emerald-50/10 active:scale-98' : ''}`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full flex items-center justify-center shrink-0 ${!isEmployee ? 'bg-kossuma-green-600' : 'bg-slate-300'}`}>
                      {!isEmployee && <span className="w-1 h-1 bg-white rounded-full" />}
                    </span>
                    <div className="flex items-center gap-1">
                      <Briefcase className={`w-3.5 h-3.5 ${!isEmployee ? 'text-kossuma-green-700' : 'text-slate-400'}`} />
                      <span className="text-xs font-extrabold text-slate-800">Wirausaha / UMKM</span>
                    </div>
                  </div>
                  {!isEmployee && (
                    <span className="px-2 py-0.5 bg-kossuma-green-150 text-kossuma-green-800 rounded-md text-[8px] font-black uppercase tracking-wider flex items-center gap-1 border border-kossuma-green-200">
                      <Lock className="w-2 text-kossuma-green-700" /> {(member || isNewCandidate) ? 'Keanggotaan' : 'Aktif'}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-500 leading-normal">
                  Kategori pedagang, perajin batik, industri konveksi. Margin/Ujrah: {selectedAkad === AkadType.MURABAHAH ? '30% / Thn' : selectedAkad === AkadType.IJARAH ? '25% / Thn' : 'Bagi Hasil'}.
                </p>
              </div>
 
              <div
                onClick={() => {
                  if (!member && !isNewCandidate) {
                    setGuestIsEmployee(true);
                  }
                }}
                className={`p-3.5 rounded-2xl border text-left transition-all relative select-none ${
                  isEmployee
                    ? 'border-kossuma-green-600 bg-kossuma-green-50/20 ring-1 ring-kossuma-green-600/20'
                    : 'border-slate-200 bg-slate-50/50 opacity-60'
                } ${(!member && !isNewCandidate) ? 'cursor-pointer hover:bg-emerald-50/10 active:scale-98' : ''}`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full flex items-center justify-center shrink-0 ${isEmployee ? 'bg-kossuma-green-600' : 'bg-slate-300'}`}>
                      {isEmployee && <span className="w-1 h-1 bg-white rounded-full" />}
                    </span>
                    <div className="flex items-center gap-1">
                      <UserCheck className={`w-3.5 h-3.5 ${isEmployee ? 'text-kossuma-green-700' : 'text-slate-400'}`} />
                      <span className="text-xs font-extrabold text-slate-800">Pegawai (Potong Gaji)</span>
                    </div>
                  </div>
                  {isEmployee && (
                    <span className="px-2 py-0.5 bg-kossuma-green-150 text-kossuma-green-800 rounded-md text-[8px] font-black uppercase tracking-wider flex items-center gap-1 border border-kossuma-green-200">
                      <Lock className="w-2 text-kossuma-green-700" /> {(member || isNewCandidate) ? 'Keanggotaan' : 'Aktif'}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-500 leading-normal">
                  Kategori PNS, ASN, Karyawan BUMN/Pegawai Tetap Swasta. Margin/Ujrah spesial: 12% / Thn.
                </p>
              </div>
            </div>
            {(member || isNewCandidate) ? (
              <p className="text-[10.5px] text-kossuma-green-800 font-semibold bg-emerald-50/60 p-3 rounded-2xl border border-emerald-100/50 flex items-center gap-2 leading-relaxed">
                <Lock className="w-3.5 h-3.5 text-kossuma-green-700 shrink-0" />
                <span>
                  Kategori keanggotaan dikonfirmasi otomatis berdasarkan pilihan portal verifikasi Anda (<strong>{isEmployee ? 'Pegawai (Potong Gaji)' : 'Wirausaha / UMKM'}</strong>). Tidak perlu memilih kembali.
                </span>
              </p>
            ) : (
              <p className="text-[10.5px] text-kossuma-gold-800 font-semibold bg-amber-50/60 p-3 rounded-2xl border border-amber-100/50 flex items-center gap-2 leading-relaxed">
                <Sparkles className="w-3.5 h-3.5 text-kossuma-gold-600 shrink-0" />
                <span>
                  Mode Simulasi Tamu: Anda dapat mengetuk kategori di atas secara bebas untuk membandingkan simulasi margin syariah.
                </span>
              </p>
            )}
          </div>

          {/* Akad Description Block */}
          <div className="bg-kossuma-green-50/60 p-4 rounded-2xl border border-kossuma-green-100/50">
            <h4 className="font-bold text-kossuma-green-900 text-sm flex items-center gap-2">
              <ShieldCheck className="w-4.5 h-4.5 text-kossuma-green-700" />
              {activeProduct.title}
            </h4>
            <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
              {activeProduct.longDesc}
            </p>
            <div className="mt-3 flex flex-wrap gap-y-1.5 gap-x-4 text-[11px] text-slate-600 border-t border-kossuma-green-150/45 pt-2.5">
              <span>Sifat Pengembalian: <strong className="text-kossuma-green-800">{activeProduct.repaymentBasis}</strong></span>
              {(selectedAkad === AkadType.MUDHARABAH || selectedAkad === AkadType.MUSYARAKAH) ? (
                <span>Proporsi: <strong className="text-kossuma-green-800">Nisbah ({nisbahKoperasi}:{100 - nisbahKoperasi})</strong></span>
              ) : simulation.marginRateApplied > 0 ? (
                <span>Rate Margin: <strong className="text-kossuma-green-800">{simulation.marginRateApplied}% Flat / Tahun</strong></span>
              ) : (
                <span>Tarif: <strong className="text-kossuma-green-800">Bebas Pajak/Margin (0%)</strong></span>
              )}
            </div>
          </div>

          {/* Amount Slider & Input */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-kossuma-green-700" />
                Jumlah Pembiayaan (Rp)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">Rp</span>
                <input
                  type="text"
                  value={customAmountText}
                  onChange={handleCustomAmountInput}
                  onBlur={handleAmountBlur}
                  className="font-mono text-right font-bold text-kossuma-green-800 bg-slate-50 border border-slate-200 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white rounded-lg py-1 pl-8 pr-3 text-sm max-w-[140px]"
                />
              </div>
            </div>

            <input
              type="range"
              min={activeProduct.minAmount}
              max={activeProduct.maxAmount}
              step={selectedAkad === AkadType.QARDH ? 500000 : 1000000}
              value={amount}
              onChange={(e) => handleAmountChange(Number(e.target.value))}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-kossuma-green-700"
            />

            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>Min: {formatRupiah(activeProduct.minAmount)}</span>
              <span>Max: {formatRupiah(activeProduct.maxAmount)}</span>
            </div>

            {/* Presets */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {amountPresets
                .filter((p) => p.value >= activeProduct.minAmount && p.value <= activeProduct.maxAmount)
                .map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => handleAmountChange(p.value)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all border cursor-pointer ${
                      amount === p.value
                        ? 'bg-kossuma-green-100 hover:bg-kossuma-green-200 text-kossuma-green-900 border-kossuma-green-300'
                        : 'bg-white hover:bg-slate-50 text-slate-500 border-slate-200'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
            </div>
          </div>

          {/* Tenor Month Select */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-kossuma-green-700" />
                Jangka Waktu (Tenor)
              </label>
              <div className="font-mono text-sm font-bold text-kossuma-green-900">
                {tenor} Bulan ({Math.round((tenor / 12) * 10) / 10} Tahun)
              </div>
            </div>

            <input
              type="range"
              min={activeProduct.minTenor}
              max={activeProduct.maxTenor}
              step={selectedAkad === AkadType.QARDH ? 1 : 3}
              value={tenor}
              onChange={(e) => setTenor(Number(e.target.value))}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-kossuma-green-700"
            />

            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>{activeProduct.minTenor} Bulan</span>
              <span>{activeProduct.maxTenor} Bulan</span>
            </div>

            {/* Quick Tenor presets */}
            <div className="flex gap-2">
              {[6, 12, 18, 24, 36]
                .filter((t) => t >= activeProduct.minTenor && t <= activeProduct.maxTenor)
                .map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTenor(t)}
                    className={`flex-1 py-1 text-[11px] font-semibold rounded-md border text-center transition-all cursor-pointer ${
                      tenor === t
                        ? 'bg-kossuma-green-100 text-kossuma-green-900 border-kossuma-green-300'
                        : 'bg-white hover:bg-slate-50 text-slate-500 border-slate-200'
                    }`}
                  >
                    {t} Bulan
                  </button>
                ))}
            </div>
          </div>

          {/* Profit-Sharing Inputs (Mudharabah and Musyarakah specific) */}
          <AnimatePresence>
            {(selectedAkad === AkadType.MUDHARABAH || selectedAkad === AkadType.MUSYARAKAH) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden space-y-4 pt-1"
                key="PLsharing-panel"
              >
                <div className="border-t border-slate-100 pt-4 space-y-4">
                  <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-widest flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-kossuma-gold-500" />
                    Ketentuan Nisbah Bagi Hasil (Kesepakatan)
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Nisbah Koperasi */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-600">Nisbah Koperasi</span>
                        <span className="font-mono font-bold text-kossuma-green-700">{nisbahKoperasi}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min="10"
                          max="90"
                          step="5"
                          value={nisbahKoperasi}
                          onChange={(e) => setNisbahKoperasi(Number(e.target.value))}
                          className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-kossuma-green-700"
                        />
                      </div>
                      <span className="text-[10px] text-slate-400 block">Porsi bagi hasil untuk Koperasi Pekalongan</span>
                    </div>

                    {/* Nisbah Nasabah */}
                    <div className="space-y-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-600">Nisbah Nasabah (Anda)</span>
                        <span className="font-mono font-bold text-slate-700">{100 - nisbahKoperasi}%</span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-normal">
                        Sisa dari porsi Koperasi otomatis dialokasikan penuh untuk Anda sebagai Pelaksana Usaha.
                      </p>
                    </div>
                  </div>

                  {/* Proyeksi Profit Usaha manual input */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        Proyeksi Keuntungan Usaha / Bulan (Rp)
                      </label>
                      <span className="text-[10px] text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full select-none">Dapat Diedit</span>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 font-mono">Rp</span>
                      <input
                        type="text"
                        value={customProfitText}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '');
                          if (raw === '') {
                            setCustomProfitText('');
                            setProyeksiProfit(0);
                          } else {
                            const num = parseInt(raw, 10);
                            setCustomProfitText(num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
                            setProyeksiProfit(num);
                          }
                        }}
                        onBlur={() => {
                          if (proyeksiProfit === 0 || !customProfitText) {
                            // Reset to default baseline on blur if empty or 0
                            const yieldRate = isEmployee ? 0.10 : 0.15;
                            const defaultProfit = Math.round((amount * yieldRate) / 12);
                            setProyeksiProfit(defaultProfit);
                            setCustomProfitText(defaultProfit.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
                          }
                        }}
                        className="w-full font-mono font-bold text-slate-800 bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-kossuma-green-600 rounded-xl py-2 pl-9 pr-4 text-sm"
                        placeholder="Masukkan estimasi keuntungan usaha bulanan"
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 leading-normal">
                      * Estimasi keuntungan kotor per bulan yang akan dibagi hasilkan. Pembiayaan syariah tidak membebani suku bunga statis, melainkan bersandarkan keuntungan rill ini.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Output Simulations Box */}
        <div className="bg-slate-50 p-6 lg:col-span-5 flex flex-col justify-between border-t lg:border-t-0 border-slate-100">
          <div>
            <h4 className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-kossuma-gold-600" />
              Kalkulasi Hasil Simulasi
            </h4>

            {/* Calculations List */}
            <div className="space-y-3.5 text-xs text-slate-600">
              <div className="flex justify-between items-center pb-2.5 border-b border-slate-200/60">
                <span>Total Pembiayaan</span>
                <span className="font-mono font-bold text-slate-800 text-sm">
                  {formatRupiah(simulation.amount)}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2.5 border-b border-slate-200/60">
                <span>Cicilan Pokok / Bulan</span>
                <span className="font-mono font-medium text-slate-800">
                  {formatRupiah(simulation.monthlyPrincipal)}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2.5 border-b border-slate-200/60">
                <span className="flex items-center gap-1">
                  {selectedAkad === AkadType.QARDH
                    ? 'Syarat Administrasi/Fee'
                    : selectedAkad === AkadType.IJARAH
                    ? 'Ujrah Jasa / Bulan'
                    : 'Porsi Bagi Hasil / Bulan'}
                  <Info className="w-3 h-3 text-slate-400" title={simulation.explanation} />
                </span>
                <span className="font-mono font-semibold text-kossuma-green-700">
                  {simulation.monthlyMargin > 0 ? formatRupiah(simulation.monthlyMargin) : 'Rp0 (0% Riba)'}
                </span>
              </div>

              {/* Sharia Nisbah breakdown box */}
              {(selectedAkad === AkadType.MUDHARABAH || selectedAkad === AkadType.MUSYARAKAH) && (
                <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-100 space-y-1.5 text-[11px] text-emerald-900 mt-2">
                  <div className="flex justify-between items-center">
                    <span>Nisbah Koperasi ({nisbahKoperasi}%)</span>
                    <span className="font-mono font-bold">{formatRupiah(simulation.monthlyMargin)}</span>
                  </div>
                  <div className="flex justify-between items-center text-emerald-700">
                    <span>Nisbah Anggota ({100 - nisbahKoperasi}%)</span>
                    <span className="font-mono font-semibold">{formatRupiah(proyeksiProfit * ((100 - nisbahKoperasi) / 100))}</span>
                  </div>
                  <div className="border-t border-emerald-200/50 pt-1.5 flex justify-between items-center font-bold font-mono">
                    <span>Proyeksi Profit Usaha</span>
                    <span>{formatRupiah(proyeksiProfit)}</span>
                  </div>
                </div>
              )}

              {/* Total Installment Big Box */}
              <div className="bg-gradient-to-br from-kossuma-green-600 to-kossuma-green-800 text-white rounded-2xl p-4 shadow-lg shadow-emerald-100 my-4">
                <span className="text-[10px] text-emerald-50 font-semibold uppercase tracking-widest block">
                  {selectedAkad === AkadType.MUDHARABAH || selectedAkad === AkadType.MUSYARAKAH
                    ? 'Estimasi Angsuran Per Bulan'
                    : 'Angsuran Tetap Per Bulan'}
                </span>
                <span className="font-mono text-xl font-bold tracking-tight block mt-1">
                  {formatRupiah(simulation.monthlyTotal)}
                </span>
                <span className="text-[10px] text-emerald-100 block mt-1">
                  Flat selama {simulation.tenor} bulan tenor pembiayaan
                </span>
              </div>

              <div className="flex justify-between items-center pt-1">
                <span>Total Pengembalian</span>
                <span className="font-mono font-bold text-slate-800">
                  {formatRupiah(simulation.totalRepayment)}
                </span>
              </div>

              {/* PDF Simulation Downloader Button */}
              <button
                type="button"
                onClick={handleDownloadPDF}
                className="w-full mt-4 py-2.5 px-4 bg-white hover:bg-emerald-50 text-slate-700 hover:text-kossuma-green-800 font-bold text-xs rounded-xl border border-slate-200 hover:border-kossuma-green-200 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm select-none active:scale-[0.98]"
              >
                <Download className="w-4 h-4 text-kossuma-gold-500 shrink-0" />
                <span>Unduh Hasil Simulasi (PDF)</span>
              </button>
            </div>
          </div>

          {/* Sharia Principles Footer Notice */}
          <div className="mt-6 pt-4 border-t border-slate-200 bg-white/50 -mx-6 -mb-6 p-4 rounded-b-2xl">
            <p className="text-[10px] text-slate-500 leading-normal flex items-start gap-1.5">
              <span className="inline-block px-1 bg-kossuma-gold-500 text-white rounded-sm font-bold text-[8px] uppercase mt-0.5 shrink-0">
                SYARIAH
              </span>
              <span>
                {simulation.explanation} Bebas dari denda keterlambatan berbunga majemuk murni berpedoman pada fatwa DSN-MUI.
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
