using GGMSNEWPROJECT.Models;

namespace GGMSNEWPROJECT.Repositories
{
    public interface ISalesReportRepository
    {
        Task<IReadOnlyList<SalesBasicReportRecord>> GetBasicSalesReportAsync(
            SalesBasicReportCriteria criteria,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<SalesVatInvoiceRecord>> GetSalesVatReportAsync(
            SalesVatReportCriteria criteria,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<SalesDetailsInvoiceRecord>> GetSalesDetailsReportAsync(
            SalesDetailsReportCriteria criteria,
            CancellationToken cancellationToken);
    }
}
