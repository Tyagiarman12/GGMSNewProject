using System.Data;
using GGMSNEWPROJECT.Models;
using Microsoft.EntityFrameworkCore;

namespace GGMSNEWPROJECT.Repositories
{
    public sealed class InvoiceRepository : IInvoiceRepository
    {
        private readonly AppDbContext _context;

        public InvoiceRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<InvoicePage> GetInvoicesPageAsync(
            string companyId,
            string search,
            string? cursorDate,
            string? cursorId,
            string direction,
            int pageSize,
            CancellationToken cancellationToken)
        {
            var isSqlServer = _context.Database.IsSqlServer();
            var connection = _context.Database.GetDbConnection();
            var closeConnection = connection.State != ConnectionState.Open;
            if (closeConnection)
            {
                await _context.Database.OpenConnectionAsync(cancellationToken);
            }

            try
            {
                await using var command = connection.CreateCommand();
                if (isSqlServer)
                {
                    command.CommandText = "dbo.usp_Invoices_Get";
                    command.CommandType = CommandType.StoredProcedure;
                    AddParameter(command, "@CompanyId", companyId, DbType.String);
                    AddParameter(command, "@Search", search, DbType.String);
                    AddParameter(command, "@CursorDate", cursorDate, DbType.String);
                    AddParameter(command, "@CursorId", cursorId, DbType.String);
                    AddParameter(command, "@Direction", direction, DbType.String);
                    AddParameter(command, "@PageSize", pageSize, DbType.Int32);
                }
                else
                {
                    var clauses = new List<string>();
                    if (companyId != "all") clauses.Add("CompanyId = @CompanyId");
                    if (!string.IsNullOrWhiteSpace(search))
                    {
                        clauses.Add("(Id LIKE @SearchPattern OR Customer LIKE @SearchPattern OR ReferenceNo LIKE @SearchPattern)");
                    }
                    if (!string.IsNullOrWhiteSpace(cursorDate) && !string.IsNullOrWhiteSpace(cursorId))
                    {
                        clauses.Add(direction == "previous"
                            ? "(InvoiceDate > @CursorDate OR (InvoiceDate = @CursorDate AND Id >= @CursorId))"
                            : "(InvoiceDate < @CursorDate OR (InvoiceDate = @CursorDate AND Id < @CursorId))");
                    }

                    var whereClause = clauses.Count == 0 ? string.Empty : "WHERE " + string.Join(" AND ", clauses);
                    var ordering = direction == "previous"
                        ? "ORDER BY InvoiceDate ASC, Id ASC"
                        : "ORDER BY InvoiceDate DESC, Id DESC";
                    command.CommandText = $@"
                        SELECT Id, CompanyId, Customer, Amount, InvoiceDate, ReferenceNo, Due, Status, SalesType, Vat
                        FROM Invoices {whereClause} {ordering} LIMIT @Take;";
                    command.CommandType = CommandType.Text;
                    AddParameter(command, "@CompanyId", companyId, DbType.String);
                    AddParameter(command, "@SearchPattern", string.IsNullOrWhiteSpace(search) ? string.Empty : search + "%", DbType.String);
                    AddParameter(command, "@CursorDate", cursorDate, DbType.String);
                    AddParameter(command, "@CursorId", cursorId, DbType.String);
                    AddParameter(command, "@Take", pageSize + 1, DbType.Int32);
                }

                var invoices = new List<InvoiceRegisterRow>();
                await using var reader = await command.ExecuteReaderAsync(cancellationToken);
                var ordinals = Enumerable.Range(0, reader.FieldCount)
                    .ToDictionary(reader.GetName, ordinal => ordinal, StringComparer.OrdinalIgnoreCase);

                while (await reader.ReadAsync(cancellationToken))
                {
                    invoices.Add(new InvoiceRegisterRow
                    {
                        Id = ReadString(reader, ordinals, "Id"),
                        CompanyId = ReadString(reader, ordinals, "CompanyId"),
                        Customer = ReadString(reader, ordinals, "Customer"),
                        Amount = ReadDecimal(reader, ordinals, "Amount"),
                        InvoiceDate = ReadString(reader, ordinals, "InvoiceDate"),
                        ReferenceNo = ReadString(reader, ordinals, "ReferenceNo"),
                        Due = ReadString(reader, ordinals, "Due"),
                        Status = ReadString(reader, ordinals, "Status"),
                        SalesType = ReadString(reader, ordinals, "SalesType"),
                        Vat = ReadDecimal(reader, ordinals, "Vat")
                    });
                }

                var hasMore = invoices.Count > pageSize;
                if (hasMore)
                {
                    invoices.RemoveAt(invoices.Count - 1);
                }
                if (direction == "previous")
                {
                    invoices.Reverse();
                }

                return new InvoicePage(invoices, hasMore);
            }
            finally
            {
                if (closeConnection)
                {
                    await _context.Database.CloseConnectionAsync();
                }
            }
        }

