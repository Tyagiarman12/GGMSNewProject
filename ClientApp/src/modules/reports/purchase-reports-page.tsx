import type { Company } from "../../data/mock";
import { ReportsPage } from "./reports-page";

export function PurchaseReportsPage({ activeCompany }: { activeCompany: Company }) {
  return <ReportsPage activeCompany={activeCompany} kind="purchase" />;
}
