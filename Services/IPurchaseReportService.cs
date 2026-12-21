using GGMSNEWPROJECT.Models;

namespace GGMSNEWPROJECT.Services
{
    public interface IPurchaseReportService
    {
        Task<IReadOnlyList<PurchaseBasicReportRow>> GetBasicPurchaseReportAsync(
            PurchaseBasicReportRequest request,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<PurchaseVatReportRow>> GetPurchaseVatReportAsync(
            PurchaseVatReportRequest request,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<PurchaseDetailsReportRow>> GetPurchaseDetailsReportAsync(
            PurchaseDetailsReportRequest request,
            CancellationToken cancellationToken);
    }
}