        private static void AddParameter(System.Data.Common.DbCommand command, string name, object? value, DbType dbType)
        {
            var parameter = command.CreateParameter();
            parameter.ParameterName = name;
            parameter.DbType = dbType;
            parameter.Value = value ?? DBNull.Value;
            command.Parameters.Add(parameter);
        }

        private static string ReadString(System.Data.Common.DbDataReader reader, IReadOnlyDictionary<string, int> ordinals, string name)
        {
            return ordinals.TryGetValue(name, out var ordinal) && !reader.IsDBNull(ordinal)
                ? Convert.ToString(reader.GetValue(ordinal), System.Globalization.CultureInfo.InvariantCulture) ?? string.Empty
                : string.Empty;
        }

        private static decimal ReadDecimal(System.Data.Common.DbDataReader reader, IReadOnlyDictionary<string, int> ordinals, string name)
        {
            return ordinals.TryGetValue(name, out var ordinal) && !reader.IsDBNull(ordinal)
                ? Convert.ToDecimal(reader.GetValue(ordinal), System.Globalization.CultureInfo.InvariantCulture)
                : 0m;
        }

        public Task<Invoice?> GetInvoiceByIdAsync(string id, CancellationToken cancellationToken)
        {
            return _context.Invoices
                .AsNoTracking()
                .FirstOrDefaultAsync(invoice => invoice.Id == id, cancellationToken);
        }

        public async Task AddInvoiceAsync(Invoice invoice, CancellationToken cancellationToken)
        {
            if (_context.Database.IsSqlServer())
            {
                await _context.Database.ExecuteSqlInterpolatedAsync($@"EXEC dbo.usp_Invoices_Create
                    @Id={invoice.Id}, @CompanyId={invoice.CompanyId}, @Customer={invoice.Customer},
                    @Amount={invoice.Amount}, @InvoiceDate={invoice.InvoiceDate}, @ReferenceNo={invoice.ReferenceNo},
                    @ShipmentAmount={invoice.ShipmentAmount}, @Due={invoice.Due}, @Status={invoice.Status},
                    @SalesType={invoice.SalesType}, @Salesperson={invoice.Salesperson}, @Discount={invoice.Discount},
                    @Vat={invoice.Vat}, @ItemsJson={invoice.ItemsJson}, @Notes={invoice.Notes},
                    @TermsAndConditions={invoice.TermsAndConditions}", cancellationToken);
                return;
            }

            _context.Invoices.Add(invoice);
        }

        public async Task UpdateInvoiceAsync(Invoice invoice, CancellationToken cancellationToken)
        {
            if (_context.Database.IsSqlServer())
            {
                await _context.Database.ExecuteSqlInterpolatedAsync($@"EXEC dbo.usp_Invoices_Update
                    @Id={invoice.Id}, @CompanyId={invoice.CompanyId}, @Customer={invoice.Customer},
                    @Amount={invoice.Amount}, @InvoiceDate={invoice.InvoiceDate}, @ReferenceNo={invoice.ReferenceNo},
                    @ShipmentAmount={invoice.ShipmentAmount}, @Due={invoice.Due}, @Status={invoice.Status},
                    @SalesType={invoice.SalesType}, @Salesperson={invoice.Salesperson}, @Discount={invoice.Discount},
                    @Vat={invoice.Vat}, @ItemsJson={invoice.ItemsJson}, @Notes={invoice.Notes},
                    @TermsAndConditions={invoice.TermsAndConditions}", cancellationToken);
                return;
            }

            _context.Invoices.Update(invoice);
        }

        public async Task DeleteInvoiceAsync(string id, CancellationToken cancellationToken)
        {
            if (_context.Database.IsSqlServer())
            {
                await _context.Database.ExecuteSqlInterpolatedAsync($"EXEC dbo.usp_Invoices_Delete @Id={id}", cancellationToken);
                return;
            }

            var invoice = await _context.Invoices.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
            if (invoice != null)
            {
                _context.Invoices.Remove(invoice);
            }
        }
    }
}
