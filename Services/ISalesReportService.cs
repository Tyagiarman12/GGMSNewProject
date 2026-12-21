using GGMSNEWPROJECT.Models;

namespace GGMSNEWPROJECT.Services
{
    public interface ISalesReportService
    {
        Task<IReadOnlyList<SalesBasicReportRow>> GetBasicSalesReportAsync(
            SalesBasicReportRequest request,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<SalesVatReportRow>> GetSalesVatReportAsync(
            SalesVatReportRequest request,
            CancellationToken cancellationToken);

        Task<IReadOnlyList<SalesDetailsReportRow>> GetSalesDetailsReportAsync(
            SalesDetailsReportRequest request,
            CancellationToken cancellationToken);
    }
}
