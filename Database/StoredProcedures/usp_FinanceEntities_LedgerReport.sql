CREATE OR ALTER PROCEDURE dbo.usp_FinanceEntities_LedgerReport
    @CompanyId NVARCHAR(450),
    @Search NVARCHAR(4000) = NULL,
    @ProfitCentreCode NVARCHAR(100) = NULL,
    @CostCentreCode NVARCHAR(100) = NULL,
    @LedgerCode NVARCHAR(100) = NULL,
    @EntryTypeCode NVARCHAR(100) = NULL,
    @FiscalYear NVARCHAR(100) = NULL,
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @AllDates BIT = 0
AS
BEGIN
    SET NOCOUNT ON;

    SET @Search = NULLIF(LTRIM(RTRIM(@Search)), N'');

    ;WITH ParsedEntries AS
    (
        SELECT
            entry.Id AS EntryCode,
            entry.CompanyId,
            entry.EntryTypeCode,
            entry.EntryTypeName AS EntryType,
            entry.FiscalYear,
            entry.Datetime AS EntryDateText,
            entry.Reference,
            entry.Notes AS EntryNotes,
            COALESCE(
                TRY_CONVERT(DATETIME2(0), entry.Datetime, 103),
                TRY_CONVERT(DATETIME2(0), entry.Datetime, 101),
                TRY_CONVERT(DATETIME2(0), entry.Datetime, 126),
                TRY_CONVERT(DATETIME2(0), entry.Datetime)
            ) AS EntryDate
        FROM dbo.JournalEntries AS entry
        WHERE @CompanyId = N'all'
           OR entry.CompanyId = @CompanyId
           OR entry.CompanyId = N'ggms-oman'
    ),
    QualifiedEntries AS
    (
        SELECT
            entry.EntryCode,
            entry.CompanyId,
            entry.EntryTypeCode,
            entry.EntryType,
            entry.FiscalYear,
            entry.EntryDate,
            entry.EntryDateText,
            entry.Reference,
            entry.EntryNotes
        FROM ParsedEntries AS entry
        WHERE (@EntryTypeCode IS NULL OR @EntryTypeCode = N'all' OR entry.EntryTypeCode = @EntryTypeCode)
          AND (@FiscalYear IS NULL OR @FiscalYear = N'all' OR entry.FiscalYear = @FiscalYear)
          AND (@Search IS NULL
               OR CHARINDEX(LOWER(@Search), LOWER(entry.EntryCode)) > 0
               OR CHARINDEX(LOWER(@Search), LOWER(COALESCE(entry.Reference, N''))) > 0
               OR CHARINDEX(LOWER(@Search), LOWER(COALESCE(entry.EntryNotes, N''))) > 0
               OR EXISTS
               (
                   SELECT 1
                   FROM dbo.JournalEntryLines AS searchLine
                   WHERE searchLine.JournalEntryId = entry.EntryCode
                     AND (CHARINDEX(LOWER(@Search), LOWER(COALESCE(searchLine.Notes, N''))) > 0
                          OR CHARINDEX(LOWER(@Search), LOWER(COALESCE(searchLine.LedgerCode, N''))) > 0
                          OR CHARINDEX(LOWER(@Search), LOWER(COALESCE(searchLine.LedgerName, N''))) > 0)
               ))
          AND (@LedgerCode IS NULL OR @LedgerCode = N'all' OR EXISTS
               (SELECT 1 FROM dbo.JournalEntryLines AS selectedLedger
                WHERE selectedLedger.JournalEntryId = entry.EntryCode AND selectedLedger.LedgerCode = @LedgerCode))
          AND (@ProfitCentreCode IS NULL OR @ProfitCentreCode = N'all' OR EXISTS
               (SELECT 1 FROM dbo.JournalEntryLines AS selectedProfitCentre
                WHERE selectedProfitCentre.JournalEntryId = entry.EntryCode AND selectedProfitCentre.ProfitCentreCode = @ProfitCentreCode))
          AND (@CostCentreCode IS NULL OR @CostCentreCode = N'all' OR EXISTS
               (SELECT 1 FROM dbo.JournalEntryLines AS selectedCostCentre
                WHERE selectedCostCentre.JournalEntryId = entry.EntryCode AND selectedCostCentre.CostCentreCode = @CostCentreCode))
    ),
    BaseRows AS
    (
        SELECT
            entry.EntryCode,
            entry.EntryType,
            entry.FiscalYear,
            entry.EntryDate,
            line.Id AS LineId,
            line.LedgerCode,
            COALESCE(NULLIF(ledger.Name, N''), NULLIF(line.LedgerName, N''), N'') AS LedgerName,
            COALESCE(NULLIF(profitCentre.Name, N''), NULLIF(line.ProfitCentreCode, N''), N'') AS ProfitCentre,
            COALESCE(NULLIF(costCentre.Name, N''), NULLIF(line.CostCentreCode, N''), N'') AS CostCentre,
            COALESCE(line.Debit, 0) AS Debit,
            COALESCE(line.Credit, 0) AS Credit,
            COALESCE(NULLIF(line.Notes, N''), entry.EntryNotes, N'') AS Notes
        FROM QualifiedEntries AS entry
        INNER JOIN dbo.JournalEntryLines AS line ON line.JournalEntryId = entry.EntryCode
        LEFT JOIN dbo.Ledgers AS ledger ON ledger.Code = line.LedgerCode
        LEFT JOIN dbo.ProfitCentres AS profitCentre ON profitCentre.Code = line.ProfitCentreCode
        LEFT JOIN dbo.CostCentres AS costCentre ON costCentre.Code = line.CostCentreCode
    ),
    Opening AS
    (
        SELECT COALESCE(SUM(Debit - Credit), 0) AS PreviousBalance
        FROM BaseRows
        WHERE @AllDates = 0
          AND @FromDate IS NOT NULL
          AND EntryDate < CONVERT(DATETIME2(0), @FromDate)
    ),
    DatedRows AS
    (
        SELECT *
        FROM BaseRows
        WHERE EntryDate IS NOT NULL
          AND (@AllDates = 1 OR @FromDate IS NULL OR EntryDate >= CONVERT(DATETIME2(0), @FromDate))
          AND (@AllDates = 1 OR @ToDate IS NULL OR EntryDate < DATEADD(DAY, 1, CONVERT(DATETIME2(0), @ToDate)))
    )
    SELECT
        DatedRows.EntryCode,
        DatedRows.EntryType,
        DatedRows.FiscalYear,
        DatedRows.ProfitCentre,
        DatedRows.CostCentre,
        DatedRows.LedgerCode,
        DatedRows.LedgerName,
        DatedRows.Debit,
        DatedRows.Credit,
        DatedRows.Notes,
        Opening.PreviousBalance,
        Opening.PreviousBalance + SUM(DatedRows.Debit - DatedRows.Credit) OVER
        (
            ORDER BY DatedRows.EntryDate, DatedRows.EntryCode, DatedRows.LineId
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS RunningBalance
    FROM DatedRows
    CROSS JOIN Opening
    ORDER BY DatedRows.EntryDate, DatedRows.EntryCode, DatedRows.LineId;
END;
