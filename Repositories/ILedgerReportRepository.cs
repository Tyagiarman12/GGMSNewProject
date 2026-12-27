namespace GGMSNEWPROJECT.Repositories
{
    public sealed class LedgerReportCriteria
    {
        public string CompanyId { get; init; } = "ggms-oman";
        public string? Search { get; init; }
        public string? ProfitCentreCode { get; init; }
        public string? CostCentreCode { get; init; }
        public string? LedgerCode { get; init; }
        public string? EntryTypeCode { get; init; }
        public string? FiscalYear { get; init; }
        public DateTime? FromDate { get; init; }
        public DateTime? ToDate { get; init; }
        public bool AllDates { get; init; }
    }

    public sealed class LedgerReportRecord
    {
        public string EntryCode { get; init; } = string.Empty;
        public string EntryType { get; init; } = string.Empty;
        public string FiscalYear { get; init; } = string.Empty;
        public string ProfitCentre { get; init; } = string.Empty;
        public string CostCentre { get; init; } = string.Empty;
        public string LedgerCode { get; init; } = string.Empty;
        public string LedgerName { get; init; } = string.Empty;
        public decimal Debit { get; init; }
        public decimal Credit { get; init; }
        public string Notes { get; init; } = string.Empty;
        public decimal PreviousBalance { get; init; }
        public decimal RunningBalance { get; init; }
    }

    public interface ILedgerReportRepository
    {
        Task<IReadOnlyList<LedgerReportRecord>> SearchAsync(LedgerReportCriteria criteria, CancellationToken cancellationToken);
    }
}
