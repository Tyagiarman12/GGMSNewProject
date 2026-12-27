using GGMSNEWPROJECT.Models;

namespace GGMSNEWPROJECT.Repositories
{
    public interface IInvoiceRepository
    {
        Task<InvoicePage> GetInvoicesPageAsync(
            string companyId,
            string search,
            string? cursorDate,
            string? cursorId,
            string direction,
            int pageSize,
            CancellationToken cancellationToken);
        Task<Invoice?> GetInvoiceByIdAsync(string id, CancellationToken cancellationToken);
        Task AddInvoiceAsync(Invoice invoice, CancellationToken cancellationToken);
        Task UpdateInvoiceAsync(Invoice invoice, CancellationToken cancellationToken);
        Task DeleteInvoiceAsync(string id, CancellationToken cancellationToken);
    }

    public sealed record InvoicePage(IReadOnlyList<InvoiceRegisterRow> Items, bool HasMore);

    public sealed class InvoiceRegisterRow
    {
        public string Id { get; set; } = string.Empty;
        public string CompanyId { get; set; } = string.Empty;
        public string Customer { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string InvoiceDate { get; set; } = string.Empty;
        public string ReferenceNo { get; set; } = string.Empty;
        public string Due { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string SalesType { get; set; } = string.Empty;
        public decimal Vat { get; set; }
    }
}
