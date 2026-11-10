// ==============================================================================
// CONSTRUCT360 IN-MEMORY ATOMIC DATA STORE
// High-Fidelity Multi-Tenant Repository Storage with Transactional Support
// ==============================================================================

import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import { demoAccounts } from "@/shared/demo-accounts";
import type {
  DbAttendanceApproval,
  DbAttendanceEvent,
  DbAttendanceSession,
  DbAuditLog,
  DbBranch,
  DbCompany,
  DbCompanyAnnouncement,
  DbContractor,
  DbContractorBill,
  DbContractorPayment,
  DbDepartment,
  DbDesignation,
  DbDocument,
  DbDocumentVersion,
  DbEmployee,
  DbEmployeeDocument,
  DbEmployeeHistory,
  DbLabourTransfer,
  DbLabourWageAdvance,
  DbLabourer,
  DbLeaveBalance,
  DbLeaveRequest,
  DbLeaveType,
  DbLocationEvent,
  DbNotification,
  DbPasswordResetToken,
  DbPermission,
  DbProject,
  DbProjectDelayRecord,
  DbProjectDocument,
  DbProjectExpense,
  DbProjectHistory,
  DbProjectTask,
  DbRole,
  DbRolePermission,
  DbSalaryStructure,
  DbShift,
  DbShiftRoster,
  DbSite,
  DbSiteAssignment,
  DbSiteGeofence,
  DbSiteGeofenceHistory,
  DbTaskDependency,
  DbUser,
  DbUserCompanyMembership,
  DbUserInvitation,
  DbUserRole,
  DbUserSession,
  DbWbsNode,
  DbConstructionProgressActivity,
  DbProgressMeasurementLog,
  DbMaterial,
  DbWarehouse,
  DbStorageLocation,
  DbWarehouseStock,
  DbStockLedgerEntry,
  DbMaterialRequest,
  DbMaterialRequestItem,
  DbStockTransfer,
  DbSupplierPriceHistory,
  // Procurement
  DbSupplier,
  DbSupplierDocument,
  DbSupplierPerformance,
  DbPurchaseRequisition,
  DbRfq,
  DbQuotation,
  DbPurchaseOrder,
  DbGoodsReceiptNote,
  DbSupplierInvoice,
  DbProcurementPayment,
  DbProcurementApprovalLimit,
  // Finance
  DbTaxRate,
  DbStatutoryPayrollConfig,
  DbBankAccount,
  DbExpense,
  DbPaymentVoucher,
  DbPayrollRun,
  DbPayslip,
  DbContractorWorkOrder,
  DbContractorMeasurementSheet,
  DbClientInvoice,
  DbReversal,
  DbProjectFinanceSummary,
  DbEquipmentAsset,
  DbEquipmentRecord,
  DbSiteOperation,
  DbDocumentDownload,
  DbNotificationPreference,
} from "./types";

export class DataStore {
  public companies: Map<string, DbCompany> = new Map();
  public branches: Map<string, DbBranch> = new Map();
  public users: Map<string, DbUser> = new Map();
  public memberships: Map<string, DbUserCompanyMembership> = new Map();
  public sessions: Map<string, DbUserSession> = new Map();
  public roles: Map<string, DbRole> = new Map();
  public permissions: Map<string, DbPermission> = new Map();
  public rolePermissions: Map<string, DbRolePermission> = new Map();
  public userRoles: Map<string, DbUserRole> = new Map();
  public auditLogs: DbAuditLog[] = [];
  public notifications: Map<string, DbNotification> = new Map();
  public savedReports: Map<string, Record<string, unknown>> = new Map();
  public documents: Map<string, DbDocument> = new Map();
  public documentVersions: Map<string, DbDocumentVersion> = new Map();
  public documentDownloads: Map<string, DbDocumentDownload> = new Map();
  public notificationPreferences: Map<string, DbNotificationPreference> = new Map();
  public passwordResetTokens: Map<string, DbPasswordResetToken> = new Map();
  public invitations: Map<string, DbUserInvitation> = new Map();

  // Geospatial & Attendance Extensions
  public projects: Map<string, DbProject> = new Map();
  public sites: Map<string, DbSite> = new Map();
  public geofences: Map<string, DbSiteGeofence> = new Map();
  public geofenceHistories: DbSiteGeofenceHistory[] = [];
  public siteAssignments: Map<string, DbSiteAssignment> = new Map();
  public shifts: Map<string, DbShift> = new Map();
  public shiftRosters: Map<string, DbShiftRoster> = new Map();
  public employees: Map<string, DbEmployee> = new Map();
  public labourers: Map<string, DbLabourer> = new Map();
  public attendanceSessions: Map<string, DbAttendanceSession> = new Map();
  public attendanceEvents: Map<string, DbAttendanceEvent> = new Map();
  public locationEvents: Map<string, DbLocationEvent> = new Map();
  public attendanceApprovals: Map<string, DbAttendanceApproval> = new Map();

  // Workforce Management Extensions
  public departments: Map<string, DbDepartment> = new Map();
  public designations: Map<string, DbDesignation> = new Map();
  public employeeDocuments: Map<string, DbEmployeeDocument> = new Map();
  public employeeHistories: DbEmployeeHistory[] = [];
  public salaryStructures: Map<string, DbSalaryStructure> = new Map();
  public labourAdvances: Map<string, DbLabourWageAdvance> = new Map();
  public labourTransfers: Map<string, DbLabourTransfer> = new Map();
  public contractors: Map<string, DbContractor> = new Map();
  public contractorBills: Map<string, DbContractorBill> = new Map();
  public contractorPayments: Map<string, DbContractorPayment> = new Map();
  public leaveTypes: Map<string, DbLeaveType> = new Map();
  public leaveBalances: Map<string, DbLeaveBalance> = new Map();
  public leaveRequests: Map<string, DbLeaveRequest> = new Map();
  public announcements: Map<string, DbCompanyAnnouncement> = new Map();

  // Project Management & Planning
  public projectDocuments: Map<string, DbProjectDocument> = new Map();
  public projectHistories: DbProjectHistory[] = [];
  public wbsNodes: Map<string, DbWbsNode> = new Map();
  public projectTasks: Map<string, DbProjectTask> = new Map();
  public taskDependencies: Map<string, DbTaskDependency> = new Map();
  public progressActivities: Map<string, DbConstructionProgressActivity> = new Map();
  public measurementLogs: Map<string, DbProgressMeasurementLog> = new Map();
  public delayRecords: Map<string, DbProjectDelayRecord> = new Map();
  public projectExpenses: Map<string, DbProjectExpense> = new Map();

  // Inventory & Warehouse Management
  public materials: Map<string, DbMaterial> = new Map();
  public warehouses: Map<string, DbWarehouse> = new Map();
  public storageLocations: Map<string, DbStorageLocation> = new Map();
  public warehouseStocks: Map<string, DbWarehouseStock> = new Map();
  public stockLedger: Map<string, DbStockLedgerEntry> = new Map();
  public materialRequests: Map<string, DbMaterialRequest> = new Map();
  public stockTransfers: Map<string, DbStockTransfer> = new Map();
  public supplierPriceHistories: Map<string, DbSupplierPriceHistory> = new Map();

  // Procurement Management
  public suppliers: Map<string, DbSupplier> = new Map();
  public supplierDocuments: Map<string, DbSupplierDocument> = new Map();
  public supplierPerformance: Map<string, DbSupplierPerformance> = new Map();
  public purchaseRequisitions: Map<string, DbPurchaseRequisition> = new Map();
  public rfqs: Map<string, DbRfq> = new Map();
  public quotations: Map<string, DbQuotation> = new Map();
  public purchaseOrders: Map<string, DbPurchaseOrder> = new Map();
  public goodsReceiptNotes: Map<string, DbGoodsReceiptNote> = new Map();
  public supplierInvoices: Map<string, DbSupplierInvoice> = new Map();
  public procurementPayments: Map<string, DbProcurementPayment> = new Map();
  public procurementApprovalLimits: Map<string, DbProcurementApprovalLimit> = new Map();

  // Finance, Expenses & Payroll
  public taxRates: Map<string, DbTaxRate> = new Map();
  public statutoryPayrollConfigs: Map<string, DbStatutoryPayrollConfig> = new Map();
  public bankAccounts: Map<string, DbBankAccount> = new Map();
  public expenses: Map<string, DbExpense> = new Map();
  public paymentVouchers: Map<string, DbPaymentVoucher> = new Map();
  public payrollRuns: Map<string, DbPayrollRun> = new Map();
  public payslips: Map<string, DbPayslip> = new Map();
  public contractorWorkOrders: Map<string, DbContractorWorkOrder> = new Map();
  public contractorMeasurementSheets: Map<string, DbContractorMeasurementSheet> = new Map();
  public clientInvoices: Map<string, DbClientInvoice> = new Map();
  public reversals: Map<string, DbReversal> = new Map();
  public projectFinanceSummaries: Map<string, DbProjectFinanceSummary> = new Map();
  public equipmentAssets: Map<string, DbEquipmentAsset> = new Map();
  public equipmentRecords: Map<string, DbEquipmentRecord> = new Map();
  public siteOperations: Map<string, DbSiteOperation> = new Map();

  constructor() {
    this.seed();
  }

  public reset(): void {
    this.companies.clear();
    this.branches.clear();
    this.users.clear();
    this.memberships.clear();
    this.sessions.clear();
    this.roles.clear();
    this.permissions.clear();
    this.rolePermissions.clear();
    this.userRoles.clear();
    this.auditLogs = [];
    this.notifications.clear();
    this.savedReports.clear();
    this.documents.clear();
    this.documentVersions.clear();
    this.documentDownloads.clear();
    this.notificationPreferences.clear();
    this.passwordResetTokens.clear();
    this.invitations.clear();

    this.projects.clear();
    this.sites.clear();
    this.geofences.clear();
    this.geofenceHistories = [];
    this.siteAssignments.clear();
    this.shifts.clear();
    this.shiftRosters.clear();
    this.employees.clear();
    this.labourers.clear();
    this.attendanceSessions.clear();
    this.attendanceEvents.clear();
    this.locationEvents.clear();
    this.attendanceApprovals.clear();

    this.departments.clear();
    this.designations.clear();
    this.employeeDocuments.clear();
    this.employeeHistories = [];
    this.salaryStructures.clear();
    this.labourAdvances.clear();
    this.labourTransfers.clear();
    this.contractors.clear();
    this.contractorBills.clear();
    this.contractorPayments.clear();
    this.leaveTypes.clear();
    this.leaveBalances.clear();
    this.leaveRequests.clear();
    this.announcements.clear();

    this.projectDocuments.clear();
    this.projectHistories = [];
    this.wbsNodes.clear();
    this.projectTasks.clear();
    this.taskDependencies.clear();
    this.progressActivities.clear();
    this.measurementLogs.clear();
    this.delayRecords.clear();
    this.projectExpenses.clear();

    this.materials.clear();
    this.warehouses.clear();
    this.storageLocations.clear();
    this.warehouseStocks.clear();
    this.stockLedger.clear();
    this.materialRequests.clear();
    this.stockTransfers.clear();
    this.supplierPriceHistories.clear();

    this.suppliers.clear();
    this.supplierDocuments.clear();
    this.supplierPerformance.clear();
    this.purchaseRequisitions.clear();
    this.rfqs.clear();
    this.quotations.clear();
    this.purchaseOrders.clear();
    this.goodsReceiptNotes.clear();
    this.supplierInvoices.clear();
    this.procurementPayments.clear();
    this.procurementApprovalLimits.clear();

    this.taxRates.clear();
    this.statutoryPayrollConfigs.clear();
    this.bankAccounts.clear();
    this.expenses.clear();
    this.paymentVouchers.clear();
    this.payrollRuns.clear();
    this.payslips.clear();
    this.contractorWorkOrders.clear();
    this.contractorMeasurementSheets.clear();
    this.clientInvoices.clear();
    this.reversals.clear();
    this.projectFinanceSummaries.clear();
    this.equipmentAssets.clear();
    this.equipmentRecords.clear();
    this.siteOperations.clear();

    this.seed();
  }

  private seed(): void {
    // The in-memory demo store is for local development and isolated tests only.
    // Production requests must use a durable database adapter rather than seeded process memory.
    if (process.env.NODE_ENV === "production") return;

    const demoPassword = process.env.DEMO_DEFAULT_PASSWORD;
    const seedPasswordHash = demoPassword && demoPassword.length >= 12
      ? (() => {
          const salt = randomBytes(16);
          const key = scryptSync(demoPassword, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 });
          return `scrypt:N=16384,r=8,p=1$${salt.toString("hex")}$${key.toString("hex")}`;
        })()
      : "disabled:configure-DEMO_DEFAULT_PASSWORD";

    const now = new Date();

