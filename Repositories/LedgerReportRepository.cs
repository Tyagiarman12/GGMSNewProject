using System.Data;
using System.Data.Common;
using System.Globalization;
using GGMSNEWPROJECT.Models;
using Microsoft.EntityFrameworkCore;

namespace GGMSNEWPROJECT.Repositories
{
    public sealed class LedgerReportRepository : ILedgerReportRepository
    {
        private readonly AppDbContext _context;

        public LedgerReportRepository(AppDbContext context)
        {
            _context = context;
        }

        public Task<IReadOnlyList<LedgerReportRecord>> SearchAsync(
            LedgerReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            return _context.Database.IsSqlServer()
                ? SearchWithStoredProcedureAsync(criteria, cancellationToken)
                : SearchWithEntityFrameworkAsync(criteria, cancellationToken);
        }

        private async Task<IReadOnlyList<LedgerReportRecord>> SearchWithStoredProcedureAsync(
            LedgerReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            var connection = _context.Database.GetDbConnection();
            var closeConnection = connection.State != ConnectionState.Open;
            if (closeConnection)
            {
                await _context.Database.OpenConnectionAsync(cancellationToken);
            }

            try
            {
                await using var command = connection.CreateCommand();
                command.CommandText = "dbo.usp_FinanceEntities_LedgerReport";
                command.CommandType = CommandType.StoredProcedure;
                AddParameter(command, "@CompanyId", criteria.CompanyId, DbType.String, 450);
                AddParameter(command, "@Search", Optional(criteria.Search), DbType.String, 4000);
                AddParameter(command, "@ProfitCentreCode", Optional(criteria.ProfitCentreCode), DbType.String, 100);
                AddParameter(command, "@CostCentreCode", Optional(criteria.CostCentreCode), DbType.String, 100);
                AddParameter(command, "@LedgerCode", Optional(criteria.LedgerCode), DbType.String, 100);
                AddParameter(command, "@EntryTypeCode", Optional(criteria.EntryTypeCode), DbType.String, 100);
                AddParameter(command, "@FiscalYear", Optional(criteria.FiscalYear), DbType.String, 100);
                AddParameter(command, "@FromDate", criteria.FromDate, DbType.Date);
                AddParameter(command, "@ToDate", criteria.ToDate, DbType.Date);
                AddParameter(command, "@AllDates", criteria.AllDates, DbType.Boolean);

                var rows = new List<LedgerReportRecord>();
                await using var reader = await command.ExecuteReaderAsync(cancellationToken);
                var entryCode = reader.GetOrdinal(nameof(LedgerReportRecord.EntryCode));
                var entryType = reader.GetOrdinal(nameof(LedgerReportRecord.EntryType));
                var fiscalYear = reader.GetOrdinal(nameof(LedgerReportRecord.FiscalYear));
                var profitCentre = reader.GetOrdinal(nameof(LedgerReportRecord.ProfitCentre));
                var costCentre = reader.GetOrdinal(nameof(LedgerReportRecord.CostCentre));
                var ledgerCode = reader.GetOrdinal(nameof(LedgerReportRecord.LedgerCode));
                var ledgerName = reader.GetOrdinal(nameof(LedgerReportRecord.LedgerName));
                var debit = reader.GetOrdinal(nameof(LedgerReportRecord.Debit));
                var credit = reader.GetOrdinal(nameof(LedgerReportRecord.Credit));
                var notes = reader.GetOrdinal(nameof(LedgerReportRecord.Notes));
                var previousBalance = reader.GetOrdinal(nameof(LedgerReportRecord.PreviousBalance));
                var runningBalance = reader.GetOrdinal(nameof(LedgerReportRecord.RunningBalance));

                while (await reader.ReadAsync(cancellationToken))
                {
                    rows.Add(new LedgerReportRecord
                    {
                        EntryCode = ReadString(reader, entryCode),
                        EntryType = ReadString(reader, entryType),
                        FiscalYear = ReadString(reader, fiscalYear),
                        ProfitCentre = ReadString(reader, profitCentre),
                        CostCentre = ReadString(reader, costCentre),
                        LedgerCode = ReadString(reader, ledgerCode),
                        LedgerName = ReadString(reader, ledgerName),
                        Debit = ReadDecimal(reader, debit),
                        Credit = ReadDecimal(reader, credit),
                        Notes = ReadString(reader, notes),
                        PreviousBalance = ReadDecimal(reader, previousBalance),
                        RunningBalance = ReadDecimal(reader, runningBalance)
                    });
                }

                return AggregateByVoucher(rows);
            }
            finally
            {
                if (closeConnection)
                {
                    await _context.Database.CloseConnectionAsync();
                }
            }
        }

