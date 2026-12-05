/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  getDocs, 
  collection, 
  updateDoc,
  getDocFromServer,
  onSnapshot,
  query,
  where,
  limit
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { CooperativeFinancingSubmission, SubmissionStatus, Member, MemberRegistration, MemberRegistrationStatus } from '../types';
import { mockMembers } from '../data/mockMembers';

// Fallback checking to verify if Firebase is fully provisioned or running on placeholder values
export const isMockMode = !firebaseConfig.apiKey || firebaseConfig.apiKey.includes('DEVELOPMENT_PLACEHOLDER') || firebaseConfig.apiKey === '';

let _db: any = null;
let _auth: any = null;

if (!isMockMode) {
  try {
    const app = initializeApp(firebaseConfig);
    _db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    _auth = getAuth(app);
  } catch (err) {
    console.warn('Firebase initialization failed. Defaulting to local storage simulation.', err);
  }
}

export const db = _db;
export const auth = _auth;

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
  }
}

// Mandatory custom error handler matching Firebase Skill directives
function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Bootstrap DB with some seed members so that verification query works out-of-the-box in Firestore
 */
export async function seedInitialMembersIfRequired(): Promise<void> {
  if (isMockMode || !db) return;

  const path = 'members';
  try {
    // See if members are already populated
    const colRef = collection(db, path);
    const snap = await getDocs(colRef);
    if (snap.empty) {
      console.log('Seeding initial members to Firestore...');
      for (const m of mockMembers) {
        await setDoc(doc(db, path, m.id), m);
      }
    }
  } catch (error) {
    console.warn('Failed to seed initial members to Firestore', error);
  }
}

/**
 * Real-time Member Verification
 */
export async function verifyMemberInDb(searchValue: string, method: 'id' | 'nik'): Promise<Member | null> {
  const trimmed = searchValue.trim();
  
  if (isMockMode || !db) {
    // Local memory + localStorage registered members search
    const allLocalMembers = [...mockMembers, ...getLocalRegisteredMembers()];
    const found = allLocalMembers.find((m) => {
      if (method === 'id') {
        return m.id.toLowerCase() === trimmed.toLowerCase() || m.id.replace(/\./g, '').toLowerCase() === trimmed.replace(/\./g, '').toLowerCase();
      }
      return m.nik === trimmed;
    });
    return found || null;
  }

  const colPath = 'members';
  try {
    // If querying by exact ID (doc name)
    if (method === 'id') {
      const docRef = doc(db, colPath, trimmed);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data() as Member;
        return data.isActive ? data : null;
      }
    }

    // Otherwise, and for NIK, read all documents to filter
    const querySnapshot = await getDocs(collection(db, colPath));
    let matchedMember: Member | null = null;
    
    querySnapshot.forEach((doc) => {
      const m = doc.data() as Member;
      if (method === 'id') {
        if (m.id.toLowerCase() === trimmed.toLowerCase()) matchedMember = m;
      } else {
        if (m.nik === trimmed) matchedMember = m;
      }
    });

    if (matchedMember && (matchedMember as Member).isActive) {
      return matchedMember;
    }

    // Fallback to local mockMembers if not found in db
    const localFound = mockMembers.find((m) => {
      if (method === 'id') {
        return m.id.toLowerCase() === trimmed.toLowerCase() || m.id.replace(/\./g, '').toLowerCase() === trimmed.replace(/\./g, '').toLowerCase();
      }
      return m.nik === trimmed;
    });

    if (localFound) {
      // Upsert to firestore asynchronously so it is saved in the db
      const docRef = doc(db, colPath, localFound.id);
      await setDoc(docRef, localFound);
      return localFound;
    }

    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${colPath}/${trimmed}`);
    return null;
  }
}

/**
 * Helper to remove any undefined fields from an object, which Firestore rejects
 */
function removeUndefinedFields(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj !== 'object') return obj;
  
  const result: any = Array.isArray(obj) ? [] : {};
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (val !== undefined) {
      if (typeof val === 'object' && val !== null) {
        result[key] = removeUndefinedFields(val);
      } else {
        result[key] = val;
      }
    }
  }
  return result;
}

/**
 * Create a new Financing Submission
 */
export async function submitFinancingToDb(submission: CooperativeFinancingSubmission): Promise<void> {
  const path = 'submissions';
  
  const cleanedSubmission = removeUndefinedFields(submission);
  
  if (isMockMode || !db) {
    // LocalStorage fallback
    const existing = getLocalSubmissions();
    existing.unshift(cleanedSubmission);
    localStorage.setItem('kossuma_submissions', JSON.stringify(existing));
    return;
  }

  try {
    const docRef = doc(db, path, cleanedSubmission.id);
    await setDoc(docRef, cleanedSubmission);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${cleanedSubmission.id}`);
  }
}

