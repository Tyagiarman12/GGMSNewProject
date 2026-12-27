export type Company = {
  id: string;
  name: string;
  country: string;
  countryCode?: string;
  currency: string;
  currencyCode?: string;
  currencySymbol?: string;
  currencyDecimals?: number;
  defaultVatRate?: number;
  taxNumber: string; // VAT No.
  profit: number;
  logoUrl?: string;
  address?: string;
  branch?: string;
  crNumber?: string;
  contactNo?: string;
  email?: string;
  website?: string;
};

export const companies: Company[] = [
  {
    id: "ggms-oman",
    name: "GGMS Global IT Solutions SPC",
    country: "Oman",
    countryCode: "OM",
    currency: "OMR",
    currencyCode: "OMR",
    currencySymbol: "OMR",
    currencyDecimals: 3,
    defaultVatRate: 5.0,
    taxNumber: "OM11023891",
    crNumber: "CR-1049281",
    branch: "Muscat Main HQ",
    address: "Building 42, Street 19, Al Khuwair, Muscat, Sultanate of Oman",
    contactNo: "+968 2449 0011",
    email: "billing@ggms.om",
    website: "https://www.ggms.om",
    logoUrl: "/ggms-logo.png",
    profit: 18420
  }
];

export const controlTower = {
  totalLeads: 42,
  hotLeads: 11,
  missedFollowUps: 7,
  expiredQuotations: 5,
  runningProjects: 14,
  delayedProjects: 3,
  pendingTasks: 86,
  overdueTasks: 19,
  monthlyExpenses: 18250,
  pendingExpenseApprovals: 12,
  expensesWithoutReceipt: 6,
  pendingInvoices: 21,
  overdueInvoices: 8,
  paymentsReceived: 93500,
  receivables: 128400,
  payables: 34200,
  upcomingRenewals: 18,
  amcContractsAtRisk: 4,
  lowMarginProjects: 3,
  underperformingEmployees: 2,
  vatPayable: 14630,
  payrollPending: 2,
  assetsExpiring: 16,
  netProfit: 38920
};

export const renewals = [
  { client: "KLEEV", type: "Firewall subscription", due: "2026-06-25", value: 1850, status: "Due 15 days", margin: 42 },
  { client: "Timberworks", type: "CCTV AMC", due: "2026-07-09", value: 4200, status: "Due 30 days", margin: 16 },
  { client: "OneRoad Group", type: "Website maintenance", due: "2026-08-15", value: 12000, status: "Due 60 days", margin: 55 },
  { client: "Al Reem", type: "HRMS support", due: "2026-06-18", value: 9000, status: "Due 15 days", margin: 38 }
];

export const projects = [
  { name: "Server & Firewall Setup", client: "KLEEV", revenue: 8500, cost: 5480, margin: 36, status: "Running", delayed: false },
  { name: "HRMS Software", client: "Al Reem", revenue: 42000, cost: 26400, margin: 37, status: "Running", delayed: true },
  { name: "CCTV AMC Support", client: "Timberworks", revenue: 4200, cost: 3520, margin: 16, status: "At Risk", delayed: false },
  { name: "IT AMC", client: "KLEEV", revenue: 9800, cost: 6100, margin: 38, status: "Running", delayed: false },
  { name: "Access Control Setup", client: "Salamander Oil & Gas", revenue: 76000, cost: 44800, margin: 41, status: "Running", delayed: false },
  { name: "Website Development", client: "OneRoad Group", revenue: 18000, cost: 9360, margin: 48, status: "Running", delayed: false }
];

export const aiClassifications = [
  "Lead",
  "Expense",
  "VAT bill",
  "Task",
  "Ticket",
  "Asset",
  "Credential",
  "Meeting note",
  "Service report",
  "Project document",
  "Invoice",
  "Renewal",
  "Payroll document"
];
