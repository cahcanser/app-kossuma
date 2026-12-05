/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Search, Compass, Clock, ClipboardList, CheckCircle2, XCircle, AlertCircle, Filter, Wrench, ShieldAlert, ArrowRight, CornerDownRight, FileDown, History, UserPlus, UserCheck } from 'lucide-react';
import { CooperativeFinancingSubmission, SubmissionStatus, AkadType, Member, MemberRegistration, MemberRegistrationStatus } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';

interface SubmissionTrackerProps {
  submissions: CooperativeFinancingSubmission[];
  onUpdateStatus: (id: string, newStatus: SubmissionStatus, notes?: string) => void;
  registrations?: MemberRegistration[];
  onApproveRegistration?: (reg: MemberRegistration, notes?: string) => Promise<void>;
  onRejectRegistration?: (regId: string, notes?: string) => Promise<void>;
  verifiedMember: Member | null;
  isNewCandidate: boolean;
  candidateData?: { name: string; nik: string; isEmployee: boolean } | undefined;
  setActiveTab: (tab: 'pengajuan' | 'daftar_anggota' | 'lacak' | 'edukasi') => void;
}

export function SubmissionTracker({ 
  submissions, 
  onUpdateStatus,
  registrations = [],
  onApproveRegistration,
  onRejectRegistration,
  verifiedMember,
  isNewCandidate,
  candidateData,
  setActiveTab
}: SubmissionTrackerProps) {
  const handleDownloadFormPDF = (sub: CooperativeFinancingSubmission) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const primaryColor = [6, 95, 70]; // #065f46 (kossuma-green-800)
    const secondaryColor = [217, 119, 6]; // #d97706 (kossuma-gold-600)
    const textColor = [30, 41, 59]; // slate-800
    const mutedColor = [100, 116, 139]; // slate-500

    // Top Header dark-green bar
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 8, 'F');

    // Brand Header (Kossuma Emblem Vector) - replicated from simulator for pristine visual identity
    const logoCenterY = 24;
    // 1. Four corner circles
    doc.setFillColor(140, 79, 150);
    doc.circle(15, logoCenterY - 4.5, 1.0, 'F');
    doc.circle(27, logoCenterY + 4.5, 1.0, 'F');
    doc.setFillColor(195, 147, 216);
    doc.circle(27, logoCenterY - 4.5, 1.0, 'F');
    doc.circle(15, logoCenterY + 4.5, 1.0, 'F');

    // 2. Green intersecting rotated square
    doc.setFillColor(5, 150, 105);
    doc.triangle(21, logoCenterY - 6.5, 27.5, logoCenterY, 14.5, logoCenterY, 'F');
    doc.triangle(21, logoCenterY + 6.5, 27.5, logoCenterY, 14.5, logoCenterY, 'F');

    // 3. Central diamond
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
    doc.setFontSize(7.0);
    doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
    doc.text('Perumahan Griya Sarana Mukti (GSM) Gg. Kenanga III C.33, Kebonagung, Kajen, Kab. Pekalongan, Jawa Tengah 51161, Indonesia', 33, 27.5);
    doc.text('Email: kossumapekalongan@gmail.com | CP WHATSAPP: 0856 0295 1412', 33, 31.5);

    // Decorative right-side sharia seal
    doc.setFillColor(254, 243, 199); // amber-100
    doc.roundedRect(148, 16, 47, 18, 2, 2, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text('FORM PENGAJUAN', 151, 22);
    doc.setFontSize(7.0);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    const cleanId = sub.id.replace('KSM-REQ-', 'KSM-');
    doc.text('ID: ' + cleanId, 151, 27);
    doc.text('STATUS: PENDING', 151, 31);

    // Separator Line
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.5);
    doc.line(15, 39, 195, 39);

    // Title of the Document
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('FORMULIR PENGAJUAN PEMBIAYAAN KOPERASI (SYARIAH)', 15, 47);

    // Subtitle date
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.0);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    const cleanDateStr = new Date(sub.createdAt).toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    doc.text(`Tanggal Pengisian Sistem: ${cleanDateStr} WIB`, 15, 52);

    // Grid details rendering helper
    let currentY = 59;
    
    const drawSectionHeader = (title: string) => {
      doc.setFillColor(241, 245, 249); // slate-100
      doc.rect(15, currentY, 180, 6.5, 'F');
      
      doc.setDrawColor(203, 213, 225); // slate-300
      doc.setLineWidth(0.25);
      doc.line(15, currentY, 195, currentY);
      doc.line(15, currentY + 6.5, 195, currentY + 6.5);

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text(title, 18, currentY + 4.5);
      currentY += 11;
    };

    const drawRowData = (label1: string, val1: string, label2?: string, val2?: string) => {
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.0);
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      doc.text(label1, 15, currentY);

      doc.setFont('Helvetica', 'normal');
      doc.text(':  ' + (val1 || '-'), 55, currentY);

      if (label2 && val2 !== undefined) {
        doc.setFont('Helvetica', 'bold');
        doc.text(label2, 110, currentY);

        doc.setFont('Helvetica', 'normal');
        doc.text(':  ' + val2, 150, currentY);
      }
      currentY += 5.5;
    };

    // SECTION I: DATA DIRI PEMOHON
    drawSectionHeader('I. DATA IDENTITAS PRIBADI PEMOHON');
    drawRowData('Nama Lengkap Pemohon', sub.fullName, 'No. Rekening NIK', sub.nik);
    drawRowData('Nomor Telepon / WA', sub.phone, 'Wilayah Kecamatan', 'Kec. ' + sub.subdistrict);
    drawRowData('Pekerjaan Utama', sub.occupation, 'Pendapatan Bersih', formatRupiah(sub.monthlyIncome) + ' /bln');
    
    if (sub.companyName) {
      drawRowData('Perusahaan/Instansi Pemohon', sub.companyName, 'No. Telp Perusahaan', sub.companyPhone || '-');
      drawRowData('Alamat Perusahaan Pemohon', sub.companyAddress || '-');
    }

    drawRowData('Pendapatan Sampingan', formatRupiah(sub.otherIncome || 0) + ' /bln', 'Biaya Rumah Tangga', formatRupiah(sub.householdExpenses || 0) + ' /bln');
    
    // Split lines for address to fit nicely
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.0);
    doc.text('Alamat Lengkap KTP', 15, currentY);
    doc.setFont('Helvetica', 'normal');
    const addressLines = doc.splitTextToSize(sub.address || '-', 135);
    doc.text(':', 55, currentY);
    doc.text(addressLines, 58, currentY);
    currentY += (addressLines.length * 4) + 2.5;

    // SECTION II: DATA PASANGAN
    drawSectionHeader('II. INFORMASI DATA PASANGAN (SUAMI / ISTRI)');
    drawRowData('Nama Pasangan', sub.spouseName || 'TIDAK ADA / BELUM MENIKAH', 'Pekerjaan Pasangan', sub.spouseOccupation || '-');
    
    if (sub.spouseName && sub.spouseCompanyName) {
      drawRowData('WhatsApp Pasangan', sub.spousePhone || '-', 'Pendapatan Pasangan', formatRupiah(sub.spouseIncome || 0) + ' /bln');
      drawRowData('Perusahaan/Instansi Pasangan', sub.spouseCompanyName, 'No. Telpon Perusahaan Pas.', sub.spouseCompanyPhone || '-');
      drawRowData('Alamat Perusahaan Pasangan', sub.spouseCompanyAddress || '-');
    } else {
      drawRowData('WhatsApp Pasangan', sub.spousePhone ? sub.spousePhone : '-', 'Pendapatan Pasangan', formatRupiah(sub.spouseIncome || 0) + ' /bln');
    }

    currentY += 1.5;

    // SECTION III: KONTAK SAUDARA
    drawSectionHeader('III. KONTAK PENJAMIN (SAUDARA KANDUNG TIDAK SERUMAH)');
    drawRowData('Nama Saudara', sub.relativeName || '-', 'Nomor WhatsApp WA', sub.relativePhone || '-');

    currentY += 1.5;

    // SECTION IV: DETAIL PENGAJUAN
    drawSectionHeader('IV. USULAN RENCANA PEMBIAYAAN SYARIAH');
    drawRowData('Jenis Akad Syariah', sub.akadType.toUpperCase(), 'Keperluan Pembiayaan', sub.purpose);
    drawRowData('Suku Plafon Diminta', formatRupiah(sub.amountRequested), 'Masa Tenor Pinjam', sub.tenorMonths + ' Bulan');
    drawRowData('Angsuran Per Bulan', formatRupiah(sub.monthlyRepayment) + ' /bln', 'Agunan / Jaminan', sub.collateralType);
    if (sub.collateralType !== 'Tanpa Jaminan') {
      drawRowData('Detail Agunan', sub.collateralDetail || '-');
    }

    currentY += 1.5;

    // SECTION V: PERNYATAAN SYARIAH
    drawSectionHeader('V. LEMBAR PERSETUJUAN & AKAD HALAL SYARIAH');
    
    doc.setFont('Helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    const declarationText = "Dengan menyebut nama Allah Subhanahu wa Ta'ala Yang Maha Pengasih lagi Maha Penyayang. Kami yang bertanda tangan di bawah ini secara sadar dan sukarela, tanpa paksaan, menyepakati permohonan pembiayaan " + sub.akadType + " ini. Kami menyatakan seluruh informasi keuangan dan keluarga di atas adalah valid, benar rill, tanpa riba, dan kami berkomitmen penuh secara lahir batin untuk menyelesaikan kewajiban ini hingga lunas sesuai akad syariah yang dipegang teguh secara mulia.";
    const cleanLines = doc.splitTextToSize(declarationText, 178);
    doc.text(cleanLines, 16, currentY);
    currentY += (cleanLines.length * 4.2) + 7;

    // SECTION VI: TANDA TANGAN
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(15, currentY, 195, currentY);
    currentY += 6;

    // Signatures Area
    const sigY = currentY;

    // Pekalongan, [date]
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.0);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text('Pekalongan, ' + cleanDateStr, 15, sigY);

    // Left sign: Pemohon
    doc.text('Pemohon / Calon Anggota,', 15, sigY + 5);
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.2);
    doc.line(15, sigY + 24, 75, sigY + 24);
    
    // Draw Pemohon signature (either real digital signature image or fallback cursive)
    if (sub.applicantSignature) {
      try {
        doc.addImage(sub.applicantSignature, 'PNG', 15, sigY + 6, 45, 14);
      } catch (err) {
        console.error("Error embedding applicant signature image:", err);
      }
    } else {
      doc.setFont('Courier', 'bolditalic');
      doc.setFontSize(14.5);
      doc.setTextColor(29, 78, 216); // dark-blue pen ink
      doc.text(sub.fullName.split(' ').map(w => w[0]).join('') + '. ' + sub.fullName.split(' ').slice(1).join(' '), 23, sigY + 16);
    }
    
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.0);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text(sub.fullName, 15, sigY + 28);

    // Right sign: Pasangan
    doc.setFont('Helvetica', 'normal');
    doc.text('Pasangan (Suami / Istri),', 120, sigY + 5);
    doc.line(120, sigY + 24, 180, sigY + 24);

    // Draw Spouse signature (either real digital signature image or fallback cursive)
    if (sub.spouseName) {
      if (sub.spouseSignature) {
        try {
          doc.addImage(sub.spouseSignature, 'PNG', 120, sigY + 6, 45, 14);
        } catch (err) {
          console.error("Error embedding spouse signature image:", err);
        }
      } else {
        doc.setFont('Courier', 'bolditalic');
        doc.setFontSize(14.5);
        doc.setTextColor(29, 78, 216); // dark-blue pen ink
        doc.text(sub.spouseName.split(' ').map(w => w[0]).join('') + '. ' + sub.spouseName.split(' ').slice(1).join(' '), 128, sigY + 16);
      }
    }
    
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.0); // Font size matched to applicant font size (8.0)
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text(sub.spouseName || '(Belum Berkeluarga / Lajang)', 120, sigY + 28);

    // Middle/Bottom Footer Stamp Note
    doc.setFont('Helvetica', 'italic');
    doc.setFontSize(6.5);
    doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
    doc.text('Dokumen ini sah dalam sistem keuangan Koperasi Kossuma Pekalongan dan terekam secara digital.', 15, sigY + 34);
    doc.text('ID Referensi Elektronik: ' + sub.id + ' | Tanda Tangan Terikat Syariah Hukum Perdata.', 15, sigY + 37);

    // If it's an employee financing request, generate Page 2 with the requested organizational sign-offs (Bendahara, Kepala Instansi, Manager Kossuma, Pengurus Kossuma)
    const isEmployeeFinancing = sub.isEmployee || (sub.occupation && (
      sub.occupation.toLowerCase().includes('pegawai') || 
      sub.occupation.toLowerCase().includes('karyawan') || 
      sub.occupation.toLowerCase().includes('pns') || 
      sub.occupation.toLowerCase().includes('asn')
    ));

    if (isEmployeeFinancing) {
      doc.addPage();

      // Top Header ribbon on Page 2
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(0, 0, 210, 8, 'F');

      // Title header
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(140, 79, 150); // Purple
      doc.text('LEMBAR REKOMENDASI & PERSETUJUAN PEMBIAYAAN PEGAWAI', 15, 20);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      doc.text(`ID Pengajuan: ${sub.id}  |  Nama Pemohon: ${sub.fullName}  |  Instansi: ${sub.companyName || '-'}`, 15, 24.5);

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.4);
      doc.line(15, 27.5, 195, 27.5);

      // Section 1: Instansi
      doc.setFillColor(248, 250, 252); // slate-50
      doc.roundedRect(15, 34, 180, 52, 2, 2, 'F');
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.roundedRect(15, 34, 180, 52, 2, 2, 'D');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text('I. REKOMENDASI & JAMINAN POTONG GAJI INSTANSI PEKERJAAN', 20, 40);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.0);
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      doc.text('Dengan ini menerangkan bahwa pemohon adalah benar karyawan aktif kami, memiliki kompetensi yang baik,', 20, 44);
      doc.text('dan kami bersedia membantu melakukan pemotongan gaji bulanan secara langsung untuk disetorkan ke Koperasi KOSSUMA Kajen.', 20, 47.5);

      const page2Y1 = 54;
      // Bendahara signature
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text('BENDAHARA GAJI INSTANSI,', 25, page2Y1);
      doc.line(25, page2Y1 + 18, 85, page2Y1 + 18);
      doc.setFont('Helvetica', 'normal');
      doc.text('( ____________________________ )', 25, page2Y1 + 22);

      // Kepala Instansi signature
      doc.setFont('Helvetica', 'bold');
      doc.text('KEPALA INSTANSI / ATASAN,', 120, page2Y1);
      doc.line(120, page2Y1 + 18, 180, page2Y1 + 18);
      doc.setFont('Helvetica', 'normal');
      doc.text('( ____________________________ )', 120, page2Y1 + 22);

      // Section 2: Koperasi
      doc.setFillColor(248, 250, 252); // slate-50
      doc.roundedRect(15, 94, 180, 52, 2, 2, 'F');
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(15, 94, 180, 52, 2, 2, 'D');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text('II. PERSETUJUAN MULTI-KOMITE KOPERASI KOSSUMA PEKALONGAN', 20, 100);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.0);
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      doc.text('Keputusan Komite Koperasi KOSSUMA berdasarkan hasil kelayakan komprehensif, reputasi simpanan sukarela,', 20, 104);
      doc.text('serta kepatuhan prinsip-prinsip transaksi syariah bebas gharar dan bebas riba.', 20, 107.5);

      const page2Y2 = 114;
      // Manager Kossuma signature
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text('MANAGER KOSSUMA,', 25, page2Y2);
      doc.line(25, page2Y2 + 18, 85, page2Y2 + 18);
      doc.setFont('Helvetica', 'normal');
      doc.text('NIP. KOSSUMA-MGR-KAJEN', 25, page2Y2 + 22);

      // Pengurus Kossuma signature
      doc.setFont('Helvetica', 'bold');
      doc.text('PENGURUS KOSSUMA,', 120, page2Y2);
      doc.line(120, page2Y2 + 18, 180, page2Y2 + 18);
      doc.setFont('Helvetica', 'normal');
      doc.text('Ketua Pengurus / Pengawas Syariah', 120, page2Y2 + 22);

      // Page 2 Footer
      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(6.5);
      doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
      doc.text('Dokumen Lampiran Persetujuan Pegawai. Tanda Tangan Terikat Aturan Hukum Syariah & Perdata Republik Indonesia.', 15, 156);
      doc.text('Sistem Informasi KOSSUMA Pekalongan. ID: ' + sub.id, 15, 159);
    }

    doc.save(`KOSSUMA_Form_Pembiayaan_${sub.fullName.replace(/\s+/g, '_')}_${sub.id}.pdf`);
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAkad, setFilterAkad] = useState<AkadType | 'SELAIN'>('SELAIN');
  const [filterStatus, setFilterStatus] = useState<SubmissionStatus | 'SEMUA'>('SEMUA');
  const [isOfficerMode, setIsOfficerMode] = useState(false);
  const [activeOfficerNotes, setActiveOfficerNotes] = useState<{ [key: string]: string }>({});
  const [trackerSubTab, setTrackerSubTab] = useState<'financing' | 'membership'>('financing');
  const [regOfficerNotes, setRegOfficerNotes] = useState<{ [key: string]: string }>({});
  const [processingRegId, setProcessingRegId] = useState<string | null>(null);

  const userNik = verifiedMember?.nik || (isNewCandidate && candidateData?.nik) || null;
  const isUserLoggedIn = !!userNik;

  // Officer / Staff Mode authorization check (Admin, Pengurus, Pengelola)
  const isOfficerUser = !!verifiedMember && (
    verifiedMember.occupation?.toLowerCase().includes('admin') || 
    verifiedMember.occupation?.toLowerCase().includes('pengurus') || 
    verifiedMember.occupation?.toLowerCase().includes('pengelola') ||
    verifiedMember.occupation?.toLowerCase().includes('petugas') ||
    verifiedMember.name?.toLowerCase().includes('admin') || 
    verifiedMember.name?.toLowerCase().includes('pengurus') || 
    verifiedMember.name?.toLowerCase().includes('pengelola') ||
    verifiedMember.name?.toLowerCase().includes('petugas')
  );

  const activeOfficerMode = isOfficerMode && isOfficerUser;

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = (status: SubmissionStatus) => {
    switch (status) {
      case SubmissionStatus.PENDING:
        return (
          <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold rounded-full flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
            {status}
          </span>
        );
      case SubmissionStatus.SURVEY:
        return (
          <span className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold rounded-full flex items-center gap-1">
            <Compass className="w-3.5 h-3.5 text-blue-500 animate-spin" style={{ animationDuration: '6s' }} />
            {status}
          </span>
        );
      case SubmissionStatus.APPROVED:
        return (
          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold rounded-full flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            {status}
          </span>
        );
      case SubmissionStatus.REJECTED:
        return (
          <span className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 text-xs font-semibold rounded-full flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5 text-red-500" />
            {status}
          </span>
        );
    }
  };

  // Filters mapping
  const filteredSubmissions = submissions.filter((item) => {
    // SECURITY GUARD: Standard members can ONLY see their own submissions (based on NIK)!
    if (isUserLoggedIn && !activeOfficerMode) {
      if (item.nik !== userNik) {
        return false;
      }
    }

    const matchesSearch =
      item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.nik.includes(searchQuery);

    const matchesAkad = filterAkad === 'SELAIN' || item.akadType === filterAkad;
    const matchesStatus = filterStatus === 'SEMUA' || item.status === filterStatus;

    return matchesSearch && matchesAkad && matchesStatus;
  });

  const filteredRegistrations = registrations.filter((reg) => {
    if (isUserLoggedIn && !activeOfficerMode) {
      if (reg.nik !== userNik) {
        return false;
      }
    }
    const matchesSearch =
      reg.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reg.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reg.nik.includes(searchQuery);
    return matchesSearch;
  });

  if (!isUserLoggedIn) {
    return (
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8 text-center max-w-lg mx-auto space-y-6 my-6 font-sans" id="submission-tracker-locked">
        <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto text-amber-600 border border-amber-200">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-base font-extrabold text-slate-800 uppercase tracking-wide">Akses Lacak Berkas Terkunci</h3>
          <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
            Demi menjaga keamanan dan kerahasiaan data finansial Anda, pelacakan berkas pembiayaan aktif hanya dapat diakses oleh anggota yang telah terverifikasi melalui Portal Masuk KOSSUMA Pekalongan.
          </p>
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-left text-amber-900 space-y-1 max-w-sm mx-auto mt-3">
            <h4 className="font-extrabold text-[11px] text-amber-950 uppercase tracking-wide">Akses Keamanan Petugas / Komite</h4>
            <p className="text-[10px] text-amber-700 leading-relaxed font-medium">
              Mode Petugas KOSSUMA hanya aktif apabila Anda masuk menggunakan akun dengan peran <strong>Admin, Pengurus,</strong> atau <strong>Pengelola</strong>.
            </p>
          </div>
        </div>
        <div className="pt-2 flex items-center justify-center">
          <button
            type="button"
            onClick={() => setActiveTab('pengajuan')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-6 py-2.5 bg-kossuma-green-650 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all active:scale-97 cursor-pointer uppercase tracking-wider"
          >
            <span>Masuk Portal Anggota / Petugas</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="submission-tracker-component">
      {/* Search and Filters panel */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Cari Pengajuan via NIK, Nama Pengaju, atau ID Pengajuan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-kossuma-green-600 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Akad Filter */}
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterAkad}
              onChange={(e) => setFilterAkad(e.target.value as any)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none"
            >
              <option value="SELAIN">Semua Akad</option>
              {Object.values(AkadType).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none"
          >
            <option value="SEMUA">Semua Status</option>
            {Object.values(SubmissionStatus).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {/* Officer Mode Admin Toggle Button */}
          {isOfficerUser && (
            <button
              type="button"
              onClick={() => setIsOfficerMode(!isOfficerMode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeOfficerMode
                  ? 'bg-kossuma-gold-500/10 hover:bg-kossuma-gold-500/20 text-kossuma-gold-700 border border-kossuma-gold-300'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
              id="toggle-officer-mode"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Mode Petugas KOSSUMA</span>
            </button>
          )}
        </div>
      </div>

      {activeOfficerMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 text-amber-900"
        >
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <h4 className="font-bold text-amber-900">Mode Panel Kepengurusan KOSSUMA Aktif</h4>
            <p className="text-amber-700 mt-1">
              Sebagai Pengurus/Komite Pembiayaan Kossuma Pekalongan, Anda memiliki otorisasi penuh untuk menyimulasikan <strong>survei lapangan</strong>, melakukan wawancara, memberi <strong>persetujuan (Approval)</strong>, menulis catatan komite, atau melakukan penolakan atas dasar risiko kredit makro.
            </p>
          </div>
        </motion.div>
      )}

      {/* Sub-tab Switcher: Pembiayaan vs Pendaftaran Anggota */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-slate-100 p-1 rounded-2xl border border-slate-200/70">
          <button
            type="button"
            onClick={() => setTrackerSubTab('financing')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              trackerSubTab === 'financing'
                ? 'bg-white text-kossuma-green-800 shadow-xs'
                : 'text-slate-500 hover:text-kossuma-green-700'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Pengajuan Pembiayaan</span>
            <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-emerald-100 text-emerald-800 font-mono font-bold">
              {filteredSubmissions.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTrackerSubTab('membership')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              trackerSubTab === 'membership'
                ? 'bg-white text-kossuma-green-800 shadow-xs'
                : 'text-slate-500 hover:text-kossuma-green-700'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Pendaftaran Anggota Baru</span>
            <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-amber-100 text-amber-800 font-mono font-bold">
              {filteredRegistrations.length}
            </span>
          </button>
        </div>
      </div>

      {/* Membership Registrations Panel */}
      {trackerSubTab === 'membership' ? (
        filteredRegistrations.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-500 max-w-lg mx-auto space-y-3">
            <UserPlus className="w-12 h-12 text-slate-300 mx-auto" />
            <h4 className="font-bold text-slate-700">Belum Ada Berkas Pendaftaran Anggota</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Belum ada pendaftaran anggota baru untuk akun ini. Untuk mendaftarkan anggota baru, buka menu Pendaftaran Anggota.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('daftar_anggota')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-kossuma-green-600 text-white text-xs font-bold rounded-xl cursor-pointer hover:bg-kossuma-green-700"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Daftar Anggota Baru
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRegistrations.map((reg) => {
              const noteVal = regOfficerNotes[reg.id] ?? '';
              const isPending = reg.status === MemberRegistrationStatus.PENDING;
              return (
                <div
                  key={reg.id}
                  className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-kossuma-green-900 bg-kossuma-green-50 px-2 py-0.5 rounded">
                          {reg.id}
                        </span>
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">
                          NIK: {reg.nik}
                        </span>
                        {reg.assignedMemberId && (
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-mono font-bold">
                            No. Anggota: {reg.assignedMemberId}
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm text-slate-800 mt-1 uppercase">
                        {reg.fullName}
                      </h4>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] text-slate-400 font-medium">
                        Daftar: {formatDate(reg.createdAt)}
                      </span>
                      {reg.status === MemberRegistrationStatus.PENDING && (
                        <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold rounded-full flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-amber-500" />
                          {reg.status}
                        </span>
                      )}
                      {reg.status === MemberRegistrationStatus.APPROVED && (
                        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold rounded-full flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          {reg.status}
                        </span>
                      )}
                      {reg.status === MemberRegistrationStatus.REJECTED && (
                        <span className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 text-xs font-semibold rounded-full flex items-center gap-1">
                          <XCircle className="w-3.5 h-3.5 text-red-500" />
                          {reg.status}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div>
                      <span className="text-slate-400 block font-medium">Kategori</span>
                      <span className="font-bold text-slate-800 block mt-0.5">
                        {reg.isEmployee ? 'Pegawai (Potong Gaji)' : 'Wirausaha / UMKM'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Pekerjaan</span>
                      <span className="font-semibold text-slate-800 block mt-0.5">
                        {reg.occupation}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Total Simpanan Awal</span>
                      <span className="font-mono font-bold text-kossuma-green-700 block mt-0.5">
                        {formatRupiah(reg.totalInitialDeposit)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Wilayah / Metode</span>
                      <span className="font-medium text-slate-800 block mt-0.5">
                        Kec. {reg.subdistrict} ({reg.paymentMethod})
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-3 text-[11px] text-slate-600 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div><strong>WhatsApp:</strong> <span className="font-mono">{reg.phone}</span></div>
                    <div><strong>Penghasilan:</strong> {formatRupiah(reg.monthlyIncome)}/bln</div>
                    <div><strong>Alamat:</strong> {reg.address}</div>
                    <div><strong>Ahli Waris:</strong> {reg.emergencyContactName} ({reg.emergencyContactRelation} - {reg.emergencyContactPhone})</div>
                    <div className="sm:col-span-2 pt-1 border-t border-slate-200/70">
                      <strong>Rincian Simpanan:</strong> Pokok {formatRupiah(reg.simpananPokok)} + Wajib {formatRupiah(reg.simpananWajib)} + Sukarela {formatRupiah(reg.simpananSukarela)}
                    </div>
                  </div>

                  {reg.officerNotes && (
                    <div className="text-[11px] text-kossuma-green-800 bg-emerald-50/70 border border-emerald-100 rounded-xl p-3 flex items-start gap-2">
                      <CornerDownRight className="w-3.5 h-3.5 text-kossuma-gold-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Catatan Petugas KOSSUMA:</strong> {reg.officerNotes}
                      </div>
                    </div>
                  )}

                  {activeOfficerMode && isPending && onApproveRegistration && onRejectRegistration && (
                    <div className="bg-kossuma-gold-50/50 p-4 border border-kossuma-gold-200/60 rounded-xl space-y-3">
                      <h5 className="text-[11px] font-bold text-kossuma-gold-800 flex items-center gap-1.5 uppercase">
                        <UserCheck className="w-3.5 h-3.5" />
                        Verifikasi & Aktivasi Anggota Baru
                      </h5>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <input
                          type="text"
                          placeholder="Catatan verifikasi petugas (misal: Setoran awal diterima, KTP valid)..."
                          value={noteVal}
                          onChange={(e) => setRegOfficerNotes({ ...regOfficerNotes, [reg.id]: e.target.value })}
                          className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none"
                        />
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={processingRegId === reg.id}
                            onClick={async () => {
                              setProcessingRegId(reg.id);
                              try {
                                await onApproveRegistration(reg, noteVal || undefined);
                                setRegOfficerNotes({ ...regOfficerNotes, [reg.id]: '' });
                              } finally {
                                setProcessingRegId(null);
                              }
                            }}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg cursor-pointer transition-colors"
                          >
                            {processingRegId === reg.id ? 'Memproses...' : 'Setujui & Aktifkan Anggota'}
                          </button>
                          <button
                            type="button"
                            disabled={processingRegId === reg.id}
                            onClick={async () => {
                              setProcessingRegId(reg.id);
                              try {
                                await onRejectRegistration(reg.id, noteVal || undefined);
                                setRegOfficerNotes({ ...regOfficerNotes, [reg.id]: '' });
                              } finally {
                                setProcessingRegId(null);
                              }
                            }}
                            className="px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-[11px] font-bold rounded-lg cursor-pointer transition-colors"
                          >
                            Tolak
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : (
      /* List Submissions */
      filteredSubmissions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-500 max-w-lg mx-auto">
          <ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h4 className="font-bold text-slate-700">Belum Ada Pengajuan Pembiayaan</h4>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            Tidak ada arsip pengajuan pembiayaan yang cocok dengan penyaringan pencarian saat ini. Silakan tambahkan pengajuan baru pada tab form pengajuan.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {filteredSubmissions.map((sub, index) => {
              const notesValue = activeOfficerNotes[sub.id] ?? '';

              return (
                <motion.div
                  key={sub.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: index * 0.04 }}
                  className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-lg hover:shadow-emerald-50 transition-all overflow-hidden"
                >
                  <div className="p-5 space-y-4">
                    {/* Item Main Bar Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-kossuma-green-900 bg-kossuma-green-50 px-2 py-0.5 rounded">
                            {sub.id}
                          </span>
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">
                            NIK: {sub.nik}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-slate-800 mt-1 uppercase">
                          {sub.fullName}
                        </h4>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] text-slate-400 font-medium">
                          Masuk: {formatDate(sub.createdAt)}
                        </span>
                        {getStatusBadge(sub.status)}
                      </div>
                    </div>

                    {/* Submission Specs Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                      <div>
                        <span className="text-slate-400 block font-medium">Jenis Akad</span>
                        <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                          <span className="w-1.5 h-1.5 bg-kossuma-gold-500 rounded-full"></span>
                          {sub.akadType}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Jumlah Pembiayaan</span>
                        <span className="font-semibold text-slate-800 block mt-0.5">
                          {formatRupiah(sub.amountRequested)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Tenor / Cicilan</span>
                        <span className="font-mono text-slate-800 block mt-0.5">
                          {sub.tenorMonths} Bln / {formatRupiah(sub.monthlyRepayment)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Wilayah Kantor</span>
                        <span className="font-medium text-slate-800 block mt-0.5">
                          Kec. {sub.subdistrict}
                        </span>
                      </div>
                    </div>

                    {/* Secondary details */}
                    <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-600 animate-fade-in">
                        <div>
                          <strong>Pekerjaan:</strong> {sub.occupation}
                        </div>
                        <div>
                          <strong>Pendapatan Bulanan:</strong> {formatRupiah(sub.monthlyIncome)} {sub.otherIncome > 0 && `(+ ${formatRupiah(sub.otherIncome)})`}
                        </div>
                        {sub.spouseIncome !== undefined && sub.spouseIncome > 0 ? (
                          <div>
                            <strong>Pendapatan Pasangan:</strong> {formatRupiah(sub.spouseIncome)} /bln
                          </div>
                        ) : null}
                        {sub.householdExpenses !== undefined && sub.householdExpenses > 0 ? (
                          <div>
                            <strong>Biaya Rumah Tangga:</strong> {formatRupiah(sub.householdExpenses)} /bln
                          </div>
                        ) : null}
                        <div>
                          <strong>Tujuan:</strong> "{sub.purpose}"
                        </div>
                        <div>
                          <strong>Jaminan:</strong> {sub.collateralType === 'Tanpa Jaminan' ? 'Tanpa Jaminan (Bebas Agunan - Syariah)' : `${sub.collateralType} (${sub.collateralDetail})`}
                        </div>

                        {sub.spouseName ? (
                          <div className="sm:col-span-2 bg-slate-100/60 p-2.5 rounded-lg border border-slate-200 text-slate-700 space-y-1">
                            <strong className="text-slate-800 font-semibold block">Detail Pasangan (Suami/Istri):</strong>
                            <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-600">
                              <div>👤 Nama: <strong className="text-slate-900">{sub.spouseName}</strong></div>
                              <div>💼 Pekerjaan: <strong className="text-slate-900">{sub.spouseOccupation || '-'}</strong></div>
                              {sub.spousePhone ? <div className="col-span-2">📱 No WhatsApp: <strong className="text-slate-900 font-mono">{sub.spousePhone}</strong></div> : null}
                            </div>
                          </div>
                        ) : null}

                        {sub.relativeName ? (
                          <div className="sm:col-span-2 bg-slate-100/60 p-2.5 rounded-lg border border-slate-200 text-slate-700 space-y-1">
                            <strong className="text-slate-800 font-semibold block">Kontak Darurat (Saudara Tidak Serumah):</strong>
                            <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-600">
                              <div>👤 Nama: <strong className="text-slate-900">{sub.relativeName}</strong></div>
                              <div>📱 WhatsApp: <strong className="text-slate-900 font-mono">{sub.relativePhone}</strong></div>
                            </div>
                          </div>
                        ) : null}

                        {(sub.housingType || sub.landBuildingUnits || sub.carUnits || sub.motorcycleUnits) ? (
                          <div className="sm:col-span-2 bg-slate-100/70 p-2.5 rounded-lg border border-slate-200 text-slate-700 space-y-1">
                            <strong className="text-slate-800">Aset Pelapor:</strong>
                            <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-600">
                              {sub.housingType && <div>🏠 Rumah Tinggal: <strong className="text-slate-900">{sub.housingType}</strong></div>}
                              {sub.landBuildingUnits !== undefined && sub.landBuildingUnits > 0 ? <div>🏢 Tanah & Gedung: <strong className="text-slate-950">{sub.landBuildingUnits} unit</strong></div> : null}
                              {sub.carUnits !== undefined && sub.carUnits > 0 ? <div>🚗 Mobil: <strong className="text-slate-950">{sub.carUnits} unit</strong></div> : null}
                              {sub.motorcycleUnits !== undefined && sub.motorcycleUnits > 0 ? <div>🏍️ Motor: <strong className="text-slate-950">{sub.motorcycleUnits} unit</strong></div> : null}
                            </div>
                          </div>
                        ) : null}

                        {(sub.debtBankSisa !== undefined || sub.debtLeasingSisa !== undefined || sub.debtOthersSisa !== undefined) && 
                         ((sub.debtBankSisa || 0) + (sub.debtLeasingSisa || 0) + (sub.debtOthersSisa || 0) > 0) ? (
                          <div className="sm:col-span-2 bg-red-50/75 p-2.5 rounded-lg border border-red-100 text-xs text-slate-700 space-y-1">
                            <strong className="text-red-800 text-[11px] block">Kewajiban di Pihak Lain:</strong>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[10px] text-slate-650">
                              {sub.debtBankSisa ? (
                                <div>• Bank: <strong>{formatRupiah(sub.debtBankSisa)}</strong> (Angs: {formatRupiah(sub.debtBankAngsuran || 0)})</div>
                              ) : null}
                              {sub.debtLeasingSisa ? (
                                <div>• Leasing/Kop: <strong>{formatRupiah(sub.debtLeasingSisa)}</strong> (Angs: {formatRupiah(sub.debtLeasingAngsuran || 0)})</div>
                              ) : null}
                              {sub.debtOthersSisa ? (
                                <div>• Lainnya/Kredit: <strong>{formatRupiah(sub.debtOthersSisa)}</strong> (Angs: {formatRupiah(sub.debtOthersAngsuran || 0)})</div>
                              ) : null}
                            </div>
                            <div className="text-[10px] font-bold text-red-900 border-t border-red-100/50 pt-1 flex justify-between mt-1 select-none font-mono">
                              <span>Total Sisa: {formatRupiah(sub.debtTotalSisa || 0)}</span>
                              <span>Total Angs: {formatRupiah(sub.debtTotalAngsuran || 0)}/bln</span>
                            </div>
                          </div>
                        ) : null}

                        {(sub.akadType === AkadType.MUDHARABAH || sub.akadType === AkadType.MUSYARAKAH) && (
                          <div className="sm:col-span-2 bg-emerald-50/70 p-2.5 rounded-lg border border-emerald-100 flex justify-between items-center text-emerald-900 mt-1">
                            <div>
                              <strong>Nisbah Bagi Hasil Usaha:</strong>
                              <p className="text-[10px] text-emerald-700">Koperasi {sub.nisbahKoperasi || 60}% : Anggota {sub.nisbahNasabah || 40}%</p>
                            </div>
                            <div className="text-right">
                              <strong>Estimasi Keuntungan:</strong>
                              <p className="text-emerald-800 font-mono font-bold text-xs">{formatRupiah(sub.proyeksiProfit || 0)} <span className="text-[9px] font-normal text-emerald-600">/bln</span></p>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Display Officer Notes if available */}
                      {sub.officerNotes && (
                        <div className="mt-2.5 pt-2 border-t border-slate-200 flex items-start gap-1.5 text-[11px] text-kossuma-green-800">
                          <CornerDownRight className="w-3.5 h-3.5 text-kossuma-gold-600 shrink-0 mt-0.5 animate-bounce" />
                          <div>
                            <strong>Catatan Komite KOSSUMA:</strong> {sub.officerNotes}
                            <span className="text-[9px] text-slate-400 block mt-0.5">Diedit terakhir: {formatDate(sub.updatedAt)}</span>
                          </div>
                        </div>
                      )}

                      {/* Download Form Button - Menu Unduh Form Pengajuan Pembiayaan */}
                      <div className="flex justify-end pt-3 border-t border-slate-150/70 mt-3">
                        <button
                          type="button"
                          onClick={() => handleDownloadFormPDF(sub)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-kossuma-green-600 to-emerald-600 hover:from-kossuma-green-700 hover:to-emerald-700 text-white font-extrabold text-[11px] rounded-xl shadow-md shadow-emerald-100 transition-all cursor-pointer hover:shadow-lg active:scale-[0.98]"
                        >
                          <FileDown className="w-4 h-4 shrink-0" />
                          <span>Unduh Form Pengajuan Pembiayaan (PDF)</span>
                        </button>
                      </div>
                    </div>

                    {/* Riwayat Aktivitas - Chronological status logs */}
                    <div className="bg-slate-50/50 rounded-2xl border border-slate-100 p-4 space-y-3 mt-3">
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-2 mb-1">
                        <h5 className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1.5 uppercase tracking-wider">
                          <History className="w-4 h-4 text-emerald-600 animate-spin-slow" style={{ animationDuration: '8s' }} />
                          Riwayat Aktivitas & Log Pengajuan
                        </h5>
                        <span className="text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-100 rounded px-1.5 py-0.5 font-bold uppercase font-sans select-none tracking-wider">
                          Kronologis
                        </span>
                      </div>

                      <div className="relative pl-4 border-l border-slate-200/80 ml-2 space-y-4 py-1">
                        {(() => {
                          const history = sub.statusHistory || [
                            {
                              status: SubmissionStatus.PENDING,
                              updatedAt: sub.createdAt,
                              note: 'Pengajuan dibuat secara online oleh pemohon.',
                              officerName: 'Sistem KOSSUMA'
                            },
                            ...(sub.status !== SubmissionStatus.PENDING ? [{
                              status: sub.status,
                              updatedAt: sub.updatedAt,
                              note: sub.officerNotes || `Status pengajuan diperbarui menjadi "${sub.status}".`,
                              officerName: 'Petugas KOSSUMA'
                            }] : [])
                          ];

                          return history.map((log, idx) => {
                            const isLast = idx === history.length - 1;
                            
                            // Determine colors and accents
                            let circleColor = 'border-slate-300 bg-white text-slate-500';
                            let statusLabel = log.status;

                            if (log.status === SubmissionStatus.PENDING) {
                              circleColor = 'border-amber-400 bg-amber-50 text-amber-700';
                            } else if (log.status === SubmissionStatus.SURVEY) {
                              circleColor = 'border-blue-400 bg-blue-50 text-blue-700';
                            } else if (log.status === SubmissionStatus.APPROVED) {
                              circleColor = 'border-emerald-500 bg-emerald-50 text-emerald-800';
                            } else if (log.status === SubmissionStatus.REJECTED) {
                              circleColor = 'border-red-400 bg-red-50 text-red-700';
                            }

                            return (
                              <div key={idx} className="relative text-xs">
                                {/* Chronological timeline dot indicator */}
                                <div className={`absolute -left-[23px] top-1 w-3.5 h-3.5 rounded-full border-2 ${circleColor} flex items-center justify-center`} />
                                
                                <div className="space-y-1">
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 leading-none">
                                    <span className="text-[11px] font-extrabold text-slate-800 font-sans flex items-center gap-1.5 uppercase tracking-wide">
                                      {statusLabel}
                                      {isLast && (
                                        <span className="px-1.5 py-0.5 text-[8px] bg-emerald-100 text-emerald-800 border border-emerald-200 rounded font-bold uppercase tracking-wider">
                                          Terbaru
                                        </span>
                                      )}
                                    </span>
                                    <span className="text-[9px] text-slate-400 font-mono font-medium">
                                      {formatDate(log.updatedAt)}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                                    {log.note}
                                  </p>
                                  {log.officerName && (
                                    <div className="text-[9px] text-slate-400 flex items-center gap-1 mt-0.5">
                                      <span className="font-sans">Oleh:</span>
                                      <strong className="text-slate-500 font-bold uppercase tracking-wider">{log.officerName}</strong>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>

                    {/* Admin Actions Panel */}
                    {activeOfficerMode && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="bg-kossuma-gold-50/50 p-4 border border-kossuma-gold-200/50 rounded-xl space-y-3 mt-2"
                      >
                        <h5 className="text-[11px] font-bold text-kossuma-gold-800 flex items-center gap-1.5 uppercase">
                          <Wrench className="w-3.5 h-3.5" />
                          Update Progress & Catatan Kelayakan
                        </h5>

                        <div className="flex flex-col sm:flex-row gap-3">
                          <div className="flex-1">
                            <input
                              type="text"
                              placeholder="Ketik catatan evaluasi (misal: Hasil survei oke, jaminan valid)..."
                              value={notesValue}
                              onChange={(e) => setActiveOfficerNotes({ ...activeOfficerNotes, [sub.id]: e.target.value })}
                              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none"
                            />
                          </div>

                          <div className="flex flex-wrap gap-1.5 shrink-0">
                            {[
                              { label: 'Survei', status: SubmissionStatus.SURVEY, bg: 'hover:bg-blue-600 bg-blue-500' },
                              { label: 'Setujui', status: SubmissionStatus.APPROVED, bg: 'hover:bg-emerald-600 bg-emerald-500' },
                              { label: 'Tolak', status: SubmissionStatus.REJECTED, bg: 'hover:bg-red-600 bg-red-500' }
                            ].map((btn) => (
                              <button
                                key={btn.label}
                                type="button"
                                onClick={() => {
                                  onUpdateStatus(sub.id, btn.status, notesValue || undefined);
                                  // Clear input on trigger
                                  setActiveOfficerNotes({ ...activeOfficerNotes, [sub.id]: '' });
                                }}
                                className={`px-2.5 py-1 text-[10px] font-bold text-white rounded cursor-pointer transition-colors ${btn.bg}`}
                              >
                                {btn.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