        private async Task<IReadOnlyList<LedgerReportRecord>> SearchWithEntityFrameworkAsync(
            LedgerReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            var entries = await _context.JournalEntries
                .AsNoTracking()
                .Include(entry => entry.Lines)
                .Where(entry => entry.CompanyId == criteria.CompanyId || entry.CompanyId == "ggms-oman")
                .ToListAsync(cancellationToken);
            var ledgers = await _context.Ledgers.AsNoTracking()
                .Where(item => item.CompanyId == criteria.CompanyId || item.CompanyId == "ggms-oman")
                .ToListAsync(cancellationToken);
            var costCentres = await _context.CostCentres.AsNoTracking()
                .Where(item => item.CompanyId == criteria.CompanyId || item.CompanyId == "ggms-oman")
                .ToListAsync(cancellationToken);
            var profitCentres = await _context.ProfitCentres.AsNoTracking()
                .Where(item => item.CompanyId == criteria.CompanyId || item.CompanyId == "ggms-oman")
                .ToListAsync(cancellationToken);

            var baseRows = entries
                .Where(entry => IsSelected(criteria.FiscalYear, entry.FiscalYear)
                    && IsSelected(criteria.EntryTypeCode, entry.EntryTypeCode)
                    && (string.IsNullOrWhiteSpace(criteria.LedgerCode) || criteria.LedgerCode == "all"
                        || entry.Lines.Any(line => SameCode(line.LedgerCode, criteria.LedgerCode)))
                    && (string.IsNullOrWhiteSpace(criteria.ProfitCentreCode) || criteria.ProfitCentreCode == "all"
                        || entry.Lines.Any(line => SameCode(line.ProfitCentreCode, criteria.ProfitCentreCode)))
                    && (string.IsNullOrWhiteSpace(criteria.CostCentreCode) || criteria.CostCentreCode == "all"
                        || entry.Lines.Any(line => SameCode(line.CostCentreCode, criteria.CostCentreCode)))
                    && MatchesSearch(criteria.Search, entry))
                .SelectMany(entry => entry.Lines
                    .Select(line => new { Entry = entry, Line = line, Date = ParseDate(entry.Datetime) }))
                .Where(row => row.Date.HasValue)
                .OrderBy(row => row.Date)
                .ThenBy(row => row.Entry.Id)
                .ThenBy(row => row.Line.Id)
                .ToList();

            var previousBalance = criteria.AllDates || !criteria.FromDate.HasValue
                ? 0m
                : baseRows.Where(row => row.Date!.Value.Date < criteria.FromDate.Value.Date)
                    .Sum(row => row.Line.Debit - row.Line.Credit);
            var selectedRows = baseRows.Where(row => criteria.AllDates
                    || ((!criteria.FromDate.HasValue || row.Date!.Value.Date >= criteria.FromDate.Value.Date)
                        && (!criteria.ToDate.HasValue || row.Date!.Value.Date <= criteria.ToDate.Value.Date)))
                .ToList();

            var balance = previousBalance;
            var results = new List<LedgerReportRecord>(selectedRows.Count);
            foreach (var row in selectedRows)
            {
                balance += row.Line.Debit - row.Line.Credit;
                var ledger = ledgers.FirstOrDefault(item => SameCode(item.Code, row.Line.LedgerCode));
                var costCentre = costCentres.FirstOrDefault(item => SameCode(item.Code, row.Line.CostCentreCode));
                var profitCentre = profitCentres.FirstOrDefault(item => SameCode(item.Code, row.Line.ProfitCentreCode));
                results.Add(new LedgerReportRecord
                {
                    EntryCode = row.Entry.Id,
                    EntryType = row.Entry.EntryTypeName,
                    FiscalYear = row.Entry.FiscalYear,
                    ProfitCentre = profitCentre?.Name ?? row.Line.ProfitCentreCode,
                    CostCentre = costCentre?.Name ?? row.Line.CostCentreCode,
                    LedgerCode = row.Line.LedgerCode,
                    LedgerName = !string.IsNullOrWhiteSpace(row.Line.LedgerName) ? row.Line.LedgerName : ledger?.Name ?? string.Empty,
                    Debit = row.Line.Debit,
                    Credit = row.Line.Credit,
                    Notes = string.IsNullOrWhiteSpace(row.Line.Notes) ? row.Entry.Notes : row.Line.Notes,
                    PreviousBalance = previousBalance,
                    RunningBalance = balance
                });
            }

            return AggregateByVoucher(results);
        }

