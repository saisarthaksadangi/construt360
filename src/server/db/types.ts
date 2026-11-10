// ==============================================================================
// CONSTRUCT360 DATABASE MODEL TYPES
// ==============================================================================

export interface DbCompany {
  id: string;
  code: string;
  legalName: string;
  tradeName?: string;
  taxId?: string;
  registrationNumber?: string;
  currency: string;
  email: string;
  phone?: string;
  website?: string;
  timezone: string;
  settings: Record<string, unknown>;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbBranch {
  id: string;
  companyId: string;
  code: string;
  name: string;
  email?: string;
  phone?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  isHeadquarters: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbUser {
  id: string;
  email: string;
  phoneNumber?: string;
  passwordHash: string;
  fullName: string;
  avatarUrl?: string;
  isActive: boolean;
  isEmailVerified: boolean;
  mfaEnabled: boolean;
  mfaSecret?: string;
  lastLoginAt?: Date;
  lastLoginIp?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbUserCompanyMembership {
  id: string;
  userId: string;
  companyId: string;
  defaultBranchId?: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbUserSession {
  id: string;
  userId: string;
  refreshTokenHash: string;
  ipAddress?: string;
  userAgent?: string;
  deviceId?: string;
  expiresAt: Date;
  revokedAt?: Date;
  createdAt: Date;
}

export interface DbRole {
  id: string;
  companyId?: string | null;
  name: string;
  slug: string;
  description?: string;
  isSystemRole: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbPermission {
  id: string;
  category: string;
  action: "View" | "Create" | "Update" | "Delete" | "Approve" | "Export" | "Manage";
  resource: string;
  code: string; // e.g. "attendance:approve", "companies:manage"
  description?: string;
  createdAt: Date;
}

export interface DbRolePermission {
  roleId: string;
  permissionId: string;
  createdAt: Date;
}

export interface DbUserRole {
  id: string;
  companyId: string;
  userId: string;
  roleId: string;
  projectId?: string | null;
  createdAt: Date;
}

export interface DbAuditLog {
  id: string;
  companyId?: string | null;
  actorUserId?: string | null;
  action: string;
  tableName: string;
  recordId?: string | null;
  oldData?: Record<string, unknown> | null;
  newData?: Record<string, unknown> | null;
  changedFields?: string[];
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: Date;
}

export interface DbNotification {
  id: string;
  companyId: string;
  userId: string;
  title: string;
  message: string;
  channel: "IN_APP" | "EMAIL" | "SMS" | "PUSH";
  category?: "GENERAL" | "ANNOUNCEMENT" | "DOCUMENT_APPROVAL" | "APPROVAL_REMINDER" | "ATTENDANCE" | "MATERIAL_ALERT" | "PAYMENT_REMINDER";
  entityType?: string;
  entityId?: string;
  isRead: boolean;
  readAt?: Date | null;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

export interface DbDocument {
  id: string;
  companyId: string;
  projectId?: string | null;
  siteId?: string | null;
  category: string;
  documentCode: string;
  title: string;
  description?: string;
  currentVersion: number;
  storageProvider: string;
  storageKey: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  checksumSha256: string;
  uploadedById: string;
  tags?: string[];
  entityType?: "EMPLOYEE" | "CONTRACTOR" | "SUPPLIER" | "PURCHASE_ORDER" | "INVOICE";
  entityId?: string | null;
  expiresAt?: Date | null;
  approvalStatus?: "PENDING" | "APPROVED" | "REJECTED";
  approvedById?: string | null;
  approvedAt?: Date | null;
  archivedAt?: Date | null;
  uploadStatus?: "PENDING_UPLOAD" | "READY";
  drawingNumber?: string | null;
  revision?: string | null;
  issueDate?: Date | null;
  supersedesDocumentId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbDocumentVersion {
  id: string;
  documentId: string;
  versionNumber: number;
  storageKey: string;
  fileName: string;
  fileSizeBytes: number;
  checksumSha256: string;
  changeSummary?: string;
  uploadedById: string;
  createdAt: Date;
  mimeType?: string;
  uploadStatus?: "PENDING_UPLOAD" | "READY";
}

export interface DbDocumentDownload {
  id: string; companyId: string; documentId: string; versionNumber: number; userId: string;
  downloadedAt: Date; ipAddress?: string;
}
export interface DbNotificationPreference {
  id: string; companyId: string; userId: string;
  categories: Record<string, { inApp: boolean; email: boolean; push: boolean }>;
  updatedAt: Date;
}

export interface DbPasswordResetToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date | null;
  createdAt: Date;
}

export interface DbUserInvitation {
  id: string;
  email: string;
  companyId: string;
  roleId: string;
  tokenHash: string;
  invitedByUserId: string;
  expiresAt: Date;
  acceptedAt?: Date | null;
  createdAt: Date;
}

// ==============================================================================
// GEOSPATIAL & SITE DOMAIN TYPES
// ==============================================================================

export type SiteStatusType =
  | "PREPARATION"
  | "ACTIVE_CONSTRUCTION"
  | "FINISHING"
  | "HANDOVER"
  | "MAINTENANCE"
  | "CLOSED";

export type GeofenceShapeType = "CIRCULAR" | "POLYGON";
export type AssigneeWorkerType = "EMPLOYEE" | "LABOURER" | "CONTRACTOR";

export interface DbProject {
  id: string;
  companyId: string;
  branchId: string;
  projectCode: string;
  name: string;
  description?: string;
  clientName: string;
  clientContactPerson?: string;
  clientEmail?: string;
  clientPhone?: string;
  projectManagerId?: string;
  contractValue: number;
  budget: number;
  status: "PLANNING" | "ACTIVE" | "ON_HOLD" | "COMPLETED" | "ARCHIVED";
  healthStatus?: "ON_TRACK" | "AT_RISK" | "DELAYED";
  startDate: Date;
  plannedEndDate: Date;
  actualStartDate?: Date;
  actualEndDate?: Date;
  assignedSiteIds?: string[];
  assignedEmployeeIds?: string[];
  assignedLabourerIds?: string[];
  overallProgressPercent?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbSite {
  id: string;
  companyId: string;
  projectId: string;
  siteCode: string;
  name: string;
  description?: string;
  siteEngineerId?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  status: SiteStatusType;
  latitude: number;
  longitude: number;
  radiusMeters: number; // Configured radius coming strictly from database
  maxAccuracyMeters: number; // Maximum acceptable GPS accuracy threshold
  createdAt: Date;
  updatedAt: Date;
}

export interface DbSiteGeofence {
  id: string;
  companyId: string;
  siteId: string;
  name: string;
  geofenceType: GeofenceShapeType;
  centerLatitude?: number | null;
  centerLongitude?: number | null;
  radiusMeters: number;
  polygonCoordinates?: [number, number][]; // [lat, lng] array
  isActive: boolean;
  metadata: {
    maxAccuracyMeters?: number;
    gracePeriodMinutes?: number;
    requireSelfie?: boolean;
    requireQr?: boolean;
    qrSecret?: string;
    [key: string]: unknown;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface DbSiteGeofenceHistory {
  id: string;
  companyId: string;
  siteId: string;
  geofenceId: string;
  changedByUserId: string;
  oldRadiusMeters: number;
  newRadiusMeters: number;
  oldCenterLatitude?: number | null;
  newCenterLatitude?: number | null;
  oldCenterLongitude?: number | null;
  newCenterLongitude?: number | null;
  reason: string;
  timestamp: Date;
}

export interface DbSiteAssignment {
  id: string;
  companyId: string;
  siteId: string;
  assigneeType: AssigneeWorkerType;
  employeeId?: string | null;
  labourerId?: string | null;
  contractorId?: string | null;
  roleOnSite?: string | null;
  assignedFrom: Date;
  assignedTo?: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Equipment register and operating records. These are company scoped and are
// persisted through the application DataStore repository layer.
export type EquipmentCategory = "Excavators" | "JCB machines" | "Cranes" | "Dump trucks" | "Concrete mixers" | "Concrete pumps" | "Rollers" | "Generators" | "Compressors" | "Forklifts" | "Scaffolding" | "Power tools" | "Company vehicles";
export interface DbEquipmentAsset {
  id: string; companyId: string; assetCode: string; name: string; category: EquipmentCategory;
  manufacturer?: string; model?: string; serialNumber?: string; purchaseDate?: Date; purchaseValue: number;
  ownershipType: "OWNED" | "RENTED" | "LEASED"; rentalVendor?: string; rentalRate?: number;
  projectId?: string; siteId?: string; location: string; condition: "EXCELLENT" | "GOOD" | "FAIR" | "POOR";
  status: "AVAILABLE" | "IN_USE" | "MAINTENANCE" | "BREAKDOWN" | "RETIRED";
  operatorName?: string; currentMeter: number; meterUnit: "HOURS" | "KM"; insuranceExpiry?: Date;
  registrationExpiry?: Date; createdAt: Date; updatedAt: Date;
}
export interface DbEquipmentRecord {
  id: string; companyId: string; equipmentId: string;
  type: "HOURS" | "FUEL" | "TRANSFER" | "BREAKDOWN" | "MAINTENANCE_REQUEST" | "MAINTENANCE" | "MAINTENANCE_SCHEDULE" | "RENTAL";
  date: Date; projectId?: string; siteId?: string; operatorName?: string; meter?: number;
  quantity?: number; amount?: number; vendor?: string; description: string;
  maintenanceType?: "PREVENTIVE" | "CORRECTIVE"; approvalStatus?: "PENDING" | "APPROVED" | "REJECTED";
  createdById: string; createdAt: Date;
}

export type SiteOperationType = "DPR" | "DIARY" | "INSPECTION" | "SAFETY" | "QUALITY";
export type SiteOperationApproval = "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED";
export interface DbSiteOperation {
  id: string; companyId: string; projectId: string; siteId: string; type: SiteOperationType;
  title: string; occurredAt: Date; detail: Record<string, unknown>; status: SiteOperationApproval;
  assignedToId?: string; createdById: string; createdAt: Date; updatedAt: Date;
  approvedById?: string; approvedAt?: Date;
}

// ==============================================================================
// SHIFTS & WORKFORCE TYPES
// ==============================================================================

export interface DbShift {
  id: string;
  companyId: string;
  code: string;
  name: string;
  startTime: string; // HH:mm:ss format
  endTime: string;   // HH:mm:ss format
  gracePeriodMinutes: number;
  breakDurationMinutes: number;
  halfDayThresholdMinutes: number;
  fullDayThresholdMinutes: number;
  isNightShift: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbShiftRoster {
  id: string;
  companyId: string;
  siteId: string;
  shiftId: string;
  assigneeType: AssigneeWorkerType;
  employeeId?: string | null;
  labourerId?: string | null;
  rosterDate: string; // YYYY-MM-DD
  isOffDay: boolean;
  createdAt: Date;
}

export type EmploymentType =
  | "PERMANENT"
  | "TEMPORARY"
  | "CONTRACTUAL"
  | "PROBATION"
  | "INTERN";

export type LabourTradeType =
  | "MASON"
  | "CARPENTER"
  | "BAR_BENDER"
  | "ELECTRICIAN"
  | "PLUMBER"
  | "PAINTER"
  | "WELDER"
  | "SCAFFOLDER"
  | "EQUIPMENT_OPERATOR"
  | "SURVEY_HELPER"
  | "GENERAL_HELPER"
  | "OTHER";

export type ContractorTypeEnum =
  | "GENERAL"
  | "CIVIL_WORKS"
  | "ELECTRICAL"
  | "PLUMBING"
  | "HVAC"
  | "REBAR"
  | "MASONRY"
  | "LABOUR_SUPPLY";

export interface DbDepartment {
  id: string;
  companyId: string;
  code: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbDesignation {
  id: string;
  companyId: string;
  title: string;
  level: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbEmployee {
  id: string;
  companyId: string;
  branchId?: string | null;
  userId?: string | null;
  departmentId?: string | null;
  designationId?: string | null;
  reportingManagerId?: string | null;
  assignedProjectId?: string | null;
  assignedSiteId?: string | null;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone: string;
  employmentType: EmploymentType;
  status: "ACTIVE" | "PROBATION" | "ON_NOTICE" | "TERMINATED" | "RESIGNED";
  joiningDate: Date;
  exitDate?: Date | null;
  dateOfBirth?: Date | null;
  gender?: string | null;
  maritalStatus?: string | null;
  bloodGroup?: string | null;
  nationality?: string | null;
  address?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  emergencyContactRelation?: string | null;
  panNumber?: string | null;
  aadhaarNumber?: string | null;
  bankAccountNumber?: string | null;
  bankIfsc?: string | null;
  bankName?: string | null;
  photoUrl?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbEmployeeDocument {
  id: string;
  companyId: string;
  employeeId: string;
  documentType:
    | "ID_PROOF"
    | "ADDRESS_PROOF"
    | "ACADEMIC"
    | "EMPLOYMENT_CONTRACT"
    | "RESUME"
    | "CERTIFICATION";
  title: string;
  fileName: string;
  fileUrl: string;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  verifiedByUserId?: string | null;
  verifiedAt?: Date | null;
  rejectionReason?: string | null;
  createdAt: Date;
}

export interface DbEmployeeHistory {
  id: string;
  companyId: string;
  employeeId: string;
  eventType:
    | "JOINED"
    | "PROMOTION"
    | "DESIGNATION_CHANGE"
    | "DEPARTMENT_TRANSFER"
    | "SITE_TRANSFER"
    | "SALARY_REVISION"
    | "STATUS_CHANGE";
  description: string;
  changedByUserId: string;
  oldValue?: string | null;
  newValue?: string | null;
  effectiveDate: Date;
  createdAt: Date;
}

export interface DbSalaryStructure {
  id: string;
  companyId: string;
  employeeId: string;
  baseSalary: number;
  hra: number;
  conveyanceAllowance: number;
  siteAllowance: number;
  specialAllowance: number;
  pfEmployeePercent: number;
  esiEmployeePercent: number;
  professionalTax: number;
  effectiveFrom: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbLabourer {
  id: string;
  companyId: string;
  contractorId?: string | null;
  labourerCode: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  skillLevel: "UNSKILLED" | "SEMI_SKILLED" | "SKILLED" | "HIGHLY_SKILLED";
  primaryTrade: LabourTradeType;
  dailyWageRate: number;
  hourlyWageRate: number;
  pieceRateWage: number;
  groupName?: string | null;
  availabilityStatus: "AVAILABLE" | "ON_SITE" | "ON_LEAVE" | "INACTIVE";
  currentProjectId?: string | null;
  currentSiteId?: string | null;
  emergencyPhone?: string | null;
  idProofType?: string | null;
  idProofNumber?: string | null;
  photoUrl?: string | null;
  biometricEnrolled: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbLabourWageAdvance {
  id: string;
  companyId: string;
  labourerId: string;
  amount: number;
  requestDate: Date;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "DEDUCTED";
  approvedByUserId?: string | null;
  approvedAt?: Date | null;
  deductedFromDate?: Date | null;
  createdAt: Date;
}

export interface DbLabourTransfer {
  id: string;
  companyId: string;
  labourerId: string;
  fromSiteId: string;
  toSiteId: string;
  transferDate: Date;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  approvedByUserId?: string | null;
  approvedAt?: Date | null;
  createdAt: Date;
}

export interface DbContractor {
  id: string;
  companyId: string;
  contractorCode: string;
  businessName: string;
  contractorType: ContractorTypeEnum;
  contactPerson: string;
  email?: string | null;
  phone: string;
  taxId?: string | null;
  panNumber?: string | null;
  address?: string | null;
  rating: number;
  contractValidFrom: Date;
  contractValidTo: Date;
  contractRates: Record<string, number>;
  agreementDocUrl?: string | null;
  allocatedProjectIds: string[];
  allocatedSiteIds: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbContractorBill {
  id: string;
  companyId: string;
  contractorId: string;
  billNumber: string;
  projectId?: string | null;
  siteId?: string | null;
  periodStartDate: Date;
  periodEndDate: Date;
  mandaysCount: number;
  grossAmount: number;
  deductionsAmount: number;
  netPayable: number;
  paidAmount: number;
  status:
    | "SUBMITTED"
    | "UNDER_REVIEW"
    | "APPROVED"
    | "REJECTED"
    | "PAID"
    | "PARTIALLY_PAID";
  submittedDate: Date;
  approvedByUserId?: string | null;
  approvedAt?: Date | null;
  notes?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbContractorPayment {
  id: string;
  companyId: string;
  contractorId: string;
  billId: string;
  amount: number;
  paymentDate: Date;
  paymentMode: "BANK_TRANSFER" | "CHEQUE" | "UPI" | "CASH";
  referenceNumber?: string | null;
  notes?: string | null;
  createdAt: Date;
}

export interface DbLeaveType {
  id: string;
  companyId: string;
  code: string;
  name: string;
  annualDaysAllowed: number;
  isCarryForward: boolean;
  createdAt: Date;
}

export interface DbLeaveBalance {
  id: string;
  companyId: string;
  employeeId: string;
  leaveTypeId: string;
  year: number;
  allocatedDays: number;
  usedDays: number;
  pendingDays: number;
}

export interface DbLeaveRequest {
  id: string;
  companyId: string;
  employeeId: string;
  leaveTypeId: string;
  startDate: Date;
  endDate: Date;
  daysCount: number;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  approvedByUserId?: string | null;
  approvedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbCompanyAnnouncement {
  id: string;
  companyId: string;
  title: string;
  content: string;
  priority: "NORMAL" | "HIGH" | "URGENT";
  category: string;
  publishedAt: Date;
  authorName: string;
  scopeType?: "COMPANY" | "PROJECT" | "SITE";
  projectId?: string | null;
  siteId?: string | null;
  authorUserId?: string;
  createdAt?: Date;
}

// ==============================================================================
// ATTENDANCE & TELEMETRY AUDIT TYPES
// ==============================================================================

export type AttendanceSessionStatus =
  | "PRESENT"
  | "HALF_DAY"
  | "ABSENT"
  | "OVERTIME"
  | "ON_LEAVE"
  | "REGULARIZED";

export type AttendanceVerificationStatus =
  | "VERIFIED"
  | "FLAGGED"
  | "REJECTED"
  | "REQUIRES_APPROVAL";

export type AttendanceEventType =
  | "CLOCK_IN"
  | "CLOCK_OUT"
  | "BREAK_START"
  | "BREAK_END"
  | "SITE_TRANSFER";

export type PunchSource =
  | "MOBILE_APP"
  | "KIOSK_FACIAL"
  | "BIOMETRIC_DEVICE"
  | "SUPERVISOR_PORTAL"
  | "AUTO_CHECKOUT";

export type VerificationMethod =
  | "GEOFENCE_ONLY"
  | "FACE_RECOGNITION"
  | "BIOMETRIC_FINGERPRINT"
  | "QR_CODE_SCAN"
  | "SUPERVISOR_OVERRIDE";

export interface DbAttendanceSession {
  id: string;
  companyId: string;
  projectId: string;
  siteId: string;
  shiftId?: string | null;
  workerType: "EMPLOYEE" | "LABOURER";
  employeeId?: string | null;
  labourerId?: string | null;
  sessionDate: string; // YYYY-MM-DD
  firstClockIn?: Date | null;
  lastClockOut?: Date | null;
  totalDurationMinutes: number;
  regularMinutes: number;
  overtimeMinutes: number;
  breakDurationMinutes: number;
  status: AttendanceSessionStatus;
  verificationStatus: AttendanceVerificationStatus;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  approvedById?: string | null;
  approvedAt?: Date | null;
  remarks?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbAttendanceEvent {
  id: string;
  companyId: string;
  sessionId: string;
  projectId: string;
  siteId: string;
  geofenceId?: string | null;
  workerType: "EMPLOYEE" | "LABOURER";
  employeeId?: string | null;
  labourerId?: string | null;
  eventType: AttendanceEventType;
  eventTimestamp: Date;
  serverTimestamp: Date;
  source: PunchSource;
  verificationMethod: VerificationMethod;
  verificationResult: "PASSED" | "FAILED" | "FLAGGED_ACCURACY" | "FLAGGED_OUTSIDE";
  latitude: number;
  longitude: number;
  gpsAccuracyMeters: number;
  calculatedDistanceMeters: number;
  configuredRadiusSnapshotMeters: number;
  isInsideGeofence: boolean;
  isMockLocation: boolean;
  photoUrl?: string | null;
  qrCodeHash?: string | null;
  deviceId?: string | null;
  deviceModel?: string | null;
  appVersion?: string | null;
  osVersion?: string | null;
  ipAddress?: string | null;
  batteryLevelPct?: number | null;
  notes?: string | null;
  idempotencyKey?: string | null;
  createdAt: Date;
}

export interface DbLocationEvent {
  id: string;
  companyId: string;
  attendanceEventId?: string | null;
  projectId: string;
  siteId: string;
  workerType: "EMPLOYEE" | "LABOURER";
  employeeId?: string | null;
  labourerId?: string | null;
  recordedAt: Date;
  serverTimestamp: Date;
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  speedMps?: number | null;
  headingDegrees?: number | null;
  altitudeMeters?: number | null;
  isMockLocation: boolean;
  createdAt: Date;
}

export interface DbAttendanceApproval {
  id: string;
  companyId: string;
  sessionId: string;
  approverUserId: string;
  approvalTier: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  comments?: string | null;
  ipAddress?: string | null;
  digitalSignatureHash?: string | null;
  actionTimestamp: Date;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

// ----------------------------------------------------------------------------
// PROJECT MANAGEMENT & PLANNING EXTENSIONS
// ----------------------------------------------------------------------------

export type ProjectDocumentType =
  | "CONTRACT"
  | "ARCHITECTURAL_DRAWING"
  | "STRUCTURAL_DESIGN"
  | "BOQ"
  | "SITE_PERMIT"
  | "SAFETY_PLAN"
  | "PROGRESS_REPORT"
  | "OTHER";

export interface DbProjectDocument {
  id: string;
  companyId: string;
  projectId: string;
  documentType: ProjectDocumentType;
  title: string;
  fileName: string;
  fileUrl: string;
  fileSizeBytes?: number;
  version?: string;
  uploadedByUserId: string;
  createdAt: Date;
}

export interface DbProjectHistory {
  id: string;
  companyId: string;
  projectId: string;
  eventType:
    | "PROJECT_CREATED"
    | "STATUS_CHANGE"
    | "BUDGET_REVISED"
    | "MANAGER_ASSIGNED"
    | "SCHEDULE_REVISED"
    | "MILESTONE_ACHIEVED"
    | "SITE_ASSIGNED"
    | "WORKFORCE_ASSIGNED";
  description: string;
  changedByUserId: string;
  oldValue?: string;
  newValue?: string;
  effectiveDate: Date;
  createdAt: Date;
}

export interface DbWbsNode {
  id: string;
  companyId: string;
  projectId: string;
  wbsCode: string; // e.g. "1.0", "1.1", "2.0"
  name: string;
  description?: string;
  parentWbsId?: string;
  orderIndex: number;
  createdAt: Date;
}

export type TaskPriorityType = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type TaskStatusType = "NOT_STARTED" | "IN_PROGRESS" | "UNDER_REVIEW" | "COMPLETED" | "BLOCKED";

export interface DbProjectTask {
  id: string;
  companyId: string;
  projectId: string;
  wbsNodeId?: string;
  parentTaskId?: string;
  taskCode: string; // e.g. "TSK-001"
  title: string;
  description?: string;
  priority: TaskPriorityType;
  status: TaskStatusType;
  completionPercent: number; // 0 to 100
  isMilestone: boolean;
  milestoneTitle?: string;
  plannedStartDate: Date;
  plannedEndDate: Date;
  actualStartDate?: Date;
  actualEndDate?: Date;
  assignedEmployeeIds: string[];
  assignedContractorId?: string;
  siteId?: string;
  plannedManHours?: number;
  actualManHours?: number;
  createdAt: Date;
  updatedAt: Date;
}

export type DependencyType = "FINISH_TO_START" | "START_TO_START" | "FINISH_TO_FINISH" | "START_TO_FINISH";

export interface DbTaskDependency {
  id: string;
  companyId: string;
  projectId: string;
  taskId: string; // Successor
  predecessorTaskId: string; // Predecessor
  dependencyType: DependencyType;
  lagDays: number;
  createdAt: Date;
}

export type MeasurementUnitType = "CUM" | "SQM" | "MT" | "RMT" | "NOS" | "LTR" | "BAGS";
export type ProgressActivityStatus = "PLANNED" | "IN_EXECUTION" | "COMPLETED";

export interface DbConstructionProgressActivity {
  id: string;
  companyId: string;
  projectId: string;
  taskId?: string;
  siteId: string;
  activityCode: string; // e.g. "ACT-CONC-01"
  activityName: string; // e.g. "M35 Grade Concrete Pouring - Podium"
  trade: string; // "CONCRETE", "STEEL", "MASONRY", etc.
  measurementUnit: MeasurementUnitType;
  plannedQuantity: number;
  actualQuantityExecuted: number;
  ratePerUnit: number;
  status: ProgressActivityStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type ProgressVerificationStatus = "PENDING" | "VERIFIED" | "REJECTED" | "DISCREPANCY";

export interface DbProgressMeasurementLog {
  id: string;
  companyId: string;
  projectId: string;
  activityId: string;
  measurementDate: Date;
  quantityRecorded: number;
  locationDescription: string;
  recordedByUserId: string;
  verificationStatus: ProgressVerificationStatus;
  verifiedByUserId?: string;
  verifiedAt?: Date;
  verificationNotes?: string;
  sitePhotoUrls: string[];
  createdAt: Date;
}

export type DelayReasonCategory =
  | "WEATHER_MONSOON"
  | "MATERIAL_SHORTAGE"
  | "LABOUR_SHORTAGE"
  | "CLIENT_DRAWING_REVISION"
  | "PERMIT_DELAY"
  | "EQUIPMENT_BREAKDOWN"
  | "FINANCIAL"
  | "SITE_ACCIDENT";

export interface DbProjectDelayRecord {
  id: string;
  companyId: string;
  projectId: string;
  taskId?: string;
  siteId?: string;
  delayReasonCategory: DelayReasonCategory;
  delayDaysImpact: number;
  title: string;
  description: string;
  mitigationAction: string;
  isCriticalPathImpact: boolean;
  reportedByUserId: string;
  status: "OPEN" | "MITIGATING" | "RESOLVED";
  resolvedAt?: Date;
  createdAt: Date;
}

export type ProjectExpenseCategory = "LABOUR" | "MATERIAL" | "EQUIPMENT" | "CONTRACTOR" | "PERMITS_OVERHEAD";

export interface DbProjectExpense {
  id: string;
  companyId: string;
  projectId: string;
  costCategory: ProjectExpenseCategory;
  title: string;
  amount: number;
  date: Date;
  referenceType?: "CONTRACTOR_BILL" | "LABOUR_PAYROLL" | "MATERIAL_PO" | "EQUIPMENT_RENTAL" | "DIRECT_VOUCHER";
  referenceId?: string;
  vendorOrBeneficiary: string;
  notes?: string;
  createdAt: Date;
}

// ==============================================================================
// 12. INVENTORY & WAREHOUSE MANAGEMENT TYPES
// ==============================================================================

export type MaterialCategory =
  | "CEMENT"
  | "STEEL_REBAR"
  | "AGGREGATES_SAND"
  | "BRICKS_BLOCKS"
  | "ELECTRICAL"
  | "PLUMBING_PIPES"
  | "FINISHING_PAINT"
  | "TIMBER_FORMWORK"
  | "CHEMICALS_ADMIXTURES"
  | "SAFETY_PPE"
  | "OTHER";

export type InventoryUnit =
  | "BAGS"
  | "KG"
  | "MT"
  | "CUM"
  | "CFT"
  | "PCS"
  | "LTR"
  | "MTR"
  | "SQFT"
  | "SQM";

export type MaterialStatus = "ACTIVE" | "INACTIVE" | "DISCONTINUED";

export interface DbMaterial {
  id: string;
  companyId: string;
  materialCode: string; // e.g. "MAT-CEM-001"
  name: string; // e.g. "Portland Pozzolana Cement (PPC)"
  category: MaterialCategory;
  unitOfMeasurement: InventoryUnit;
  brand?: string; // "UltraTech", "Tata Tiscon"
  specification?: string; // "IS 1489 Part 1"
  standardRate: number; // Standard price in INR per unit
  preferredSupplier?: string;
  minimumStock: number; // Low-stock threshold
  maximumStock: number; // Warehouse capacity ceiling
  reorderLevel?: number; // Target replenishment trigger
  hsnCode?: string; // Harmonized System Nomenclature (e.g. "2523")
  gstPercent: number; // e.g. 18, 28
  barcode?: string;
  qrCode?: string;
  status: MaterialStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type WarehouseType = "CENTRAL" | "PROJECT" | "SITE_STORE";

export interface DbWarehouse {
  id: string;
  companyId: string;
  projectId?: string;
  siteId?: string;
  warehouseCode: string; // "WH-CEN-01", "WH-SKY-01"
  name: string; // "Peenya Central Logistics Hub", "Skyline Site Store"
  warehouseType: WarehouseType;
  address: string;
  managerUserId?: string;
  contactPhone?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbStorageLocation {
  id: string;
  companyId: string;
  warehouseId: string;
  locationCode: string; // "BAY-A1", "YARD-STL-01", "RACK-E3"
  name: string;
  description?: string;
  zone?: "DRY_STORAGE" | "OPEN_YARD" | "HAZMAT" | "COVERED_SHED" | "ENCLOSED_RACK";
  isActive: boolean;
  createdAt: Date;
}

export interface DbWarehouseStock {
  id: string;
  companyId: string;
  warehouseId: string;
  storageLocationId?: string;
  materialId: string;
  quantity: number; // High-precision decimal
  allocatedQuantity: number; // Reserved for approved material requests
  availableQuantity: number; // quantity - allocatedQuantity
  averageUnitCost: number; // Weighted average unit valuation in INR
  lastMovementDate: Date;
  updatedAt: Date;
}

export type StockTransactionType =
  | "OPENING_STOCK"
  | "GOODS_RECEIPT_NOTE" // Inward receipt from vendor/supplier
  | "ISSUE_TO_SITE" // Outward issue for construction work / gang / contractor
  | "INTER_WAREHOUSE_TRANSFER_OUT" // Transfer departing
  | "INTER_WAREHOUSE_TRANSFER_IN" // Transfer arriving
  | "RETURN_FROM_SITE" // Excess or unconsumed material returned
  | "DAMAGED_WRITE_OFF" // Broken, spoiled or quarantined scrap
  | "WASTAGE_CONSUMPTION" // Scrap / cutting loss during execution
  | "STOCK_ADJUSTMENT" // Audit adjustment after physical count
  | "PHYSICAL_AUDIT_RECONCILIATION";

export type InventoryReferenceType =
  | "PURCHASE_ORDER"
  | "GOODS_RECEIPT_NOTE"
  | "MATERIAL_REQUEST"
  | "TRANSFER_CHALLAN"
  | "RETURN_VOUCHER"
  | "DAMAGE_REPORT"
  | "AUDIT_RECONCILIATION"
  | "DIRECT_MANUAL";

export interface DbStockLedgerEntry {
  id: string;
  companyId: string;
  projectId?: string;
  siteId?: string;
  transactionType: StockTransactionType;
  materialId: string;
  sourceWarehouseId?: string;
  sourceLocationId?: string;
  destinationWarehouseId?: string;
  destinationLocationId?: string;
  quantity: number; // Positive decimal
  unit: InventoryUnit;
  unitCost: number; // Cost in INR per unit
  totalValue: number; // quantity * unitCost
  referenceType: InventoryReferenceType;
  referenceNumber: string; // e.g. "GRN-2026-0042", "MR-2026-018"
  batchNumber?: string; // e.g. "BBS-HEAT-4482", "CEM-BATCH-26W04"
  performedByUserId: string;
  approvedByUserId?: string;
  timestamp: Date;
  remarks?: string;
}

export type MaterialRequestStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "PM_APPROVED"
  | "STORE_CHECKED"
  | "ISSUED_PARTIAL"
  | "ISSUED_FULL"
  | "REJECTED"
  | "DELIVERED";

export type RequestPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export interface DbMaterialRequestItem {
  id: string;
  requestId: string;
  materialId: string;
  requestedQuantity: number;
  approvedQuantity?: number;
  issuedQuantity: number;
  unit: InventoryUnit;
  remarks?: string;
}

export interface DbMaterialRequest {
  id: string;
  companyId: string;
  projectId: string;
  siteId: string;
  requestCode: string; // e.g. "MR-APEX-0001"
  priority: RequestPriority;
  requestedByUserId: string; // Site Supervisor / Engineer
  approvedByUserId?: string; // Project Manager
  approvalNotes?: string;
  sourceWarehouseId?: string; // Selected warehouse for issuance
  targetSiteId: string;
  dateRequired: Date;
  status: MaterialRequestStatus;
  items: DbMaterialRequestItem[];
  createdAt: Date;
  updatedAt: Date;
}

export type StockTransferStatus = "DRAFT" | "DISPATCHED" | "IN_TRANSIT" | "RECEIVED" | "REJECTED";

export interface DbStockTransfer {
  id: string;
  companyId: string;
  transferCode: string; // "STC-2026-001"
  sourceWarehouseId: string;
  destinationWarehouseId: string;
  materialId: string;
  quantity: number;
  unit: InventoryUnit;
  status: StockTransferStatus;
  initiatedByUserId: string;
  dispatchedAt?: Date;
  receivedByUserId?: string;
  receivedAt?: Date;
  vehicleNumber?: string;
  challanNumber?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbSupplierPriceHistory {
  id: string;
  companyId: string;
  materialId: string;
  supplierName: string;
  unitRate: number;
  effectiveDate: Date;
  grnReferenceNumber?: string;
  notes?: string;
}


// ==============================================================================
// 14. FINANCE, EXPENSES & PAYROLL MODULE TYPES
// ==============================================================================

// ─── Enumerations ─────────────────────────────────────────────────────────────

export type ExpenseCategory =
  | "PETTY_CASH"
  | "TRAVEL_CONVEYANCE"
  | "MEALS_ENTERTAINMENT"
  | "OFFICE_SUPPLIES"
  | "UTILITIES"
  | "RENT_ACCOMMODATION"
  | "COMMUNICATION"
  | "PROFESSIONAL_FEES"
  | "REPAIRS_MAINTENANCE"
  | "MARKETING_ADVERTISING"
  | "TRAINING_DEVELOPMENT"
  | "MEDICAL_WELFARE"
  | "INSURANCE"
  | "SITE_MISCELLANEOUS"
  | "OTHER";

export type ExpenseStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "PAID"
  | "CANCELLED";

export type PayrollRunStatus =
  | "DRAFT"
  | "CALCULATING"
  | "REVIEW"
  | "APPROVED"
  | "PAID"
  | "CANCELLED";

export type WageType = "MONTHLY" | "DAILY" | "HOURLY" | "PIECE_RATE";

export type BankAccountType = "CURRENT" | "SAVINGS" | "OVERDRAFT" | "CASH_CREDIT";

export type PaymentVoucherType =
  | "SALARY"
  | "LABOUR_WAGES"
  | "CONTRACTOR_PAYMENT"
  | "SUPPLIER_PAYMENT"
  | "EXPENSE_REIMBURSEMENT"
  | "ADVANCE"
  | "PETTY_CASH"
  | "OTHER";

export type ClientInvoiceStatus =
  | "DRAFT"
  | "SENT"
  | "PARTIALLY_PAID"
  | "PAID"
  | "OVERDUE"
  | "DISPUTED"
  | "CANCELLED";

export type ReversalReason =
  | "DATA_ENTRY_ERROR"
  | "DUPLICATE_ENTRY"
  | "WRONG_AMOUNT"
  | "CANCELLED_TRANSACTION"
  | "RECONCILIATION_ADJUSTMENT"
  | "OTHER";

export type ContractorAgreementType =
  | "LUMP_SUM"
  | "UNIT_RATE"
  | "COST_PLUS"
  | "PERCENTAGE_OF_CONTRACT"
  | "LABOUR_SUPPLY";

export type WorkOrderStatus =
  | "DRAFT"
  | "ISSUED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "BILLED"
  | "CLOSED"
  | "CANCELLED";

// ─── Tax Configuration (versioned, never hardcoded) ───────────────────────────

export interface DbTaxRate {
  id: string;
  companyId: string;
  taxType: "GST" | "TDS" | "TCS" | "PROFESSIONAL_TAX" | "ESI" | "PF" | "CESS" | "OTHER";
  taxCode: string; // e.g. "GST-18", "TDS-194C-2%"
  description: string;
  ratePercent: number;
  applicableFrom: Date;
  applicableTo?: Date;
  section?: string; // e.g. "194C", "194J" for TDS
  thresholdAmount?: number; // TDS threshold
  isActive: boolean;
  requiresProfessionalValidation: boolean; // always true for TDS/GST
  lastValidatedByUserId?: string;
  lastValidatedAt?: Date;
  validationNote?: string;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbStatutoryPayrollConfig {
  id: string;
  companyId: string;
  configYear: number; // Financial year e.g. 2026
  // PF
  pfEmployerPercent: number;
  pfEmployeePercent: number;
  pfCeilingMonthly: number; // ₹15,000 as of 2026 (configurable)
  // ESI
  esiEmployerPercent: number;
  esiEmployeePercent: number;
  esiWageCeilingMonthly: number; // ₹21,000 as of 2026 (configurable)
  // Professional Tax slabs (state-specific, stored as JSON)
  professionalTaxSlabs: Array<{ upToMonthlyIncome: number; monthlyTax: number }>;
  // LWF
  lwfEmployerMonthly?: number;
  lwfEmployeeMonthly?: number;
  // Gratuity
  gratuityMultiplier?: number; // e.g. 15 (days per year)
  // Flags
  requiresProfessionalValidation: boolean;
  isActive: boolean;
  notes?: string;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Bank Accounts ────────────────────────────────────────────────────────────

export interface DbBankAccount {
  id: string;
  companyId: string;
  accountName: string;
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  branchName: string;
  accountType: BankAccountType;
  currency: string;
  currentBalance: number;
  overdraftLimit?: number;
  isActive: boolean;
  isPrimary: boolean;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Expense Claims ───────────────────────────────────────────────────────────

export interface DbExpenseLineItem {
  id: string;
  expenseId: string;
  description: string;
  category: ExpenseCategory;
  amount: number;
  taxAmount: number;
  totalAmount: number;
  taxRateId?: string;
  billNumber?: string;
  billDate?: Date;
  vendorName?: string;
  receiptUrl?: string;
}

export interface DbExpense {
  id: string;
  companyId: string;
  projectId?: string;
  siteId?: string;
  expenseNumber: string; // EXP-APEX-2026-NNN
  claimantUserId: string;
  claimantName: string; // denormalized
  expenseDate: Date;
  purpose: string;
  category: ExpenseCategory;
  totalAmount: number;
  currency: string;
  // Approval
  status: ExpenseStatus;
  approvalTier1UserId?: string;
  approvalTier1Status?: "PENDING" | "APPROVED" | "REJECTED";
  approvalTier1At?: Date;
  approvalTier1Comments?: string;
  approvalTier2UserId?: string;
  approvalTier2Status?: "PENDING" | "APPROVED" | "REJECTED";
  approvalTier2At?: Date;
  approvalTier2Comments?: string;
  // Payment
  paymentMode?: "BANK_TRANSFER" | "CASH" | "UPI";
  paidAt?: Date;
  paidByUserId?: string;
  bankAccountId?: string;
  // Items
  lineItems: DbExpenseLineItem[];
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Payment Vouchers ─────────────────────────────────────────────────────────

export interface DbPaymentVoucher {
  id: string;
  companyId: string;
  projectId?: string;
  voucherNumber: string; // PV-APEX-2026-NNN
  voucherDate: Date;
  voucherType: PaymentVoucherType;
  payeeName: string;
  payeeId?: string; // employee/contractor/supplier ID
  payeeType?: "EMPLOYEE" | "LABOURER" | "CONTRACTOR" | "SUPPLIER" | "OTHER";
  bankAccountId?: string; // company bank account debited
  amount: number;
  currency: string;
  paymentMode: "BANK_TRANSFER" | "CHEQUE" | "UPI" | "DEMAND_DRAFT" | "CASH";
  referenceNumber?: string; // UTR/cheque no
  purpose: string;
  referenceType?: string; // "PAYROLL_RUN" | "EXPENSE" | "CONTRACTOR_BILL" | etc.
  referenceId?: string;
  // TDS
  tdsApplicable: boolean;
  tdsRateId?: string;
  tdsAmount: number;
  netPayableAmount: number;
  // Status
  status: "DRAFT" | "APPROVED" | "PAID" | "CANCELLED" | "REVERSED";
  approvedByUserId?: string;
  approvedAt?: Date;
  reversalId?: string;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Payroll ──────────────────────────────────────────────────────────────────

export interface DbPayrollRun {
  id: string;
  companyId: string;
  projectId?: string; // null = company-wide run
  runNumber: string; // PAY-RUN-APEX-2026-10
  periodType: "MONTHLY" | "FORTNIGHTLY" | "WEEKLY";
  periodStartDate: Date;
  periodEndDate: Date;
  periodLabel: string; // "October 2026"
  // Scope
  workerType: "EMPLOYEE" | "LABOURER" | "ALL";
  statutoryConfigId?: string; // links to DbStatutoryPayrollConfig
  // Totals (computed after calculation)
  totalGrossAmount: number;
  totalPfEmployee: number;
  totalPfEmployer: number;
  totalEsiEmployee: number;
  totalEsiEmployer: number;
  totalTds: number;
  totalProfessionalTax: number;
  totalOtherDeductions: number;
  totalNetPayable: number;
  headcount: number;
  // Status
  status: PayrollRunStatus;
  calculatedAt?: Date;
  approvedByUserId?: string;
  approvedAt?: Date;
  paidAt?: Date;
  paidByUserId?: string;
  bankAccountId?: string;
  notes?: string;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DbPayslipEarning {
  type:
    | "BASIC"
    | "HRA"
    | "CONVEYANCE"
    | "SITE_ALLOWANCE"
    | "SPECIAL_ALLOWANCE"
    | "OVERTIME"
    | "INCENTIVE"
    | "ARREARS"
    | "ADVANCE_RECOVERY"
    | "OTHER";
  label: string;
  amount: number;
}

export interface DbPayslipDeduction {
  type:
    | "PF_EMPLOYEE"
    | "ESI_EMPLOYEE"
    | "PROFESSIONAL_TAX"
    | "TDS"
    | "LWF"
    | "SALARY_ADVANCE"
    | "LOAN_RECOVERY"
    | "OTHER";
  label: string;
  amount: number;
}

export interface DbPayslip {
  id: string;
  companyId: string;
  payrollRunId: string;
  projectId?: string;
  siteId?: string;
  // Worker
  workerType: "EMPLOYEE" | "LABOURER";
  employeeId?: string;
  labourerId?: string;
  workerName: string; // denormalized
  workerCode: string; // denormalized
  wageType: WageType;
  // Attendance
  daysInPeriod: number;
  daysPresent: number;
  daysAbsent: number;
  daysLeave: number;
  daysHoliday: number;
  overtimeHours: number;
  // Earnings
  earnings: DbPayslipEarning[];
  grossEarnings: number;
  // Deductions
  deductions: DbPayslipDeduction[];
  totalDeductions: number;
  // Employer contributions (not deducted from employee, but tracked)
  pfEmployerAmount: number;
  esiEmployerAmount: number;
  // Net
  netPayable: number;
  advancesOutstanding: number;
  // Payment
  paymentStatus: "PENDING" | "PAID" | "REVERSED";
  paidAt?: Date;
  paymentMode?: "BANK_TRANSFER" | "CASH" | "UPI";
  referenceNumber?: string;
  voucherId?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Contractor Work Orders ───────────────────────────────────────────────────

export interface DbContractorWorkOrder {
  id: string;
  companyId: string;
  contractorId: string;
  projectId: string;
  siteId?: string;
  workOrderNumber: string; // WO-APEX-2026-NNN
  agreementType: ContractorAgreementType;
  title: string;
  description?: string;
  scopeOfWork: string;
  startDate: Date;
  completionDate: Date;
  contractValue: number;
  // Rate details (for unit-rate contracts)
  unitRates?: Array<{ description: string; unit: string; rate: number }>;
  // Financial
  advancePaidAmount: number;
  retentionPercent: number; // e.g. 5
  tdsPercent: number; // e.g. 2
  labourWelfarePercent?: number;
  // Status
  status: WorkOrderStatus;
  approvedByUserId?: string;
  approvedAt?: Date;
  completedAt?: Date;
  // Documents
  documentUrl?: string;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

// Extended contractor bill with measurement details
export interface DbContractorMeasurementSheet {
  id: string;
  companyId: string;
  billId: string;
  workOrderId: string;
  itemNumber: string;
  description: string;
  unit: string;
  submittedQuantity: number;
  measuredQuantity: number;
  approvedQuantity: number;
  rate: number;
  submittedAmount: number;
  approvedAmount: number;
  remarks?: string;
}

// ─── Client Invoices (outbound / receivables) ─────────────────────────────────

export interface DbClientInvoiceLineItem {
  id: string;
  invoiceId: string;
  description: string;
  unit?: string;
  quantity: number;
  unitRate: number;
  taxableAmount: number;
  taxPercent: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTaxAmount: number;
  lineTotal: number;
  hsnSacCode?: string;
  wbsNodeId?: string; // linked to project WBS
}

export interface DbClientInvoice {
  id: string;
  companyId: string;
  projectId: string;
  invoiceNumber: string; // CINV-APEX-2026-NNN
  invoiceDate: Date;
  dueDate: Date;
  clientName: string;
  clientGstin?: string;
  clientAddress?: string;
  // Amounts
  subtotalAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTaxAmount: number;
  retentionAmount: number;
  tdsDeductible: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  currency: string;
  // Status
  status: ClientInvoiceStatus;
  sentAt?: Date;
  // Payment records
  paymentReceipts: Array<{
    id: string;
    receivedDate: Date;
    amount: number;
    mode: string;
    referenceNumber?: string;
  }>;
  // Notes
  termsAndConditions?: string;
  notes?: string;
  lineItems: DbClientInvoiceLineItem[];
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Financial Reversals ─────────────────────────────────────────────────────

export interface DbReversal {
  id: string;
  companyId: string;
  reversalNumber: string; // REV-APEX-2026-NNN
  reversalDate: Date;
  reason: ReversalReason;
  reasonDetails?: string;
  // Original transaction
  originalEntityType:
    | "PAYMENT_VOUCHER"
    | "EXPENSE"
    | "PAYSLIP"
    | "CONTRACTOR_BILL"
    | "CLIENT_INVOICE";
  originalEntityId: string;
  originalAmount: number;
  // Reversal
  reversalAmount: number;
  bankAccountId?: string;
  approvedByUserId: string;
  approvedAt: Date;
  createdByUserId: string;
  createdAt: Date;
}

// ─── Project Finance Snapshot ─────────────────────────────────────────────────

export interface DbProjectFinanceSummary {
  id: string;
  companyId: string;
  projectId: string;
  asOfDate: Date;
  // Budget
  contractValue: number;
  approvedBudget: number;
  revisedBudget?: number;
  // Actuals by category
  labourActual: number;
  materialActual: number;
  equipmentActual: number;
  contractorActual: number;
  overheadActual: number;
  totalActual: number;
  // Planned by category (from baseline)
  labourPlanned: number;
  materialPlanned: number;
  equipmentPlanned: number;
  contractorPlanned: number;
  overheadPlanned: number;
  totalPlanned: number;
  // Variance
  budgetVariance: number; // budget - actual (positive = under budget)
  variancePercent: number;
  // Revenue & Profitability
  invoicedAmount: number;
  receivedAmount: number;
  estimatedProfitAtCompletion: number;
  profitMarginPercent: number;
  // Computed at
  computedAt: Date;
  createdAt: Date;
}

// Procurement domain records used by the service layer and repeatable demo
// seed. They are deliberately typed separately from the base purchasing
// models so existing request and approval workflows retain their full shape.
export type SupplierCategory = "CEMENT_CONCRETE" | "STEEL_METAL" | "CHEMICALS_ADMIXTURES" | "AGGREGATES_SAND" | "BRICKS_BLOCKS" | "TIMBER_FORMWORK" | "SAFETY_PPE" | "EQUIPMENT_TOOLS" | "EQUIPMENT_HIRE" | "ELECTRICAL" | "PLUMBING" | "PLUMBING_SANITARY" | "FINISHING_MATERIALS" | "GENERAL" | "GENERAL_TRADE" | "OTHER";
export type PaymentTermsType = "IMMEDIATE" | "ADVANCE" | "ADVANCE_50_BALANCE_ON_DELIVERY" | "ADVANCE_100" | "NET_7" | "NET_15" | "NET_30" | "NET_45" | "NET_60" | "NET_90" | "CUSTOM" | "CREDIT";
export type PurchaseRequisitionStatus = "DRAFT" | "SUBMITTED" | "PENDING_APPROVAL" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "CANCELLED" | "CONVERTED_TO_RFQ" | "DELIVERED";
export type RfqStatus = "DRAFT" | "SENT" | "RESPONSES_RECEIVED" | "AWARDED" | "CANCELLED";
export type QuotationStatus = "SUBMITTED" | "UNDER_REVIEW" | "AWARDED" | "REJECTED" | "EXPIRED";
export type PoStatus = "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "SENT" | "ACKNOWLEDGED" | "PARTIALLY_RECEIVED" | "FULLY_RECEIVED" | "INVOICED" | "CLOSED" | "CANCELLED";
export type GrnStatus = "DRAFT" | "RECEIVED" | "UNDER_QUALITY_CHECK" | "ACCEPTED" | "PARTIALLY_ACCEPTED" | "REJECTED";
export type SupplierInvoiceStatus = "DRAFT" | "SUBMITTED" | "VERIFIED" | "DISPUTED" | "PENDING_APPROVAL" | "APPROVED" | "REJECTED" | "PARTIALLY_PAID" | "PAID" | "OVERDUE";

export interface DbSupplier {
  id: string; companyId: string; supplierCode: string; name: string; legalName?: string;
  contactPerson: string; email: string; phone: string; altPhone?: string; website?: string;
  addressLine1: string; addressLine2?: string; city: string; state: string; country: string; postalCode: string;
  gstin?: string; panNumber?: string; bankAccountNumber?: string; bankIfsc?: string; bankName?: string; bankBranch?: string;
  categories: SupplierCategory[]; materialCategories: string[]; paymentTerms: PaymentTermsType;
  paymentTermsDays?: number; creditLimit?: number; rating: number; totalOrders: number; totalOrderValue: number;
  isApproved: boolean; isActive: boolean; approvedByUserId?: string; approvedAt?: Date;
  notes?: string; createdByUserId: string; createdAt: Date; updatedAt: Date;
}
export interface DbSupplierDocument { id: string; companyId: string; supplierId: string; documentType: string; title: string; fileName: string; fileUrl: string; expiryDate?: Date; expiresAt?: Date; verificationStatus: "PENDING" | "VERIFIED" | "REJECTED"; createdAt: Date; }
export interface DbSupplierPerformance { id: string; companyId: string; supplierId: string; periodFrom: Date; periodTo: Date; periodStart?: Date; periodEnd?: Date; deliveryReliabilityScore: number; priceCompetitivenessScore: number; qualityAcceptanceScore: number; rejectionRatePercent: number; totalOrdersPlaced: number; onTimeDeliveries: number; lateDeliveries: number; totalQuantityDelivered: number; totalQuantityAccepted: number; totalQuantityRejected: number; totalInvoiceValue: number; outstandingInvoiceValue: number; averagePaymentDays: number; overallScore: number; remarks?: string; notes?: string; createdAt: Date; }
export interface DbPurchaseRequisitionItem { id: string; requisitionId?: string; requestId?: string; materialId: string; requiredQuantity?: number; requestedQuantity?: number; approvedQuantity?: number; issuedQuantity?: number; unit: string; estimatedUnitRate?: number; requiredByDate?: Date; remarks?: string; }
export interface DbPurchaseRequisition { id: string; companyId: string; projectId: string; siteId?: string; requisitionNumber: string; title: string; priority: "LOW" | "NORMAL" | "HIGH" | "URGENT"; requestedByUserId?: string; requestedByName?: string; requestDate?: Date; requiredByDate?: Date; justification?: string; status: PurchaseRequisitionStatus; approvalTier1UserId?: string; approvalTier1Status?: "PENDING" | "APPROVED" | "REJECTED"; approvalTier1At?: Date; approvalTier1Comments?: string; approvalTier2UserId?: string; approvalTier2Status?: "PENDING" | "APPROVED" | "REJECTED"; approvalTier2At?: Date; approvalTier2Comments?: string; approvedByUserId?: string; approvalNotes?: string; sourceWarehouseId?: string; targetSiteId?: string; dateRequired?: Date; rfqId?: string; items: DbPurchaseRequisitionItem[]; createdAt: Date; updatedAt: Date; }
export interface DbRfqSupplier { supplierId: string; supplierName: string; sentAt?: Date; responseDeadline?: Date; quotationId?: string; }
export interface DbRfqItem extends Omit<DbPurchaseRequisitionItem, "requiredQuantity"> { rfqId?: string; requiredQuantity: number; }
export interface DbRfq { id: string; companyId: string; projectId: string; requisitionId?: string; rfqNumber: string; title: string; description?: string; issueDate: Date; responseDeadline: Date; deliveryAddress: string; paymentTerms: PaymentTermsType; termsAndConditions?: string; status: RfqStatus; suppliers?: DbRfqSupplier[]; items: DbRfqItem[]; selectedSupplierId?: string; awardedAt?: Date; awardNotes?: string; createdByUserId: string; createdAt: Date; updatedAt: Date; }
export interface DbQuotationItem { id: string; quotationId: string; materialId: string; offeredQuantity: number; unit: string; unitRate: number; taxPercent: number; taxAmount: number; discountPercent?: number; discountAmount?: number; lineTotal: number; leadTimeDays?: number; make?: string; remarks?: string; }
export interface DbQuotation { id: string; companyId: string; rfqId: string; supplierId: string; quotationNumber: string; quotationDate: Date; validUntil: Date; deliveryDays: number; paymentTerms: PaymentTermsType; deliveryTerms?: string; subtotalAmount: number; taxAmount: number; discountAmount: number; totalAmount: number; currency: string; status: QuotationStatus; technicalRemarks?: string; commercialRemarks?: string; items: DbQuotationItem[]; createdAt: Date; updatedAt: Date; }
export interface DbPurchaseOrderItem { id: string; purchaseOrderId: string; materialId: string; materialName: string; materialCode: string; unit: string; orderedQuantity: number; receivedQuantity: number; pendingQuantity: number; unitPrice: number; taxPercent: number; taxAmount: number; discountPercent?: number; discountAmount?: number; lineTotal: number; deliveryDate?: Date; make?: string; specifications?: string; remarks?: string; }
export interface DbPurchaseOrder { id: string; companyId: string; projectId: string; siteId?: string; supplierId: string; requisitionId?: string; rfqId?: string; quotationId?: string; poNumber: string; poDate: Date; expectedDeliveryDate: Date; deliveryAddress: string; deliveryTerms?: string; paymentTerms: PaymentTermsType; paymentTermsDays?: number; specialInstructions?: string; termsAndConditions?: string; subtotalAmount: number; discountAmount: number; taxAmount: number; otherCharges: number; totalAmount: number; advancePaidAmount: number; currency: string; status: PoStatus; approvalLimit: number; approvalChain: Array<{ tier: number; approverId: string; approverName: string; status: "PENDING" | "APPROVED" | "REJECTED"; actionAt?: Date; comments?: string; digitalSignatureHash?: string }>; currentApprovalTier: number; sentToSupplierAt?: Date; acknowledgedAt?: Date; createdByUserId: string; createdByName: string; items: DbPurchaseOrderItem[]; createdAt: Date; updatedAt: Date; }
export interface DbGoodsReceiptNoteItem { id: string; grnId?: string; purchaseOrderItemId?: string; poItemId?: string; materialId: string; materialName?: string; materialCode?: string; unit?: string; orderedQuantity: number; deliveredQuantity: number; acceptedQuantity: number; rejectedQuantity: number; pendingQuantity?: number; batchNumber?: string; qualityInspectionResult?: "PASS" | "FAIL" | "CONDITIONAL_PASS"; qualityRemarks?: string; rejectionReason?: string; }
export type DbGrnItem = DbGoodsReceiptNoteItem;
export interface DbGoodsReceiptNote { id: string; companyId: string; projectId?: string; siteId?: string; purchaseOrderId: string; supplierId?: string; warehouseId: string; grnNumber: string; grnDate: Date; supplierChallanNumber?: string; supplierChallanDate?: Date; vehicleNumber?: string; transporterName?: string; status: GrnStatus; overallQualityResult?: "PASS" | "FAIL" | "CONDITIONAL_PASS"; qualityInspectorId?: string; qualityInspectedAt?: Date; qualityCertificateUrl?: string; remarks?: string; items: DbGoodsReceiptNoteItem[]; receivedByUserId: string; receivedByName?: string; createdAt: Date; updatedAt: Date; }
export interface DbSupplierInvoiceItem { id: string; invoiceId?: string; grnItemId?: string; poItemId?: string; materialId?: string; description: string; hsnCode?: string; quantity: number; unit: string; unitRate: number; taxableAmount: number; taxPercent: number; cgstAmount: number; sgstAmount: number; igstAmount: number; totalTaxAmount: number; lineTotal: number; }
export interface DbSupplierInvoice { id: string; companyId: string; supplierId: string; purchaseOrderId: string; projectId?: string; linkedGrnIds: string[]; internalInvoiceRef: string; invoiceNumber: string; invoiceDate: Date; dueDate: Date; subtotalAmount: number; cgstAmount: number; sgstAmount: number; igstAmount: number; totalTaxAmount: number; taxAmount?: number; totalAmount: number; tdsAmount: number; retentionAmount: number; paidAmount: number; balanceDue: number; currency: string; status: SupplierInvoiceStatus; verificationNotes?: string; verifiedByUserId?: string; verifiedAt?: Date; approvalNotes?: string; approvedByUserId?: string; approvedAt?: Date; deductionRemarks?: string; items: DbSupplierInvoiceItem[]; createdByUserId?: string; createdAt: Date; updatedAt: Date; }
export interface DbProcurementPayment { id: string; companyId: string; supplierId: string; purchaseOrderId: string; invoiceId: string; paymentNumber: string; paymentDate: Date; amount: number; currency: string; paymentMode: "BANK_TRANSFER" | "CHEQUE" | "UPI" | "DEMAND_DRAFT" | "CASH"; referenceNumber?: string; bankName?: string; remarks?: string; createdByUserId?: string; recordedByUserId?: string; createdAt: Date; }
export interface DbProcurementApprovalLimit { id: string; companyId: string; entityType: "PURCHASE_ORDER" | "PURCHASE_REQUISITION"; tierNumber: number; tierLabel: string; minAmount: number; maxAmount: number; approverUserId?: string; approverRoleSlug?: string; isActive: boolean; createdAt: Date; updatedAt?: Date; }
