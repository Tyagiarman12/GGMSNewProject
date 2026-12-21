namespace GGMSNEWPROJECT.Models
{
    public class SalesBasicReportRequest
    {
        public string? CompanyId { get; set; }
        public string? Code { get; set; }
        public string? Tax { get; set; }
        public string? Status { get; set; }
        public string? Customer { get; set; }
        public string? Product { get; set; }
        public string? SaleType { get; set; }
        public string? Timeline { get; set; }
        public string? From { get; set; }
        public string? To { get; set; }
    }

    public class SalesBasicReportCriteria
    {
        public string CompanyId { get; init; } = string.Empty;
        public string Code { get; init; } = string.Empty;
        public string Tax { get; init; } = "all";
        public string Status { get; init; } = "all";
        public string Customer { get; init; } = "all";
        public string Product { get; init; } = "all";
        public string SaleType { get; init; } = "all";
        public string Timeline { get; init; } = "range";
        public string From { get; init; } = string.Empty;
        public string To { get; init; } = string.Empty;
    }

    public sealed class SalesBasicReportRow
    {
        public string InvoiceId { get; set; } = string.Empty;
        public string Customer { get; set; } = string.Empty;
        public string DueDate { get; set; } = string.Empty;
        public string SalesType { get; set; } = string.Empty;
        public string InvoiceStatus { get; set; } = string.Empty;
        public decimal AmountExcludingVat { get; set; }
        public decimal Vat { get; set; }
        public decimal GrandTotal { get; set; }
        public decimal Paid { get; set; }
        public decimal Balance { get; set; }
        public string PaymentStatus { get; set; } = string.Empty;
    }

    public sealed class SalesBasicReportRecord
    {
        public string InvoiceId { get; set; } = string.Empty;
        public string Customer { get; set; } = string.Empty;
        public string DueDate { get; set; } = string.Empty;
        public string SalesType { get; set; } = string.Empty;
        public string InvoiceStatus { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public decimal Vat { get; set; }
        public decimal Paid { get; set; }
    }

    public sealed class SalesVatReportRequest
    {
        public string? CompanyId { get; set; }
        public string? From { get; set; }
        public string? To { get; set; }
        public string? Vat { get; set; }
        public string? Branch { get; set; }
    }

    public sealed class SalesVatReportCriteria
    {
        public string CompanyId { get; init; } = string.Empty;
        public string From { get; init; } = string.Empty;
        public string To { get; init; } = string.Empty;
        public string Branch { get; init; } = "all";
    }

    public sealed class SalesVatInvoiceRecord
    {
        public string InvoiceId { get; set; } = string.Empty;
        public string Customer { get; set; } = string.Empty;
        public string InvoiceDate { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public decimal Vat { get; set; }
        public decimal Discount { get; set; }
        public string ItemsJson { get; set; } = "[]";
        public string Branch { get; set; } = string.Empty;
    }

    public sealed class SalesVatReportRow
    {
        public string InvoiceId { get; set; } = string.Empty;
        public string Customer { get; set; } = string.Empty;
        public string InvoiceDate { get; set; } = string.Empty;
        public string Branch { get; set; } = string.Empty;
        public decimal VatRate { get; set; }
        public decimal NetSales { get; set; }
        public decimal VatOutput { get; set; }
        public decimal GrossInvoice { get; set; }
    }

    public sealed class SalesDetailsReportRequest : SalesBasicReportRequest
    {
    }

    public sealed class SalesDetailsReportCriteria : SalesBasicReportCriteria
    {
    }

    public sealed class SalesDetailsInvoiceRecord
    {
        public string InvoiceId { get; set; } = string.Empty;
        public string Customer { get; set; } = string.Empty;
        public string InvoiceDate { get; set; } = string.Empty;
        public string ReferenceNo { get; set; } = string.Empty;
        public string SalesType { get; set; } = string.Empty;
        public string InvoiceStatus { get; set; } = string.Empty;
        public decimal ShipmentAmount { get; set; }
        public decimal Amount { get; set; }
        public decimal Vat { get; set; }
        public decimal Paid { get; set; }
        public string Creator { get; set; } = string.Empty;
        public string ItemsJson { get; set; } = "[]";
    }

    public sealed class SalesDetailsReportRow
    {
        public string InvoiceId { get; set; } = string.Empty;
        public string Customer { get; set; } = string.Empty;
        public string InvoiceDate { get; set; } = string.Empty;
        public string ReferenceNo { get; set; } = string.Empty;
        public string SalesType { get; set; } = string.Empty;
        public string Items { get; set; } = string.Empty;
        public string InvoiceStatus { get; set; } = string.Empty;
        public decimal ShipmentAmount { get; set; }
        public decimal AmountExcludingVat { get; set; }
        public decimal Vat { get; set; }
        public decimal GrandTotal { get; set; }
        public decimal Paid { get; set; }
        public decimal Balance { get; set; }
        public string PaymentStatus { get; set; } = string.Empty;
        public string Creator { get; set; } = string.Empty;
    }
}