    // 1. Companies
    const apexCompany: DbCompany = {
      id: "c0000001-0000-0000-0000-000000000001",
      code: "APEX-INFR",
      legalName: "Apex Infrastructure Projects Ltd",
      tradeName: "Apex Infra",
      taxId: "29AAACA1234A1Z5",
      registrationNumber: "CIN-U45200KA2015PLC012345",
      currency: "INR",
      email: "admin@apexinfra.com",
      phone: "+918041234567",
      website: "https://apexinfra.com",
      timezone: "Asia/Kolkata",
      settings: { retentionRatePercent: 5.0 },
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const metroCompany: DbCompany = {
      id: "c0000002-0000-0000-0000-000000000002",
      code: "METRO-BLD",
      legalName: "Metro Builtcon Private Limited",
      tradeName: "Metro Builtcon",
      taxId: "27AAACM9876M1Z2",
      registrationNumber: "CIN-U45201MH2018PTC987654",
      currency: "INR",
      email: "contact@metrobuiltcon.com",
      phone: "+912224567890",
      website: "https://metrobuiltcon.com",
      timezone: "Asia/Kolkata",
      settings: {},
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    this.companies.set(apexCompany.id, apexCompany);
    this.companies.set(metroCompany.id, metroCompany);

    // 2. Branches
    const blrBranch: DbBranch = {
      id: "b0000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      code: "BLR-HQ",
      name: "Bangalore Corporate HQ",
      email: "blr@apexinfra.com",
      phone: "+918041234500",
      addressLine1: "Prestige Tech Cloud, Hebbal",
      city: "Bengaluru",
      state: "Karnataka",
      country: "India",
      postalCode: "560024",
      isHeadquarters: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const mumBranch: DbBranch = {
      id: "b0000002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      code: "MUM-REG",
      name: "Mumbai Regional Office",
      email: "mum@apexinfra.com",
      phone: "+912241234500",
      addressLine1: "BKC Commercial Hub, Bandra East",
      city: "Mumbai",
      state: "Maharashtra",
      country: "India",
      postalCode: "400051",
      isHeadquarters: false,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    this.branches.set(blrBranch.id, blrBranch);
    this.branches.set(mumBranch.id, mumBranch);

    // 3. Permissions Catalog across the 7 Action Pillars:
    // View, Create, Update, Delete, Approve, Export, Manage
    const resources = [
      "companies", "branches", "users", "roles", "permissions",
      "projects", "sites", "attendance", "inventory", "finance",
      "documents", "audit_logs", "employees", "labourers", "contractors", "leaves", "payroll",
      "tasks", "progress", "equipment", "site_operations", "communications", "analytics"
    ];

    const actions = ["View", "Create", "Update", "Delete", "Approve", "Export", "Manage"] as const;

    for (const res of resources) {
      for (const act of actions) {
        const code = `${res}:${act.toLowerCase()}`;
        const p: DbPermission = {
          id: randomUUID(),
          category: res.toUpperCase(),
          action: act,
          resource: res,
          code,
          description: `Permission to ${act} ${res}`,
          createdAt: now,
        };
        this.permissions.set(p.id, p);
      }
    }

    // 4. Standard Roles
    const superAdminRole: DbRole = {
      id: "r0000000-0000-0000-0000-000000000001",
      companyId: null, // System-wide
      name: "Super Administrator",
      slug: "super_admin",
      description: "Platform root superadmin with unrestricted capabilities",
      isSystemRole: true,
      createdAt: now,
      updatedAt: now,
    };

    const companyAdminRole: DbRole = {
      id: "r0000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      name: "Company Administrator",
      slug: "company_admin",
      description: "Full management authority within company boundary",
      isSystemRole: true,
      createdAt: now,
      updatedAt: now,
    };

    const projectManagerRole: DbRole = {
      id: "r0000002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      name: "Project Manager",
      slug: "project_manager",
      description: "Manages projects, site progress, schedules, and approvals",
      isSystemRole: false,
      createdAt: now,
      updatedAt: now,
    };

    const siteEngineerRole: DbRole = {
      id: "r0000003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      name: "Site Engineer",
      slug: "site_engineer",
      description: "Records daily site operations, DPR, and attendance",
      isSystemRole: false,
      createdAt: now,
      updatedAt: now,
    };

    this.roles.set(superAdminRole.id, superAdminRole);
    this.roles.set(companyAdminRole.id, companyAdminRole);
    this.roles.set(projectManagerRole.id, projectManagerRole);
    this.roles.set(siteEngineerRole.id, siteEngineerRole);

    // Assign all permissions to Company Admin & Super Admin
    for (const perm of this.permissions.values()) {
      this.rolePermissions.set(`${superAdminRole.id}_${perm.id}`, {
        roleId: superAdminRole.id,
        permissionId: perm.id,
        createdAt: now,
      });
      this.rolePermissions.set(`${companyAdminRole.id}_${perm.id}`, {
        roleId: companyAdminRole.id,
        permissionId: perm.id,
        createdAt: now,
      });

      // Project manager gets View, Create, Update, Approve, Export on projects, attendance, documents, workforce, tasks, progress, inventory
      if (["projects", "sites", "attendance", "documents", "employees", "labourers", "contractors", "leaves", "payroll", "tasks", "progress", "inventory", "equipment", "site_operations", "communications", "analytics"].includes(perm.resource)) {
        this.rolePermissions.set(`${projectManagerRole.id}_${perm.id}`, {
          roleId: projectManagerRole.id,
          permissionId: perm.id,
          createdAt: now,
        });
      }
    }

    // 5. Users
    // Development seed password hash (scrypt; never accepted by a special-case password bypass).
    const superAdminUser: DbUser = {
      id: "u0000001-0000-0000-0000-000000000001",
      email: "superadmin@construct360.internal",
      phoneNumber: "+919876543210",
      passwordHash: seedPasswordHash,
      fullName: "Super Admin",
      isActive: true,
      isEmailVerified: true,
      mfaEnabled: false,
      createdAt: now,
      updatedAt: now,
    };

    const apexAdminUser: DbUser = {
      id: "u0000002-0000-0000-0000-000000000002",
      email: "rajesh.menon@apexinfra.com",
      phoneNumber: "+919876500001",
      passwordHash: seedPasswordHash,
      fullName: "Rajesh Menon (VP Operations)",
      isActive: true,
      isEmailVerified: true,
      mfaEnabled: true,
      mfaSecret: "JBSWY3DPEHPK3PXP", // Base32 test secret
      createdAt: now,
      updatedAt: now,
    };

    const pmUser: DbUser = {
      id: "u0000003-0000-0000-0000-000000000003",
      email: "suresh.kumar@apexinfra.com",
      phoneNumber: "+919876500002",
      passwordHash: seedPasswordHash,
      fullName: "Suresh Kumar (Project Manager)",
      isActive: true,
      isEmailVerified: true,
      mfaEnabled: false,
      createdAt: now,
      updatedAt: now,
    };

    const engineerUser: DbUser = {
      id: "u0000004-0000-0000-0000-000000000004",
      email: "vikram.singh@apexinfra.com",
      phoneNumber: "+919876500003",
      passwordHash: seedPasswordHash,
      fullName: "Vikram Singh (Site Engineer)",
      isActive: true,
      isEmailVerified: true,
      mfaEnabled: false,
      createdAt: now,
      updatedAt: now,
    };

    this.users.set(superAdminUser.id, superAdminUser);
    this.users.set(apexAdminUser.id, apexAdminUser);
    this.users.set(pmUser.id, pmUser);
    this.users.set(engineerUser.id, engineerUser);

    // 6. User Company Memberships
    this.memberships.set("m1", {
      id: "m1",
      userId: superAdminUser.id,
      companyId: apexCompany.id,
      defaultBranchId: blrBranch.id,
      isDefault: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    this.memberships.set("m2", {
      id: "m2",
      userId: superAdminUser.id,
      companyId: metroCompany.id,
      isDefault: false,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    this.memberships.set("m3", {
      id: "m3",
      userId: apexAdminUser.id,
      companyId: apexCompany.id,
      defaultBranchId: blrBranch.id,
      isDefault: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    this.memberships.set("m4", {
      id: "m4",
      userId: pmUser.id,
      companyId: apexCompany.id,
      defaultBranchId: blrBranch.id,
      isDefault: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    this.memberships.set("m5", {
      id: "m5",
      userId: engineerUser.id,
      companyId: apexCompany.id,
      defaultBranchId: blrBranch.id,
      isDefault: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    // 7. User Roles
    this.userRoles.set("ur1", {
      id: "ur1",
      companyId: apexCompany.id,
      userId: superAdminUser.id,
      roleId: superAdminRole.id,
      createdAt: now,
    });
    this.userRoles.set("ur2", {
      id: "ur2",
      companyId: apexCompany.id,
      userId: apexAdminUser.id,
      roleId: companyAdminRole.id,
      createdAt: now,
    });
    this.userRoles.set("ur3", {
      id: "ur3",
      companyId: apexCompany.id,
      userId: pmUser.id,
      roleId: projectManagerRole.id,
      projectId: "a0000001-0000-0000-0000-000000000001", // Skyline Tech Park
      createdAt: now,
    });
    this.userRoles.set("ur4", {
      id: "ur4",
      companyId: apexCompany.id,
      userId: engineerUser.id,
      roleId: siteEngineerRole.id,
      projectId: "a0000001-0000-0000-0000-000000000001",
      createdAt: now,
    });

    // Grant Site Engineer attendance, sites, tasks, progress & inventory permissions
    for (const perm of this.permissions.values()) {
      if (["attendance", "sites", "tasks", "progress", "inventory", "site_operations", "communications"].includes(perm.resource) && ["view", "create"].includes(perm.action.toLowerCase())) {
        this.rolePermissions.set(`${siteEngineerRole.id}_${perm.id}`, {
          roleId: siteEngineerRole.id,
          permissionId: perm.id,
          createdAt: now,
        });
      }
    }

    // Dedicated fictional demo identities. They use the same password verifier,
    // sessions, and role checks as every other account in the local demo store.
    const demoRoleSlugs = [
      "super_admin", "company_owner", "company_admin", "hr_manager", "finance_manager",
      "project_manager", "site_engineer", "site_supervisor", "storekeeper", "purchase_manager",
      "safety_officer", "contractor", "employee", "client",
    ] as const;
    const scopedProjectId = "a0000001-0000-0000-0000-000000000001";
    const projectScopedRoles = new Set(["project_manager", "site_engineer", "site_supervisor", "storekeeper", "purchase_manager", "safety_officer", "contractor", "client"]);
    const roleResources: Record<string, string[]> = {
      company_owner: resources,
      company_admin: resources,
      hr_manager: ["employees", "labourers", "contractors", "attendance", "leaves", "payroll", "documents"],
      finance_manager: ["finance", "payroll", "analytics", "projects", "contractors"],
      project_manager: ["projects", "sites", "attendance", "inventory", "documents", "tasks", "progress", "equipment", "site_operations", "communications", "analytics"],
      site_engineer: ["attendance", "sites", "tasks", "progress", "inventory", "site_operations", "communications"],
      site_supervisor: ["attendance", "sites", "tasks", "progress", "site_operations"],
      storekeeper: ["inventory", "sites"],
      purchase_manager: ["inventory", "contractors", "finance"],
      safety_officer: ["site_operations", "sites", "documents"],
      contractor: ["projects", "progress", "documents", "attendance"],
      employee: ["attendance", "leaves", "payroll", "documents", "communications"],
      client: ["projects", "progress", "documents", "finance"],
    };
    const roleActions: Record<string, string[]> = {
      company_owner: ["View", "Create", "Update", "Delete", "Approve", "Export", "Manage"],
      hr_manager: ["View", "Create", "Update", "Approve", "Export"],
      finance_manager: ["View", "Create", "Update", "Approve", "Export"],
      project_manager: ["View", "Create", "Update", "Approve", "Export"],
      site_engineer: ["View", "Create"],
      site_supervisor: ["View", "Create"],
      storekeeper: ["View", "Create", "Update"],
      purchase_manager: ["View", "Create", "Update", "Approve", "Export"],
      safety_officer: ["View", "Create", "Update", "Approve"],
      contractor: ["View", "Create"],
      employee: ["View", "Create"],
      client: ["View", "Export"],
    };
    const roleBySlug = new Map([...this.roles.values()].map((role) => [role.slug, role]));
    for (const [index, account] of demoAccounts.entries()) {
      const roleSlug = demoRoleSlugs[index];
      let role = roleBySlug.get(roleSlug);
      if (!role) {
        role = {
          id: `e0000000-0000-0000-0000-${String(index + 1).padStart(12, "0")}`,
          companyId: roleSlug === "super_admin" ? null : apexCompany.id,
          name: account.role,
          slug: roleSlug,
          description: account.description,
          isSystemRole: ["super_admin", "company_owner", "company_admin"].includes(roleSlug),
          createdAt: now,
          updatedAt: now,
        };
        this.roles.set(role.id, role);
        roleBySlug.set(roleSlug, role);
      }

      const user: DbUser = {
        id: `d0000000-0000-0000-0000-${String(index + 1).padStart(12, "0")}`,
        email: account.email,
        phoneNumber: `+919900000${String(index + 1).padStart(3, "0")}`,
        passwordHash: seedPasswordHash,
        fullName: account.name,
        isActive: true,
        isEmailVerified: true,
        mfaEnabled: false,
        createdAt: now,
        updatedAt: now,
      };
      this.users.set(user.id, user);

      const membershipId = `dm000000-0000-0000-0000-${String(index + 1).padStart(12, "0")}`;
      this.memberships.set(membershipId, {
        id: membershipId,
        userId: user.id,
        companyId: apexCompany.id,
        defaultBranchId: blrBranch.id,
        isDefault: true,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });

      const assignmentId = `dr000000-0000-0000-0000-${String(index + 1).padStart(12, "0")}`;
      this.userRoles.set(assignmentId, {
        id: assignmentId,
        companyId: apexCompany.id,
        userId: user.id,
        roleId: role.id,
        ...(projectScopedRoles.has(roleSlug) ? { projectId: scopedProjectId } : {}),
        createdAt: now,
      });

      const allowedResources = roleResources[roleSlug] || [];
      for (const permission of this.permissions.values()) {
        if (allowedResources.includes(permission.resource) && (roleActions[roleSlug] || []).includes(permission.action)) {
          this.rolePermissions.set(`${role.id}_${permission.id}`, {
            roleId: role.id,
            permissionId: permission.id,
            createdAt: now,
          });
        }
      }

      if (roleSlug === "employee") {
        const employeeId = "e1000000-0000-0000-0000-000000000001";
        this.employees.set(employeeId, {
          id: employeeId,
          companyId: apexCompany.id,
          branchId: blrBranch.id,
          userId: user.id,
          assignedProjectId: scopedProjectId,
          assignedSiteId: "s0000001-0000-0000-0000-000000000001",
          employeeCode: "EMP-DEMO-001",
          firstName: "Neha",
          lastName: "Kumar",
          email: account.email,
          phone: user.phoneNumber || "+919900000014",
          employmentType: "PERMANENT",
          status: "ACTIVE",
          joiningDate: new Date("2022-04-01T00:00:00.000Z"),
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    // 8. Departments & Designations
    const deptCivil: DbDepartment = {
      id: "dept0001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      code: "CIVIL-ENG",
      name: "Civil Engineering & Site Execution",
      createdAt: now,
      updatedAt: now,
    };

    const deptSafety: DbDepartment = {
      id: "dept0002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      code: "QA-QC-HSE",
      name: "Quality Assurance & Health, Safety, Environment",
      createdAt: now,
      updatedAt: now,
    };

    this.departments.set(deptCivil.id, deptCivil);
    this.departments.set(deptSafety.id, deptSafety);

    const desigDirector: DbDesignation = {
      id: "desig001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      title: "Project Director",
      level: 1,
      createdAt: now,
      updatedAt: now,
    };

    const desigPM: DbDesignation = {
      id: "desig002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      title: "Senior Project Manager",
      level: 2,
      createdAt: now,
      updatedAt: now,
    };

    const desigSiteEng: DbDesignation = {
      id: "desig003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      title: "Site In-Charge Engineer",
      level: 3,
      createdAt: now,
      updatedAt: now,
    };

    const desigSafetyOfficer: DbDesignation = {
      id: "desig004-0000-0000-0000-000000000004",
      companyId: apexCompany.id,
      title: "Safety & Quality Officer",
      level: 4,
      createdAt: now,
      updatedAt: now,
    };

    this.designations.set(desigDirector.id, desigDirector);
    this.designations.set(desigPM.id, desigPM);
    this.designations.set(desigSiteEng.id, desigSiteEng);
    this.designations.set(desigSafetyOfficer.id, desigSafetyOfficer);

    // 9. Employees
    const empRajesh: DbEmployee = {
      id: "e0000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      branchId: blrBranch.id,
      userId: apexAdminUser.id,
      departmentId: deptCivil.id,
      designationId: desigDirector.id,
      reportingManagerId: null,
      assignedProjectId: "a0000001-0000-0000-0000-000000000001",
      employeeCode: "EMP-APEX-001",
      firstName: "Rajesh",
      lastName: "Menon",
      email: apexAdminUser.email,
      phone: "+919876500001",
      employmentType: "PERMANENT",
      status: "ACTIVE",
      joiningDate: new Date("2020-03-01"),
      dateOfBirth: new Date("1980-05-14"),
      gender: "MALE",
      maritalStatus: "MARRIED",
      bloodGroup: "O+",
      nationality: "Indian",
      address: "124 Palm Meadows, Whitefield, Bengaluru",
      emergencyContactName: "Priya Menon",
      emergencyContactPhone: "+919876500099",
      emergencyContactRelation: "Spouse",
      panNumber: "ABCDE1234F",
      aadhaarNumber: "9876-5432-1012",
      bankAccountNumber: "001122334455",
      bankIfsc: "HDFC0001234",
      bankName: "HDFC Bank",
      createdAt: now,
      updatedAt: now,
    };

    const empVikram: DbEmployee = {
      id: "e0000002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      branchId: blrBranch.id,
      userId: engineerUser.id,
      departmentId: deptCivil.id,
      designationId: desigSiteEng.id,
      reportingManagerId: "e0000003-0000-0000-0000-000000000003", // Suresh Kumar
      assignedProjectId: "a0000001-0000-0000-0000-000000000001",
      assignedSiteId: "s0000001-0000-0000-0000-000000000001",
      employeeCode: "EMP-APEX-002",
      firstName: "Vikram",
      lastName: "Singh",
      email: engineerUser.email,
      phone: "+919876500003",
      employmentType: "PERMANENT",
      status: "ACTIVE",
      joiningDate: new Date("2024-01-15"),
      dateOfBirth: new Date("1994-08-22"),
      gender: "MALE",
      maritalStatus: "SINGLE",
      bloodGroup: "B+",
      nationality: "Indian",
      address: "Flat 402, Green Glen Layout, Bellandur, Bengaluru",
      emergencyContactName: "Harbhajan Singh",
      emergencyContactPhone: "+919876500088",
      emergencyContactRelation: "Father",
      panNumber: "BCDEF5678G",
      aadhaarNumber: "8765-4321-2109",
      bankAccountNumber: "998877665544",
      bankIfsc: "ICIC0005678",
      bankName: "ICICI Bank",
      createdAt: now,
      updatedAt: now,
    };

    const empSuresh: DbEmployee = {
      id: "e0000003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      branchId: blrBranch.id,
      userId: pmUser.id,
      departmentId: deptCivil.id,
      designationId: desigPM.id,
      reportingManagerId: empRajesh.id,
      assignedProjectId: "a0000001-0000-0000-0000-000000000001",
      employeeCode: "EMP-APEX-003",
      firstName: "Suresh",
      lastName: "Kumar",
      email: pmUser.email,
      phone: "+919876500002",
      employmentType: "PERMANENT",
      status: "ACTIVE",
      joiningDate: new Date("2022-06-10"),
      dateOfBirth: new Date("1986-11-30"),
      gender: "MALE",
      maritalStatus: "MARRIED",
      bloodGroup: "A+",
      nationality: "Indian",
      address: "88 Silver County, Haralur Road, Bengaluru",
      emergencyContactName: "Meenakshi Kumar",
      emergencyContactPhone: "+919876500077",
      emergencyContactRelation: "Spouse",
      panNumber: "CDEFG9012H",
      aadhaarNumber: "7654-3210-3210",
      bankAccountNumber: "554433221100",
      bankIfsc: "SBIN0009012",
      bankName: "State Bank of India",
      createdAt: now,
      updatedAt: now,
    };

    const empAnanya: DbEmployee = {
      id: "e0000004-0000-0000-0000-000000000004",
      companyId: apexCompany.id,
      branchId: blrBranch.id,
      departmentId: deptSafety.id,
      designationId: desigSafetyOfficer.id,
      reportingManagerId: empSuresh.id,
      assignedProjectId: "a0000001-0000-0000-0000-000000000001",
      assignedSiteId: "s0000001-0000-0000-0000-000000000001",
      employeeCode: "EMP-APEX-004",
      firstName: "Ananya",
      lastName: "Sharma",
      email: "ananya.sharma@apexinfra.com",
      phone: "+919876500004",
      employmentType: "CONTRACTUAL",
      status: "ACTIVE",
      joiningDate: new Date("2025-02-01"),
      dateOfBirth: new Date("1996-04-18"),
      gender: "FEMALE",
      maritalStatus: "SINGLE",
      bloodGroup: "O-",
      nationality: "Indian",
      address: "Tower 2 Flat 1004, Sobha Dream Acres, Panathur, Bengaluru",
      emergencyContactName: "Rakesh Sharma",
      emergencyContactPhone: "+919876500066",
      emergencyContactRelation: "Father",
      panNumber: "DEFGH3456I",
      aadhaarNumber: "6543-2109-4321",
      bankAccountNumber: "667788990011",
      bankIfsc: "KKBK0003456",
      bankName: "Kotak Mahindra Bank",
      createdAt: now,
      updatedAt: now,
    };

    this.employees.set(empRajesh.id, empRajesh);
    this.employees.set(empVikram.id, empVikram);
    this.employees.set(empSuresh.id, empSuresh);
    this.employees.set(empAnanya.id, empAnanya);

    // 10. Salary Structures
    this.salaryStructures.set(empVikram.id, {
      id: "sal0001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      employeeId: empVikram.id,
      baseSalary: 45000,
      hra: 15000,
      conveyanceAllowance: 3000,
      siteAllowance: 5000,
      specialAllowance: 2000,
      pfEmployeePercent: 12.0,
      esiEmployeePercent: 0.75,
      professionalTax: 200,
      effectiveFrom: new Date("2024-01-15"),
      createdAt: now,
      updatedAt: now,
    });

    this.salaryStructures.set(empSuresh.id, {
      id: "sal0002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      employeeId: empSuresh.id,
      baseSalary: 75000,
      hra: 25000,
      conveyanceAllowance: 5000,
      siteAllowance: 8000,
      specialAllowance: 5000,
      pfEmployeePercent: 12.0,
      esiEmployeePercent: 0.0,
      professionalTax: 200,
      effectiveFrom: new Date("2022-06-10"),
      createdAt: now,
      updatedAt: now,
    });

    // 11. Employee Documents
    this.employeeDocuments.set("doc001", {
      id: "doc001",
      companyId: apexCompany.id,
      employeeId: empVikram.id,
      documentType: "ID_PROOF",
      title: "Government Aadhaar Card Identification",
      fileName: "aadhaar_vikram_singh.pdf",
      fileUrl: "/docs/aadhaar_vikram.pdf",
      verificationStatus: "VERIFIED",
      verifiedByUserId: apexAdminUser.id,
      verifiedAt: now,
      createdAt: now,
    });

    this.employeeDocuments.set("doc002", {
      id: "doc002",
      companyId: apexCompany.id,
      employeeId: empVikram.id,
      documentType: "EMPLOYMENT_CONTRACT",
      title: "Signed Permanent Employment Appointment Letter",
      fileName: "appointment_letter_vikram.pdf",
      fileUrl: "/docs/appointment_letter_vikram.pdf",
      verificationStatus: "VERIFIED",
      verifiedByUserId: apexAdminUser.id,
      verifiedAt: now,
      createdAt: now,
    });

    this.employeeDocuments.set("doc003", {
      id: "doc003",
      companyId: apexCompany.id,
      employeeId: empAnanya.id,
      documentType: "CERTIFICATION",
      title: "OSHA-30 Construction Site Safety Certificate",
      fileName: "osha30_ananya_sharma.pdf",
      fileUrl: "/docs/osha30_ananya.pdf",
      verificationStatus: "PENDING",
      createdAt: now,
    });

    // 12. Employee History
    this.employeeHistories.push({
      id: "eh001",
      companyId: apexCompany.id,
      employeeId: empVikram.id,
      eventType: "JOINED",
      description: "Onboarded as Site In-Charge Engineer for Skyline Tower A",
      changedByUserId: apexAdminUser.id,
      effectiveDate: new Date("2024-01-15"),
      createdAt: now,
    });

    // 13. Labour Contractors
    const contBalaji: DbContractor = {
      id: "c0000001-cont-0000-000000000001",
      companyId: apexCompany.id,
      contractorCode: "CONT-BALAJI-01",
      businessName: "Shree Balaji Labour Supply & Civil Works",
      contractorType: "LABOUR_SUPPLY",
      contactPerson: "Mohan Lal Sharma",
      phone: "+919845012345",
      email: "shreebalaji.labour@gmail.com",
      taxId: "29AAACS1234F1Z1",
      panNumber: "AAACS1234F",
      address: "Plot 45, Peenya Industrial Area 2nd Stage, Bengaluru",
      rating: 4.8,
      contractValidFrom: new Date("2025-01-01"),
      contractValidTo: new Date("2027-12-31"),
      contractRates: {
        MASON: 850,
        BAR_BENDER: 820,
        CARPENTER: 800,
        GENERAL_HELPER: 550,
      },
      agreementDocUrl: "/contracts/shree_balaji_agreement_2025.pdf",
      allocatedProjectIds: ["a0000001-0000-0000-0000-000000000001"],
      allocatedSiteIds: ["s0000001-0000-0000-0000-000000000001"],
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const contSupreme: DbContractor = {
      id: "c0000002-cont-0000-000000000002",
      companyId: apexCompany.id,
      contractorCode: "CONT-SUPREME-02",
      businessName: "Supreme Electricals & MEP Subcontractors",
      contractorType: "ELECTRICAL",
      contactPerson: "Dinesh Verma",
      phone: "+919845098765",
      email: "contact@supremeelectricals.in",
      taxId: "29AAACS5678F1Z9",
      panNumber: "AAACS5678F",
      address: "12 Bommasandra Link Road, Electronic City, Bengaluru",
      rating: 4.6,
      contractValidFrom: new Date("2025-03-01"),
      contractValidTo: new Date("2026-12-31"),
      contractRates: {
        ELECTRICIAN: 850,
        PLUMBER: 830,
        GENERAL_HELPER: 550,
      },
      agreementDocUrl: "/contracts/supreme_electricals_agreement.pdf",
      allocatedProjectIds: ["a0000001-0000-0000-0000-000000000001"],
      allocatedSiteIds: ["s0000002-0000-0000-0000-000000000002"],
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    this.contractors.set(contBalaji.id, contBalaji);
    this.contractors.set(contSupreme.id, contSupreme);

    // 14. Labourers
    const labRamesh: DbLabourer = {
      id: "l0000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      contractorId: contBalaji.id,
      labourerCode: "LAB-001",
      firstName: "Ramesh",
      lastName: "Chand",
      phone: "+919811122233",
      skillLevel: "SKILLED",
      primaryTrade: "MASON",
      dailyWageRate: 850.0,
      hourlyWageRate: 110.0,
      pieceRateWage: 45.0,
      groupName: "Squad A - Structural Masonry",
      availabilityStatus: "AVAILABLE",
      currentProjectId: "a0000001-0000-0000-0000-000000000001",
      currentSiteId: "s0000001-0000-0000-0000-000000000001",
      emergencyPhone: "+919811122299",
      idProofType: "AADHAAR",
      idProofNumber: "3344-5566-7788",
      biometricEnrolled: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const labAnsari: DbLabourer = {
      id: "l0000002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      contractorId: contBalaji.id,
      labourerCode: "LAB-002",
      firstName: "Mohammed",
      lastName: "Ansari",
      phone: "+919822233344",
      skillLevel: "SKILLED",
      primaryTrade: "BAR_BENDER",
      dailyWageRate: 820.0,
      hourlyWageRate: 105.0,
      pieceRateWage: 50.0,
      groupName: "Squad B - Rebar Tying",
      availabilityStatus: "AVAILABLE",
      currentProjectId: "a0000001-0000-0000-0000-000000000001",
      currentSiteId: "s0000001-0000-0000-0000-000000000001",
      emergencyPhone: "+919822233388",
      idProofType: "AADHAAR",
      idProofNumber: "4455-6677-8899",
      biometricEnrolled: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const labPappu: DbLabourer = {
      id: "l0000003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      contractorId: contBalaji.id,
      labourerCode: "LAB-003",
      firstName: "Pappu",
      lastName: "Yadav",
      phone: "+919833344455",
      skillLevel: "UNSKILLED",
      primaryTrade: "GENERAL_HELPER",
      dailyWageRate: 550.0,
      hourlyWageRate: 70.0,
      pieceRateWage: 0.0,
      groupName: "Squad C - General Material Handling",
      availabilityStatus: "AVAILABLE",
      currentProjectId: "a0000001-0000-0000-0000-000000000001",
      currentSiteId: "s0000001-0000-0000-0000-000000000001",
      biometricEnrolled: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const labGurpreet: DbLabourer = {
      id: "l0000004-0000-0000-0000-000000000004",
      companyId: apexCompany.id,
      contractorId: contBalaji.id,
      labourerCode: "LAB-004",
      firstName: "Gurpreet",
      lastName: "Singh",
      phone: "+919844455566",
      skillLevel: "SKILLED",
      primaryTrade: "CARPENTER",
      dailyWageRate: 800.0,
      hourlyWageRate: 100.0,
      pieceRateWage: 40.0,
      groupName: "Squad D - Formwork Shuttering",
      availabilityStatus: "AVAILABLE",
      currentProjectId: "a0000001-0000-0000-0000-000000000001",
      currentSiteId: "s0000001-0000-0000-0000-000000000001",
      biometricEnrolled: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const labSunil: DbLabourer = {
      id: "l0000005-0000-0000-0000-000000000005",
      companyId: apexCompany.id,
      contractorId: contSupreme.id,
      labourerCode: "LAB-005",
      firstName: "Sunil",
      lastName: "Kumar",
      phone: "+919855566677",
      skillLevel: "SKILLED",
      primaryTrade: "ELECTRICIAN",
      dailyWageRate: 850.0,
      hourlyWageRate: 110.0,
      pieceRateWage: 0.0,
      groupName: "MEP Electrical Unit 1",
      availabilityStatus: "AVAILABLE",
      currentProjectId: "a0000001-0000-0000-0000-000000000001",
      currentSiteId: "s0000002-0000-0000-0000-000000000002",
      biometricEnrolled: false,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    this.labourers.set(labRamesh.id, labRamesh);
    this.labourers.set(labAnsari.id, labAnsari);
    this.labourers.set(labPappu.id, labPappu);
    this.labourers.set(labGurpreet.id, labGurpreet);
    this.labourers.set(labSunil.id, labSunil);

    // 15. Labour Advances
    this.labourAdvances.set("adv001", {
      id: "adv001",
      companyId: apexCompany.id,
      labourerId: labRamesh.id,
      amount: 3000,
      requestDate: new Date("2026-11-01"),
      reason: "Emergency hospital expense for family",
      status: "APPROVED",
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2026-11-02"),
      createdAt: now,
    });

    this.labourAdvances.set("adv002", {
      id: "adv002",
      companyId: apexCompany.id,
      labourerId: labPappu.id,
      amount: 1500,
      requestDate: new Date("2026-11-05"),
      reason: "Travel fare to native hometown",
      status: "PENDING",
      createdAt: now,
    });

    // 16. Contractor Bills & Payments
    const bill1: DbContractorBill = {
      id: "bill001",
      companyId: apexCompany.id,
      contractorId: contBalaji.id,
      billNumber: "BILL-2026-10-BALAJI",
      projectId: "a0000001-0000-0000-0000-000000000001",
      siteId: "s0000001-0000-0000-0000-000000000001",
      periodStartDate: new Date("2026-10-01"),
      periodEndDate: new Date("2026-10-31"),
      mandaysCount: 320,
      grossAmount: 245000,
      deductionsAmount: 12000, // TDS & advance deductions
      netPayable: 233000,
      paidAmount: 233000,
      status: "PAID",
      submittedDate: new Date("2026-11-01"),
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2026-11-03"),
      notes: "Fully verified with biometric punch logs. TDS 2% deducted.",
      createdAt: now,
      updatedAt: now,
    };

    const bill2: DbContractorBill = {
      id: "bill002",
      companyId: apexCompany.id,
      contractorId: contBalaji.id,
      billNumber: "BILL-2026-11-BALAJI",
      projectId: "a0000001-0000-0000-0000-000000000001",
      siteId: "s0000001-0000-0000-0000-000000000001",
      periodStartDate: new Date("2026-11-01"),
      periodEndDate: new Date("2026-11-15"),
      mandaysCount: 280,
      grossAmount: 215000,
      deductionsAmount: 10000,
      netPayable: 205000,
      paidAmount: 100000,
      status: "PARTIALLY_PAID",
      submittedDate: new Date("2026-11-16"),
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2026-11-18"),
      notes: "First installment ₹100,000 disbursed via NEFT. Outstanding: ₹105,000.",
      createdAt: now,
      updatedAt: now,
    };

    this.contractorBills.set(bill1.id, bill1);
    this.contractorBills.set(bill2.id, bill2);

    this.contractorPayments.set("pay001", {
      id: "pay001",
      companyId: apexCompany.id,
      contractorId: contBalaji.id,
      billId: bill1.id,
      amount: 233000,
      paymentDate: new Date("2026-11-04"),
      paymentMode: "BANK_TRANSFER",
      referenceNumber: "UTR-HDFC-9918237462",
      notes: "Full settlement for October billing cycle",
      createdAt: now,
    });

    this.contractorPayments.set("pay002", {
      id: "pay002",
      companyId: apexCompany.id,
      contractorId: contBalaji.id,
      billId: bill2.id,
      amount: 100000,
      paymentDate: new Date("2026-11-19"),
      paymentMode: "BANK_TRANSFER",
      referenceNumber: "UTR-HDFC-8827364519",
      notes: "Part payment 1 of 2",
      createdAt: now,
    });

    // 17. Leaves
    const leaveCL: DbLeaveType = {
      id: "lt001",
      companyId: apexCompany.id,
      code: "CL",
      name: "Casual Leave",
      annualDaysAllowed: 12,
      isCarryForward: false,
      createdAt: now,
    };

    const leaveSL: DbLeaveType = {
      id: "lt002",
      companyId: apexCompany.id,
      code: "SL",
      name: "Sick Leave",
      annualDaysAllowed: 8,
      isCarryForward: false,
      createdAt: now,
    };

    const leaveEL: DbLeaveType = {
      id: "lt003",
      companyId: apexCompany.id,
      code: "EL",
      name: "Earned Leave",
      annualDaysAllowed: 15,
      isCarryForward: true,
      createdAt: now,
    };

    this.leaveTypes.set(leaveCL.id, leaveCL);
    this.leaveTypes.set(leaveSL.id, leaveSL);
    this.leaveTypes.set(leaveEL.id, leaveEL);

    this.leaveBalances.set(`${empVikram.id}_${leaveCL.id}`, {
      id: "lb001",
      companyId: apexCompany.id,
      employeeId: empVikram.id,
      leaveTypeId: leaveCL.id,
      year: 2026,
      allocatedDays: 12,
      usedDays: 2,
      pendingDays: 0,
    });

    this.leaveBalances.set(`${empVikram.id}_${leaveSL.id}`, {
      id: "lb002",
      companyId: apexCompany.id,
      employeeId: empVikram.id,
      leaveTypeId: leaveSL.id,
      year: 2026,
      allocatedDays: 8,
      usedDays: 1,
      pendingDays: 0,
    });

    this.leaveBalances.set(`${empVikram.id}_${leaveEL.id}`, {
      id: "lb003",
      companyId: apexCompany.id,
      employeeId: empVikram.id,
      leaveTypeId: leaveEL.id,
      year: 2026,
      allocatedDays: 15,
      usedDays: 0,
      pendingDays: 0,
    });

    this.leaveRequests.set("lr001", {
      id: "lr001",
      companyId: apexCompany.id,
      employeeId: empVikram.id,
      leaveTypeId: leaveCL.id,
      startDate: new Date("2026-10-12"),
      endDate: new Date("2026-10-13"),
      daysCount: 2,
      reason: "Family function in Chandigarh",
      status: "APPROVED",
      approvedByUserId: pmUser.id,
      approvedAt: new Date("2026-10-10"),
      createdAt: now,
      updatedAt: now,
    });

    // 18. Announcements
    this.announcements.set("ann001", {
      id: "ann001",
      companyId: apexCompany.id,
      title: "Mandatory Monsoon Safety & Scaffold Inspection Protocol",
      content:
        "All site engineers and safety officers must complete the daily double-coupler scaffolding check and ensure high-voltage dewatering pumps are inspected every morning before work permits are signed.",
      priority: "HIGH",
      category: "SAFETY",
      publishedAt: new Date("2026-11-01"),
      authorName: "Rajesh Menon (VP Operations)",
    });

    this.announcements.set("ann002", {
      id: "ann002",
      companyId: apexCompany.id,
      title: "Biometric & PostGIS Punch Synchronization Update",
      content:
        "Field punch records for permanent staff and daily wage labour gangs are now synchronized in real-time with contractor billing accounts. Ensure all gang transfers are logged via the portal.",
      priority: "NORMAL",
      category: "OPERATIONS",
      publishedAt: new Date("2026-11-05"),
      authorName: "Corporate HR & ERP Team",
    });

    // 10. Project
    const projectSkyline: DbProject = {
      id: "a0000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      branchId: blrBranch.id,
      projectCode: "PRJ-SKY-001",
      name: "Skyline Tech Park Phase 2",
      description: "Grade-A Commercial IT Park Campus with 3 High-Rise Towers & Amenity Center",
      clientName: "Skyline Developers Realty Pvt Ltd",
      clientContactPerson: "Naveen Goel (Director Projects)",
      clientPhone: "+91 98450 11223",
      clientEmail: "naveen.goel@skylinedev.com",
      projectManagerId: empSuresh.id,
      contractValue: 450000000,
      budget: 380000000,
      status: "ACTIVE",
      healthStatus: "ON_TRACK",
      startDate: new Date("2025-01-01"),
      plannedEndDate: new Date("2027-12-31"),
      actualStartDate: new Date("2025-01-10"),
      assignedSiteIds: ["s0000001-0000-0000-0000-000000000001", "s0000002-0000-0000-0000-000000000002"],
      assignedEmployeeIds: [empSuresh.id, empVikram.id, empAnanya.id],
      assignedLabourerIds: ["l0000001-0000-0000-0000-000000000001", "l0000002-0000-0000-0000-000000000002", "l0000003-0000-0000-0000-000000000003"],
      overallProgressPercent: 38.5,
      createdAt: now,
      updatedAt: now,
    };

    this.projects.set(projectSkyline.id, projectSkyline);

    // 11. Authorized Construction Sites
    const siteTowerA: DbSite = {
      id: "s0000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteCode: "SITE-SKY-TOWER-A",
      name: "Skyline Tower A & Basement Podium",
      description: "Commercial Office Tower G+24 with double basement civil works",
      siteEngineerId: empVikram.id,
      addressLine1: "Outer Ring Road, Near Bellandur Flyover",
      addressLine2: "Kadubeesanahalli Junction",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560103",
      status: "ACTIVE_CONSTRUCTION",
      latitude: 12.935242,
      longitude: 77.694602,
      radiusMeters: 150.0,
      maxAccuracyMeters: 50.0,
      createdAt: now,
      updatedAt: now,
    };

    const siteClubhouse: DbSite = {
      id: "s0000002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteCode: "SITE-SKY-CLUBHOUSE",
      name: "Skyline Central Amenity Hub & Clubhouse",
      description: "Central recreational structure and sports pavilion",
      siteEngineerId: empVikram.id,
      addressLine1: "Outer Ring Road, Bellandur East Gate",
      addressLine2: "Devarabisanahalli",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560103",
      status: "ACTIVE_CONSTRUCTION",
      latitude: 12.936500,
      longitude: 77.695800,
      radiusMeters: 80.0,
      maxAccuracyMeters: 40.0,
      createdAt: now,
      updatedAt: now,
    };

    this.sites.set(siteTowerA.id, siteTowerA);
    this.sites.set(siteClubhouse.id, siteClubhouse);

    // 12. Site Geofences
    const geofenceTowerA: DbSiteGeofence = {
      id: "g0000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      siteId: siteTowerA.id,
      name: "Tower A Main Gate Circular Perimeter (150m)",
      geofenceType: "CIRCULAR",
      centerLatitude: 12.935242,
      centerLongitude: 77.694602,
      radiusMeters: 150.0,
      isActive: true,
      metadata: {
        maxAccuracyMeters: 50.0,
        gracePeriodMinutes: 15,
        requireSelfie: false,
        requireQr: false,
      },
      createdAt: now,
      updatedAt: now,
    };

    const geofenceClubhouse: DbSiteGeofence = {
      id: "g0000002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      siteId: siteClubhouse.id,
      name: "Clubhouse Amenity Hub Circular Perimeter (80m)",
      geofenceType: "CIRCULAR",
      centerLatitude: 12.936500,
      centerLongitude: 77.695800,
      radiusMeters: 80.0,
      isActive: true,
      metadata: {
        maxAccuracyMeters: 40.0,
        gracePeriodMinutes: 15,
        requireSelfie: false,
        requireQr: false,
      },
      createdAt: now,
      updatedAt: now,
    };

    this.geofences.set(geofenceTowerA.id, geofenceTowerA);
    this.geofences.set(geofenceClubhouse.id, geofenceClubhouse);

    // 13. Geofence Configuration History
    this.geofenceHistories.push({
      id: "gh000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      siteId: siteTowerA.id,
      geofenceId: geofenceTowerA.id,
      changedByUserId: apexAdminUser.id,
      oldRadiusMeters: 0,
      newRadiusMeters: 150.0,
      oldCenterLatitude: null,
      newCenterLatitude: 12.935242,
      oldCenterLongitude: null,
      newCenterLongitude: 77.694602,
      reason: "Initial baseline geofence configuration for Tower A perimeter",
      timestamp: new Date("2026-01-15T09:00:00Z"),
    });

    this.geofenceHistories.push({
      id: "gh000002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      siteId: siteClubhouse.id,
      geofenceId: geofenceClubhouse.id,
      changedByUserId: apexAdminUser.id,
      oldRadiusMeters: 0,
      newRadiusMeters: 80.0,
      oldCenterLatitude: null,
      newCenterLatitude: 12.936500,
      oldCenterLongitude: null,
      newCenterLongitude: 77.695800,
      reason: "Initial baseline geofence configuration for Clubhouse zone",
      timestamp: new Date("2026-01-15T09:05:00Z"),
    });

    // 14. Shifts
    const generalShift: DbShift = {
      id: "h0000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      code: "GEN-DAY",
      name: "General Day Shift",
      startTime: "08:00:00",
      endTime: "17:00:00",
      gracePeriodMinutes: 15,
      breakDurationMinutes: 60,
      halfDayThresholdMinutes: 240,
      fullDayThresholdMinutes: 480,
      isNightShift: false,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const nightShift: DbShift = {
      id: "h0000002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      code: "NIGHT-POUR",
      name: "Night Concrete Pour Shift",
      startTime: "20:00:00",
      endTime: "05:00:00",
      gracePeriodMinutes: 15,
      breakDurationMinutes: 60,
      halfDayThresholdMinutes: 240,
      fullDayThresholdMinutes: 480,
      isNightShift: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    this.shifts.set(generalShift.id, generalShift);
    this.shifts.set(nightShift.id, nightShift);

    // 15. Site Assignments
    const assignVikramSite1: DbSiteAssignment = {
      id: "sa000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      siteId: siteTowerA.id,
      assigneeType: "EMPLOYEE",
      employeeId: empVikram.id,
      roleOnSite: "Site In-Charge Engineer",
      assignedFrom: new Date("2026-01-15"),
      assignedTo: null,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const assignRameshSite1: DbSiteAssignment = {
      id: "sa000002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      siteId: siteTowerA.id,
      assigneeType: "LABOURER",
      labourerId: labRamesh.id,
      roleOnSite: "Head Mason",
      assignedFrom: new Date("2026-01-15"),
      assignedTo: null,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const assignAnsariSite1: DbSiteAssignment = {
      id: "sa000003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      siteId: siteTowerA.id,
      assigneeType: "LABOURER",
      labourerId: labAnsari.id,
      roleOnSite: "Lead Bar Bender",
      assignedFrom: new Date("2026-01-15"),
      assignedTo: null,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    this.siteAssignments.set(assignVikramSite1.id, assignVikramSite1);
    this.siteAssignments.set(assignRameshSite1.id, assignRameshSite1);
    this.siteAssignments.set(assignAnsariSite1.id, assignAnsariSite1);

    // 12. Project Management Documents
    const pDoc1: DbProjectDocument = {
      id: "pdoc001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      documentType: "CONTRACT",
      title: "Main General Contractor Agreement (FIDIC Red Book)",
      fileName: "skyline_gc_contract_executed.pdf",
      fileUrl: "https://vault.construct360.local/projects/contracts/skyline_gc.pdf",
      fileSizeBytes: 4820120,
      version: "v1.0",
      uploadedByUserId: apexAdminUser.id,
      createdAt: new Date("2025-01-05"),
    };
    const pDoc2: DbProjectDocument = {
      id: "pdoc002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      documentType: "ARCHITECTURAL_DRAWING",
      title: "Tower A & Podium Working Architectural Drawings",
      fileName: "arch_tower_a_podium_rev4.dwg",
      fileUrl: "https://vault.construct360.local/projects/drawings/arch_tower_a.dwg",
      fileSizeBytes: 24500100,
      version: "R4",
      uploadedByUserId: pmUser.id,
      createdAt: new Date("2025-01-12"),
    };
    const pDoc3: DbProjectDocument = {
      id: "pdoc003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      documentType: "BOQ",
      title: "Itemized Master BOQ & Civil Schedule of Rates",
      fileName: "skyline_itemized_boq_rev2.xlsx",
      fileUrl: "https://vault.construct360.local/projects/boq/skyline_boq.xlsx",
      fileSizeBytes: 1250800,
      version: "v2.1",
      uploadedByUserId: pmUser.id,
      createdAt: new Date("2025-01-15"),
    };

    this.projectDocuments.set(pDoc1.id, pDoc1);
    this.projectDocuments.set(pDoc2.id, pDoc2);
    this.projectDocuments.set(pDoc3.id, pDoc3);

    // 13. Project Audit History
    this.projectHistories.push(
      {
        id: "ph001",
        companyId: apexCompany.id,
        projectId: projectSkyline.id,
        eventType: "PROJECT_CREATED",
        description: "Project registered with initial budget of ₹380,000,000",
        changedByUserId: apexAdminUser.id,
        newValue: "PLANNING",
        effectiveDate: new Date("2025-01-01"),
        createdAt: new Date("2025-01-01"),
      },
      {
        id: "ph002",
        companyId: apexCompany.id,
        projectId: projectSkyline.id,
        eventType: "STATUS_CHANGE",
        description: "Status advanced to ACTIVE after site mobilization",
        changedByUserId: apexAdminUser.id,
        oldValue: "PLANNING",
        newValue: "ACTIVE",
        effectiveDate: new Date("2025-01-10"),
        createdAt: new Date("2025-01-10"),
      },
      {
        id: "ph003",
        companyId: apexCompany.id,
        projectId: projectSkyline.id,
        eventType: "MANAGER_ASSIGNED",
        description: "Suresh Kumar appointed as Project Manager",
        changedByUserId: apexAdminUser.id,
        newValue: pmUser.fullName,
        effectiveDate: new Date("2025-01-10"),
        createdAt: new Date("2025-01-10"),
      }
    );

    // 14. Work Breakdown Structure (WBS)
    const wbs1: DbWbsNode = {
      id: "wbs001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      wbsCode: "1.0",
      name: "Substructure & Deep Basements",
      description: "Earthwork, shoring systems, raft foundation and retaining walls",
      orderIndex: 1,
      createdAt: now,
    };
    const wbs2: DbWbsNode = {
      id: "wbs002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      wbsCode: "1.1",
      name: "Excavation, Soil Nailing & Dewatering",
      parentWbsId: wbs1.id,
      orderIndex: 2,
      createdAt: now,
    };
    const wbs3: DbWbsNode = {
      id: "wbs003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      wbsCode: "1.2",
      name: "Raft Foundation & Waterproofing Barrier",
      parentWbsId: wbs1.id,
      orderIndex: 3,
      createdAt: now,
    };
    const wbs4: DbWbsNode = {
      id: "wbs004-0000-0000-0000-000000000004",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      wbsCode: "2.0",
      name: "Superstructure Reinforced Concrete Framing",
      description: "Columns, core shear walls, and post-tensioned slabs",
      orderIndex: 4,
      createdAt: now,
    };
    const wbs5: DbWbsNode = {
      id: "wbs005-0000-0000-0000-000000000005",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      wbsCode: "2.1",
      name: "Tower Columns & Central Core Walls",
      parentWbsId: wbs4.id,
      orderIndex: 5,
      createdAt: now,
    };
    const wbs6: DbWbsNode = {
      id: "wbs006-0000-0000-0000-000000000006",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      wbsCode: "2.2",
      name: "Post-Tensioned Slabs & Beams",
      parentWbsId: wbs4.id,
      orderIndex: 6,
      createdAt: now,
    };

    this.wbsNodes.set(wbs1.id, wbs1);
    this.wbsNodes.set(wbs2.id, wbs2);
    this.wbsNodes.set(wbs3.id, wbs3);
    this.wbsNodes.set(wbs4.id, wbs4);
    this.wbsNodes.set(wbs5.id, wbs5);
    this.wbsNodes.set(wbs6.id, wbs6);

    // 15. Project Tasks & Milestones
    const task1: DbProjectTask = {
      id: "tsk001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      wbsNodeId: wbs2.id,
      taskCode: "TSK-001",
      title: "Soil Excavation & Strut Shoring",
      description: "Deep pit bulk excavation down to -11.5m level with diaphragm anchor struts",
      priority: "CRITICAL",
      status: "COMPLETED",
      completionPercent: 100,
      isMilestone: false,
      plannedStartDate: new Date("2025-01-15"),
      plannedEndDate: new Date("2025-03-31"),
      actualStartDate: new Date("2025-01-15"),
      actualEndDate: new Date("2025-03-25"),
      assignedEmployeeIds: [empVikram.id],
      assignedContractorId: "c0000001-0000-0000-0000-000000000001",
      siteId: siteTowerA.id,
      plannedManHours: 3200,
      actualManHours: 3100,
      createdAt: now,
      updatedAt: now,
    };

    const task2: DbProjectTask = {
      id: "tsk002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      wbsNodeId: wbs3.id,
      taskCode: "TSK-002",
      title: "Raft Rebar Binding & Anti-Termite Layer",
      description: "Heavy 32mm bottom & top mesh rebar tying with waterproofing membrane",
      priority: "HIGH",
      status: "COMPLETED",
      completionPercent: 100,
      isMilestone: false,
      plannedStartDate: new Date("2025-04-01"),
      plannedEndDate: new Date("2025-05-30"),
      actualStartDate: new Date("2025-04-02"),
      actualEndDate: new Date("2025-05-28"),
      assignedEmployeeIds: [empVikram.id],
      assignedContractorId: "c0000001-0000-0000-0000-000000000001",
      siteId: siteTowerA.id,
      plannedManHours: 4500,
      actualManHours: 4420,
      createdAt: now,
      updatedAt: now,
    };

    const task3: DbProjectTask = {
      id: "tsk003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      wbsNodeId: wbs3.id,
      taskCode: "TSK-003",
      title: "Raft Foundation Mass M35 Concrete Pour",
      description: "Continuous 36-hour mass concrete pour of 2,800 CUM with temperature sensors",
      priority: "CRITICAL",
      status: "COMPLETED",
      completionPercent: 100,
      isMilestone: true,
      milestoneTitle: "Raft Foundation Complete Sign-off",
      plannedStartDate: new Date("2025-06-01"),
      plannedEndDate: new Date("2025-06-15"),
      actualStartDate: new Date("2025-06-01"),
      actualEndDate: new Date("2025-06-12"),
      assignedEmployeeIds: [empSuresh.id, empVikram.id],
      siteId: siteTowerA.id,
      plannedManHours: 1800,
      actualManHours: 1750,
      createdAt: now,
      updatedAt: now,
    };

    const task4: DbProjectTask = {
      id: "tsk004-0000-0000-0000-000000000004",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      wbsNodeId: wbs5.id,
      taskCode: "TSK-004",
      title: "Basement 2 to 1 Columns & Retaining Wall",
      description: "Formwork erection and M40 concrete casting for basement 1 columns",
      priority: "HIGH",
      status: "IN_PROGRESS",
      completionPercent: 65,
      isMilestone: false,
      plannedStartDate: new Date("2025-06-16"),
      plannedEndDate: new Date("2025-08-31"),
      actualStartDate: new Date("2025-06-18"),
      assignedEmployeeIds: [empVikram.id],
      assignedContractorId: "c0000001-0000-0000-0000-000000000001",
      siteId: siteTowerA.id,
      plannedManHours: 5200,
      actualManHours: 3400,
      createdAt: now,
      updatedAt: now,
    };

    const task5: DbProjectTask = {
      id: "tsk005-0000-0000-0000-000000000005",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      wbsNodeId: wbs6.id,
      taskCode: "TSK-005",
      title: "Ground Floor Podium Slab Post-Tensioning",
      description: "Post-tensioned 300mm flat plate podium slab casting and stressing",
      priority: "CRITICAL",
      status: "NOT_STARTED",
      completionPercent: 0,
      isMilestone: true,
      milestoneTitle: "Plinth & Podium Level Casting",
      plannedStartDate: new Date("2025-09-01"),
      plannedEndDate: new Date("2025-10-31"),
      assignedEmployeeIds: [empSuresh.id, empVikram.id],
      siteId: siteTowerA.id,
      plannedManHours: 4200,
      createdAt: now,
      updatedAt: now,
    };

    const task6: DbProjectTask = {
      id: "tsk006-0000-0000-0000-000000000006",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      wbsNodeId: wbs6.id,
      taskCode: "TSK-006",
      title: "Tower A Structural Frame Level 1 to 10",
      description: "Typical floor slab casting cycle at 10 days per slab floor",
      priority: "MEDIUM",
      status: "NOT_STARTED",
      completionPercent: 0,
      isMilestone: false,
      plannedStartDate: new Date("2025-11-01"),
      plannedEndDate: new Date("2026-06-30"),
      assignedEmployeeIds: [empVikram.id],
      siteId: siteTowerA.id,
      plannedManHours: 18000,
      createdAt: now,
      updatedAt: now,
    };

    this.projectTasks.set(task1.id, task1);
    this.projectTasks.set(task2.id, task2);
    this.projectTasks.set(task3.id, task3);
    this.projectTasks.set(task4.id, task4);
    this.projectTasks.set(task5.id, task5);
    this.projectTasks.set(task6.id, task6);

    // 16. Task Dependencies (Gantt Predecessors)
    const dep1: DbTaskDependency = {
      id: "dep001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      taskId: task2.id,
      predecessorTaskId: task1.id,
      dependencyType: "FINISH_TO_START",
      lagDays: 0,
      createdAt: now,
    };
    const dep2: DbTaskDependency = {
      id: "dep002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      taskId: task3.id,
      predecessorTaskId: task2.id,
      dependencyType: "FINISH_TO_START",
      lagDays: 2,
      createdAt: now,
    };
    const dep3: DbTaskDependency = {
      id: "dep003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      taskId: task4.id,
      predecessorTaskId: task3.id,
      dependencyType: "FINISH_TO_START",
      lagDays: 1,
      createdAt: now,
    };
    const dep4: DbTaskDependency = {
      id: "dep004-0000-0000-0000-000000000004",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      taskId: task5.id,
      predecessorTaskId: task4.id,
      dependencyType: "FINISH_TO_START",
      lagDays: 0,
      createdAt: now,
    };
    const dep5: DbTaskDependency = {
      id: "dep005-0000-0000-0000-000000000005",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      taskId: task6.id,
      predecessorTaskId: task5.id,
      dependencyType: "FINISH_TO_START",
      lagDays: 3,
      createdAt: now,
    };

    this.taskDependencies.set(dep1.id, dep1);
    this.taskDependencies.set(dep2.id, dep2);
    this.taskDependencies.set(dep3.id, dep3);
    this.taskDependencies.set(dep4.id, dep4);
    this.taskDependencies.set(dep5.id, dep5);

    // 17. Construction Progress Activities (BOQ Tracking)
    const act1: DbConstructionProgressActivity = {
      id: "act001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      taskId: task4.id,
      siteId: siteTowerA.id,
      activityCode: "ACT-CONC-M35",
      activityName: "Ready-Mix Concrete Grade M35 (Columns & Slabs)",
      trade: "CONCRETE",
      measurementUnit: "CUM",
      plannedQuantity: 12500,
      actualQuantityExecuted: 4850,
      ratePerUnit: 6400,
      status: "IN_EXECUTION",
      createdAt: now,
      updatedAt: now,
    };
    const act2: DbConstructionProgressActivity = {
      id: "act002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      taskId: task2.id,
      siteId: siteTowerA.id,
      activityCode: "ACT-STEEL-500D",
      activityName: "TMT Reinforcement Fe500D Steel Cutting, Bending & Binding",
      trade: "STEEL",
      measurementUnit: "MT",
      plannedQuantity: 1450,
      actualQuantityExecuted: 620,
      ratePerUnit: 78000,
      status: "IN_EXECUTION",
      createdAt: now,
      updatedAt: now,
    };
    const act3: DbConstructionProgressActivity = {
      id: "act003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      taskId: task4.id,
      siteId: siteTowerA.id,
      activityCode: "ACT-FORMWORK-SHUT",
      activityName: "Film-Faced Shuttering Ply & Aluminium Formwork",
      trade: "FORMWORK",
      measurementUnit: "SQM",
      plannedQuantity: 42000,
      actualQuantityExecuted: 16800,
      ratePerUnit: 420,
      status: "IN_EXECUTION",
      createdAt: now,
      updatedAt: now,
    };
    const act4: DbConstructionProgressActivity = {
      id: "act004-0000-0000-0000-000000000004",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      activityCode: "ACT-MASONRY-AAC",
      activityName: "200mm Autoclaved Aerated Concrete (AAC) Block Masonry",
      trade: "MASONRY",
      measurementUnit: "SQM",
      plannedQuantity: 28000,
      actualQuantityExecuted: 3200,
      ratePerUnit: 950,
      status: "IN_EXECUTION",
      createdAt: now,
      updatedAt: now,
    };

    this.progressActivities.set(act1.id, act1);
    this.progressActivities.set(act2.id, act2);
    this.progressActivities.set(act3.id, act3);
    this.progressActivities.set(act4.id, act4);

    // 18. Progress Measurement Logs with Engineer Verification Sign-Off
    const log1: DbProgressMeasurementLog = {
      id: "log001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      activityId: act1.id,
      measurementDate: new Date("2026-11-04"),
      quantityRecorded: 85,
      locationDescription: "Tower A Basement 1 Column Grid C2-E4",
      recordedByUserId: engineerUser.id,
      verificationStatus: "VERIFIED",
      verifiedByUserId: pmUser.id,
      verifiedAt: new Date("2026-11-05"),
      verificationNotes: "Cube test slump 120mm confirmed OK. Cube compression 7-day strength passed at 26.5 MPa.",
      sitePhotoUrls: ["https://construct360.local/cdn/photos/column_pour_grid_c2.jpg"],
      createdAt: new Date("2026-11-04"),
    };
    const log2: DbProgressMeasurementLog = {
      id: "log002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      activityId: act2.id,
      measurementDate: new Date("2026-11-07"),
      quantityRecorded: 14.5,
      locationDescription: "Tower A Podium Slab PT Tendons & Rebar Grid A1-D4",
      recordedByUserId: engineerUser.id,
      verificationStatus: "PENDING",
      sitePhotoUrls: ["https://construct360.local/cdn/photos/rebar_podium_mesh.jpg"],
      createdAt: new Date("2026-11-07"),
    };

    this.measurementLogs.set(log1.id, log1);
    this.measurementLogs.set(log2.id, log2);

    // 19. Delay Reporting Records
    const del1: DbProjectDelayRecord = {
      id: "del001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      taskId: task1.id,
      siteId: siteTowerA.id,
      delayReasonCategory: "WEATHER_MONSOON",
      delayDaysImpact: 6,
      title: "Unseasonal Cloudburst Pit Inundation",
      description: "Basement pit inundated with 1.2m rainwater; excavation paused while 3 submersible 15HP pumps dewatered sump.",
      mitigationAction: "Deployed additional high-head diesel trash pumps and excavated perimeter cutoff swales.",
      isCriticalPathImpact: false,
      reportedByUserId: engineerUser.id,
      status: "RESOLVED",
      resolvedAt: new Date("2025-02-18"),
      createdAt: new Date("2025-02-12"),
    };
    const del2: DbProjectDelayRecord = {
      id: "del002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      taskId: task2.id,
      siteId: siteTowerA.id,
      delayReasonCategory: "MATERIAL_SHORTAGE",
      delayDaysImpact: 4,
      title: "TMT Rebar Mill Transport Strike",
      description: "Interstate haulage strike delayed delivery of 45 MT 25mm dia reinforcement bars from primary steel producer.",
      mitigationAction: "Procured buffer stock from regional secondary warehouse distributor in Bommasandra.",
      isCriticalPathImpact: true,
      reportedByUserId: pmUser.id,
      status: "RESOLVED",
      resolvedAt: new Date("2025-04-20"),
      createdAt: new Date("2025-04-16"),
    };

    this.delayRecords.set(del1.id, del1);
    this.delayRecords.set(del2.id, del2);

    // 20. Project Financial Expenses
    const exp1: DbProjectExpense = {
      id: "exp001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      costCategory: "LABOUR",
      title: "Cumulative Labour Payroll Muster Disbursal (Q1-Q3)",
      amount: 14250000,
      date: new Date("2025-09-30"),
      referenceType: "LABOUR_PAYROLL",
      vendorOrBeneficiary: "Direct Labour Gangs & Staff",
      notes: "Direct wages for bar benders, masons, carpenters and helpers",
      createdAt: now,
    };
    const exp2: DbProjectExpense = {
      id: "exp002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      costCategory: "MATERIAL",
      title: "Ready-Mix Concrete & TMT Steel Consignments",
      amount: 48600000,
      date: new Date("2025-10-15"),
      referenceType: "MATERIAL_PO",
      vendorOrBeneficiary: "UltraTech RMC & JSW Steel Ltd",
      notes: "Bulk concrete supply and primary rebar bundles",
      createdAt: now,
    };
    const exp3: DbProjectExpense = {
      id: "exp003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      costCategory: "EQUIPMENT",
      title: "Potain Tower Crane & Mobile Boom Placer Rental",
      amount: 6800000,
      date: new Date("2025-10-20"),
      referenceType: "EQUIPMENT_RENTAL",
      vendorOrBeneficiary: "Action Construction Equipment (ACE) Ltd",
      notes: "Tower crane monthly lease, operator charges and diesel generator fuel",
      createdAt: now,
    };
    const exp4: DbProjectExpense = {
      id: "exp004-0000-0000-0000-000000000004",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      costCategory: "CONTRACTOR",
      title: "Shree Balaji Labour Supply - RA Bills 1 to 4",
      amount: 18450000,
      date: new Date("2025-10-28"),
      referenceType: "CONTRACTOR_BILL",
      vendorOrBeneficiary: "Shree Balaji Labour Supply",
      notes: "Subcontractor certified work payments after 5% retention deduction",
      createdAt: now,
    };
    const exp5: DbProjectExpense = {
      id: "exp005-0000-0000-0000-000000000005",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      costCategory: "PERMITS_OVERHEAD",
      title: "Environmental Consent & Municipal Structural Stamping",
      amount: 2100000,
      date: new Date("2025-01-20"),
      referenceType: "DIRECT_VOUCHER",
      vendorOrBeneficiary: "Karnataka State Pollution Control Board & BBMP",
      notes: "Statutory statutory clearances and plan sanction scrutiny fee",
      createdAt: now,
    };

    this.projectExpenses.set(exp1.id, exp1);
    this.projectExpenses.set(exp2.id, exp2);
    this.projectExpenses.set(exp3.id, exp3);
    this.projectExpenses.set(exp4.id, exp4);
    this.projectExpenses.set(exp5.id, exp5);

    // 13. Inventory & Warehouse Management Seeding
    // ----------------------------------------------------------------------------
    // Warehouses
    const whCentral: DbWarehouse = {
      id: "wh000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      warehouseCode: "WH-CEN-01",
      name: "Peenya Central Logistics Hub",
      warehouseType: "CENTRAL",
      address: "Plot 42, 4th Phase Peenya Industrial Area, Bangalore - 560058",
      managerUserId: apexAdminUser.id,
      contactPhone: "+919876500001",
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const whProject: DbWarehouse = {
      id: "wh000002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      warehouseCode: "WH-SKY-01",
      name: "Skyline Phase 2 Project Site Store",
      warehouseType: "SITE_STORE",
      address: "Tower A Staging Yard, Whitefield High-Tech Zone, Bangalore - 560066",
      managerUserId: pmUser.id,
      contactPhone: "+919876500002",
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    this.warehouses.set(whCentral.id, whCentral);
    this.warehouses.set(whProject.id, whProject);

    // Storage Locations
    const locBayA1: DbStorageLocation = {
      id: "loc00001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      warehouseId: whCentral.id,
      locationCode: "BAY-A1-CEM",
      name: "Bay A1 - Cement Silo & Dry Staging",
      description: "Moisture-controlled covered bay with wooden pallet stacking",
      zone: "DRY_STORAGE",
      isActive: true,
      createdAt: now,
    };

    const locYardStl: DbStorageLocation = {
      id: "loc00002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      warehouseId: whCentral.id,
      locationCode: "YARD-STL-01",
      name: "Heavy Structural Steel & Rebar Yard",
      description: "Gantry crane accessible open staging yard with sleeper supports",
      zone: "OPEN_YARD",
      isActive: true,
      createdAt: now,
    };

    const locSiteStore: DbStorageLocation = {
      id: "loc00003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      warehouseId: whProject.id,
      locationCode: "SITE-SEC-01",
      name: "Skyline Secure Tool & Chemical Room",
      description: "Lockable container shed for admixtures, paints and safety PPE",
      zone: "ENCLOSED_RACK",
      isActive: true,
      createdAt: now,
    };

    const locSiteYard: DbStorageLocation = {
      id: "loc00004-0000-0000-0000-000000000004",
      companyId: apexCompany.id,
      warehouseId: whProject.id,
      locationCode: "SITE-YARD-01",
      name: "Tower A Rebar Bending & Aggregate Yard",
      description: "Concrete hardstanding pad for sand and 20mm aggregate bunkers",
      zone: "OPEN_YARD",
      isActive: true,
      createdAt: now,
    };

    this.storageLocations.set(locBayA1.id, locBayA1);
    this.storageLocations.set(locYardStl.id, locYardStl);
    this.storageLocations.set(locSiteStore.id, locSiteStore);
    this.storageLocations.set(locSiteYard.id, locSiteYard);

    // Material Master (10 Core Construction Materials)
    const materialsList: DbMaterial[] = [
      {
        id: "mat00001-0000-0000-0000-000000000001",
        companyId: apexCompany.id,
        materialCode: "MAT-CEM-001",
        name: "UltraTech Super Portland Pozzolana Cement (PPC)",
        category: "CEMENT",
        unitOfMeasurement: "BAGS",
        brand: "UltraTech",
        specification: "IS 1489 Part 1 (Flyash based 53 Grade Equivalent)",
        standardRate: 380,
        preferredSupplier: "UltraTech Cement Ltd",
        minimumStock: 500,
        maximumStock: 10000,
        reorderLevel: 2000,
        hsnCode: "252329",
        gstPercent: 28,
        barcode: "890123400101",
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "mat00002-0000-0000-0000-000000000002",
        companyId: apexCompany.id,
        materialCode: "MAT-STL-001",
        name: "Tata Tiscon Fe500D High Ductility TMT Rebar 16mm",
        category: "STEEL_REBAR",
        unitOfMeasurement: "MT",
        brand: "Tata Tiscon",
        specification: "IS 1786 Fe500D (Super Ductile, 12m length)",
        standardRate: 68500,
        preferredSupplier: "Tata Steel Ltd",
        minimumStock: 15,
        maximumStock: 150,
        reorderLevel: 30,
        hsnCode: "721420",
        gstPercent: 18,
        barcode: "890123400201",
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "mat00003-0000-0000-0000-000000000003",
        companyId: apexCompany.id,
        materialCode: "MAT-SND-001",
        name: "Manufactured Sand (M-Sand Zone II Concreting Grade)",
        category: "AGGREGATES_SAND",
        unitOfMeasurement: "CUM",
        brand: "Robo Silicon",
        specification: "IS 383 Zone II Crushed Rock Sand (0-4.75mm)",
        standardRate: 2200,
        preferredSupplier: "Robo Silicon Aggregate Ltd",
        minimumStock: 40,
        maximumStock: 500,
        reorderLevel: 100,
        hsnCode: "250510",
        gstPercent: 5,
        barcode: "890123400301",
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "mat00004-0000-0000-0000-000000000004",
        companyId: apexCompany.id,
        materialCode: "MAT-AGG-001",
        name: "20mm Graded Crushed Blue Metal Coarse Aggregate",
        category: "AGGREGATES_SAND",
        unitOfMeasurement: "CUM",
        brand: "Bidadi Blue Metal",
        specification: "IS 383 Machine-crushed granite aggregate (20mm down)",
        standardRate: 1650,
        preferredSupplier: "Bidadi Quarry & Crushers Ltd",
        minimumStock: 50,
        maximumStock: 600,
        reorderLevel: 120,
        hsnCode: "251710",
        gstPercent: 5,
        barcode: "890123400401",
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "mat00005-0000-0000-0000-000000000005",
        companyId: apexCompany.id,
        materialCode: "MAT-BRK-001",
        name: "Wirecut High Compressive Strength Red Clay Bricks",
        category: "BRICKS_BLOCKS",
        unitOfMeasurement: "PCS",
        brand: "Godrej Construction",
        specification: "Class 1 10.5 N/mm² (230 x 115 x 75 mm)",
        standardRate: 12.5,
        preferredSupplier: "Godrej Brick Kilns Hub",
        minimumStock: 5000,
        maximumStock: 50000,
        reorderLevel: 15000,
        hsnCode: "690100",
        gstPercent: 12,
        barcode: "890123400501",
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "mat00006-0000-0000-0000-000000000006",
        companyId: apexCompany.id,
        materialCode: "MAT-PIP-001",
        name: "Supreme CPVC SDR-11 Potable Water Pipe 1 inch",
        category: "PLUMBING_PIPES",
        unitOfMeasurement: "MTR",
        brand: "Supreme",
        specification: "ASTM D2846 / IS 15778 Schedule 40 pressure rating",
        standardRate: 145,
        preferredSupplier: "Supreme Industries Ltd",
        minimumStock: 100,
        maximumStock: 2000,
        reorderLevel: 300,
        hsnCode: "391723",
        gstPercent: 18,
        barcode: "890123400601",
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "mat00007-0000-0000-0000-000000000007",
        companyId: apexCompany.id,
        materialCode: "MAT-PNT-001",
        name: "Asian Paints Apex Ultima Anti-Algal Exterior Emulsion",
        category: "FINISHING_PAINT",
        unitOfMeasurement: "LTR",
        brand: "Asian Paints",
        specification: "100% acrylic latex exterior paint with silicon additives",
        standardRate: 380,
        preferredSupplier: "Asian Paints Commercial Network",
        minimumStock: 40,
        maximumStock: 1000,
        reorderLevel: 100,
        hsnCode: "320910",
        gstPercent: 18,
        barcode: "890123400701",
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "mat00008-0000-0000-0000-000000000008",
        companyId: apexCompany.id,
        materialCode: "MAT-PLY-001",
        name: "Film Faced Concrete Shuttering Plywood 12mm 34kg",
        category: "TIMBER_FORMWORK",
        unitOfMeasurement: "SQFT",
        brand: "Century Ply",
        specification: "IS 4990 Phenolic BWP mirror finish (8x4 ft sheet)",
        standardRate: 62,
        preferredSupplier: "Century Plyboards India Ltd",
        minimumStock: 200,
        maximumStock: 5000,
        reorderLevel: 800,
        hsnCode: "441232",
        gstPercent: 18,
        barcode: "890123400801",
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "mat00009-0000-0000-0000-000000000009",
        companyId: apexCompany.id,
        materialCode: "MAT-CHM-001",
        name: "Sika Plastocrete Plus Water-Reducing Concrete Admixture",
        category: "CHEMICALS_ADMIXTURES",
        unitOfMeasurement: "LTR",
        brand: "Sika",
        specification: "IS 9103 / ASTM C494 Type A plasticizer & waterproofer",
        standardRate: 160,
        preferredSupplier: "Sika India Private Ltd",
        minimumStock: 100,
        maximumStock: 3000,
        reorderLevel: 300,
        hsnCode: "382440",
        gstPercent: 18,
        barcode: "890123400901",
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "mat00010-0000-0000-0000-000000000010",
        companyId: apexCompany.id,
        materialCode: "MAT-PPE-001",
        name: "Karam Safety Industrial Hard Hat Helmet with Chin Strap",
        category: "SAFETY_PPE",
        unitOfMeasurement: "PCS",
        brand: "Karam",
        specification: "IS 2925 / CE EN 397 High impact polymer with 4-pt ratchet",
        standardRate: 280,
        preferredSupplier: "Karam Safety Equipment Ltd",
        minimumStock: 20,
        maximumStock: 500,
        reorderLevel: 50,
        hsnCode: "650610",
        gstPercent: 18,
        barcode: "890123401001",
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
      },
    ];

    for (const m of materialsList) {
      this.materials.set(m.id, m);
    }

    // Warehouse Stock Balances & Permanent Immutable Ledger Entries
    const stocksSeed: Array<{
      id: string;
      warehouseId: string;
      locationId: string;
      materialId: string;
      quantity: number;
      allocatedQuantity: number;
      averageUnitCost: number;
    }> = [
      // Peenya Central
      { id: "stk001", warehouseId: whCentral.id, locationId: locBayA1.id, materialId: materialsList[0].id, quantity: 3500, allocatedQuantity: 400, averageUnitCost: 375 },
      { id: "stk002", warehouseId: whCentral.id, locationId: locYardStl.id, materialId: materialsList[1].id, quantity: 65.45, allocatedQuantity: 10, averageUnitCost: 68000 },
      { id: "stk003", warehouseId: whCentral.id, locationId: locBayA1.id, materialId: materialsList[5].id, quantity: 600, allocatedQuantity: 0, averageUnitCost: 142 },
      { id: "stk004", warehouseId: whCentral.id, locationId: locBayA1.id, materialId: materialsList[6].id, quantity: 240, allocatedQuantity: 0, averageUnitCost: 375 },
      // Skyline Project Store
      { id: "stk005", warehouseId: whProject.id, locationId: locSiteYard.id, materialId: materialsList[0].id, quantity: 1200, allocatedQuantity: 0, averageUnitCost: 380 },
      { id: "stk006", warehouseId: whProject.id, locationId: locSiteYard.id, materialId: materialsList[1].id, quantity: 22.80, allocatedQuantity: 0, averageUnitCost: 68500 },
      { id: "stk007", warehouseId: whProject.id, locationId: locSiteYard.id, materialId: materialsList[2].id, quantity: 180.00, allocatedQuantity: 0, averageUnitCost: 2200 },
      { id: "stk008", warehouseId: whProject.id, locationId: locSiteYard.id, materialId: materialsList[3].id, quantity: 210.00, allocatedQuantity: 0, averageUnitCost: 1650 },
      { id: "stk009", warehouseId: whProject.id, locationId: locSiteYard.id, materialId: materialsList[4].id, quantity: 18500, allocatedQuantity: 0, averageUnitCost: 12.5 },
      { id: "stk010", warehouseId: whProject.id, locationId: locSiteYard.id, materialId: materialsList[7].id, quantity: 1600, allocatedQuantity: 0, averageUnitCost: 60 },
      { id: "stk011", warehouseId: whProject.id, locationId: locSiteStore.id, materialId: materialsList[8].id, quantity: 450, allocatedQuantity: 0, averageUnitCost: 158 },
      { id: "stk012", warehouseId: whProject.id, locationId: locSiteStore.id, materialId: materialsList[9].id, quantity: 85, allocatedQuantity: 0, averageUnitCost: 280 },
    ];

    stocksSeed.forEach((stk) => {
      const stockItem: DbWarehouseStock = {
        id: stk.id,
        companyId: apexCompany.id,
        warehouseId: stk.warehouseId,
        storageLocationId: stk.locationId,
        materialId: stk.materialId,
        quantity: stk.quantity,
        allocatedQuantity: stk.allocatedQuantity,
        availableQuantity: stk.quantity - stk.allocatedQuantity,
        averageUnitCost: stk.averageUnitCost,
        lastMovementDate: new Date("2026-01-15"),
        updatedAt: now,
      };
      this.warehouseStocks.set(stockItem.id, stockItem);

      // Create initial immutable ledger transaction entry
      const mat = this.materials.get(stk.materialId)!;
      const ledgerEntry: DbStockLedgerEntry = {
        id: randomUUID(),
        companyId: apexCompany.id,
        projectId: stk.warehouseId === whProject.id ? projectSkyline.id : undefined,
        siteId: stk.warehouseId === whProject.id ? siteTowerA.id : undefined,
        transactionType: "OPENING_STOCK",
        materialId: stk.materialId,
        destinationWarehouseId: stk.warehouseId,
        destinationLocationId: stk.locationId,
        quantity: stk.quantity,
        unit: mat.unitOfMeasurement,
        unitCost: stk.averageUnitCost,
        totalValue: Math.round(stk.quantity * stk.averageUnitCost),
        referenceType: "DIRECT_MANUAL",
        referenceNumber: "OPN-2026-001",
        performedByUserId: apexAdminUser.id,
        timestamp: new Date("2026-01-01"),
        remarks: "Opening inventory stock balance verified by audit committee",
      };
      this.stockLedger.set(ledgerEntry.id, ledgerEntry);
    });

    // Material Requests (Indents)
    const mr1: DbMaterialRequest = {
      id: "mr00001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      requestCode: "MR-APEX-0001",
      priority: "HIGH",
      requestedByUserId: engineerUser.id, // Vikram
      approvedByUserId: pmUser.id, // Suresh
      approvalNotes: "Approved for Tower A Podium 1 concrete pouring schedule",
      sourceWarehouseId: whCentral.id,
      targetSiteId: siteTowerA.id,
      dateRequired: new Date("2026-03-01"),
      status: "PM_APPROVED",
      items: [
        {
          id: randomUUID(),
          requestId: "mr00001-0000-0000-0000-000000000001",
          materialId: materialsList[0].id, // UltraTech Cement
          requestedQuantity: 500,
          approvedQuantity: 500,
          issuedQuantity: 0,
          unit: "BAGS",
          remarks: "Podium 1 M35 Mix",
        },
        {
          id: randomUUID(),
          requestId: "mr00001-0000-0000-0000-000000000001",
          materialId: materialsList[1].id, // 16mm Rebar
          requestedQuantity: 10,
          approvedQuantity: 10,
          issuedQuantity: 0,
          unit: "MT",
          remarks: "Retaining wall reinforcement",
        },
      ],
      createdAt: new Date("2026-02-10"),
      updatedAt: now,
    };

    const mr2: DbMaterialRequest = {
      id: "mr00002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      requestCode: "MR-APEX-0002",
      priority: "NORMAL",
      requestedByUserId: engineerUser.id,
      approvedByUserId: pmUser.id,
      approvalNotes: "Fulfilled directly from Skyline Site Yard",
      sourceWarehouseId: whProject.id,
      targetSiteId: siteTowerA.id,
      dateRequired: new Date("2026-01-20"),
      status: "DELIVERED",
      items: [
        {
          id: randomUUID(),
          requestId: "mr00002-0000-0000-0000-000000000002",
          materialId: materialsList[0].id,
          requestedQuantity: 200,
          approvedQuantity: 200,
          issuedQuantity: 200,
          unit: "BAGS",
          remarks: "Footing blinding concrete",
        },
        {
          id: randomUUID(),
          requestId: "mr00002-0000-0000-0000-000000000002",
          materialId: materialsList[2].id,
          requestedQuantity: 50,
          approvedQuantity: 50,
          issuedQuantity: 50,
          unit: "CUM",
          remarks: "Footing PCC",
        },
      ],
      createdAt: new Date("2026-01-18"),
      updatedAt: new Date("2026-01-20"),
    };

    const mr3: DbMaterialRequest = {
      id: "mr00003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      requestCode: "MR-APEX-0003",
      priority: "URGENT",
      requestedByUserId: engineerUser.id,
      targetSiteId: siteTowerA.id,
      dateRequired: new Date("2026-03-05"),
      status: "SUBMITTED",
      items: [
        {
          id: randomUUID(),
          requestId: "mr00003-0000-0000-0000-000000000003",
          materialId: materialsList[8].id, // Sika Admixture
          requestedQuantity: 80,
          issuedQuantity: 0,
          unit: "LTR",
          remarks: "Retarder admixture for long haul RMC pour",
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    this.materialRequests.set(mr1.id, mr1);
    this.materialRequests.set(mr2.id, mr2);
    this.materialRequests.set(mr3.id, mr3);

    // Stock Transfer
    const st1: DbStockTransfer = {
      id: "st00001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      transferCode: "STC-2026-001",
      sourceWarehouseId: whCentral.id,
      destinationWarehouseId: whProject.id,
      materialId: materialsList[0].id, // UltraTech Cement
      quantity: 400,
      unit: "BAGS",
      status: "DISPATCHED",
      initiatedByUserId: apexAdminUser.id,
      dispatchedAt: new Date("2026-02-28"),
      vehicleNumber: "KA-04-AB-8821",
      challanNumber: "CHL-2026-0912",
      notes: "Transit to Skyline Phase 2 for upcoming floor casting",
      createdAt: new Date("2026-02-27"),
      updatedAt: new Date("2026-02-28"),
    };
    this.stockTransfers.set(st1.id, st1);

    // Supplier Price History
    const sph1: DbSupplierPriceHistory = {
      id: "sph001",
      companyId: apexCompany.id,
      materialId: materialsList[0].id,
      supplierName: "UltraTech Cement Ltd",
      unitRate: 365,
      effectiveDate: new Date("2025-06-01"),
      grnReferenceNumber: "GRN-2025-0012",
      notes: "Annual rate contract Q2",
    };
    const sph2: DbSupplierPriceHistory = {
      id: "sph002",
      companyId: apexCompany.id,
      materialId: materialsList[0].id,
      supplierName: "UltraTech Cement Ltd",
      unitRate: 380,
      effectiveDate: new Date("2026-01-05"),
      grnReferenceNumber: "GRN-2026-0004",
      notes: "Price revision due to raw coal cost hike",
    };
    const sph3: DbSupplierPriceHistory = {
      id: "sph003",
      companyId: apexCompany.id,
      materialId: materialsList[1].id,
      supplierName: "Tata Steel Ltd",
      unitRate: 66000,
      effectiveDate: new Date("2025-08-15"),
      grnReferenceNumber: "GRN-2025-0044",
      notes: "Monsoon bulk booking discount",
    };
    const sph4: DbSupplierPriceHistory = {
      id: "sph004",
      companyId: apexCompany.id,
      materialId: materialsList[1].id,
      supplierName: "Tata Steel Ltd",
      unitRate: 68500,
      effectiveDate: new Date("2026-01-10"),
      grnReferenceNumber: "GRN-2026-0008",
      notes: "Direct mill dispatch rate",
    };

    this.supplierPriceHistories.set(sph1.id, sph1);
    this.supplierPriceHistories.set(sph2.id, sph2);
    this.supplierPriceHistories.set(sph3.id, sph3);
    this.supplierPriceHistories.set(sph4.id, sph4);

    // =========================================================================
    // PROCUREMENT SEEDING
    // =========================================================================

    // 1. Approval Limit Configuration
    const apprLimit1: DbProcurementApprovalLimit = {
      id: "apl001",
      companyId: apexCompany.id,
      entityType: "PURCHASE_ORDER",
      tierNumber: 1,
      tierLabel: "Project Manager",
      minAmount: 0,
      maxAmount: 500000,
      approverRoleSlug: "project_manager",
      isActive: true,
      createdAt: now,
    };
    const apprLimit2: DbProcurementApprovalLimit = {
      id: "apl002",
      companyId: apexCompany.id,
      entityType: "PURCHASE_ORDER",
      tierNumber: 2,
      tierLabel: "VP Operations",
      minAmount: 500001,
      maxAmount: 5000000,
      approverRoleSlug: "company_admin",
      approverUserId: apexAdminUser.id,
      isActive: true,
      createdAt: now,
    };
    const apprLimit3: DbProcurementApprovalLimit = {
      id: "apl003",
      companyId: apexCompany.id,
      entityType: "PURCHASE_ORDER",
      tierNumber: 3,
      tierLabel: "Super Admin / Board",
      minAmount: 5000001,
      maxAmount: 999999999,
      approverRoleSlug: "super_admin",
      approverUserId: superAdminUser.id,
      isActive: true,
      createdAt: now,
    };
    const apprLimitReq1: DbProcurementApprovalLimit = {
      id: "apl004",
      companyId: apexCompany.id,
      entityType: "PURCHASE_REQUISITION",
      tierNumber: 1,
      tierLabel: "Project Manager",
      minAmount: 0,
      maxAmount: 999999999,
      approverRoleSlug: "project_manager",
      approverUserId: pmUser.id,
      isActive: true,
      createdAt: now,
    };
    this.procurementApprovalLimits.set(apprLimit1.id, apprLimit1);
    this.procurementApprovalLimits.set(apprLimit2.id, apprLimit2);
    this.procurementApprovalLimits.set(apprLimit3.id, apprLimit3);
    this.procurementApprovalLimits.set(apprLimitReq1.id, apprLimitReq1);

    // 2. Suppliers
    const supUltratech: DbSupplier = {
      id: "sup00001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      supplierCode: "SUP-CEM-001",
      name: "UltraTech Cement Ltd",
      legalName: "UltraTech Cement Limited",
      contactPerson: "Avinash Patil (Regional Sales)",
      email: "avinash.patil@ultratechcement.com",
      phone: "+918022334455",
      altPhone: "+919845001122",
      website: "https://www.ultratechcement.com",
      addressLine1: "UltraTech House, B Wing, Century Bhavan",
      addressLine2: "Dr Annie Besant Road, Worli",
      city: "Mumbai",
      state: "Maharashtra",
      country: "India",
      postalCode: "400030",
      gstin: "27AAACL0213H1ZD",
      panNumber: "AAACL0213H",
      bankAccountNumber: "001234567890",
      bankIfsc: "HDFC0000001",
      bankName: "HDFC Bank",
      bankBranch: "Fort Mumbai",
      categories: ["CEMENT_CONCRETE"],
      materialCategories: ["CEMENT"],
      paymentTerms: "NET_30",
      paymentTermsDays: 30,
      creditLimit: 5000000,
      rating: 4.8,
      totalOrders: 12,
      totalOrderValue: 15600000,
      isApproved: true,
      isActive: true,
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2025-01-15"),
      notes: "Primary cement supplier for all Apex projects. Annual rate contract in force.",
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2025-01-15"),
      updatedAt: now,
    };

    const supTata: DbSupplier = {
      id: "sup00002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      supplierCode: "SUP-STL-001",
      name: "Tata Steel Ltd",
      legalName: "Tata Steel Limited",
      contactPerson: "Prashant Kulkarni (Bulk Projects)",
      email: "prashant.k@tatasteel.com",
      phone: "+912266423900",
      altPhone: "+919820044556",
      website: "https://www.tatasteel.com",
      addressLine1: "Bombay House, 24 Homi Mody Street",
      addressLine2: "Fort",
      city: "Mumbai",
      state: "Maharashtra",
      country: "India",
      postalCode: "400001",
      gstin: "27AAACT3518Q1ZO",
      panNumber: "AAACT3518Q",
      bankAccountNumber: "009988776655",
      bankIfsc: "SBIN0000300",
      bankName: "State Bank of India",
      bankBranch: "Fort Mumbai Main",
      categories: ["STEEL_METAL"],
      materialCategories: ["STEEL_REBAR"],
      paymentTerms: "NET_15",
      paymentTermsDays: 15,
      creditLimit: 10000000,
      rating: 4.9,
      totalOrders: 8,
      totalOrderValue: 22400000,
      isApproved: true,
      isActive: true,
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2025-01-20"),
      notes: "Preferred supplier for all Fe500D rebar requirements. Direct mill dispatch rates.",
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2025-01-20"),
      updatedAt: now,
    };

    const supSika: DbSupplier = {
      id: "sup00003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      supplierCode: "SUP-CHM-001",
      name: "Sika India Pvt Ltd",
      legalName: "Sika India Private Limited",
      contactPerson: "Rajiv Mehta (Technical Sales)",
      email: "rajiv.mehta@sika.com",
      phone: "+912028000000",
      website: "https://ind.sika.com",
      addressLine1: "Sika India, 4 Harcourt Butler Road",
      city: "Pune",
      state: "Maharashtra",
      country: "India",
      postalCode: "411001",
      gstin: "27AAACS6789P1ZC",
      panNumber: "AAACS6789P",
      bankAccountNumber: "777888999000",
      bankIfsc: "ICIC0002345",
      bankName: "ICICI Bank",
      bankBranch: "Pune Camp",
      categories: ["CHEMICALS_ADMIXTURES"],
      materialCategories: ["CHEMICALS_ADMIXTURES"],
      paymentTerms: "NET_45",
      paymentTermsDays: 45,
      creditLimit: 2000000,
      rating: 4.7,
      totalOrders: 5,
      totalOrderValue: 1850000,
      isApproved: true,
      isActive: true,
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2025-02-01"),
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2025-02-01"),
      updatedAt: now,
    };

    const supRobo: DbSupplier = {
      id: "sup00004-0000-0000-0000-000000000004",
      companyId: apexCompany.id,
      supplierCode: "SUP-AGG-001",
      name: "Robo Silicon Aggregate Ltd",
      legalName: "Robo Silicon Private Limited",
      contactPerson: "Venkat Narasimha (B2B Sales)",
      email: "venkat.ns@robosilicon.com",
      phone: "+914027771234",
      website: "https://www.robosilicon.com",
      addressLine1: "Robo House, Road No 2, Banjara Hills",
      city: "Hyderabad",
      state: "Telangana",
      country: "India",
      postalCode: "500034",
      gstin: "36AAACR8765Q1ZS",
      panNumber: "AAACR8765Q",
      bankAccountNumber: "444333222111",
      bankIfsc: "KKBK0001234",
      bankName: "Kotak Mahindra Bank",
      bankBranch: "Banjara Hills",
      categories: ["AGGREGATES_SAND"],
      materialCategories: ["AGGREGATES_SAND"],
      paymentTerms: "NET_7",
      paymentTermsDays: 7,
      creditLimit: 1500000,
      rating: 4.5,
      totalOrders: 9,
      totalOrderValue: 5400000,
      isApproved: true,
      isActive: true,
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2025-01-25"),
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2025-01-25"),
      updatedAt: now,
    };

    const supKaram: DbSupplier = {
      id: "sup00005-0000-0000-0000-000000000005",
      companyId: apexCompany.id,
      supplierCode: "SUP-PPE-001",
      name: "Karam Safety Equipment Ltd",
      legalName: "Karam Safety Equipment Limited",
      contactPerson: "Sunita Rao (Institutional Sales)",
      email: "sunita.rao@karamgroup.com",
      phone: "+911130435555",
      website: "https://www.karamgroup.com",
      addressLine1: "A-30, Phase II, Noida Special Economic Zone",
      city: "Noida",
      state: "Uttar Pradesh",
      country: "India",
      postalCode: "201305",
      gstin: "09AAACK5432L1ZK",
      panNumber: "AAACK5432L",
      bankAccountNumber: "112233445566",
      bankIfsc: "HDFC0001100",
      bankName: "HDFC Bank",
      bankBranch: "Noida Sector 18",
      categories: ["SAFETY_PPE"],
      materialCategories: ["SAFETY_PPE"],
      paymentTerms: "NET_30",
      paymentTermsDays: 30,
      creditLimit: 500000,
      rating: 4.6,
      totalOrders: 4,
      totalOrderValue: 680000,
      isApproved: true,
      isActive: true,
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2025-03-01"),
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2025-03-01"),
      updatedAt: now,
    };

    this.suppliers.set(supUltratech.id, supUltratech);
    this.suppliers.set(supTata.id, supTata);
    this.suppliers.set(supSika.id, supSika);
    this.suppliers.set(supRobo.id, supRobo);
    this.suppliers.set(supKaram.id, supKaram);

    // 3. Supplier Documents
    const sdoc1: DbSupplierDocument = {
      id: "sdoc001",
      companyId: apexCompany.id,
      supplierId: supUltratech.id,
      documentType: "GSTIN_CERTIFICATE",
      title: "UltraTech GST Registration Certificate",
      fileName: "ultratech_gst_cert.pdf",
      fileUrl: "/docs/suppliers/ultratech_gst.pdf",
      verificationStatus: "VERIFIED",
      createdAt: new Date("2025-01-15"),
    };
    const sdoc2: DbSupplierDocument = {
      id: "sdoc002",
      companyId: apexCompany.id,
      supplierId: supTata.id,
      documentType: "ISO_CERTIFICATE",
      title: "Tata Steel ISO 9001:2015 Quality Certificate",
      fileName: "tatasteel_iso_9001.pdf",
      fileUrl: "/docs/suppliers/tatasteel_iso.pdf",
      expiryDate: new Date("2027-06-30"),
      verificationStatus: "VERIFIED",
      createdAt: new Date("2025-01-20"),
    };
    const sdoc3: DbSupplierDocument = {
      id: "sdoc003",
      companyId: apexCompany.id,
      supplierId: supSika.id,
      documentType: "MSME_CERTIFICATE",
      title: "Sika India MSME Registration",
      fileName: "sika_msme_cert.pdf",
      fileUrl: "/docs/suppliers/sika_msme.pdf",
      verificationStatus: "VERIFIED",
      createdAt: new Date("2025-02-01"),
    };
    this.supplierDocuments.set(sdoc1.id, sdoc1);
    this.supplierDocuments.set(sdoc2.id, sdoc2);
    this.supplierDocuments.set(sdoc3.id, sdoc3);

    // 4. Supplier Performance Records
    const sp1: DbSupplierPerformance = {
      id: "sp001",
      companyId: apexCompany.id,
      supplierId: supUltratech.id,
      periodFrom: new Date("2026-01-01"),
      periodTo: new Date("2026-09-30"),
      deliveryReliabilityScore: 92,
      priceCompetitivenessScore: 88,
      qualityAcceptanceScore: 99,
      rejectionRatePercent: 0.8,
      totalOrdersPlaced: 10,
      onTimeDeliveries: 9,
      lateDeliveries: 1,
      totalQuantityDelivered: 28000,
      totalQuantityAccepted: 27776,
      totalQuantityRejected: 224,
      totalInvoiceValue: 10640000,
      outstandingInvoiceValue: 320000,
      averagePaymentDays: 28,
      overallScore: 92.5,
      remarks: "Excellent supplier. Minor delay in Feb due to transport strike.",
      createdAt: now,
    };
    const sp2: DbSupplierPerformance = {
      id: "sp002",
      companyId: apexCompany.id,
      supplierId: supTata.id,
      periodFrom: new Date("2026-01-01"),
      periodTo: new Date("2026-09-30"),
      deliveryReliabilityScore: 96,
      priceCompetitivenessScore: 85,
      qualityAcceptanceScore: 100,
      rejectionRatePercent: 0.0,
      totalOrdersPlaced: 7,
      onTimeDeliveries: 7,
      lateDeliveries: 0,
      totalQuantityDelivered: 350,
      totalQuantityAccepted: 350,
      totalQuantityRejected: 0,
      totalInvoiceValue: 23975000,
      outstandingInvoiceValue: 0,
      averagePaymentDays: 14,
      overallScore: 95.3,
      remarks: "Outstanding performance. Zero rejection. All deliveries on time.",
      createdAt: now,
    };
    this.supplierPerformance.set(sp1.id, sp1);
    this.supplierPerformance.set(sp2.id, sp2);

    // 5. Purchase Requisitions
    const pr1: DbPurchaseRequisition = {
      id: "pr00001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      requisitionNumber: "PR-APEX-2026-001",
      title: "Cement & Steel for Tower A Floor 1-3 Casting",
      priority: "HIGH",
      requestedByUserId: engineerUser.id,
      requestedByName: "Vikram Singh",
      requestDate: new Date("2026-10-01"),
      requiredByDate: new Date("2026-10-20"),
      justification: "Upcoming concrete pour for floors 1–3 of Tower A as per approved schedule",
      status: "APPROVED",
      approvalTier1UserId: pmUser.id,
      approvalTier1Status: "APPROVED",
      approvalTier1At: new Date("2026-10-03"),
      approvalTier1Comments: "Approved. Proceed with RFQ immediately.",
      items: [
        {
          id: randomUUID(),
          requisitionId: "pr00001-0000-0000-0000-000000000001",
          materialId: materialsList[0].id, // UltraTech Cement
          requestedQuantity: 500,
          approvedQuantity: 500,
          issuedQuantity: 0,
          unit: "BAGS",
          remarks: "Podium 1 M35 Mix",
        },
        {
          id: randomUUID(),
          requisitionId: "pr00001-0000-0000-0000-000000000001",
          materialId: materialsList[1].id, // 16mm Rebar
          requestedQuantity: 10,
          approvedQuantity: 10,
          issuedQuantity: 0,
          unit: "MT",
          remarks: "Retaining wall reinforcement",
        },
      ],
      createdAt: new Date("2026-02-10"),
      updatedAt: now,
    };

    const pr2: DbPurchaseRequisition = {
      id: "pr00002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      requisitionNumber: "PR-APEX-2026-002",
      title: "Concrete Admixture Restock – Urgent",
      priority: "URGENT",
      requestedByUserId: engineerUser.id,
      approvedByUserId: pmUser.id,
      approvalNotes: "Fulfilled directly from Skyline Site Yard",
      sourceWarehouseId: whProject.id,
      targetSiteId: siteTowerA.id,
      dateRequired: new Date("2026-01-20"),
      status: "DELIVERED",
      items: [
        {
          id: randomUUID(),
          requestId: "mr00002-0000-0000-0000-000000000002",
          materialId: materialsList[0].id,
          requestedQuantity: 200,
          approvedQuantity: 200,
          issuedQuantity: 200,
          unit: "BAGS",
          remarks: "Footing blinding concrete",
        },
        {
          id: randomUUID(),
          requestId: "mr00002-0000-0000-0000-000000000002",
          materialId: materialsList[2].id,
          requestedQuantity: 50,
          approvedQuantity: 50,
          issuedQuantity: 50,
          unit: "CUM",
          remarks: "Footing PCC",
        },
      ],
      createdAt: new Date("2026-01-18"),
      updatedAt: new Date("2026-01-20"),
    };

    const pr3: DbPurchaseRequisition = {
      id: "pr00003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      requisitionNumber: "PR-APEX-2026-003",
      title: "Safety PPE Quarterly Replenishment",
      priority: "NORMAL",
      requestedByUserId: "e0000004-0000-0000-0000-000000000004", // Ananya
      requestedByName: "Ananya Sharma",
      requestDate: new Date("2026-10-15"),
      requiredByDate: new Date("2026-11-01"),
      justification: "Quarterly PPE replenishment per HSE policy requirement",
      status: "APPROVED",
      approvalTier1UserId: pmUser.id,
      approvalTier1Status: "APPROVED",
      approvalTier1At: new Date("2026-10-17"),
      approvalTier1Comments: "Approved as per quarterly budget allocation",
      items: [
        {
          id: randomUUID(),
          requisitionId: "pr00003-0000-0000-0000-000000000003",
          materialId: materialsList[9].id,
          requiredQuantity: 100,
          unit: "PCS",
          estimatedUnitRate: 280,
          requiredByDate: new Date("2026-11-01"),
          remarks: "Industrial hard hats with chin straps",
          approvedQuantity: 100,
        },
      ],
      createdAt: new Date("2026-10-15"),
      updatedAt: new Date("2026-10-17"),
    };

    this.purchaseRequisitions.set(pr1.id, pr1);
    this.purchaseRequisitions.set(pr2.id, pr2);
    this.purchaseRequisitions.set(pr3.id, pr3);

    // 6. RFQs
    const rfq1: DbRfq = {
      id: "rfq0001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      requisitionId: pr1.id,
      rfqNumber: "RFQ-APEX-2026-001",
      title: "Supply of Portland Pozzolana Cement – Tower A Floors 1-3",
      description: "Requirement for 2000 BAGS of IS 1489 Grade PPC cement for scheduled concrete pour",
      issueDate: new Date("2026-10-04"),
      responseDeadline: new Date("2026-10-10"),
      deliveryAddress: "Skyline Phase 2 Site Store, Whitefield, Bengaluru 560066",
      paymentTerms: "NET_30",
      termsAndConditions: "Delivery within 5 working days of PO. Rejection of sub-standard material at supplier's cost.",
      status: "AWARDED",
      suppliers: [
        {
          supplierId: supUltratech.id,
          supplierName: "UltraTech Cement Ltd",
          sentAt: new Date("2026-10-04"),
          responseDeadline: new Date("2026-10-10"),
          quotationId: "quot001-0000-0000-0000-000000000001",
        },
      ],
      items: [
        {
          id: randomUUID(),
          requisitionId: pr1.id,
          materialId: materialsList[0].id,
          requiredQuantity: 2000,
          unit: "BAGS",
          estimatedUnitRate: 380,
          requiredByDate: new Date("2026-10-20"),
          remarks: "IS 1489 PPC Grade",
        },
      ],
      selectedSupplierId: supUltratech.id,
      awardedAt: new Date("2026-10-11"),
      awardNotes: "UltraTech awarded at ₹378/bag inclusive of delivery. Best value bid.",
      createdByUserId: pmUser.id,
      createdAt: new Date("2026-10-04"),
      updatedAt: new Date("2026-10-11"),
    };

    const rfq2: DbRfq = {
      id: "rfq0002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      requisitionId: pr3.id,
      rfqNumber: "RFQ-APEX-2026-002",
      title: "Safety PPE Supply – Q4 2026",
      description: "100 units Karam IS 2925 industrial hard hats with chin strap",
      issueDate: new Date("2026-10-18"),
      responseDeadline: new Date("2026-10-24"),
      deliveryAddress: "Skyline Phase 2 Site Store, Whitefield, Bengaluru 560066",
      paymentTerms: "NET_30",
      status: "AWARDED",
      suppliers: [
        {
          supplierId: supKaram.id,
          supplierName: "Karam Safety Equipment Ltd",
          sentAt: new Date("2026-10-18"),
          responseDeadline: new Date("2026-10-24"),
          quotationId: "quot002-0000-0000-0000-000000000002",
        },
      ],
      items: [
        {
          id: randomUUID(),
          requisitionId: pr3.id,
          materialId: materialsList[9].id,
          requiredQuantity: 100,
          unit: "PCS",
          estimatedUnitRate: 280,
          requiredByDate: new Date("2026-11-01"),
        },
      ],
      selectedSupplierId: supKaram.id,
      awardedAt: new Date("2026-10-25"),
      createdByUserId: pmUser.id,
      createdAt: new Date("2026-10-18"),
      updatedAt: new Date("2026-10-25"),
    };

    this.rfqs.set(rfq1.id, rfq1);
    this.rfqs.set(rfq2.id, rfq2);

    // 7. Quotations
    const quot1: DbQuotation = {
      id: "quot001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      rfqId: rfq1.id,
      supplierId: supUltratech.id,
      quotationNumber: "UT-Q-2026-10-4521",
      quotationDate: new Date("2026-10-08"),
      validUntil: new Date("2026-10-25"),
      deliveryDays: 4,
      paymentTerms: "NET_30",
      deliveryTerms: "Door delivery to site. Unloading by buyer.",
      subtotalAmount: 738000,
      taxAmount: 132840,
      discountAmount: 0,
      totalAmount: 870840,
      currency: "INR",
      status: "AWARDED",
      technicalRemarks: "UltraTech Super PPC IS 1489 Part 1. Consistent slump tested.",
      commercialRemarks: "Price includes freight Kalamboli to Whitefield. No additional charges.",
      items: [
        {
          id: randomUUID(),
          quotationId: "quot001-0000-0000-0000-000000000001",
          materialId: materialsList[0].id,
          offeredQuantity: 2000,
          unit: "BAGS",
          unitRate: 369,
          taxPercent: 18,
          taxAmount: 132840,
          lineTotal: 870840,
          leadTimeDays: 4,
          make: "UltraTech Super",
        },
      ],
      createdAt: new Date("2026-10-08"),
      updatedAt: new Date("2026-10-11"),
    };

    const quot2: DbQuotation = {
      id: "quot002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      rfqId: rfq2.id,
      supplierId: supKaram.id,
      quotationNumber: "KARAM-Q-26-BLR-0091",
      quotationDate: new Date("2026-10-22"),
      validUntil: new Date("2026-11-22"),
      deliveryDays: 7,
      paymentTerms: "NET_30",
      subtotalAmount: 26500,
      taxAmount: 4770,
      discountAmount: 0,
      totalAmount: 31270,
      currency: "INR",
      status: "AWARDED",
      items: [
        {
          id: randomUUID(),
          quotationId: "quot002-0000-0000-0000-000000000002",
          materialId: materialsList[9].id,
          offeredQuantity: 100,
          unit: "PCS",
          unitRate: 265,
          taxPercent: 18,
          taxAmount: 4770,
          lineTotal: 31270,
          leadTimeDays: 7,
          make: "Karam EN 397",
        },
      ],
      createdAt: new Date("2026-10-22"),
      updatedAt: new Date("2026-10-25"),
    };

    this.quotations.set(quot1.id, quot1);
    this.quotations.set(quot2.id, quot2);

    // 8. Purchase Orders
    const po1ItemId1 = randomUUID();
    const po1: DbPurchaseOrder = {
      id: "po000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      supplierId: supUltratech.id,
      requisitionId: pr1.id,
      rfqId: rfq1.id,
      quotationId: quot1.id,
      poNumber: "PO-APEX-2026-001",
      poDate: new Date("2026-10-12"),
      expectedDeliveryDate: new Date("2026-10-18"),
      deliveryAddress: "Skyline Phase 2 Site Store, Whitefield, Bengaluru 560066",
      deliveryTerms: "Door delivery, unloading by buyer",
      paymentTerms: "NET_30",
      paymentTermsDays: 30,
      specialInstructions: "Delivery between 07:00–14:00 hrs. Contact site manager +91 9876500002 before dispatch.",
      termsAndConditions: "Delivery as per IS standards. Short supply or quality rejection at supplier risk.",
      subtotalAmount: 738000,
      discountAmount: 0,
      taxAmount: 132840,
      otherCharges: 0,
      totalAmount: 870840,
      advancePaidAmount: 0,
      currency: "INR",
      status: "FULLY_RECEIVED",
      approvalLimit: 500000,
      approvalChain: [
        {
          tier: 1,
          approverId: pmUser.id,
          approverName: "Suresh Kumar (PM)",
          status: "APPROVED",
          actionAt: new Date("2026-10-12T11:30:00Z"),
          comments: "Verified against RFQ and quotation. Approved.",
          digitalSignatureHash: "sha256:abc123approve",
        },
        {
          tier: 2,
          approverId: apexAdminUser.id,
          approverName: "Rajesh Menon (VP Ops)",
          status: "APPROVED",
          actionAt: new Date("2026-10-12T15:45:00Z"),
          comments: "Within project budget. Final approval granted.",
        },
      ],
      currentApprovalTier: 2,
      sentToSupplierAt: new Date("2026-10-12T16:00:00Z"),
      acknowledgedAt: new Date("2026-10-13T09:00:00Z"),
      createdByUserId: pmUser.id,
      createdByName: "Suresh Kumar",
      items: [
        {
          id: po1ItemId1,
          purchaseOrderId: "po000001-0000-0000-0000-000000000001",
          materialId: materialsList[0].id,
          materialName: "UltraTech Super Portland Pozzolana Cement (PPC)",
          materialCode: "MAT-CEM-001",
          unit: "BAGS",
          orderedQuantity: 2000,
          receivedQuantity: 2000,
          pendingQuantity: 0,
          unitPrice: 369,
          taxPercent: 18,
          taxAmount: 132840,
          lineTotal: 870840,
          deliveryDate: new Date("2026-10-18"),
          make: "UltraTech Super",
        },
      ],
      createdAt: new Date("2026-10-12"),
      updatedAt: new Date("2026-10-19"),
    };

    const po2ItemId1 = randomUUID();
    const po2ItemId2 = randomUUID();
    const po2: DbPurchaseOrder = {
      id: "po000002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      supplierId: supTata.id,
      requisitionId: pr1.id,
      poNumber: "PO-APEX-2026-002",
      poDate: new Date("2026-10-14"),
      expectedDeliveryDate: new Date("2026-10-22"),
      deliveryAddress: "Skyline Phase 2 Site Store, Whitefield, Bengaluru 560066",
      paymentTerms: "NET_15",
      paymentTermsDays: 15,
      subtotalAmount: 1712500,
      discountAmount: 0,
      taxAmount: 308250,
      otherCharges: 0,
      totalAmount: 2020750,
      advancePaidAmount: 0,
      currency: "INR",
      status: "PARTIALLY_RECEIVED",
      approvalLimit: 5000000,
      approvalChain: [
        {
          tier: 1,
          approverId: pmUser.id,
          approverName: "Suresh Kumar (PM)",
          status: "APPROVED",
          actionAt: new Date("2026-10-14T10:00:00Z"),
          comments: "Approved for 25 MT rebar as per requirement",
        },
        {
          tier: 2,
          approverId: apexAdminUser.id,
          approverName: "Rajesh Menon (VP Ops)",
          status: "APPROVED",
          actionAt: new Date("2026-10-14T14:30:00Z"),
          comments: "High value – approved post budget review",
        },
      ],
      currentApprovalTier: 2,
      sentToSupplierAt: new Date("2026-10-14T15:00:00Z"),
      acknowledgedAt: new Date("2026-10-15T08:00:00Z"),
      createdByUserId: pmUser.id,
      createdByName: "Suresh Kumar",
      items: [
        {
          id: po2ItemId1,
          purchaseOrderId: "po000002-0000-0000-0000-000000000002",
          materialId: materialsList[1].id,
          materialName: "Tata Tiscon Fe500D High Ductility TMT Rebar 16mm",
          materialCode: "MAT-STL-001",
          unit: "MT",
          orderedQuantity: 25,
          receivedQuantity: 15,
          pendingQuantity: 10,
          unitPrice: 68500,
          taxPercent: 18,
          taxAmount: 308250,
          lineTotal: 2020750,
          deliveryDate: new Date("2026-10-22"),
          make: "Tata Tiscon Fe500D",
        },
      ],
      createdAt: new Date("2026-10-14"),
      updatedAt: new Date("2026-10-24"),
    };

    const po3: DbPurchaseOrder = {
      id: "po000003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      supplierId: supKaram.id,
      requisitionId: pr3.id,
      rfqId: rfq2.id,
      quotationId: quot2.id,
      poNumber: "PO-APEX-2026-003",
      poDate: new Date("2026-10-26"),
      expectedDeliveryDate: new Date("2026-11-04"),
      deliveryAddress: "Skyline Phase 2 Site Store, Whitefield, Bengaluru 560066",
      paymentTerms: "NET_30",
      paymentTermsDays: 30,
      subtotalAmount: 26500,
      discountAmount: 0,
      taxAmount: 4770,
      otherCharges: 0,
      totalAmount: 31270,
      advancePaidAmount: 0,
      currency: "INR",
      status: "INVOICED",
      approvalLimit: 500000,
      approvalChain: [
        {
          tier: 1,
          approverId: pmUser.id,
          approverName: "Suresh Kumar (PM)",
          status: "APPROVED",
          actionAt: new Date("2026-10-26T09:00:00Z"),
          comments: "Standard PPE order approved",
        },
      ],
      currentApprovalTier: 1,
      sentToSupplierAt: new Date("2026-10-26T10:00:00Z"),
      acknowledgedAt: new Date("2026-10-27T08:00:00Z"),
      createdByUserId: pmUser.id,
      createdByName: "Suresh Kumar",
      items: [
        {
          id: randomUUID(),
          purchaseOrderId: "po000003-0000-0000-0000-000000000003",
          materialId: materialsList[9].id,
          materialName: "Karam Safety Industrial Hard Hat Helmet with Chin Strap",
          materialCode: "MAT-PPE-001",
          unit: "PCS",
          orderedQuantity: 100,
          receivedQuantity: 100,
          pendingQuantity: 0,
          unitPrice: 265,
          taxPercent: 18,
          taxAmount: 4770,
          lineTotal: 31270,
          deliveryDate: new Date("2026-11-04"),
          make: "Karam EN 397",
        },
      ],
      createdAt: new Date("2026-10-26"),
      updatedAt: new Date("2026-11-05"),
    };

    const po4: DbPurchaseOrder = {
      id: "po000004-0000-0000-0000-000000000004",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      supplierId: supRobo.id,
      poNumber: "PO-APEX-2026-004",
      poDate: new Date("2026-11-01"),
      expectedDeliveryDate: new Date("2026-11-07"),
      deliveryAddress: "Skyline Phase 2 Site Store, Whitefield, Bengaluru 560066",
      paymentTerms: "NET_7",
      paymentTermsDays: 7,
      subtotalAmount: 396000,
      discountAmount: 0,
      taxAmount: 19800,
      otherCharges: 0,
      totalAmount: 415800,
      advancePaidAmount: 0,
      currency: "INR",
      status: "PENDING_APPROVAL",
      approvalLimit: 500000,
      approvalChain: [
        {
          tier: 1,
          approverId: pmUser.id,
          approverName: "Suresh Kumar (PM)",
          status: "PENDING",
        },
      ],
      currentApprovalTier: 1,
      createdByUserId: engineerUser.id,
      createdByName: "Vikram Singh",
      items: [
        {
          id: randomUUID(),
          purchaseOrderId: "po000004-0000-0000-0000-000000000004",
          materialId: materialsList[2].id,
          materialName: "Manufactured Sand (M-Sand Zone II Concreting Grade)",
          materialCode: "MAT-SND-001",
          unit: "CUM",
          orderedQuantity: 120,
          receivedQuantity: 0,
          pendingQuantity: 120,
          unitPrice: 2200,
          taxPercent: 5,
          taxAmount: 13200,
          lineTotal: 277200,
          deliveryDate: new Date("2026-11-07"),
        },
        {
          id: randomUUID(),
          purchaseOrderId: "po000004-0000-0000-0000-000000000004",
          materialId: materialsList[3].id,
          materialName: "20mm Graded Crushed Blue Metal Coarse Aggregate",
          materialCode: "MAT-AGG-001",
          unit: "CUM",
          orderedQuantity: 72,
          receivedQuantity: 0,
          pendingQuantity: 72,
          unitPrice: 1650,
          taxPercent: 5,
          taxAmount: 5940,
          lineTotal: 124740,
          deliveryDate: new Date("2026-11-07"),
        },
      ],
      createdAt: new Date("2026-11-01"),
      updatedAt: new Date("2026-11-01"),
    };

    this.purchaseOrders.set(po1.id, po1);
    this.purchaseOrders.set(po2.id, po2);
    this.purchaseOrders.set(po3.id, po3);
    this.purchaseOrders.set(po4.id, po4);

    // 9. Goods Receipt Notes
    const grn1: DbGoodsReceiptNote = {
      id: "grn0001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      purchaseOrderId: po1.id,
      warehouseId: whProject.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      grnNumber: "GRN-APEX-2026-001",
      grnDate: new Date("2026-10-18"),
      supplierChallanNumber: "UT-DC-2026-14523",
      supplierChallanDate: new Date("2026-10-17"),
      vehicleNumber: "MH-04-BT-7821",
      transporterName: "UltraTech Logistics",
      receivedByUserId: engineerUser.id,
      receivedByName: "Vikram Singh",
      qualityInspectorId: "e0000004-0000-0000-0000-000000000004",
      qualityInspectedAt: new Date("2026-10-18T14:00:00Z"),
      overallQualityResult: "PASS",
      status: "ACCEPTED",
      remarks: "All 2000 bags received in good condition. No visible damage.",
      items: [
        {
          id: randomUUID(),
          grnId: "grn0001-0000-0000-0000-000000000001",
          poItemId: po1ItemId1,
          materialId: materialsList[0].id,
          materialName: "UltraTech Super PPC",
          materialCode: "MAT-CEM-001",
          unit: "BAGS",
          orderedQuantity: 2000,
          deliveredQuantity: 2000,
          acceptedQuantity: 2000,
          rejectedQuantity: 0,
          pendingQuantity: 0,
          batchNumber: "UT-BLR-2026-W42",
          qualityInspectionResult: "PASS",
          qualityRemarks: "Cement bags in good condition. All sealed. IS mark verified.",
        },
      ],
      createdAt: new Date("2026-10-18"),
      updatedAt: new Date("2026-10-18"),
    };

    const grn2: DbGoodsReceiptNote = {
      id: "grn0002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      purchaseOrderId: po2.id,
      warehouseId: whProject.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      grnNumber: "GRN-APEX-2026-002",
      grnDate: new Date("2026-10-22"),
      supplierChallanNumber: "TATA-DC-BLR-26-8812",
      supplierChallanDate: new Date("2026-10-21"),
      vehicleNumber: "KA-03-CX-5544",
      transporterName: "JSW Logistics",
      receivedByUserId: engineerUser.id,
      receivedByName: "Vikram Singh",
      qualityInspectorId: "e0000004-0000-0000-0000-000000000004",
      qualityInspectedAt: new Date("2026-10-22T10:00:00Z"),
      overallQualityResult: "PASS",
      status: "ACCEPTED",
      remarks: "First partial delivery of 15 MT. Remaining 10 MT scheduled for Nov 5.",
      items: [
        {
          id: randomUUID(),
          grnId: "grn0002-0000-0000-0000-000000000002",
          poItemId: po2ItemId1,
          materialId: materialsList[1].id,
          materialName: "Tata Tiscon Fe500D TMT Rebar 16mm",
          materialCode: "MAT-STL-001",
          unit: "MT",
          orderedQuantity: 25,
          deliveredQuantity: 15,
          acceptedQuantity: 15,
          rejectedQuantity: 0,
          pendingQuantity: 10,
          batchNumber: "TATA-HEAT-26-4821",
          qualityInspectionResult: "PASS",
          qualityRemarks: "Mill test certificates verified. Physical dimensions OK. IS 1786 Fe500D confirmed.",
        },
      ],
      createdAt: new Date("2026-10-22"),
      updatedAt: new Date("2026-10-22"),
    };

    const grn3: DbGoodsReceiptNote = {
      id: "grn0003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      purchaseOrderId: po3.id,
      warehouseId: whProject.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      grnNumber: "GRN-APEX-2026-003",
      grnDate: new Date("2026-11-04"),
      supplierChallanNumber: "KARAM-INV-26-BLR-091",
      supplierChallanDate: new Date("2026-11-03"),
      vehicleNumber: "KA-51-AB-1234",
      receivedByUserId: engineerUser.id,
      receivedByName: "Vikram Singh",
      overallQualityResult: "PASS",
      status: "ACCEPTED",
      remarks: "100 helmets received. Spot checked 10 units – all meet IS 2925 spec.",
      items: [
        {
          id: randomUUID(),
          grnId: "grn0003-0000-0000-0000-000000000003",
          poItemId: po3.items[0].id,
          materialId: materialsList[9].id,
          materialName: "Karam Safety Hard Hat",
          materialCode: "MAT-PPE-001",
          unit: "PCS",
          orderedQuantity: 100,
          deliveredQuantity: 100,
          acceptedQuantity: 100,
          rejectedQuantity: 0,
          pendingQuantity: 0,
          batchNumber: "KRM-Q4-2026",
          qualityInspectionResult: "PASS",
        },
      ],
      createdAt: new Date("2026-11-04"),
      updatedAt: new Date("2026-11-04"),
    };

    this.goodsReceiptNotes.set(grn1.id, grn1);
    this.goodsReceiptNotes.set(grn2.id, grn2);
    this.goodsReceiptNotes.set(grn3.id, grn3);

    // 10. Supplier Invoices
    const inv1: DbSupplierInvoice = {
      id: "sinv001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      purchaseOrderId: po1.id,
      supplierId: supUltratech.id,
      projectId: projectSkyline.id,
      invoiceNumber: "UT-INV-2026-18734",
      internalInvoiceRef: "SINV-APEX-2026-001",
      invoiceDate: new Date("2026-10-19"),
      dueDate: new Date("2026-11-18"),
      subtotalAmount: 738000,
      cgstAmount: 66420,
      sgstAmount: 66420,
      igstAmount: 0,
      totalTaxAmount: 132840,
      tdsAmount: 7380,
      retentionAmount: 0,
      totalAmount: 870840,
      paidAmount: 863460,
      balanceDue: 7380,
      currency: "INR",
      status: "PARTIALLY_PAID",
      verificationNotes: "Invoice verified against GRN-APEX-2026-001. Quantities match.",
      verifiedByUserId: pmUser.id,
      verifiedAt: new Date("2026-10-20"),
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2026-10-21"),
      linkedGrnIds: [grn1.id],
      items: [
        {
          id: randomUUID(),
          invoiceId: "sinv001-0000-0000-0000-000000000001",
          poItemId: po1ItemId1,
          materialId: materialsList[0].id,
          description: "Portland Pozzolana Cement (IS 1489 PPC) – 2000 Bags",
          hsnCode: "252329",
          quantity: 2000,
          unit: "BAGS",
          unitRate: 369,
          taxableAmount: 738000,
          taxPercent: 18,
          cgstAmount: 66420,
          sgstAmount: 66420,
          igstAmount: 0,
          totalTaxAmount: 132840,
          lineTotal: 870840,
        },
      ],
      createdAt: new Date("2026-10-19"),
      updatedAt: new Date("2026-11-01"),
    };

    const inv2: DbSupplierInvoice = {
      id: "sinv002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      purchaseOrderId: po3.id,
      supplierId: supKaram.id,
      projectId: projectSkyline.id,
      invoiceNumber: "KARAM-INV-BLR-2026-091",
      internalInvoiceRef: "SINV-APEX-2026-002",
      invoiceDate: new Date("2026-11-05"),
      dueDate: new Date("2026-12-05"),
      subtotalAmount: 26500,
      cgstAmount: 2385,
      sgstAmount: 2385,
      igstAmount: 0,
      totalTaxAmount: 4770,
      tdsAmount: 0,
      retentionAmount: 0,
      totalAmount: 31270,
      paidAmount: 0,
      balanceDue: 31270,
      currency: "INR",
      status: "VERIFIED",
      verificationNotes: "Invoice verified against GRN-APEX-2026-003.",
      verifiedByUserId: pmUser.id,
      verifiedAt: new Date("2026-11-06"),
      linkedGrnIds: [grn3.id],
      items: [
        {
          id: randomUUID(),
          invoiceId: "sinv002-0000-0000-0000-000000000002",
          materialId: materialsList[9].id,
          description: "Karam IS 2925 Industrial Hard Hat – 100 Nos",
          hsnCode: "650610",
          quantity: 100,
          unit: "PCS",
          unitRate: 265,
          taxableAmount: 26500,
          taxPercent: 18,
          cgstAmount: 2385,
          sgstAmount: 2385,
          igstAmount: 0,
          totalTaxAmount: 4770,
          lineTotal: 31270,
        },
      ],
      createdAt: new Date("2026-11-05"),
      updatedAt: new Date("2026-11-06"),
    };

    this.supplierInvoices.set(inv1.id, inv1);
    this.supplierInvoices.set(inv2.id, inv2);

    // 11. Procurement Payments
    const ppay1: DbProcurementPayment = {
      id: "ppay001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      invoiceId: inv1.id,
      supplierId: supUltratech.id,
      purchaseOrderId: po1.id,
      paymentNumber: "PAY-APEX-2026-001",
      paymentDate: new Date("2026-11-01"),
      amount: 863460,
      currency: "INR",
      paymentMode: "BANK_TRANSFER",
      referenceNumber: "UTR-HDFC-2026-9928374651",
      bankName: "HDFC Bank",
      remarks: "Full payment for cement supply. TDS ₹7,380 deducted at source per IT act.",
      recordedByUserId: apexAdminUser.id,
      createdAt: new Date("2026-11-01"),
    };
    this.procurementPayments.set(ppay1.id, ppay1);

    // =========================================================================
    // FINANCE / PAYROLL / EXPENSES SEEDING
    // =========================================================================

    // ── 1. Bank Accounts ────────────────────────────────────────────────────
    const bankHdfc: DbBankAccount = {
      id: "bk00001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      accountName: "Apex Infra – HDFC Current A/c (Primary)",
      accountNumber: "50200012345678",
      ifscCode: "HDFC0000001",
      bankName: "HDFC Bank",
      branchName: "MG Road, Bengaluru",
      accountType: "CURRENT",
      currency: "INR",
      currentBalance: 12450000,
      isActive: true,
      isPrimary: true,
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2020-04-01"),
      updatedAt: now,
    };
    const bankSbi: DbBankAccount = {
      id: "bk00002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      accountName: "Apex Infra – SBI Salary A/c",
      accountNumber: "10034567890123",
      ifscCode: "SBIN0000300",
      bankName: "State Bank of India",
      branchName: "Indiranagar, Bengaluru",
      accountType: "SAVINGS",
      currency: "INR",
      currentBalance: 3200000,
      isActive: true,
      isPrimary: false,
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2020-04-01"),
      updatedAt: now,
    };
    this.bankAccounts.set(bankHdfc.id, bankHdfc);
    this.bankAccounts.set(bankSbi.id, bankSbi);

    // ── 2. Tax Rate Configuration ────────────────────────────────────────────
    const taxGst18: DbTaxRate = {
      id: "txr0001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      taxType: "GST",
      taxCode: "GST-18",
      description: "GST @ 18% — Works Contract / Services",
      ratePercent: 18,
      applicableFrom: new Date("2017-07-01"),
      isActive: true,
      requiresProfessionalValidation: true,
      lastValidatedByUserId: apexAdminUser.id,
      lastValidatedAt: new Date("2026-04-01"),
      validationNote: "Confirmed applicable for works contracts under Schedule II. Consult CA before changing.",
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2017-07-01"),
      updatedAt: new Date("2026-04-01"),
    };
    const taxGst5: DbTaxRate = {
      id: "txr0002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      taxType: "GST",
      taxCode: "GST-05",
      description: "GST @ 5% — Aggregates / Sand / Stone",
      ratePercent: 5,
      applicableFrom: new Date("2017-07-01"),
      isActive: true,
      requiresProfessionalValidation: true,
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2017-07-01"),
      updatedAt: now,
    };
    const taxTds194C: DbTaxRate = {
      id: "txr0003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      taxType: "TDS",
      taxCode: "TDS-194C-1",
      description: "TDS u/s 194C – Contractor Payments (Individual/HUF 1%)",
      ratePercent: 1,
      applicableFrom: new Date("2010-10-01"),
      section: "194C",
      thresholdAmount: 100000,
      isActive: true,
      requiresProfessionalValidation: true,
      lastValidatedByUserId: apexAdminUser.id,
      lastValidatedAt: new Date("2026-04-01"),
      validationNote: "Applicable on contractor payments above ₹1 lakh in aggregate. Verify with CA annually.",
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2026-04-01"),
      updatedAt: new Date("2026-04-01"),
    };
    const taxTds194C2: DbTaxRate = {
      id: "txr0004-0000-0000-0000-000000000004",
      companyId: apexCompany.id,
      taxType: "TDS",
      taxCode: "TDS-194C-2",
      description: "TDS u/s 194C – Contractor Payments (Company 2%)",
      ratePercent: 2,
      applicableFrom: new Date("2010-10-01"),
      section: "194C",
      thresholdAmount: 100000,
      isActive: true,
      requiresProfessionalValidation: true,
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2026-04-01"),
      updatedAt: new Date("2026-04-01"),
    };
    const taxPf: DbTaxRate = {
      id: "txr0005-0000-0000-0000-000000000005",
      companyId: apexCompany.id,
      taxType: "PF",
      taxCode: "PF-EMP-12",
      description: "Provident Fund – Employee Contribution 12%",
      ratePercent: 12,
      applicableFrom: new Date("2020-04-01"),
      isActive: true,
      requiresProfessionalValidation: true,
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2020-04-01"),
      updatedAt: now,
    };
    const taxEsi: DbTaxRate = {
      id: "txr0006-0000-0000-0000-000000000006",
      companyId: apexCompany.id,
      taxType: "ESI",
      taxCode: "ESI-EMP-0.75",
      description: "ESI – Employee Contribution 0.75% (wages ≤ ₹21,000/mo)",
      ratePercent: 0.75,
      applicableFrom: new Date("2019-07-01"),
      isActive: true,
      requiresProfessionalValidation: true,
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2019-07-01"),
      updatedAt: now,
    };
    this.taxRates.set(taxGst18.id, taxGst18);
    this.taxRates.set(taxGst5.id, taxGst5);
    this.taxRates.set(taxTds194C.id, taxTds194C);
    this.taxRates.set(taxTds194C2.id, taxTds194C2);
    this.taxRates.set(taxPf.id, taxPf);
    this.taxRates.set(taxEsi.id, taxEsi);

    // ── 3. Statutory Payroll Config FY 2026-27 ───────────────────────────────
    const statConfig2026: DbStatutoryPayrollConfig = {
      id: "stconf001",
      companyId: apexCompany.id,
      configYear: 2026,
      pfEmployerPercent: 13,    // 12% + 1% admin
      pfEmployeePercent: 12,
      pfCeilingMonthly: 15000,  // ₹15,000 — verify annually with EPFO circulars
      esiEmployerPercent: 3.25,
      esiEmployeePercent: 0.75,
      esiWageCeilingMonthly: 21000,
      professionalTaxSlabs: [
        { upToMonthlyIncome: 15000, monthlyTax: 0 },
        { upToMonthlyIncome: 20000, monthlyTax: 150 },
        { upToMonthlyIncome: 999999999, monthlyTax: 200 },
      ],
      lwfEmployerMonthly: 20,
      lwfEmployeeMonthly: 10,
      gratuityMultiplier: 15,
      requiresProfessionalValidation: true,
      isActive: true,
      notes: "FY 2026-27 config. Rates must be validated by CA/HR-Legal before each payroll run. PF ceiling subject to EPFO gazette notifications.",
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2026-04-01"),
      updatedAt: new Date("2026-04-01"),
    };
    this.statutoryPayrollConfigs.set(statConfig2026.id, statConfig2026);

    // ── 4. Contractor Work Orders ────────────────────────────────────────────
    const wo1: DbContractorWorkOrder = {
      id: "wo000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      contractorId: contBalaji.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      workOrderNumber: "WO-APEX-2026-001",
      agreementType: "UNIT_RATE",
      title: "RCC Works — Tower A Floors 1–5 (Structural)",
      description: "Supply of skilled labour gang for all RCC structural works including shuttering, rebar binding, and concrete pouring",
      scopeOfWork: "Provision of 15-member gang for RCC works: shuttering erection/striking (including materials), rebar binding, concrete placing & curing for floors 1-5 of Tower A. All tools provided by contractor.",
      startDate: new Date("2026-10-01"),
      completionDate: new Date("2027-01-31"),
      contractValue: 4500000,
      unitRates: [
        { description: "Shuttering & Deshuttering", unit: "SQFT", rate: 28 },
        { description: "RCC M35 Grade Columns", unit: "CUM", rate: 7800 },
        { description: "RCC M30 Grade Beams & Slabs", unit: "CUM", rate: 6500 },
        { description: "Rebar Binding (Fe500D)", unit: "MT", rate: 5500 },
      ],
      advancePaidAmount: 450000,
      retentionPercent: 5,
      tdsPercent: 1,
      labourWelfarePercent: 1,
      status: "IN_PROGRESS",
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2026-09-28"),
      documentUrl: "/docs/work_orders/wo_apex_2026_001.pdf",
      createdByUserId: pmUser.id,
      createdAt: new Date("2026-09-25"),
      updatedAt: new Date("2026-10-01"),
    };
    const wo2: DbContractorWorkOrder = {
      id: "wo000002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      contractorId: contSupreme.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      workOrderNumber: "WO-APEX-2026-002",
      agreementType: "LUMP_SUM",
      title: "Electrical Rough-In — Tower A Floors 1–5",
      description: "Complete electrical conduit rough-in works for all 5 floors of Tower A",
      scopeOfWork: "Supply & installation of all electrical conduits, junction boxes, DB panels, earthing pits, and cable trays for floors 1-5. Material and labour inclusive.",
      startDate: new Date("2026-10-15"),
      completionDate: new Date("2027-02-28"),
      contractValue: 2200000,
      advancePaidAmount: 220000,
      retentionPercent: 5,
      tdsPercent: 2,
      status: "IN_PROGRESS",
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2026-10-12"),
      createdByUserId: pmUser.id,
      createdAt: new Date("2026-10-10"),
      updatedAt: new Date("2026-10-15"),
    };
    this.contractorWorkOrders.set(wo1.id, wo1);
    this.contractorWorkOrders.set(wo2.id, wo2);

    // ── 5. Contractor Bills (enhanced — measurement-linked) ──────────────────
    // Bills already exist in store from workforce seed. Add measurement sheets.
    const ms1a = randomUUID();
    const ms1b = randomUUID();
    this.contractorMeasurementSheets.set(ms1a, {
      id: ms1a,
      companyId: apexCompany.id,
      billId: "bill001",
      workOrderId: wo1.id,
      itemNumber: "1",
      description: "Shuttering & Deshuttering – Ground Floor Columns (120 pcs)",
      unit: "SQFT",
      submittedQuantity: 14400,
      measuredQuantity: 14200,
      approvedQuantity: 14200,
      rate: 28,
      submittedAmount: 403200,
      approvedAmount: 397600,
      remarks: "20 SQFT deducted for defective shutter panel repaired on site",
    });
    this.contractorMeasurementSheets.set(ms1b, {
      id: ms1b,
      companyId: apexCompany.id,
      billId: "bill001",
      workOrderId: wo1.id,
      itemNumber: "2",
      description: "RCC M35 Columns – Ground Floor",
      unit: "CUM",
      submittedQuantity: 48.6,
      measuredQuantity: 48.6,
      approvedQuantity: 48.6,
      rate: 7800,
      submittedAmount: 379080,
      approvedAmount: 379080,
    });

    // ── 6. Payroll Run — October 2026 ────────────────────────────────────────
    const payRun1: DbPayrollRun = {
      id: "pr-run-001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      runNumber: "PAY-RUN-APEX-2026-10",
      periodType: "MONTHLY",
      periodStartDate: new Date("2026-10-01"),
      periodEndDate: new Date("2026-10-31"),
      periodLabel: "October 2026",
      workerType: "ALL",
      statutoryConfigId: statConfig2026.id,
      totalGrossAmount: 234000,
      totalPfEmployee: 18000,
      totalPfEmployer: 24375,
      totalEsiEmployee: 1575,
      totalEsiEmployer: 6825,
      totalTds: 0,
      totalProfessionalTax: 400,
      totalOtherDeductions: 0,
      totalNetPayable: 214025,
      headcount: 4,
      status: "PAID",
      calculatedAt: new Date("2026-11-01"),
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2026-11-02"),
      paidAt: new Date("2026-11-03"),
      paidByUserId: apexAdminUser.id,
      bankAccountId: bankSbi.id,
      notes: "October 2026 payroll. All attendance records verified. TDS NIL as income below slab.",
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2026-11-01"),
      updatedAt: new Date("2026-11-03"),
    };
    this.payrollRuns.set(payRun1.id, payRun1);

    // ── 7. Payslips — October 2026 ───────────────────────────────────────────
    const payslipVikram: DbPayslip = {
      id: "pslip001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      payrollRunId: payRun1.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      workerType: "EMPLOYEE",
      employeeId: empVikram.id,
      workerName: "Vikram Singh",
      workerCode: "EMP-APEX-002",
      wageType: "MONTHLY",
      daysInPeriod: 27,
      daysPresent: 25,
      daysAbsent: 1,
      daysLeave: 1,
      daysHoliday: 0,
      overtimeHours: 12,
      earnings: [
        { type: "BASIC", label: "Basic Salary", amount: 45000 },
        { type: "HRA", label: "House Rent Allowance", amount: 15000 },
        { type: "CONVEYANCE", label: "Conveyance Allowance", amount: 3000 },
        { type: "SITE_ALLOWANCE", label: "Site Allowance", amount: 5000 },
        { type: "SPECIAL_ALLOWANCE", label: "Special Allowance", amount: 2000 },
        { type: "OVERTIME", label: "Overtime (12 hrs × ₹265)", amount: 3180 },
      ],
      grossEarnings: 73180,
      deductions: [
        { type: "PF_EMPLOYEE", label: "Provident Fund (12% of Basic)", amount: 5400 },
        { type: "ESI_EMPLOYEE", label: "ESI (0.75%)", amount: 549 },
        { type: "PROFESSIONAL_TAX", label: "Professional Tax", amount: 200 },
      ],
      totalDeductions: 6149,
      pfEmployerAmount: 5850,
      esiEmployerAmount: 2379,
      netPayable: 67031,
      advancesOutstanding: 0,
      paymentStatus: "PAID",
      paidAt: new Date("2026-11-03"),
      paymentMode: "BANK_TRANSFER",
      referenceNumber: "UTR-SBI-2026-7700001",
      createdAt: new Date("2026-11-01"),
      updatedAt: new Date("2026-11-03"),
    };

    const payslipSuresh: DbPayslip = {
      id: "pslip002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      payrollRunId: payRun1.id,
      projectId: projectSkyline.id,
      workerType: "EMPLOYEE",
      employeeId: empSuresh.id,
      workerName: "Suresh Kumar",
      workerCode: "EMP-APEX-003",
      wageType: "MONTHLY",
      daysInPeriod: 27,
      daysPresent: 27,
      daysAbsent: 0,
      daysLeave: 0,
      daysHoliday: 0,
      overtimeHours: 0,
      earnings: [
        { type: "BASIC", label: "Basic Salary", amount: 75000 },
        { type: "HRA", label: "House Rent Allowance", amount: 25000 },
        { type: "CONVEYANCE", label: "Conveyance Allowance", amount: 5000 },
        { type: "SITE_ALLOWANCE", label: "Site Allowance", amount: 8000 },
        { type: "SPECIAL_ALLOWANCE", label: "Special Allowance", amount: 5000 },
      ],
      grossEarnings: 118000,
      deductions: [
        { type: "PF_EMPLOYEE", label: "Provident Fund (12% of ₹15,000 ceiling)", amount: 1800 },
        { type: "PROFESSIONAL_TAX", label: "Professional Tax", amount: 200 },
      ],
      totalDeductions: 2000,
      pfEmployerAmount: 1950,
      esiEmployerAmount: 0,
      netPayable: 116000,
      advancesOutstanding: 0,
      paymentStatus: "PAID",
      paidAt: new Date("2026-11-03"),
      paymentMode: "BANK_TRANSFER",
      referenceNumber: "UTR-SBI-2026-7700002",
      createdAt: new Date("2026-11-01"),
      updatedAt: new Date("2026-11-03"),
    };

    // Labour payslip (daily wage — Ramu Nayak the bar-bender)
    const labourerIds = Array.from(this.labourers.keys());
    const firstLabourerId = labourerIds[0];
    const firstLabourer = firstLabourerId ? this.labourers.get(firstLabourerId)! : null;
    const payslipLabour1: DbPayslip = {
      id: "pslip003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      payrollRunId: payRun1.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      workerType: "LABOURER",
      labourerId: firstLabourerId,
      workerName: firstLabourer ? `${firstLabourer.firstName} ${firstLabourer.lastName}` : "Ramu Nayak",
      workerCode: firstLabourer?.labourerCode ?? "LAB-001",
      wageType: "DAILY",
      daysInPeriod: 27,
      daysPresent: 24,
      daysAbsent: 2,
      daysLeave: 1,
      daysHoliday: 0,
      overtimeHours: 8,
      earnings: [
        { type: "BASIC", label: "Basic Daily Wages (24 days × ₹650)", amount: 15600 },
        { type: "OVERTIME", label: "Overtime (8 hrs × ₹122)", amount: 976 },
      ],
      grossEarnings: 16576,
      deductions: [
        { type: "PF_EMPLOYEE", label: "PF (12%)", amount: 1872 },
        { type: "ESI_EMPLOYEE", label: "ESI (0.75%)", amount: 124 },
      ],
      totalDeductions: 1996,
      pfEmployerAmount: 2028,
      esiEmployerAmount: 539,
      netPayable: 14580,
      advancesOutstanding: 2000,
      paymentStatus: "PAID",
      paidAt: new Date("2026-11-04"),
      paymentMode: "CASH",
      createdAt: new Date("2026-11-01"),
      updatedAt: new Date("2026-11-04"),
    };

    this.payslips.set(payslipVikram.id, payslipVikram);
    this.payslips.set(payslipSuresh.id, payslipSuresh);
    this.payslips.set(payslipLabour1.id, payslipLabour1);

    // ── 8. Payment Vouchers ──────────────────────────────────────────────────
    const pv1: DbPaymentVoucher = {
      id: "pv000001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      voucherNumber: "PV-APEX-2026-001",
      voucherDate: new Date("2026-11-03"),
      voucherType: "SALARY",
      payeeName: "October 2026 Payroll – All Employees",
      payeeType: "EMPLOYEE",
      bankAccountId: bankSbi.id,
      amount: 183031,
      currency: "INR",
      paymentMode: "BANK_TRANSFER",
      referenceNumber: "NEFT-BATCH-SBI-2026-0003",
      purpose: "October 2026 monthly salary disbursement for 3 employees",
      referenceType: "PAYROLL_RUN",
      referenceId: payRun1.id,
      tdsApplicable: false,
      tdsAmount: 0,
      netPayableAmount: 183031,
      status: "PAID",
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2026-11-02"),
      createdByUserId: apexAdminUser.id,
      createdAt: new Date("2026-11-01"),
      updatedAt: new Date("2026-11-03"),
    };

    const pv2: DbPaymentVoucher = {
      id: "pv000002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      voucherNumber: "PV-APEX-2026-002",
      voucherDate: new Date("2026-10-25"),
      voucherType: "CONTRACTOR_PAYMENT",
      payeeName: "Balaji Constructions",
      payeeId: contBalaji.id,
      payeeType: "CONTRACTOR",
      bankAccountId: bankHdfc.id,
      amount: 779600,
      currency: "INR",
      paymentMode: "BANK_TRANSFER",
      referenceNumber: "UTR-HDFC-2026-9988001",
      purpose: "Payment against Bill No. BILL-BALAJI-001 for RCC works (net of TDS & retention)",
      referenceType: "CONTRACTOR_BILL",
      referenceId: "bill001",
      tdsApplicable: true,
      tdsRateId: taxTds194C.id,
      tdsAmount: 7940,
      netPayableAmount: 779600,
      status: "PAID",
      approvedByUserId: apexAdminUser.id,
      approvedAt: new Date("2026-10-24"),
      createdByUserId: pmUser.id,
      createdAt: new Date("2026-10-23"),
      updatedAt: new Date("2026-10-25"),
    };

    // ── 9. Expense Claims ────────────────────────────────────────────────────
    const expenseClaim1: DbExpense = {
      id: "exp00001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      siteId: siteTowerA.id,
      expenseNumber: "EXP-APEX-2026-001",
      claimantUserId: engineerUser.id,
      claimantName: "Vikram Singh",
      expenseDate: new Date("2026-10-18"),
      purpose: "Site visit – concrete pour night shift (fuel, meals, transport)",
      category: "SITE_MISCELLANEOUS",
      totalAmount: 4850,
      currency: "INR",
      status: "PAID",
      approvalTier1UserId: pmUser.id,
      approvalTier1Status: "APPROVED",
      approvalTier1At: new Date("2026-10-20"),
      approvalTier1Comments: "Approved. Night shift pour verified.",
      paymentMode: "BANK_TRANSFER",
      paidAt: new Date("2026-10-22"),
      paidByUserId: apexAdminUser.id,
      bankAccountId: bankHdfc.id,
      lineItems: [
        {
          id: randomUUID(),
          expenseId: "exp00001-0000-0000-0000-000000000001",
          description: "Diesel for site generator (night pour)",
          category: "SITE_MISCELLANEOUS",
          amount: 2200,
          taxAmount: 0,
          totalAmount: 2200,
          vendorName: "HP Petrol Bunk, Whitefield",
        },
        {
          id: randomUUID(),
          expenseId: "exp00001-0000-0000-0000-000000000001",
          description: "Team meals – 8 persons × ₹200",
          category: "MEALS_ENTERTAINMENT",
          amount: 1600,
          taxAmount: 288,
          totalAmount: 1888,
          vendorName: "Annapoorna Canteen",
        },
        {
          id: randomUUID(),
          expenseId: "exp00001-0000-0000-0000-000000000001",
          description: "Auto-rickshaw to site (midnight)",
          category: "TRAVEL_CONVEYANCE",
          amount: 762,
          taxAmount: 0,
          totalAmount: 762,
        },
      ],
      notes: "Night pour completed successfully. All receipts attached.",
      createdAt: new Date("2026-10-18"),
      updatedAt: new Date("2026-10-22"),
    };

    const expenseClaim2: DbExpense = {
      id: "exp00002-0000-0000-0000-000000000002",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      expenseNumber: "EXP-APEX-2026-002",
      claimantUserId: "e0000004-0000-0000-0000-000000000004",
      claimantName: "Ananya Sharma",
      expenseDate: new Date("2026-11-02"),
      purpose: "Safety awareness training – external trainer & materials",
      category: "TRAINING_DEVELOPMENT",
      totalAmount: 12500,
      currency: "INR",
      status: "APPROVED",
      approvalTier1UserId: pmUser.id,
      approvalTier1Status: "APPROVED",
      approvalTier1At: new Date("2026-11-04"),
      approvalTier1Comments: "Approved – mandatory quarterly safety training.",
      lineItems: [
        {
          id: randomUUID(),
          expenseId: "exp00002-0000-0000-0000-000000000002",
          description: "External safety trainer fee (half-day)",
          category: "TRAINING_DEVELOPMENT",
          amount: 10000,
          taxAmount: 1800,
          totalAmount: 11800,
          vendorName: "SafeWork India Pvt Ltd",
          billNumber: "SW-2026-891",
          billDate: new Date("2026-11-02"),
        },
        {
          id: randomUUID(),
          expenseId: "exp00002-0000-0000-0000-000000000002",
          description: "Safety booklets & PPE kits (25 sets)",
          category: "TRAINING_DEVELOPMENT",
          amount: 700,
          taxAmount: 0,
          totalAmount: 700,
        },
      ],
      createdAt: new Date("2026-11-02"),
      updatedAt: new Date("2026-11-04"),
    };

    const expenseClaim3: DbExpense = {
      id: "exp00003-0000-0000-0000-000000000003",
      companyId: apexCompany.id,
      expenseNumber: "EXP-APEX-2026-003",
      claimantUserId: pmUser.id,
      claimantName: "Suresh Kumar",
      expenseDate: new Date("2026-11-06"),
      purpose: "Client review meeting — Bangalore to Mumbai travel",
      category: "TRAVEL_CONVEYANCE",
      totalAmount: 18200,
      currency: "INR",
      status: "SUBMITTED",
      approvalTier1UserId: apexAdminUser.id,
      approvalTier1Status: "PENDING",
      lineItems: [
        {
          id: randomUUID(),
          expenseId: "exp00003-0000-0000-0000-000000000003",
          description: "Air ticket BLR-BOM-BLR (economy)",
          category: "TRAVEL_CONVEYANCE",
          amount: 12400,
          taxAmount: 2232,
          totalAmount: 14632,
          vendorName: "IndiGo Airlines",
          billNumber: "6E-7823416",
          billDate: new Date("2026-11-06"),
        },
        {
          id: randomUUID(),
          expenseId: "exp00003-0000-0000-0000-000000000003",
          description: "Hotel stay – 1 night BOM",
          category: "RENT_ACCOMMODATION",
          amount: 3568,
          taxAmount: 0,
          totalAmount: 3568,
          vendorName: "FabHotel Andheri West",
          billNumber: "FH-442918",
        },
      ],
      createdAt: new Date("2026-11-06"),
      updatedAt: new Date("2026-11-06"),
    };

    this.expenses.set(expenseClaim1.id, expenseClaim1);
    this.expenses.set(expenseClaim2.id, expenseClaim2);
    this.expenses.set(expenseClaim3.id, expenseClaim3);

    // ── 10. Client Invoice ───────────────────────────────────────────────────
    const cinv1: DbClientInvoice = {
      id: "cinv001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      invoiceNumber: "CINV-APEX-2026-001",
      invoiceDate: new Date("2026-10-05"),
      dueDate: new Date("2026-11-04"),
      clientName: "Skyline Developers Realty Pvt Ltd",
      clientGstin: "29AABCS1234N1Z5",
      clientAddress: "Prestige Meridian II, MG Road, Bengaluru 560001",
      subtotalAmount: 15000000,
      cgstAmount: 900000,
      sgstAmount: 900000,
      igstAmount: 0,
      totalTaxAmount: 1800000,
      retentionAmount: 750000,
      tdsDeductible: 150000,
      totalAmount: 15900000,
      paidAmount: 15150000,
      balanceDue: 750000,
      currency: "INR",
      status: "PARTIALLY_PAID",
      sentAt: new Date("2026-10-06"),
      paymentReceipts: [
        {
          id: randomUUID(),
          receivedDate: new Date("2026-10-25"),
          amount: 15150000,
          mode: "RTGS",
          referenceNumber: "RTGS-HDFC-2026-00441",
        },
      ],
      termsAndConditions: "Payment due 30 days from invoice date. Retention 5% released on project handover. TDS u/s 194C to be deducted by client.",
      lineItems: [
        {
          id: randomUUID(),
          invoiceId: "cinv001-0000-0000-0000-000000000001",
          description: "RCC Structural Works – Tower A Ground to 3rd Floor (Floors 0-3)",
          unit: "LS",
          quantity: 1,
          unitRate: 10000000,
          taxableAmount: 10000000,
          taxPercent: 12,
          cgstAmount: 600000,
          sgstAmount: 600000,
          igstAmount: 0,
          totalTaxAmount: 1200000,
          lineTotal: 11200000,
          hsnSacCode: "9954",
        },
        {
          id: randomUUID(),
          invoiceId: "cinv001-0000-0000-0000-000000000001",
          description: "Finishing & MEP Rough-In – Tower A Ground Floor",
          unit: "LS",
          quantity: 1,
          unitRate: 5000000,
          taxableAmount: 5000000,
          taxPercent: 12,
          cgstAmount: 300000,
          sgstAmount: 300000,
          igstAmount: 0,
          totalTaxAmount: 600000,
          lineTotal: 5600000,
          hsnSacCode: "9954",
        },
      ],
      createdByUserId: pmUser.id,
      createdAt: new Date("2026-10-05"),
      updatedAt: new Date("2026-10-25"),
    };
    this.clientInvoices.set(cinv1.id, cinv1);

    // ── 11. Project Finance Summary ──────────────────────────────────────────
    const pfs1: DbProjectFinanceSummary = {
      id: "pfs0001-0000-0000-0000-000000000001",
      companyId: apexCompany.id,
      projectId: projectSkyline.id,
      asOfDate: new Date("2026-11-09"),
      contractValue: 450000000,
      approvedBudget: 380000000,
      revisedBudget: 385000000,
      labourActual: 2850000,
      materialActual: 12480000,
      equipmentActual: 1600000,
      contractorActual: 7800000,
      overheadActual: 320000,
      totalActual: 25050000,
      labourPlanned: 3200000,
      materialPlanned: 14000000,
      equipmentPlanned: 1800000,
      contractorPlanned: 8500000,
      overheadPlanned: 400000,
      totalPlanned: 27900000,
      budgetVariance: 2850000,
      variancePercent: 10.22,
      invoicedAmount: 15900000,
      receivedAmount: 15150000,
      estimatedProfitAtCompletion: 65000000,
      profitMarginPercent: 14.44,
      computedAt: now,
      createdAt: now,
    };
    this.projectFinanceSummaries.set(pfs1.id, pfs1);
  }
}

// Global Singleton Store Instance
const globalForStore = globalThis as unknown as { construct360Store?: DataStore };
export const dataStore = globalForStore.construct360Store || new DataStore();
if (process.env.NODE_ENV !== "production") globalForStore.construct360Store = dataStore;
