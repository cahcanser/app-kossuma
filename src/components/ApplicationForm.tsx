/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Briefcase, FileText, UploadCloud, CheckCircle, Phone, MapPin, HeartHandshake, Shield, HelpCircle, Check, Info, PenTool } from 'lucide-react';
import { Member, AkadType, SimulationResult, CooperativeFinancingSubmission, SubmissionStatus } from '../types';
import { PEKALONGAN_SUBDISTRICTS } from '../data/mockMembers';
import { motion } from 'motion/react';
import { SignaturePad } from './SignaturePad';

interface ApplicationFormProps {
  member: Member | null;
  isNewCandidate: boolean;
  candidateData?: { name: string; nik: string; isEmployee: boolean };
  simulation: SimulationResult;
  onSubmit: (submission: CooperativeFinancingSubmission) => void;
  isSubmitting: boolean;
}

export function ApplicationForm({
  member,
  isNewCandidate,
  candidateData,
  simulation,
  onSubmit,
  isSubmitting,
}: ApplicationFormProps) {
  // Local state for other form fields
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [subdistrict, setSubdistrict] = useState(PEKALONGAN_SUBDISTRICTS[0]);
  const [occupation, setOccupation] = useState('');

  // Determine isEmployee status directly from login state to eliminate desynchronization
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

  const isEmployee = isLoggedIn ? loggedInEmployee : (simulation?.isEmployee ?? false);
  const [monthlyIncome, setMonthlyIncome] = useState<number>(0);
  const [otherIncome, setOtherIncome] = useState<number>(0);
  const [purpose, setPurpose] = useState('');
  const [collateralType, setCollateralType] = useState<CooperativeFinancingSubmission['collateralType']>('BPKB Kendaraan');
  const [collateralDetail, setCollateralDetail] = useState('');

  // Additional financial status fields
  const [spouseIncome, setSpouseIncome] = useState<number>(0);
  const [spouseName, setSpouseName] = useState<string>('');
  const [spousePhone, setSpousePhone] = useState<string>('');
  const [spouseOccupation, setSpouseOccupation] = useState<string>('');

  // Emergency contact relative fields
  const [relativeName, setRelativeName] = useState<string>('');
  const [relativePhone, setRelativePhone] = useState<string>('');

  // New company details for applicant
  const [companyName, setCompanyName] = useState<string>('');
  const [companyAddress, setCompanyAddress] = useState<string>('');
  const [companyPhone, setCompanyPhone] = useState<string>('');

  // New company details for spouse
  const [spouseCompanyName, setSpouseCompanyName] = useState<string>('');
  const [spouseCompanyAddress, setSpouseCompanyAddress] = useState<string>('');
  const [spouseCompanyPhone, setSpouseCompanyPhone] = useState<string>('');

  // Signatures
  const [applicantSignature, setApplicantSignature] = useState<string | null>(null);
  const [spouseSignature, setSpouseSignature] = useState<string | null>(null);

  const [householdExpenses, setHouseholdExpenses] = useState<number>(0);

  // Assets owned fields
  const [housingType, setHousingType] = useState<string>('SHM');
  const [housingOtherDetail, setHousingOtherDetail] = useState<string>('');
  const [landBuildingUnits, setLandBuildingUnits] = useState<number>(0);
  const [carUnits, setCarUnits] = useState<number>(0);
  const [motorcycleUnits, setMotorcycleUnits] = useState<number>(0);

  // Liabilities / Debts to other parties
  const [debtBankSisa, setDebtBankSisa] = useState<number>(0);
  const [debtBankAngsuran, setDebtBankAngsuran] = useState<number>(0);
  const [debtLeasingSisa, setDebtLeasingSisa] = useState<number>(0);
  const [debtLeasingAngsuran, setDebtLeasingAngsuran] = useState<number>(0);
  const [debtOthersSisa, setDebtOthersSisa] = useState<number>(0);
  const [debtOthersAngsuran, setDebtOthersAngsuran] = useState<number>(0);

  // Loaded document files simulated state
  const [uploadedFiles, setUploadedFiles] = useState<{ [key: string]: boolean }>({});
  const [dragActive, setDragActive] = useState<string | null>(null);

  // Prefill fields if verified member changes
  useEffect(() => {
    if (member) {
      setPhone(member.phone);
      setAddress(member.address);
      setSubdistrict(member.subdistrict);
      setOccupation(member.occupation);
      setMonthlyIncome(member.monthlyIncome);
    } else if (isNewCandidate && candidateData) {
      setPhone('');
      setAddress('');
      setSubdistrict(PEKALONGAN_SUBDISTRICTS[0]);
      setOccupation(candidateData.isEmployee ? 'Pegawai Swasta' : '');
      setMonthlyIncome(0);
    }
  }, [member, isNewCandidate, candidateData]);

  // Synchronize employment status and occupation dynamically when simulation parameters change
  useEffect(() => {
    if (simulation && typeof simulation.isEmployee === 'boolean') {
      const simEmployee = simulation.isEmployee;
      // Only overwrite occupation if it's currently blank, or doesn't match the employment status
      if (!occupation) {
        setOccupation(simEmployee ? 'Pegawai Swasta' : 'Wirausaha');
      } else if (simEmployee && (occupation === 'Wirausaha' || occupation === 'Pebisnis/UMKM')) {
        setOccupation('Pegawai Swasta');
      } else if (!simEmployee && ['PNS', 'ASN', 'Karyawan', 'Pegawai Swasta', 'Pegawai'].includes(occupation)) {
        setOccupation('Wirausaha');
      }
    }
  }, [simulation]);

  // Adjust collateral options based on Qardh or small amount
  useEffect(() => {
    if (simulation.amount < 5000000 || simulation.akadType === AkadType.QARDH) {
      setCollateralType('Tanpa Jaminan');
    } else {
      setCollateralType('BPKB Kendaraan');
    }
  }, [simulation.amount, simulation.akadType]);

  const handleDrag = (e: React.DragEvent, type: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(type);
    } else if (e.type === "dragleave") {
      setDragActive(null);
    }
  };

  const handleDrop = (e: React.DragEvent, type: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(null);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setUploadedFiles(prev => ({ ...prev, [type]: true }));
    }
  };

  const simulateFileUpload = (type: string) => {
    setUploadedFiles(prev => ({ ...prev, [type]: true }));
  };

  const getRequiredDocsForSelectedAkad = () => {
    const isPegawai = isEmployee ||
                      occupation.toLowerCase().includes('pegawai') || 
                      occupation.toLowerCase().includes('karyawan') || 
                      occupation.toLowerCase().includes('pns') || 
                      occupation.toLowerCase().includes('asn') || 
                      occupation.toLowerCase().includes('bumn') ||
                      occupation.toLowerCase().includes('guru') ||
                      occupation.toLowerCase().includes('staf');

    const docs = ['ktp', 'kk', 'marriage_cert'];

    if (simulation.akadType === AkadType.MURABAHAH) {
      docs.push('invoice', 'income');
    } else if (simulation.akadType === AkadType.QARDH) {
      docs.push('emergency_proof');
    } else {
      if (!isPegawai) {
        docs.push('sku_business');
      }
      docs.push('income');
    }

    if (isPegawai) {
      docs.push('sk_pegawai', 'slip_gaji');
    }

    return docs;
  };

  const docLabels: { [key: string]: string } = {
    ktp: 'Foto KTP Suami & Istri',
    kk: 'Foto Kartu Keluarga (KK)',
    marriage_cert: 'Fotokopi Surat Nikah',
    invoice: 'Nota Pembelian / Invoice Barang',
    sku_business: 'Surat Ketenagakerjaan / Legalitas SKU Usaha',
    income: 'Bukti Penghasilan / Mutasi Buku Tabungan 3 Bulan',
    emergency_proof: 'Bukti Kondisi Darurat (Sakit/SPP Sekolah/dll)',
    sk_pegawai: 'SK Pegawai (Bagi Pegawai)',
    slip_gaji: 'Slip Gaji Bulan Terakhir (Bagi Pegawai)',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Collect name and NIK based on whether they are existing member or new candidate
    const fullName = member ? member.name : (candidateData?.name || 'Calon Anggota');
    const nik = member ? member.nik : (candidateData?.nik || '');
    const mId = member ? member.id : undefined;

    // Generate random application request ID
    const randomId = `KSM-REQ-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(100 + Math.random() * 900)}`;

    const submission: CooperativeFinancingSubmission = {
      id: randomId,
      memberId: mId,
      nik,
      fullName,
      phone,
      address,
      subdistrict,
      occupation,
      monthlyIncome: Number(monthlyIncome),
      otherIncome: Number(otherIncome),
      spouseIncome: Number(spouseIncome),
      spouseName: spouseName.trim(),
      spousePhone: spousePhone.replace(/\D/g, ''),
      spouseOccupation: spouseOccupation.trim(),
      spouseCompanyName: spouseCompanyName.trim(),
      spouseCompanyAddress: spouseCompanyAddress.trim(),
      spouseCompanyPhone: spouseCompanyPhone.trim(),
      relativeName: relativeName.trim(),
      relativePhone: relativePhone.replace(/\D/g, ''),
      companyName: companyName.trim(),
      companyAddress: companyAddress.trim(),
      companyPhone: companyPhone.trim(),
      applicantSignature: applicantSignature || undefined,
      spouseSignature: spouseSignature || undefined,
      isEmployee: isEmployee,
      householdExpenses: Number(householdExpenses),
      housingType: housingType === 'Lainnya' ? `Lainnya: ${housingOtherDetail}` : housingType,
      landBuildingUnits: Number(landBuildingUnits),
      carUnits: Number(carUnits),
      motorcycleUnits: Number(motorcycleUnits),
      debtBankSisa: Number(debtBankSisa),
      debtBankAngsuran: Number(debtBankAngsuran),
      debtLeasingSisa: Number(debtLeasingSisa),
      debtLeasingAngsuran: Number(debtLeasingAngsuran),
      debtOthersSisa: Number(debtOthersSisa),
      debtOthersAngsuran: Number(debtOthersAngsuran),
      debtTotalSisa: Number(debtBankSisa) + Number(debtLeasingSisa) + Number(debtOthersSisa),
      debtTotalAngsuran: Number(debtBankAngsuran) + Number(debtLeasingAngsuran) + Number(debtOthersAngsuran),
      akadType: simulation.akadType,
      amountRequested: simulation.amount,
      tenorMonths: simulation.tenor,
      monthlyRepayment: simulation.monthlyTotal,
      purpose: purpose.trim(),
      collateralType,
      collateralDetail: collateralType === 'Tanpa Jaminan' ? 'Pembiayaan tanpa jaminan' : collateralDetail.trim(),
      status: SubmissionStatus.PENDING,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      statusHistory: [
        {
          status: SubmissionStatus.PENDING,
          updatedAt: new Date().toISOString(),
          note: 'Pengajuan pembiayaan online berhasil dikirim oleh pemohon.',
          officerName: 'Sistem KOSSUMA'
        }
      ],
      nisbahKoperasi: (simulation.akadType === AkadType.MUDHARABAH || simulation.akadType === AkadType.MUSYARAKAH) ? simulation.nisbahKoperasi : undefined,
      nisbahNasabah: (simulation.akadType === AkadType.MUDHARABAH || simulation.akadType === AkadType.MUSYARAKAH) ? simulation.nisbahNasabah : undefined,
      proyeksiProfit: (simulation.akadType === AkadType.MUDHARABAH || simulation.akadType === AkadType.MUSYARAKAH) ? simulation.proyeksiProfit : undefined,
    };

    onSubmit(submission);
  };

  const isFormValid = () => {
    const isBasicsFilled = 
      phone.length >= 10 && 
      address.trim().length > 5 && 
      occupation.trim().length > 2 && 
      monthlyIncome > 0 && 
      householdExpenses > 0 && 
      purpose.trim().length > 5 &&
      relativeName.trim().length >= 3 &&
      relativePhone.length >= 10;
    const isCollateralFilled = collateralType === 'Tanpa Jaminan' || collateralDetail.trim().length > 3;

    // Must upload at least KTP and KK to simulate properly
    const requiredDocs = getRequiredDocsForSelectedAkad();
    const isDocsUploaded = requiredDocs.every(doc => uploadedFiles[doc]);

    // Validate signatures (Applicant signature is mandatory, Spouse is mandatory if spouse name is provided)
    const isSigValid = applicantSignature !== null && (!spouseName.trim() || spouseSignature !== null);

    return isBasicsFilled && isCollateralFilled && isDocsUploaded && isSigValid;
  };

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const requiredDocKeys = getRequiredDocsForSelectedAkad();

  return (
    <form onSubmit={handleSubmit} className="space-y-6" id="form-pengajuan-pembiayaan">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 space-y-6">
        <h3 className="text-base font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-3">
          <FileText className="w-5 h-5 text-kossuma-green-600" />
          Detail Form Pengajuan Pembiayaan
        </h3>

        {/* Sharia Simulation Summary Info box */}
        {(simulation.akadType === AkadType.MUDHARABAH || simulation.akadType === AkadType.MUSYARAKAH) && (
          <div className="bg-gradient-to-r from-kossuma-green-50 to-emerald-50 rounded-2xl p-4 border border-kossuma-green-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-kossuma-green-800 uppercase tracking-widest bg-kossuma-green-100 px-2 py-0.5 rounded-full">
                Kesepakatan Akad {simulation.akadType}
              </span>
              <p className="text-xs text-slate-700 leading-normal">
                Pembiayaan sebesar <strong className="text-slate-900">{formatRupiah(simulation.amount)}</strong> tenor <strong className="text-slate-900">{simulation.tenor} bulan</strong> dengan skema bagi hasil rill.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 text-xs shrink-0 border-t md:border-t-0 md:border-l border-kossuma-green-200/40 pt-3 md:pt-0 md:pl-5 font-mono">
              <div>
                <span className="text-slate-400 text-[10px] uppercase font-bold block">Nisbah Koperasi:Nasabah</span>
                <span className="font-extrabold text-kossuma-green-800 text-sm">
                  {simulation.nisbahKoperasi}% &nbsp;:&nbsp; {simulation.nisbahNasabah}%
                </span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase font-bold block">Proyeksi Profit Usaha</span>
                <span className="font-extrabold text-slate-800 text-sm">
                  {formatRupiah(simulation.proyeksiProfit || 0)} <span className="text-[10px] text-slate-500 font-normal">/bln</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Input fields grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* WhatsApp Field */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-kossuma-green-700" />
              Nomor WhatsApp (Aktif)
            </label>
            <input
              type="tel"
              placeholder="Contoh: 081234567890"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-mono tracking-wider focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
              required
            />
            <p className="text-[10px] text-slate-400 mt-1">Kami gunakan untuk koordinasi survei & pencairan</p>
          </div>

          {/* Wilayah / Kecamatan */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-kossuma-green-700" />
              Wilayah Kecamatan (Pekalongan)
            </label>
            <select
              value={subdistrict}
              onChange={(e) => setSubdistrict(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white cursor-pointer"
            >
              {PEKALONGAN_SUBDISTRICTS.map((sub) => (
                <option key={sub} value={sub}>
                  Kec. {sub}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-400 mt-1">Batas domisili operasional Koperasi Kossuma Pekalongan</p>
          </div>

          {/* Alamat Lengkap */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              Alamat Tinggal Lengkap (Sesuai KTP)
            </label>
            <textarea
              placeholder="Masukkan alamat tinggal saat ini beserta RT/RW, Dusun, Kelurahan..."
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={2}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
              required
            ></textarea>
          </div>

          {/* Pekerjaan */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1">
                <Briefcase className="w-3.5 h-3.5 text-kossuma-green-700" />
                Pekerjaan / Bidang Usaha
              </label>
              <input
                type="text"
                placeholder="Contoh: Pengrajin Batik Cap, Swasta, Pegawai Swasta, PNS"
                value={occupation}
                onChange={(e) => {
                  setOccupation(e.target.value);
                }}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
                required
              />
            </div>

            {/* Status Pekerjaan Quick Toggle */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60 shadow-xs">
              <span className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-2">
                Kategori Pekerjaan (Sesuai Portal Verifikasi)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div
                  className={`py-2 px-3 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 select-none ${
                    !isEmployee
                      ? 'bg-kossuma-green-600 text-white shadow-xs'
                      : 'bg-slate-200/55 text-slate-400 border border-slate-200/50 opacity-65'
                  }`}
                >
                  <Check className={`w-3.5 h-3.5 shrink-0 ${!isEmployee ? 'opacity-100' : 'opacity-0'}`} />
                  <span>Wirausaha / UMKM</span>
                </div>
                <div
                  className={`py-2 px-3 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 select-none ${
                    isEmployee
                      ? 'bg-kossuma-green-600 text-white shadow-xs'
                      : 'bg-slate-200/55 text-slate-400 border border-slate-200/50 opacity-65'
                  }`}
                >
                  <Check className={`w-3.5 h-3.5 shrink-0 ${isEmployee ? 'opacity-100' : 'opacity-0'}`} />
                  <span>Pegawai / Karyawan</span>
                </div>
              </div>
              <p className="text-[10px] text-slate-400 mt-2 leading-normal">
                {isEmployee 
                  ? 'Kategori Pegawai mewajibkan scan berkas SK Pegawai & Slip Gaji Bulan Terakhir sebagai berkas persyaratan wajib.'
                  : 'Kategori Wirausaha/UMKM mewajibkan scan berkas SIUP / NIB / Surat Keterangan Usaha (SKU) sebagai berkas persyaratan wajib.'
                }
              </p>
            </div>

            {/* Perusahaan/Instansi Pemohon */}
            <div className="bg-slate-50/50 p-3.5 rounded-xl border border-slate-200/50 space-y-3">
              <span className="block text-[10px] font-extrabold text-kossuma-green-900 uppercase tracking-wider">
                Informasi Perusahaan / Instansi Kerja Pemohon
              </span>
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Perusahaan / Instansi Kerja
                  </label>
                  <input
                    type="text"
                    placeholder="Nama Perusahaan, Instansi, atau Toko tempat kerja"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-250/60 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    No. Telp Perusahaan
                  </label>
                  <input
                    type="tel"
                    placeholder="Contoh: (0285) 441xxx atau 08xxxxxxxx"
                    value={companyPhone}
                    onChange={(e) => setCompanyPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-250/60 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Alamat Perusahaan / Instansi Kerja
                  </label>
                  <input
                    type="text"
                    placeholder="Alamat lengkap tempat bekerja"
                    value={companyAddress}
                    onChange={(e) => setCompanyAddress(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-250/60 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Tujuan Pembiayaan */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              Tujuan Penggunaan Pembiayaan
            </label>
            <input
              type="text"
              placeholder={
                simulation.akadType === AkadType.MURABAHAH
                  ? 'Contoh: Pembelian Benang Batik & Mesin Jahit Singer'
                  : simulation.akadType === AkadType.QARDH
                  ? 'Contoh: Biaya Berobat Rumah Sakit Darurat'
                  : 'Contoh: Tambahan modal usaha soto batik di alun-alun'
              }
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
              required
            />
          </div>

          {/* Pendapatan Bulanan */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              Rata-rata Pendapatan Bersih / Bulan <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 font-mono">Rp</span>
              <input
                type="text"
                value={monthlyIncome || ''}
                placeholder="0"
                onChange={(e) => setMonthlyIncome(Number(e.target.value.replace(/\D/g, '')))}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
                required
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Estimasi keuntungan rata-rata dari omset usaha atau gaji pokok</p>
          </div>

          {/* Rata-rata Pendapatan Bersih Pasangan */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              Rata-rata Pendapatan Bersih Pasangan / Bulan
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 font-mono">Rp</span>
              <input
                type="text"
                value={spouseIncome || ''}
                placeholder="0"
                onChange={(e) => setSpouseIncome(Number(e.target.value.replace(/\D/g, '')))}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Masukkan 0 jika belum menikah atau tidak berpendapatan</p>
          </div>

          {/* Rata-rata Biaya Rumah Tangga / Bulan */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              Rata-rata Biaya Rumah Tangga / Bulan <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 font-mono">Rp</span>
              <input
                type="text"
                value={householdExpenses || ''}
                placeholder="0"
                onChange={(e) => setHouseholdExpenses(Number(e.target.value.replace(/\D/g, '')))}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
                required
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Sembako, utilitas, listrik, air, biaya sekolah anak, dsb</p>
          </div>

          {/* Pendapatan Sampingan */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              Pendapatan Sampingan / Korporat Lain (Opsional)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 font-mono">Rp</span>
              <input
                type="text"
                value={otherIncome || ''}
                placeholder="0"
                onChange={(e) => setOtherIncome(Number(e.target.value.replace(/\D/g, '')))}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Hasil sewa, bagi hasil investasi, bantuan keluarga, dll</p>
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* Section Detail Pasangan & Kontak Darurat */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <HeartHandshake className="w-4 h-4 text-kossuma-green-600" />
            Detail Pasangan & Kontak Keluarga (Rujukan Penjamin)
          </h4>
          
          <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200/60 space-y-4">
            <h5 className="text-[10px] font-extrabold text-kossuma-green-900 tracking-wider uppercase bg-kossuma-green-50 px-2.5 py-1 rounded-md inline-block">
              A. Data Pasangan (Suami / Istri)
            </h5>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Nama Pasangan */}
              <div>
                <label className="block text-[11px] font-bold text-slate-650 mb-2">
                  Nama Pasangan
                </label>
                <input
                  type="text"
                  placeholder="Nama Lengkap Suami/Istri"
                  value={spouseName}
                  onChange={(e) => setSpouseName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-850 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                />
                <p className="text-[9px] text-slate-400 mt-1">Kosongkan bila belum menikah</p>
              </div>

              {/* No WA Pasangan */}
              <div>
                <label className="block text-[11px] font-bold text-slate-650 mb-2">
                  Nomor WhatsApp Pasangan (Aktif)
                </label>
                <input
                  type="tel"
                  placeholder="Contoh: 0856xxxxxxxx"
                  value={spousePhone}
                  onChange={(e) => setSpousePhone(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-850 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                />
              </div>

              {/* Pekerjaan Pasangan */}
              <div>
                <label className="block text-[11px] font-bold text-slate-650 mb-2">
                  Pekerjaan Pasangan
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Guru, Pengrajin Batik, Karyawan"
                  value={spouseOccupation}
                  onChange={(e) => setSpouseOccupation(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-855 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                />
              </div>

              {/* Perusahaan/Instansi Pasangan */}
              <div>
                <label className="block text-[11px] font-bold text-slate-650 mb-2">
                  Perusahaan / Instansi Pasangan
                </label>
                <input
                  type="text"
                  placeholder="Contoh: SMP 1 Kedungwuni, PT Batik Jaya"
                  value={spouseCompanyName}
                  onChange={(e) => setSpouseCompanyName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-850 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                />
              </div>

              {/* No Telpon Perusahaan Pasangan */}
              <div>
                <label className="block text-[11px] font-bold text-slate-650 mb-2">
                  No. Telpon Perusahaan Pasangan
                </label>
                <input
                  type="tel"
                  placeholder="Contoh: (0285) xxxxxxx atau 08xxxxxxxx"
                  value={spouseCompanyPhone}
                  onChange={(e) => setSpouseCompanyPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-850 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                />
              </div>

              {/* Alamat Perusahaan Pasangan */}
              <div>
                <label className="block text-[11px] font-bold text-slate-650 mb-2">
                  Alamat Perusahaan Pasangan
                </label>
                <input
                  type="text"
                  placeholder="Alamat tempat kerja pasangan"
                  value={spouseCompanyAddress}
                  onChange={(e) => setSpouseCompanyAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-850 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                />
              </div>
            </div>

            <hr className="border-slate-200/50" />

            <h5 className="text-[10px] font-extrabold text-kossuma-green-900 tracking-wider uppercase bg-kossuma-green-50 px-2.5 py-1 rounded-md inline-block">
              B. Kontak Saudara Tidak Serumah (Wajib)
            </h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Nama Saudara */}
              <div>
                <label className="block text-[11px] font-bold text-slate-650 mb-2">
                  Nama Saudara Tidak Serumah <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Nama Lengkap Saudara Kandung / Paman / Sepupu"
                  value={relativeName}
                  onChange={(e) => setRelativeName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-850 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                  required
                />
                <p className="text-[9px] text-slate-400 mt-1">Digunakan untuk konfirmasi darurat KOSSUMA</p>
              </div>

              {/* No WA Saudara */}
              <div>
                <label className="block text-[11px] font-bold text-slate-650 mb-2">
                  Nomor WhatsApp Saudara <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  placeholder="Contoh: 0856xxxxxxxx"
                  value={relativePhone}
                  onChange={(e) => setRelativePhone(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-850 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                  required
                />
              </div>
            </div>
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* Section Aset Yang Dimiliki */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Aset Yang Dimiliki</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Status Kepemilikan Rumah Tinggal */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">
                Status Kepemilikan Rumah Tinggal
              </label>
              <div className="flex flex-wrap gap-2">
                {['SHM', 'Hak Guna', 'Kontrak', 'Lainnya'].map((type) => (
                  <label
                    key={type}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border flex items-center gap-2 cursor-pointer select-none transition-all ${
                      housingType === type
                        ? 'bg-kossuma-green-50 border-kossuma-green-300 text-kossuma-green-800'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="housingType"
                      value={type}
                      checked={housingType === type}
                      onChange={(e) => setHousingType(e.target.value)}
                      className="accent-kossuma-green-600"
                    />
                    <span>{type}</span>
                  </label>
                ))}
              </div>
              
              {housingType === 'Lainnya' && (
                <div className="mt-2">
                  <input
                    type="text"
                    value={housingOtherDetail}
                    placeholder="Sebutkan (misal: Rumah Dinas, Nunut Orang Tua...)"
                    onChange={(e) => setHousingOtherDetail(e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
                    required={housingType === 'Lainnya'}
                  />
                </div>
              )}
            </div>

            {/* Asset inventory counts */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] sm:text-xs font-semibold text-slate-600 mb-2">
                  Tanah & Bangunan
                </label>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    min="0"
                    value={landBuildingUnits || ''}
                    placeholder="0"
                    onChange={(e) => setLandBuildingUnits(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-center font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
                  />
                  <span className="absolute right-2 text-[10px] text-slate-400 font-medium pointer-events-none">unit</span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] sm:text-xs font-semibold text-slate-600 mb-2">
                  Mobil
                </label>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    min="0"
                    value={carUnits || ''}
                    placeholder="0"
                    onChange={(e) => setCarUnits(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-center font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
                  />
                  <span className="absolute right-2 text-[10px] text-slate-400 font-medium pointer-events-none">unit</span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] sm:text-xs font-semibold text-slate-600 mb-2">
                  Motor
                </label>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    min="0"
                    value={motorcycleUnits || ''}
                    placeholder="0"
                    onChange={(e) => setMotorcycleUnits(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-center font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
                  />
                  <span className="absolute right-2 text-[10px] text-slate-400 font-medium pointer-events-none">unit</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* Kewajiban / Hutang Di Pihak Lain */}
        <div className="space-y-4">
          <div>
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Kewajiban / Hutang di Pihak Lain</h4>
            <p className="text-[10px] text-slate-400">Harap isi secara jujur untuk kredibilitas akad pembiayaan syariah amanah</p>
          </div>

          <div className="space-y-3 bg-slate-50/50 p-4 rounded-2xl border border-slate-200/60">
            {/* Header row */}
            <div className="grid grid-cols-12 gap-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider hidden sm:grid">
              <div className="col-span-4">Sumber Pinjam</div>
              <div className="col-span-4 pl-2">Sisa Pinjaman (Hutang)</div>
              <div className="col-span-4 pl-2">Angsuran per Bulan</div>
            </div>

            {/* Bank/BPR */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="col-span-12 sm:col-span-4">
                <span className="text-xs font-semibold text-slate-700">Bank / BPR</span>
              </div>
              <div className="col-span-6 sm:col-span-4 relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-mono">Rp</span>
                <input
                  type="text"
                  placeholder="Sisa Pinjaman"
                  value={debtBankSisa || ''}
                  onChange={(e) => setDebtBankSisa(Number(e.target.value.replace(/\D/g, '')))}
                  className="w-full pl-8 pr-2 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                />
              </div>
              <div className="col-span-6 sm:col-span-4 relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-mono">Rp</span>
                <input
                  type="text"
                  placeholder="Angsuran / bln"
                  value={debtBankAngsuran || ''}
                  onChange={(e) => setDebtBankAngsuran(Number(e.target.value.replace(/\D/g, '')))}
                  className="w-full pl-8 pr-2 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                />
              </div>
            </div>

            {/* Leasing/Koperasi */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pt-2 sm:pt-0 sm:border-t-0 border-t border-slate-200/50">
              <div className="col-span-12 sm:col-span-4">
                <span className="text-xs font-semibold text-slate-700 font-sans">Leasing / Koperasi Lain</span>
              </div>
              <div className="col-span-6 sm:col-span-4 relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-mono">Rp</span>
                <input
                  type="text"
                  placeholder="Sisa Pinjaman"
                  value={debtLeasingSisa || ''}
                  onChange={(e) => setDebtLeasingSisa(Number(e.target.value.replace(/\D/g, '')))}
                  className="w-full pl-8 pr-2 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                />
              </div>
              <div className="col-span-6 sm:col-span-4 relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-mono">Rp</span>
                <input
                  type="text"
                  placeholder="Angsuran / bln"
                  value={debtLeasingAngsuran || ''}
                  onChange={(e) => setDebtLeasingAngsuran(Number(e.target.value.replace(/\D/g, '')))}
                  className="w-full pl-8 pr-2 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                />
              </div>
            </div>

            {/* Lainnya */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pt-2 sm:pt-0 sm:border-t-0 border-t border-slate-200/50">
              <div className="col-span-12 sm:col-span-4">
                <span className="text-xs font-semibold text-slate-700">Lainnya / Kredit Barang</span>
              </div>
              <div className="col-span-6 sm:col-span-4 relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-mono">Rp</span>
                <input
                  type="text"
                  placeholder="Sisa Pinjaman"
                  value={debtOthersSisa || ''}
                  onChange={(e) => setDebtOthersSisa(Number(e.target.value.replace(/\D/g, '')))}
                  className="w-full pl-8 pr-2 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                />
              </div>
              <div className="col-span-6 sm:col-span-4 relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-mono">Rp</span>
                <input
                  type="text"
                  placeholder="Angsuran / bln"
                  value={debtOthersAngsuran || ''}
                  onChange={(e) => setDebtOthersAngsuran(Number(e.target.value.replace(/\D/g, '')))}
                  className="w-full pl-8 pr-2 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600"
                />
              </div>
            </div>

            {/* Total Kewajiban Summary */}
            <div className="pt-3 mt-1 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="col-span-12 sm:col-span-4">
                <span className="text-xs font-bold text-slate-800 uppercase">Jumlah Total Kewajiban</span>
              </div>
              <div className="col-span-6 sm:col-span-4 px-3 py-1.5 bg-slate-100 rounded-lg flex justify-between items-center text-xs font-mono select-none font-bold text-slate-700">
                <span className="text-[10px] text-slate-400 font-sans font-normal">Total Sisa:</span>
                <span>{formatRupiah(Number(debtBankSisa) + Number(debtLeasingSisa) + Number(debtOthersSisa))}</span>
              </div>
              <div className="col-span-6 sm:col-span-4 px-3 py-1.5 bg-kossuma-gold-50 border border-kossuma-gold-100 rounded-lg flex justify-between items-center text-xs font-mono select-none font-bold text-kossuma-gold-800">
                <span className="text-[10px] text-kossuma-gold-500 font-sans font-normal">Total Angs:</span>
                <span>{formatRupiah(Number(debtBankAngsuran) + Number(debtLeasingAngsuran) + Number(debtOthersAngsuran))}/bln</span>
              </div>
            </div>
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* Collateral / Agunan Section */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Jaminan / Agunan Pembiayaan
              </label>
              <p className="text-[10px] text-slate-400">Pemberian agunan mempercepat skor kelayakan kredit koperasi</p>
            </div>
            <select
              value={collateralType}
              onChange={(e) => {
                setCollateralType(e.target.value as CooperativeFinancingSubmission['collateralType']);
                setCollateralDetail('');
              }}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 cursor-pointer"
            >
              <option value="BPKB Kendaraan">BPKB Motor / Mobil</option>
              <option value="Sertifikat Tanah">Sertifikat HM Tanah / Rumah</option>
              <option value="Deposito">Lembar Deposito KOSSUMA</option>
              <option value="Emas">Logam Mulia / Emas Batangan</option>
              <option value="Tanpa Jaminan" disabled={simulation.amount > 5000000 && simulation.akadType !== AkadType.QARDH}>
                Tanpa Agunan (Nominal Kecil / Qardh)
              </option>
            </select>
          </div>

          {collateralType !== 'Tanpa Jaminan' ? (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600">
                Deskripsi Lengkap Agunan
              </label>
              <input
                type="text"
                placeholder={
                  collateralType === 'BPKB Kendaraan'
                    ? 'Contoh: BPKB Honda Vario CBS 2021, No. Pol G-4821-HP an. Sendiri'
                    : collateralType === 'Sertifikat Tanah'
                    ? 'Contoh: SHM No. 402 Kel. Krapyak Kidul, Luas 150m2 atas nama Istri'
                    : 'Berikan deskripsi detail nomor sertifikat, nilai, atas nama, atau fisik agunan...'
                }
                value={collateralDetail}
                onChange={(e) => setCollateralDetail(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
                required={collateralType !== 'Tanpa Jaminan'}
              />
            </div>
          ) : (
            <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-amber-800 text-xs flex gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Bebas Agunan:</strong> Pembiayaan di bawah Rp5.000.000 atau program Qardhul Hasan didukung keringanan syariah tanpa syarat agunan fisik. Penilaian murni berdasarkan wawancara & rekam keandalan simpanan.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Required Document File Uploaders Simulated */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 mb-1">
            <UploadCloud className="w-5 h-5 text-kossuma-green-600" />
            Upload Dokumen Persyaratan Akad ({simulation.akadType})
          </h3>
          <p className="text-xs text-slate-500">
            Unggah foto dokumen pendukung berikut untuk verifikasi komite pengurus (Format JPG, PNG atau PDF maks 5MB)
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {requiredDocKeys.map((docKey) => {
            const label = docLabels[docKey];
            const isUploaded = uploadedFiles[docKey];
            const isDrag = dragActive === docKey;

            return (
              <div
                key={docKey}
                onDragEnter={(e) => handleDrag(e, docKey)}
                onDragOver={(e) => handleDrag(e, docKey)}
                onDragLeave={(e) => handleDrag(e, docKey)}
                onDrop={(e) => handleDrop(e, docKey)}
                className={`relative border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center text-center transition-all ${
                  isUploaded
                    ? 'bg-emerald-50/70 border-emerald-300'
                    : isDrag
                    ? 'bg-kossuma-green-50 border-kossuma-green-500 scale-102'
                    : 'bg-slate-50/50 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                {isUploaded ? (
                  <div className="space-y-1">
                    <div className="mx-auto w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Check className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-emerald-900 block">{label}</span>
                    <span className="text-[10px] text-emerald-600 block font-mono">dokumen_terupload.pdf</span>
                    <button
                      type="button"
                      onClick={() => setUploadedFiles(prev => ({ ...prev, [docKey]: false }))}
                      className="text-[10px] text-red-500 hover:underline mt-1 font-medium block mx-auto"
                    >
                      Hapus
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 px-2">
                      <Check className="w-3.5 h-3.5 text-kossuma-gold-500 shrink-0" />
                      <span>{label}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 block px-4 leading-normal">
                      Seret berkas di sini, atau klik tombol di bawah ini
                    </span>
                    <button
                      type="button"
                      onClick={() => simulateFileUpload(docKey)}
                      className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-md text-[10px] font-bold text-slate-700 transition-colors shadow-2xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      <UploadCloud className="w-3 h-3 text-kossuma-green-700" />
                      Pilih Berkas
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Tanda Tangan Digital */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-850 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-3">
          <PenTool className="w-4 h-4 text-kossuma-green-600" />
          Tanda Tangan Digital Pemohon & Pasangan
        </h3>
        <p className="text-[11px] text-slate-500 leading-normal">
          Bubuhkan tanda tangan elektronik di bawah ini dengan menyapukan jari (layar sentuh) atau klik-seret tetikus Anda di area canvas. Tanda tangan ini akan langsung dicetak pada dokumen form pengajuan pembiayaan Anda.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
          <SignaturePad
            label="Tanda Tangan Pemohon Utama (Wajib)"
            onChange={(val) => setApplicantSignature(val)}
          />
          {spouseName.trim() && (
            <SignaturePad
              label={`Tanda Tangan Pasangan (${spouseName}) *Wajib jika diisi`}
              onChange={(val) => setSpouseSignature(val)}
            />
          )}
        </div>
      </div>

      {/* Risk and Sharia Declaration Terms */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 space-y-4">
        <div className="flex gap-3">
          <HeartHandshake className="w-8 h-8 text-kossuma-gold-600 shrink-0 mt-0.5" />
          <div className="text-xs leading-normal">
            <h4 className="font-bold text-slate-800 text-sm">Pernyataan Integritas Mudharib (Pemegang Amanah)</h4>
            <p className="text-slate-600 mt-1">
              Dengan menekan tombol kirim di bawah, saya menyatakan bahwa data yang diberikan adalah benar dan sah. Saya bersedia mengikuti aturan keanggotaan Koperasi KOSSUMA Pekalongan yang berazaskan syariah, kebersamaan, dan tolong-menolong guna membebaskan diri dari jerat rentenir / riba.
            </p>
          </div>
        </div>

        <div className="bg-slate-100/60 p-3 rounded-lg text-[10px] text-slate-500 flex items-center justify-between gap-4">
          <span className="flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-kossuma-green-600 shrink-0" />
            Keamanan Data terjamin dengan SSL AES-256 standard perbankan syariah koperasi.
          </span>
          <span className="font-mono font-bold text-kossuma-green-600">
            KOSSUMA PEKALONGAN
          </span>
        </div>

        <button
          type="submit"
          disabled={!isFormValid() || isSubmitting}
          className="w-full py-4 bg-kossuma-green-600 hover:bg-kossuma-green-700 active:scale-[0.99] disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-black text-sm rounded-2xl tracking-wider flex items-center justify-center gap-2.5 transition-all shadow-lg shadow-emerald-250 cursor-pointer"
          id="btn-submit-financing"
        >
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Sedang memproses & mencatat berkas pembiayaan...</span>
            </>
          ) : (
            <>
              <CheckCircle className="w-5 h-5 text-kossuma-gold-500" />
              <span>AJUKAN PEMBIAYAAN ({formatRupiah(simulation.amount)}) SEKARANG</span>
            </>
          )}
        </button>

        {!isFormValid() && (
          <p className="text-[10px] text-center text-amber-600 font-medium">
            * Silakan isi semua form bertanda wajib dan upload minimal semua berkas dokumen pembiayaan di atas untuk mengajukan.
          </p>
        )}

        {/* WhatsApp Helpline Support Section */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100/80 mt-2">
          <div className="flex items-center gap-2 text-center sm:text-left text-[11px] text-slate-500">
            <HelpCircle className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Mengalami kendala teknis atau pengisian dokumen akad?</span>
          </div>
          <a
            href={`https://wa.me/6285602951412?text=Halo%20Admin%20KOSSUMA%20Pekalongan%2C%20saya%20mengalami%20kesulitan%20teknis%20dalam%20mengisi%20Form%20Pengajuan%20Pembiayaan%20Akad%20${encodeURIComponent(simulation.akadType)}.%20Mohon%20bantuannya.`}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] rounded-xl transition-all shadow-sm active:scale-[0.98] select-none cursor-pointer"
            id="whatsapp-admin-button"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" />
            <span>Hubungi Admin via WhatsApp</span>
          </a>
        </div>
      </div>
    </form>
  );
}
