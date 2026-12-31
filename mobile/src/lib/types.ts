export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'APPLICANT';

export type ApplicationStatus =
  | 'PENDING'
  | 'DOCUMENTS_COLLECTED'
  | 'SUBMITTED'
  | 'OFFER_RECEIVED'
  | 'VISA_PROCESSING'
  | 'VISA_APPROVED'
  | 'REJECTED'
  | 'CANCELLED';

export type DocumentStatus = 'PENDING' | 'RECEIVED' | 'VERIFIED' | 'REJECTED';

export interface AuthUser {
  sub: string;
  role: Role;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: AuthUser;
}

export interface PagedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Applicant {
  id: string;
  passportNumber: string;
  firstName: string;
  lastName: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  nationality: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  passportExpiryDate: string | null;
  sponsor: string | null;
  bankOpenDate: string | null;
  bankIssueDate: string | null;
  bankMaturity: string | null;
  fundUsd: string | null;
  referencePerson: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentItem {
  id: string;
  applicantId: string;
  documentType: string;
  status: DocumentStatus;
  receivedDate: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Area {
  id: string;
  name: string;
  province: string | null;
  country: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Program {
  id: string;
  name: string;
  description: string | null;
  visaType: string | null;
  duration: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Major {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Intake {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface University {
  id: string;
  name: string;
  areaId: string;
  area?: Area | null;
  website: string | null;
  description: string | null;
  isActive: boolean;
  programs?: Program[];
  createdAt: string;
  updatedAt: string;
}

export interface NamedRef {
  id: string;
  name: string;
  province?: string | null;
  country?: string | null;
  visaType?: string | null;
  duration?: string | null;
  area?: NamedRef | null;
}

export interface ApplicationItem {
  id: string;
  applicationId: string;
  applicantId: string;
  universityId: string;
  programId: string;
  majorId: string;
  intakeId: string;
  status: ApplicationStatus;
  applicationDate: string | null;
  notes: string | null;
  applicant?: Pick<Applicant, 'id' | 'firstName' | 'lastName' | 'passportNumber'> | null;
  university?: NamedRef | null;
  program?: NamedRef | null;
  major?: NamedRef | null;
  intake?: NamedRef | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totals: {
    applicants: number;
    applications: number;
    universities: number;
    programs: number;
    majors: number;
    areas: number;
    pendingDocuments: number;
    intakes: number;
  };
  applicationsByStatus: { status: string; count: number }[];
  documentsByStatus: { status: string; count: number }[];
  recentApplications: {
    id: string;
    applicationId: string;
    status: ApplicationStatus;
    createdAt: string;
    applicantId: string;
    firstName: string;
    lastName: string | null;
    university: string;
  }[];
  passportsExpiring: {
    id: string;
    firstName: string;
    lastName: string | null;
    passportNumber: string;
    date: string;
  }[];
  bankMaturing: {
    id: string;
    firstName: string;
    lastName: string | null;
    passportNumber: string;
    date: string;
  }[];
  incompleteApplicants: {
    id: string;
    firstName: string;
    lastName: string | null;
  }[];
  applicantsOverTime: { thisMonth: number; lastMonth: number };
  applicationsByIntake: { intake: string; count: number }[];
  documentCompletion: {
    applicantsWithPendingDocs: number;
    applicantsWithCompletedDocs: number;
  };
  topUniversities: { name: string; count: number }[];
  topPrograms: { name: string; count: number }[];
  applicantDistributionByCountry: { country: string; count: number }[];
  recentlyUpdatedApplicants: {
    id: string;
    firstName: string;
    lastName: string | null;
    updatedAt: string;
  }[];
  inactiveMasterData: {
    inactiveUniversities: number;
    inactivePrograms: number;
    inactiveIntakes: number;
  };
}
