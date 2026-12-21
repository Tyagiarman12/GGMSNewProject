using System.Data;
using System.Globalization;
using System.Text.Json;
using GGMSNEWPROJECT.Models;
using Microsoft.EntityFrameworkCore;

namespace GGMSNEWPROJECT.Repositories
{
    public sealed class SalesReportRepository : ISalesReportRepository
    {
        private readonly AppDbContext _context;
        private readonly ILogger<SalesReportRepository> _logger;

        public SalesReportRepository(AppDbContext context, ILogger<SalesReportRepository> logger)
        {
            _context = context;
            _logger = logger;
        }

        public Task<IReadOnlyList<SalesBasicReportRecord>> GetBasicSalesReportAsync(
            SalesBasicReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            return _context.Database.IsSqlServer()
                ? GetBasicSalesReportFromStoredProcedureAsync(criteria, cancellationToken)
                : GetBasicSalesReportFromEfAsync(criteria, cancellationToken);
        }

        public Task<IReadOnlyList<SalesVatInvoiceRecord>> GetSalesVatReportAsync(
            SalesVatReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            return _context.Database.IsSqlServer()
                ? GetSalesVatReportFromStoredProcedureAsync(criteria, cancellationToken)
                : GetSalesVatReportFromEfAsync(criteria, cancellationToken);
        }

        public Task<IReadOnlyList<SalesDetailsInvoiceRecord>> GetSalesDetailsReportAsync(
            SalesDetailsReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            return _context.Database.IsSqlServer()
                ? GetSalesDetailsReportFromStoredProcedureAsync(criteria, cancellationToken)
                : GetSalesDetailsReportFromEfAsync(criteria, cancellationToken);
        }

        private async Task<IReadOnlyList<SalesDetailsInvoiceRecord>> GetSalesDetailsReportFromStoredProcedureAsync(
            SalesDetailsReportCriteria criteria,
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
                command.CommandText = "dbo.usp_SalesReport_Details";
                command.CommandType = CommandType.StoredProcedure;
                AddParameter(command, "@CompanyId", criteria.CompanyId, 450);
                AddParameter(command, "@Code", Optional(criteria.Code), 100);
                AddParameter(command, "@Tax", criteria.Tax, 10);
                AddParameter(command, "@Status", Optional(criteria.Status), 100);
                AddParameter(command, "@Customer", Optional(criteria.Customer), 450);
                AddParameter(command, "@Product", Optional(criteria.Product), 450);
                AddParameter(command, "@SaleType", Optional(criteria.SaleType), 100);
                AddParameter(command, "@Timeline", criteria.Timeline, 20);
                AddParameter(command, "@FromDate", Optional(criteria.From), 10);
                AddParameter(command, "@ToDate", Optional(criteria.To), 10);

                var rows = new List<SalesDetailsInvoiceRecord>();
                await using var reader = await command.ExecuteReaderAsync(cancellationToken);
                var invoiceIdOrdinal = reader.GetOrdinal(nameof(SalesDetailsInvoiceRecord.InvoiceId));
                var customerOrdinal = reader.GetOrdinal(nameof(SalesDetailsInvoiceRecord.Customer));
                var invoiceDateOrdinal = reader.GetOrdinal(nameof(SalesDetailsInvoiceRecord.InvoiceDate));
                var referenceOrdinal = reader.GetOrdinal(nameof(SalesDetailsInvoiceRecord.ReferenceNo));
                var salesTypeOrdinal = reader.GetOrdinal(nameof(SalesDetailsInvoiceRecord.SalesType));
                var invoiceStatusOrdinal = reader.GetOrdinal(nameof(SalesDetailsInvoiceRecord.InvoiceStatus));
                var shipmentOrdinal = reader.GetOrdinal(nameof(SalesDetailsInvoiceRecord.ShipmentAmount));
                var amountOrdinal = reader.GetOrdinal(nameof(SalesDetailsInvoiceRecord.Amount));
                var vatOrdinal = reader.GetOrdinal(nameof(SalesDetailsInvoiceRecord.Vat));
                var paidOrdinal = reader.GetOrdinal(nameof(SalesDetailsInvoiceRecord.Paid));
                var creatorOrdinal = reader.GetOrdinal(nameof(SalesDetailsInvoiceRecord.Creator));
                var itemsJsonOrdinal = reader.GetOrdinal(nameof(SalesDetailsInvoiceRecord.ItemsJson));

                while (await reader.ReadAsync(cancellationToken))
                {
                    rows.Add(new SalesDetailsInvoiceRecord
                    {
                        InvoiceId = ReadString(reader, invoiceIdOrdinal),
                        Customer = ReadString(reader, customerOrdinal),
                        InvoiceDate = ReadString(reader, invoiceDateOrdinal),
                        ReferenceNo = ReadString(reader, referenceOrdinal),
                        SalesType = ReadString(reader, salesTypeOrdinal),
                        InvoiceStatus = ReadString(reader, invoiceStatusOrdinal),
                        ShipmentAmount = ReadDecimal(reader, shipmentOrdinal),
                        Amount = ReadDecimal(reader, amountOrdinal),
                        Vat = ReadDecimal(reader, vatOrdinal),
                        Paid = ReadDecimal(reader, paidOrdinal),
                        Creator = ReadString(reader, creatorOrdinal),
                        ItemsJson = ReadString(reader, itemsJsonOrdinal)
                    });
                }

                return rows;
            }
            finally
            {
                if (closeConnection)
                {
                    await _context.Database.CloseConnectionAsync();
                }
            }
        }