/**
 * Fetch all Financing Submissions
 */
export async function getSubmissionsFromDb(): Promise<CooperativeFinancingSubmission[]> {
  const path = 'submissions';

  if (isMockMode || !db) {
    return getLocalSubmissions();
  }

  try {
    const querySnapshot = await getDocs(collection(db, path));
    const list: CooperativeFinancingSubmission[] = [];
    querySnapshot.forEach((snap) => {
      list.push(snap.data() as CooperativeFinancingSubmission);
    });
    // Sort descending by createdAt
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

/**
 * Subscribe to Financing Submissions changes in real-time
 */
export function subscribeSubmissions(
  onUpdate: (submissions: CooperativeFinancingSubmission[]) => void,
  onError: (error: any) => void
): () => void {
  const path = 'submissions';

  if (isMockMode || !db) {
    // Local memory/storage change verification loop for fluid simulation
    const interval = setInterval(() => {
      onUpdate(getLocalSubmissions().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    }, 1500);
    // Initial emission
    onUpdate(getLocalSubmissions().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    return () => clearInterval(interval);
  }

  try {
    const colRef = collection(db, path);
    const unsubscribe = onSnapshot(colRef, (snapshot) => {
      const list: CooperativeFinancingSubmission[] = [];
      snapshot.forEach((snap) => {
        list.push(snap.data() as CooperativeFinancingSubmission);
      });
      const sorted = list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(sorted);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
      onError(error);
    });
    return unsubscribe;
  } catch (error) {
    console.error('Snapshot subscription failure', error);
    onError(error);
    return () => {};
  }
}

/**
 * Update Status / Notes of a Submission
 */
export async function updateSubmissionInDb(
  id: string, 
  status: SubmissionStatus, 
  officerNotes?: string,
  officerName?: string
): Promise<void> {
  const path = 'submissions';
  const newHistoryEntry = {
    status,
    updatedAt: new Date().toISOString(),
    note: officerNotes || `Status pengajuan diperbarui menjadi "${status}".`,
    officerName: officerName || 'Petugas KOSSUMA'
  };

  if (isMockMode || !db) {
    const existing = getLocalSubmissions();
    const idx = existing.findIndex((s) => s.id === id);
    if (idx !== -1) {
      existing[idx].status = status;
      if (officerNotes !== undefined) existing[idx].officerNotes = officerNotes;
      existing[idx].updatedAt = new Date().toISOString();
      if (!existing[idx].statusHistory) {
        existing[idx].statusHistory = [
          {
            status: existing[idx].status || SubmissionStatus.PENDING,
            updatedAt: existing[idx].createdAt || new Date().toISOString(),
            note: 'Pengajuan dibuat secara online oleh pemohon.',
            officerName: 'Sistem KOSSUMA'
          }
        ];
      }
      existing[idx].statusHistory.push(newHistoryEntry);
      localStorage.setItem('kossuma_submissions', JSON.stringify(existing));
    }
    return;
  }

  try {
    const docRef = doc(db, path, id);
    const docSnap = await getDoc(docRef);
    let existingHistory: any[] = [];
    if (docSnap.exists()) {
      const data = docSnap.data() as CooperativeFinancingSubmission;
      if (data.statusHistory && Array.isArray(data.statusHistory)) {
        existingHistory = [...data.statusHistory];
      } else {
        existingHistory = [
          {
            status: SubmissionStatus.PENDING,
            updatedAt: data.createdAt || new Date().toISOString(),
            note: 'Pengajuan dibuat secara online oleh pemohon.',
            officerName: 'Sistem KOSSUMA'
          }
        ];
      }
    }
    existingHistory.push(newHistoryEntry);

    const updates: any = {
      status,
      updatedAt: new Date().toISOString(),
      statusHistory: existingHistory
    };
    if (officerNotes !== undefined) {
      updates.officerNotes = officerNotes;
    }
    await updateDoc(docRef, updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${path}/${id}`);
  }
}

// Local storage helpers
function getLocalSubmissions(): CooperativeFinancingSubmission[] {
  const raw = localStorage.getItem('kossuma_submissions');
  if (!raw) {
    // Seed initial empty state with a beautiful sample request so the list is initialized nicely
    const initialSample: CooperativeFinancingSubmission = {
      id: 'KSM-REQ-202606-102',
      memberId: 'KSM.2023.00481',
      nik: '3326150408850002',
      fullName: 'Hj. Siti Aminah',
      phone: '081234567890',
      address: 'Jl. Raya Kedungwuni No. 45, Capgawen',
      subdistrict: 'Kedungwuni',
      occupation: 'Pengrajin & Eksportir Batik',
      monthlyIncome: 18500000,
      otherIncome: 0,
      spouseIncome: 4500000,
      spouseName: 'H. Muhammad Fauzi',
      spousePhone: '081234567899',
      spouseOccupation: 'Pedesain Kain Batik / Desainer Motif',
      relativeName: 'Ahmad Mulyono (Adik Kandung)',
      relativePhone: '085890001234',
      householdExpenses: 6500000,
      akadType: 'Murabahah' as any,
      amountRequested: 35000000,
      tenorMonths: 18,
      monthlyRepayment: 2294444,
      purpose: 'Pembelian Kain Katun Primissima Premium 5 Roll & Bahan Pewarna Indigosol',
      collateralType: 'Sertifikat Tanah',
      collateralDetail: 'SHM No. 129 Pekalongan, Luas 120m2 an. Siti Aminah',
      status: SubmissionStatus.SURVEY,
      createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
      officerNotes: 'Dokumen agunan SHM lengkap. Tim survei kelayakan menjadwalkan kunjungan lapangan tgl 15 Juni.',
      statusHistory: [
        {
          status: SubmissionStatus.PENDING,
          updatedAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
          note: 'Pengajuan online diterima oleh sistem. Dokumen persyaratan awal lengkap.',
          officerName: 'Sistem KOSSUMA'
        },
        {
          status: SubmissionStatus.SURVEY,
          updatedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
          note: 'Berkas dialihkan ke tim surveyor kelayakan. Tim menjadwalkan survei lapangan dan wawancara usaha tingkat lanjut.',
          officerName: 'H. M. Yusuf (Pengelola)'
        }
      ]
    };
    localStorage.setItem('kossuma_submissions', JSON.stringify([initialSample]));
    return [initialSample];
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

// ==========================================
// NEW MEMBER REGISTRATION PERSISTENCE
// ==========================================

function getLocalRegisteredMembers(): Member[] {
  const raw = localStorage.getItem('kossuma_registered_members');
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function getLocalMemberRegistrations(): MemberRegistration[] {
  const raw = localStorage.getItem('kossuma_member_registrations');
  if (!raw) {
    const initialReg: MemberRegistration = {
      id: 'KSM-REG-202612-101',
      nik: '3326101507940008',
      fullName: 'Rizky Pratama Putra',
      birthPlace: 'Pekalongan',
      birthDate: '1994-07-15',
      gender: 'Laki-laki',
      maritalStatus: 'Menikah',
      phone: '085641239876',
      email: 'rizky.pratama@email.com',
      address: 'Jl. Pahlawan No. 18, Ds. Gejlig',
      subdistrict: 'Kajen',
      isEmployee: false,
      occupation: 'Pengusaha Konveksi Kaos & Sablon',
      workplaceName: 'UD Berkah Mandiri Konveksi',
      monthlyIncome: 9500000,
      simpananPokok: 100000,
      simpananWajib: 25000,
      simpananSukarela: 100000,
      totalInitialDeposit: 225000,
      paymentMethod: 'Transfer Bank Syariah',
      emergencyContactName: 'Siti Nurhaliza (Istri)',
      emergencyContactRelation: 'Istri',
      emergencyContactPhone: '085641239877',
      status: MemberRegistrationStatus.PENDING,
      createdAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    };
    localStorage.setItem('kossuma_member_registrations', JSON.stringify([initialReg]));
    return [initialReg];
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

/**
 * Check if NIK is already registered as an active member or pending registration
 */
export async function checkNikRegistrationAvailability(nik: string): Promise<{
  existsAsMember: boolean;
  existingMemberId?: string;
  existsAsRegistration: boolean;
  existingRegistration?: MemberRegistration;
}> {
  const trimmedNik = nik.trim();

  if (isMockMode || !db) {
    const allLocalMembers = [...mockMembers, ...getLocalRegisteredMembers()];
    const foundMember = allLocalMembers.find((m) => m.nik === trimmedNik);
    const localRegs = getLocalMemberRegistrations();
    const foundReg = localRegs.find((r) => r.nik === trimmedNik && r.status !== MemberRegistrationStatus.REJECTED);
    return {
      existsAsMember: !!foundMember,
      existingMemberId: foundMember?.id,
      existsAsRegistration: !!foundReg,
      existingRegistration: foundReg,
    };
  }

  try {
    const memberSnap = await getDocs(query(collection(db, 'members'), where('nik', '==', trimmedNik), limit(1)));
    let foundMember: Member | undefined;
    memberSnap.forEach((d) => {
      foundMember = d.data() as Member;
    });

    const regSnap = await getDocs(query(collection(db, 'member_registrations'), where('nik', '==', trimmedNik), limit(3)));
    let foundReg: MemberRegistration | undefined;
    regSnap.forEach((d) => {
      const r = d.data() as MemberRegistration;
      if (r.status !== MemberRegistrationStatus.REJECTED) {
        foundReg = r;
      }
    });

    return {
      existsAsMember: !!foundMember,
      existingMemberId: foundMember?.id,
      existsAsRegistration: !!foundReg,
      existingRegistration: foundReg,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'member_registrations');
    return { existsAsMember: false, existsAsRegistration: false };
  }
}

/**
 * Submit a new Member Registration to Firestore / LocalStorage
 */
export async function submitMemberRegistrationToDb(registration: MemberRegistration): Promise<void> {
  const path = 'member_registrations';
  const cleaned = removeUndefinedFields(registration);

  if (isMockMode || !db) {
    const existing = getLocalMemberRegistrations();
    existing.unshift(cleaned);
    localStorage.setItem('kossuma_member_registrations', JSON.stringify(existing));
    return;
  }

  try {
    const docRef = doc(db, path, cleaned.id);
    await setDoc(docRef, cleaned);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${cleaned.id}`);
  }
}

/**
 * Subscribe to Member Registrations in real-time
 */
export function subscribeMemberRegistrations(
  onUpdate: (registrations: MemberRegistration[]) => void,
  onError: (error: any) => void
): () => void {
  const path = 'member_registrations';

  if (isMockMode || !db) {
    const emit = () => {
      const sorted = getLocalMemberRegistrations().sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      onUpdate(sorted);
    };
    const interval = setInterval(emit, 1500);
    emit();
    return () => clearInterval(interval);
  }

  try {
    const q = query(collection(db, path), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: MemberRegistration[] = [];
        snapshot.forEach((snap) => {
          list.push(snap.data() as MemberRegistration);
        });
        const sorted = list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        onUpdate(sorted);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
        onError(error);
      }
    );
    return unsubscribe;
  } catch (error) {
    console.error('Member registration subscription failure', error);
    onError(error);
    return () => {};
  }
}

/**
 * Fetch Member Registrations (one-time)
 */
export async function getMemberRegistrationsFromDb(): Promise<MemberRegistration[]> {
  const path = 'member_registrations';
  if (isMockMode || !db) {
    return getLocalMemberRegistrations().sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const list: MemberRegistration[] = [];
    snap.forEach((d) => list.push(d.data() as MemberRegistration));
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

/**
 * Officer Action: Approve a Member Registration & Activate as an Official KOSSUMA Member
 */
export async function approveMemberRegistrationInDb(
  registration: MemberRegistration,
  officerName: string,
  officerNotes?: string
): Promise<string> {
  const year = new Date().getFullYear();
  const randomSeq = String(Math.floor(10000 + Math.random() * 89999));
  const newMemberId = `KSM.${year}.${randomSeq}`;
  const nowIso = new Date().toISOString();

  const newMember: Member = {
    id: newMemberId,
    nik: registration.nik,
    name: registration.fullName,
    phone: registration.phone,
    address: registration.address,
    subdistrict: registration.subdistrict,
    occupation: registration.occupation,
    monthlyIncome: registration.monthlyIncome,
    savingsSukarela: registration.simpananSukarela || 0,
    joinedAt: nowIso.split('T')[0],
    isActive: true,
  };

  const noteText =
    officerNotes ||
    `Pendaftaran disetujui dan keanggotaan diaktifkan oleh ${officerName}. Nomor Anggota resmi: ${newMemberId}.`;

  if (isMockMode || !db) {
    // Save member locally
    const localMembers = getLocalRegisteredMembers();
    localMembers.push(newMember);
    localStorage.setItem('kossuma_registered_members', JSON.stringify(localMembers));

    // Update registration locally
    const regs = getLocalMemberRegistrations();
    const idx = regs.findIndex((r) => r.id === registration.id);
    if (idx !== -1) {
      regs[idx].status = MemberRegistrationStatus.APPROVED;
      regs[idx].assignedMemberId = newMemberId;
      regs[idx].officerNotes = noteText;
      regs[idx].updatedAt = nowIso;
      localStorage.setItem('kossuma_member_registrations', JSON.stringify(regs));
    }
    return newMemberId;
  }

  try {
    // 1. Create active member in members collection
    await setDoc(doc(db, 'members', newMemberId), newMember);

    // 2. Update registration record
    await updateDoc(doc(db, 'member_registrations', registration.id), {
      status: MemberRegistrationStatus.APPROVED,
      assignedMemberId: newMemberId,
      officerNotes: noteText,
      updatedAt: nowIso,
    });

    return newMemberId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `member_registrations/${registration.id}`);
    return newMemberId;
  }
}

/**
 * Officer Action: Reject a Member Registration
 */
export async function rejectMemberRegistrationInDb(
  registrationId: string,
  officerName: string,
  officerNotes?: string
): Promise<void> {
  const nowIso = new Date().toISOString();
  const noteText =
    officerNotes || `Pendaftaran belum dapat disetujui oleh ${officerName}. Silakan periksa kembali kelengkapan berkas KTP.`;

  if (isMockMode || !db) {
    const regs = getLocalMemberRegistrations();
    const idx = regs.findIndex((r) => r.id === registrationId);
    if (idx !== -1) {
      regs[idx].status = MemberRegistrationStatus.REJECTED;
      regs[idx].officerNotes = noteText;
      regs[idx].updatedAt = nowIso;
      localStorage.setItem('kossuma_member_registrations', JSON.stringify(regs));
    }
    return;
  }

  try {
    await updateDoc(doc(db, 'member_registrations', registrationId), {
      status: MemberRegistrationStatus.REJECTED,
      officerNotes: noteText,
      updatedAt: nowIso,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `member_registrations/${registrationId}`);
  }
}

// Test connectivity on boot in background if DB is ready
if (!isMockMode && db) {
  (async () => {
    try {
      await getDocFromServer(doc(db, 'members', 'connection-test'));
    } catch (e) {
      console.log('Firebase offline check: using cached / local operations');
    }
  })();
}
