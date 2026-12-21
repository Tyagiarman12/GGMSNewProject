using GGMSNEWPROJECT.Models;

namespace GGMSNEWPROJECT.Repositories
{
    public interface IPurchaseReportRepository
    {
        Task<IReadOnlyList<PurchaseBasicReportRecord>> GetBasicPurchaseReportAsync(
            PurchaseBasicReportCriteria criteria,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<PurchaseVatReportRecord>> GetPurchaseVatReportAsync(
            PurchaseVatReportCriteria criteria,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<PurchaseDetailsReportRecord>> GetPurchaseDetailsReportAsync(
            PurchaseDetailsReportCriteria criteria,
            CancellationToken cancellationToken);
    }
}