        private async Task<IReadOnlyList<SalesDetailsInvoiceRecord>> GetSalesDetailsReportFromEfAsync(
            SalesDetailsReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            var invoicesQuery = _context.Invoices.AsNoTracking();
            if (criteria.CompanyId != "all")
            {
                invoicesQuery = invoicesQuery.Where(invoice => invoice.CompanyId == criteria.CompanyId);
            }

            if (!string.IsNullOrWhiteSpace(criteria.Code))
            {
                invoicesQuery = invoicesQuery.Where(invoice =>
                    invoice.Id.Contains(criteria.Code) || invoice.ReferenceNo.Contains(criteria.Code));
            }

            if (!string.IsNullOrWhiteSpace(criteria.Status) && criteria.Status != "all")
            {
                var status = criteria.Status.ToLowerInvariant();
                invoicesQuery = invoicesQuery.Where(invoice => invoice.Status.ToLower() == status);
            }

            if (!string.IsNullOrWhiteSpace(criteria.Customer) && criteria.Customer != "all")
            {
                var customer = criteria.Customer.ToLowerInvariant();
                invoicesQuery = invoicesQuery.Where(invoice => invoice.Customer.ToLower() == customer);
            }

            if (!string.IsNullOrWhiteSpace(criteria.SaleType) && criteria.SaleType != "all")
            {
                var saleType = criteria.SaleType.ToLowerInvariant();
                invoicesQuery = invoicesQuery.Where(invoice => invoice.SalesType.ToLower() == saleType);
            }

            if (criteria.Timeline == "range")
            {
                if (!string.IsNullOrWhiteSpace(criteria.From))
                {
                    invoicesQuery = invoicesQuery.Where(invoice =>
                        string.Compare(string.IsNullOrEmpty(invoice.InvoiceDate) ? invoice.Due : invoice.InvoiceDate, criteria.From) >= 0);
                }

                if (!string.IsNullOrWhiteSpace(criteria.To))
                {
                    invoicesQuery = invoicesQuery.Where(invoice =>
                        string.Compare(string.IsNullOrEmpty(invoice.InvoiceDate) ? invoice.Due : invoice.InvoiceDate, criteria.To) <= 0);
                }
            }

            var invoices = await invoicesQuery
                .OrderByDescending(invoice => string.IsNullOrEmpty(invoice.InvoiceDate) ? invoice.Due : invoice.InvoiceDate)
                .ThenByDescending(invoice => invoice.Id)
                .ToListAsync(cancellationToken);

            if (!string.IsNullOrWhiteSpace(criteria.Product) && criteria.Product != "all")
            {
                invoices = invoices
                    .Where(invoice => HasProduct(invoice.Id, invoice.ItemsJson, criteria.Product))
                    .ToList();
            }

            if (invoices.Count == 0)
            {
                return Array.Empty<SalesDetailsInvoiceRecord>();
            }

            var invoiceIds = invoices.Select(invoice => invoice.Id).ToArray();
            var payments = await _context.CustomerPayments
                .AsNoTracking()
                .Where(payment => payment.Status == "Posted" && invoiceIds.Contains(payment.InvoiceId))
                .Select(payment => new { payment.CompanyId, payment.InvoiceId, payment.Amount })
                .ToListAsync(cancellationToken);

            var paidByInvoice = payments
                .GroupBy(payment => (payment.CompanyId, payment.InvoiceId))
                .ToDictionary(group => group.Key, group => group.Sum(payment => payment.Amount));

            return invoices.Select(invoice =>
            {
                paidByInvoice.TryGetValue((invoice.CompanyId, invoice.Id), out var paid);
                return new SalesDetailsInvoiceRecord
                {
                    InvoiceId = invoice.Id,
                    Customer = invoice.Customer,
                    InvoiceDate = string.IsNullOrEmpty(invoice.InvoiceDate) ? invoice.Due : invoice.InvoiceDate,
                    ReferenceNo = invoice.ReferenceNo,
                    SalesType = invoice.SalesType,
                    InvoiceStatus = invoice.Status,
                    ShipmentAmount = invoice.ShipmentAmount,
                    Amount = invoice.Amount,
                    Vat = invoice.Vat,
                    Paid = paid,
                    Creator = invoice.Salesperson,
                    ItemsJson = invoice.ItemsJson
                };
            }).ToArray();
        }

