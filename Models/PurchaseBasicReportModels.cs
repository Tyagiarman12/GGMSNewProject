namespace GGMSNEWPROJECT.Models
{
    public sealed class PurchaseBasicReportRequest
    {
        public string? CompanyId { get; set; }
        public string? Code { get; set; }
        public string? Tax { get; set; }
        public string? Status { get; set; }
        public string? Supplier { get; set; }
        public string? Product { get; set; }
        public string? Timeline { get; set; }
        public string? From { get; set; }
        public string? To { get; set; }
    }

    public sealed class PurchaseBasicReportCriteria
    {
        public string CompanyId { get; init; } = string.Empty;
        public string Code { get; init; } = string.Empty;
        public string Tax { get; init; } = "all";
        public string Status { get; init; } = "all";
        public string Supplier { get; init; } = "all";
        public string Product { get; init; } = "all";
        public string Timeline { get; init; } = "range";
        public string From { get; init; } = string.Empty;
        public string To { get; init; } = string.Empty;
    }

    public sealed class PurchaseBasicReportRecord
    {
        public string Id { get; set; } = string.Empty;
        public string PurchaseOrderNo { get; set; } = string.Empty;
        public string SupplierName { get; set; } = string.Empty;
        public string OrderDate { get; set; } = string.Empty;
        public decimal NetAmount { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal VatAmount { get; set; }
        public decimal GrossAmount { get; set; }
        public string Status { get; set; } = string.Empty;
        public string ItemsJson { get; set; } = "[]";
    }

    public sealed class PurchaseBasicReportRow
    {
        public string Id { get; set; } = string.Empty;
        public string PurchaseOrderNo { get; set; } = string.Empty;
        public string SupplierName { get; set; } = string.Empty;
        public string OrderDate { get; set; } = string.Empty;
        public decimal NetAmount { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal VatAmount { get; set; }
        public decimal GrossAmount { get; set; }
        public string Status { get; set; } = string.Empty;
    }

    public sealed class PurchaseVatReportRequest
    {
        public string? CompanyId { get; set; }
        public string? From { get; set; }
        public string? To { get; set; }
        public string? Vat { get; set; }
        public string? Branch { get; set; }
    }

    public sealed class PurchaseVatReportCriteria
    {
        public string CompanyId { get; init; } = string.Empty;
        public string From { get; init; } = string.Empty;
        public string To { get; init; } = string.Empty;
        public string Vat { get; init; } = "all";
        public string Branch { get; init; } = "all";
    }

    public sealed class PurchaseVatReportRecord
    {
        public string PurchaseNo { get; set; } = string.Empty;
        public string PurchaseDate { get; set; } = string.Empty;
        public string Vendor { get; set; } = string.Empty;
        public string VendorVatNo { get; set; } = string.Empty;
        public decimal Shipment { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal VatAmount { get; set; }
        public decimal NetAmount { get; set; }
        public decimal VatRate { get; set; }
        public string Branch { get; set; } = string.Empty;
    }

    public sealed class PurchaseVatReportRow
    {
        public string PurchaseNo { get; set; } = string.Empty;
        public string PurchaseDate { get; set; } = string.Empty;
        public string Vendor { get; set; } = string.Empty;
        public string VendorVatNo { get; set; } = string.Empty;
        public decimal Shipment { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal VatAmount { get; set; }
        public decimal NetAmount { get; set; }
        public decimal VatRate { get; set; }
    }

    public sealed class PurchaseDetailsReportRequest
    {
        public string? CompanyId { get; set; }
        public string? Code { get; set; }
        public string? Tax { get; set; }
        public string? Status { get; set; }
        public string? Supplier { get; set; }
        public string? Product { get; set; }
        public string? Timeline { get; set; }
        public string? From { get; set; }
        public string? To { get; set; }
    }

    public sealed class PurchaseDetailsReportCriteria
    {
        public string CompanyId { get; init; } = string.Empty;
        public string Code { get; init; } = string.Empty;
        public string Tax { get; init; } = "all";
        public string Status { get; init; } = "all";
        public string Supplier { get; init; } = "all";
        public string Product { get; init; } = "all";
        public string Timeline { get; init; } = "range";
        public string From { get; init; } = string.Empty;
        public string To { get; init; } = string.Empty;
    }

    public sealed class PurchaseDetailsReportRecord
    {
        public string Id { get; set; } = string.Empty;
        public string PurchaseNo { get; set; } = string.Empty;
        public string PurchaseDate { get; set; } = string.Empty;
        public string ReferenceNo { get; set; } = string.Empty;
        public string Supplier { get; set; } = string.Empty;
        public string ItemsJson { get; set; } = "[]";
        public string PurchaseStatus { get; set; } = string.Empty;
        public decimal? Shipment { get; set; }
        public decimal AmountExcludingVat { get; set; }
        public decimal Vat { get; set; }
        public decimal GrandTotal { get; set; }
        public decimal? Paid { get; set; }
        public string Creator { get; set; } = string.Empty;
    }

    public sealed class PurchaseDetailsReportRow
    {
        public string Id { get; set; } = string.Empty;
        public string PurchaseNo { get; set; } = string.Empty;
        public string PurchaseDate { get; set; } = string.Empty;
        public string ReferenceNo { get; set; } = string.Empty;
        public string Supplier { get; set; } = string.Empty;
        public string Items { get; set; } = string.Empty;
        public string PurchaseStatus { get; set; } = string.Empty;
        public decimal? Shipment { get; set; }
        public decimal AmountExcludingVat { get; set; }
        public decimal Vat { get; set; }
        public decimal GrandTotal { get; set; }
        public decimal? Paid { get; set; }
        public decimal? Balance { get; set; }
        public string PaymentStatus { get; set; } = string.Empty;
        public string Creator { get; set; } = string.Empty;
    }
}