        private static IReadOnlyList<LedgerReportRecord> AggregateByVoucher(IEnumerable<LedgerReportRecord> rows)
        {
            var groupedRows = rows
                .GroupBy(row => row.EntryCode)
                .Select(group => new
                {
                    First = group.First(),
                    Rows = group.ToList(),
                    Debit = group.Sum(row => row.Debit),
                    Credit = group.Sum(row => row.Credit)
                })
                .ToList();

            if (groupedRows.Count == 0) return Array.Empty<LedgerReportRecord>();

            var runningBalance = groupedRows[0].First.PreviousBalance;
            var result = new List<LedgerReportRecord>(groupedRows.Count);
            foreach (var group in groupedRows)
            {
                runningBalance += group.Debit - group.Credit;
                result.Add(new LedgerReportRecord
                {
                    EntryCode = group.First.EntryCode,
                    EntryType = group.First.EntryType,
                    FiscalYear = group.First.FiscalYear,
                    ProfitCentre = JoinDistinct(group.Rows.Select(row => row.ProfitCentre)),
                    CostCentre = JoinDistinct(group.Rows.Select(row => row.CostCentre)),
                    LedgerCode = JoinDistinct(group.Rows.Select(row => row.LedgerCode)),
                    LedgerName = JoinDistinct(group.Rows.Select(row => row.LedgerName)),
                    Debit = group.Debit,
                    Credit = group.Credit,
                    Notes = JoinDistinct(group.Rows.Select(row => row.Notes)),
                    PreviousBalance = group.First.PreviousBalance,
                    RunningBalance = runningBalance
                });
            }

            return result;
        }

        private static string JoinDistinct(IEnumerable<string> values) =>
            string.Join(", ", values
                .Where(value => !string.IsNullOrWhiteSpace(value) && value != "—")
                .Distinct(StringComparer.OrdinalIgnoreCase));

        private static bool IsSelected(string? selected, string? value) =>
            string.IsNullOrWhiteSpace(selected) || selected.Equals("all", StringComparison.OrdinalIgnoreCase)
            || SameCode(selected, value);

        private static bool MatchesSearch(string? search, JournalEntry entry)
        {
            if (string.IsNullOrWhiteSpace(search)) return true;
            return Contains(entry.Id, search) || Contains(entry.Reference, search) || Contains(entry.Notes, search)
                || entry.Lines.Any(line => Contains(line.Notes, search) || Contains(line.LedgerCode, search) || Contains(line.LedgerName, search));
        }

        private static bool Contains(string? value, string search) =>
            value?.Contains(search.Trim(), StringComparison.OrdinalIgnoreCase) == true;

        private static bool SameCode(string? left, string? right) =>
            string.Equals(left?.Trim(), right?.Trim(), StringComparison.OrdinalIgnoreCase);

        private static DateTime? ParseDate(string? value) =>
            DateTime.TryParse(value, CultureInfo.GetCultureInfo("en-GB"), DateTimeStyles.AssumeLocal, out var date)
                || DateTime.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.AssumeLocal, out date)
                || DateTime.TryParse(value, CultureInfo.CurrentCulture, DateTimeStyles.AssumeLocal, out date)
                ? date
                : null;

        private static string? Optional(string? value) =>
            string.IsNullOrWhiteSpace(value) || value.Equals("all", StringComparison.OrdinalIgnoreCase) ? null : value;

        private static void AddParameter(DbCommand command, string name, object? value, DbType dbType, int? size = null)
        {
            var parameter = command.CreateParameter();
            parameter.ParameterName = name;
            parameter.DbType = dbType;
            parameter.Value = value ?? DBNull.Value;
            if (size.HasValue) parameter.Size = size.Value;
            command.Parameters.Add(parameter);
        }

        private static string ReadString(DbDataReader reader, int ordinal) =>
            reader.IsDBNull(ordinal) ? string.Empty : Convert.ToString(reader.GetValue(ordinal), CultureInfo.InvariantCulture) ?? string.Empty;

        private static decimal ReadDecimal(DbDataReader reader, int ordinal) =>
            reader.IsDBNull(ordinal) ? 0m : Convert.ToDecimal(reader.GetValue(ordinal), CultureInfo.InvariantCulture);
    }
}