        private async Task<IReadOnlyList<SalesVatInvoiceRecord>> GetSalesVatReportFromStoredProcedureAsync(
            SalesVatReportCriteria criteria,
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
                command.CommandText = "dbo.usp_SalesReport_Vat";
                command.CommandType = CommandType.StoredProcedure;
                AddParameter(command, "@CompanyId", criteria.CompanyId, 450);
                AddParameter(command, "@FromDate", Optional(criteria.From), 10);
                AddParameter(command, "@ToDate", Optional(criteria.To), 10);
                AddParameter(command, "@Branch", Optional(criteria.Branch), 450);

                var rows = new List<SalesVatInvoiceRecord>();
                await using var reader = await command.ExecuteReaderAsync(cancellationToken);
                var invoiceIdOrdinal = reader.GetOrdinal(nameof(SalesVatInvoiceRecord.InvoiceId));
                var customerOrdinal = reader.GetOrdinal(nameof(SalesVatInvoiceRecord.Customer));
                var invoiceDateOrdinal = reader.GetOrdinal(nameof(SalesVatInvoiceRecord.InvoiceDate));
                var amountOrdinal = reader.GetOrdinal(nameof(SalesVatInvoiceRecord.Amount));
                var vatOrdinal = reader.GetOrdinal(nameof(SalesVatInvoiceRecord.Vat));
                var discountOrdinal = reader.GetOrdinal(nameof(SalesVatInvoiceRecord.Discount));
                var itemsJsonOrdinal = reader.GetOrdinal(nameof(SalesVatInvoiceRecord.ItemsJson));
                var branchOrdinal = reader.GetOrdinal(nameof(SalesVatInvoiceRecord.Branch));

                while (await reader.ReadAsync(cancellationToken))
                {
                    rows.Add(new SalesVatInvoiceRecord
                    {
                        InvoiceId = ReadString(reader, invoiceIdOrdinal),
                        Customer = ReadString(reader, customerOrdinal),
                        InvoiceDate = ReadString(reader, invoiceDateOrdinal),
                        Amount = ReadDecimal(reader, amountOrdinal),
                        Vat = ReadDecimal(reader, vatOrdinal),
                        Discount = ReadDecimal(reader, discountOrdinal),
                        ItemsJson = ReadString(reader, itemsJsonOrdinal),
                        Branch = ReadString(reader, branchOrdinal)
                    });
                }

                return rows;
            }
            finally
            {
                if (closeConnection)
                {
                    await _context.Database.CloseConnectionAsync();
                }
            }
        }

        private async Task<IReadOnlyList<SalesVatInvoiceRecord>> GetSalesVatReportFromEfAsync(
            SalesVatReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            var invoicesQuery =
                from invoice in _context.Invoices.AsNoTracking()
                join company in _context.Companies.AsNoTracking()
                    on invoice.CompanyId equals company.Id into invoiceCompanies
                from company in invoiceCompanies.DefaultIfEmpty()
                select new
                {
                    Invoice = invoice,
                    Branch = company == null ? string.Empty : company.Branch ?? string.Empty
                };

            if (criteria.CompanyId != "all")
            {
                invoicesQuery = invoicesQuery.Where(item => item.Invoice.CompanyId == criteria.CompanyId);
            }

            if (!string.IsNullOrWhiteSpace(criteria.From))
            {
                invoicesQuery = invoicesQuery.Where(item =>
                    string.Compare(
                        string.IsNullOrEmpty(item.Invoice.InvoiceDate) ? item.Invoice.Due : item.Invoice.InvoiceDate,
                        criteria.From) >= 0);
            }

            if (!string.IsNullOrWhiteSpace(criteria.To))
            {
                invoicesQuery = invoicesQuery.Where(item =>
                    string.Compare(
                        string.IsNullOrEmpty(item.Invoice.InvoiceDate) ? item.Invoice.Due : item.Invoice.InvoiceDate,
                        criteria.To) <= 0);
            }

            if (!string.IsNullOrWhiteSpace(criteria.Branch) && criteria.Branch != "all")
            {
                var branch = criteria.Branch.ToLowerInvariant();
                invoicesQuery = invoicesQuery.Where(item => item.Branch.ToLower() == branch);
            }

            return await invoicesQuery
                .OrderBy(item => string.IsNullOrEmpty(item.Invoice.InvoiceDate) ? item.Invoice.Due : item.Invoice.InvoiceDate)
                .ThenBy(item => item.Invoice.Id)
                .Select(item => new SalesVatInvoiceRecord
                {
                    InvoiceId = item.Invoice.Id,
                    Customer = item.Invoice.Customer,
                    InvoiceDate = string.IsNullOrEmpty(item.Invoice.InvoiceDate) ? item.Invoice.Due : item.Invoice.InvoiceDate,
                    Amount = item.Invoice.Amount,
                    Vat = item.Invoice.Vat,
                    Discount = item.Invoice.Discount,
                    ItemsJson = item.Invoice.ItemsJson,
                    Branch = item.Branch
                })
                .ToListAsync(cancellationToken);
        }

        private async Task<IReadOnlyList<SalesBasicReportRecord>> GetBasicSalesReportFromStoredProcedureAsync(
            SalesBasicReportCriteria criteria,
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
                command.CommandText = "dbo.usp_SalesReport_Basic";
                command.CommandType = CommandType.StoredProcedure;
                AddParameter(command, "@CompanyId", criteria.CompanyId, 450);
                AddParameter(command, "@Code", Optional(criteria.Code), 100);
                AddParameter(command, "@Tax", criteria.Tax, 10);
                AddParameter(command, "@Status", Optional(criteria.Status), 100);
                AddParameter(command, "@Customer", Optional(criteria.Customer), 450);
                AddParameter(command, "@Product", Optional(criteria.Product), 450);
                AddParameter(command, "@SaleType", Optional(criteria.SaleType), 100);
                AddParameter(command, "@Timeline", criteria.Timeline, 20);
                AddParameter(command, "@FromDate", Optional(criteria.From), 10);
                AddParameter(command, "@ToDate", Optional(criteria.To), 10);

                var rows = new List<SalesBasicReportRecord>();
                await using var reader = await command.ExecuteReaderAsync(cancellationToken);
                var invoiceIdOrdinal = reader.GetOrdinal(nameof(SalesBasicReportRecord.InvoiceId));
                var customerOrdinal = reader.GetOrdinal(nameof(SalesBasicReportRecord.Customer));
                var dueDateOrdinal = reader.GetOrdinal(nameof(SalesBasicReportRecord.DueDate));
                var salesTypeOrdinal = reader.GetOrdinal(nameof(SalesBasicReportRecord.SalesType));
                var invoiceStatusOrdinal = reader.GetOrdinal(nameof(SalesBasicReportRecord.InvoiceStatus));
                var amountOrdinal = reader.GetOrdinal(nameof(SalesBasicReportRecord.Amount));
                var vatOrdinal = reader.GetOrdinal(nameof(SalesBasicReportRecord.Vat));
                var paidOrdinal = reader.GetOrdinal(nameof(SalesBasicReportRecord.Paid));

                while (await reader.ReadAsync(cancellationToken))
                {
                    rows.Add(new SalesBasicReportRecord
                    {
                        InvoiceId = ReadString(reader, invoiceIdOrdinal),
                        Customer = ReadString(reader, customerOrdinal),
                        DueDate = ReadString(reader, dueDateOrdinal),
                        SalesType = ReadString(reader, salesTypeOrdinal),
                        InvoiceStatus = ReadString(reader, invoiceStatusOrdinal),
                        Amount = ReadDecimal(reader, amountOrdinal),
                        Vat = ReadDecimal(reader, vatOrdinal),
                        Paid = ReadDecimal(reader, paidOrdinal)
                    });
                }

                return rows;
            }
            finally
            {
                if (closeConnection)
                {
                    await _context.Database.CloseConnectionAsync();
                }
            }
        }

        private async Task<IReadOnlyList<SalesBasicReportRecord>> GetBasicSalesReportFromEfAsync(
            SalesBasicReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            var invoicesQuery = _context.Invoices.AsNoTracking();

            if (criteria.CompanyId != "all")
            {
                invoicesQuery = invoicesQuery.Where(invoice => invoice.CompanyId == criteria.CompanyId);
            }

            if (!string.IsNullOrWhiteSpace(criteria.Code))
            {
                invoicesQuery = invoicesQuery.Where(invoice => invoice.Id.Contains(criteria.Code));
            }

            if (!string.IsNullOrWhiteSpace(criteria.Status) && criteria.Status != "all")
            {
                var status = criteria.Status.ToLowerInvariant();
                invoicesQuery = invoicesQuery.Where(invoice => invoice.Status.ToLower() == status);
            }

            if (!string.IsNullOrWhiteSpace(criteria.Customer) && criteria.Customer != "all")
            {
                var customer = criteria.Customer.ToLowerInvariant();
                invoicesQuery = invoicesQuery.Where(invoice => invoice.Customer.ToLower() == customer);
            }

            if (!string.IsNullOrWhiteSpace(criteria.SaleType) && criteria.SaleType != "all")
            {
                var saleType = criteria.SaleType.ToLowerInvariant();
                invoicesQuery = invoicesQuery.Where(invoice => invoice.SalesType.ToLower() == saleType);
            }

            if (criteria.Timeline == "range")
            {
                if (!string.IsNullOrWhiteSpace(criteria.From))
                {
                    invoicesQuery = invoicesQuery.Where(invoice => string.Compare(invoice.Due, criteria.From) >= 0);
                }

                if (!string.IsNullOrWhiteSpace(criteria.To))
                {
                    invoicesQuery = invoicesQuery.Where(invoice => string.Compare(invoice.Due, criteria.To) <= 0);
                }
            }

            if (criteria.Tax == "0")
            {
                invoicesQuery = invoicesQuery.Where(invoice => invoice.Vat == 0);
            }
            else if (criteria.Tax == "5")
            {
                invoicesQuery = invoicesQuery.Where(invoice => invoice.Vat != 0);
            }

            var invoices = await invoicesQuery
                .OrderByDescending(invoice => invoice.Due)
                .ThenByDescending(invoice => invoice.Id)
                .ToListAsync(cancellationToken);

            if (!string.IsNullOrWhiteSpace(criteria.Product) && criteria.Product != "all")
            {
                invoices = invoices
                    .Where(invoice => HasProduct(invoice.Id, invoice.ItemsJson, criteria.Product))
                    .ToList();
            }

            if (invoices.Count == 0)
            {
                return Array.Empty<SalesBasicReportRecord>();
            }

            var invoiceIds = invoices.Select(invoice => invoice.Id).ToArray();
            var payments = await _context.CustomerPayments
                .AsNoTracking()
                .Where(payment => payment.Status == "Posted" && invoiceIds.Contains(payment.InvoiceId))
                .Select(payment => new { payment.CompanyId, payment.InvoiceId, payment.Amount })
                .ToListAsync(cancellationToken);

            var paidByInvoice = payments
                .GroupBy(payment => (payment.CompanyId, payment.InvoiceId))
                .ToDictionary(group => group.Key, group => group.Sum(payment => payment.Amount));

            return invoices.Select(invoice =>
            {
                paidByInvoice.TryGetValue((invoice.CompanyId, invoice.Id), out var paid);
                return new SalesBasicReportRecord
                {
                    InvoiceId = invoice.Id,
                    Customer = invoice.Customer,
                    DueDate = invoice.Due,
                    SalesType = invoice.SalesType,
                    InvoiceStatus = invoice.Status,
                    Amount = invoice.Amount,
                    Vat = invoice.Vat,
                    Paid = paid
                };
            }).ToArray();
        }

        private bool HasProduct(string invoiceId, string itemsJson, string product)
        {
            if (string.IsNullOrWhiteSpace(itemsJson))
            {
                return false;
            }

            try
            {
                using var document = JsonDocument.Parse(itemsJson);
                if (document.RootElement.ValueKind != JsonValueKind.Array)
                {
                    return false;
                }

                foreach (var item in document.RootElement.EnumerateArray())
                {
                    var description = ReadJsonString(item, "description");
                    var itemName = ReadJsonString(item, "itemName");
                    var name = string.IsNullOrWhiteSpace(description) ? itemName : description;
                    if (string.Equals(name, product, StringComparison.OrdinalIgnoreCase))
                    {
                        return true;
                    }
                }
            }
            catch (JsonException exception)
            {
                _logger.LogWarning(exception, "Invoice {InvoiceId} has invalid item JSON in the sales report.", invoiceId);
            }

            return false;
        }

        private static string ReadJsonString(JsonElement element, string propertyName)
        {
            return element.ValueKind == JsonValueKind.Object
                && element.TryGetProperty(propertyName, out var property)
                && property.ValueKind == JsonValueKind.String
                    ? property.GetString() ?? string.Empty
                    : string.Empty;
        }

        private static void AddParameter(System.Data.Common.DbCommand command, string name, object value, int size)
        {
            var parameter = command.CreateParameter();
            parameter.ParameterName = name;
            parameter.DbType = DbType.String;
            parameter.Size = size;
            parameter.Value = value;
            command.Parameters.Add(parameter);
        }

        private static object Optional(string value)
        {
            return string.IsNullOrWhiteSpace(value) || value == "all" ? DBNull.Value : value;
        }

        private static string ReadString(System.Data.Common.DbDataReader reader, int ordinal)
        {
            return reader.IsDBNull(ordinal)
                ? string.Empty
                : Convert.ToString(reader.GetValue(ordinal), CultureInfo.InvariantCulture) ?? string.Empty;
        }

        private static decimal ReadDecimal(System.Data.Common.DbDataReader reader, int ordinal)
        {
            return reader.IsDBNull(ordinal)
                ? 0
                : Convert.ToDecimal(reader.GetValue(ordinal), CultureInfo.InvariantCulture);
        }
    }
}
