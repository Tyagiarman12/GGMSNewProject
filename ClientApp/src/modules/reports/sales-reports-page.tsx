import type { Company } from "../../data/mock";
import { ReportsPage } from "./reports-page";

export function SalesReportsPage({ activeCompany }: { activeCompany: Company }) {
  return <ReportsPage activeCompany={activeCompany} kind="sales" />;
}
