using System.Data;
using System.Globalization;
using System.Text.Json;
using GGMSNEWPROJECT.Models;
using Microsoft.EntityFrameworkCore;

namespace GGMSNEWPROJECT.Repositories
{
    public sealed class PurchaseReportRepository : IPurchaseReportRepository
    {
        private readonly AppDbContext _context;
        private readonly ILogger<PurchaseReportRepository> _logger;

        public PurchaseReportRepository(AppDbContext context, ILogger<PurchaseReportRepository> logger)
        {
            _context = context;
            _logger = logger;
        }

        public Task<IReadOnlyList<PurchaseBasicReportRecord>> GetBasicPurchaseReportAsync(
            PurchaseBasicReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            return _context.Database.IsSqlServer()
                ? GetBasicPurchaseReportFromStoredProcedureAsync(criteria, cancellationToken)
                : GetBasicPurchaseReportFromEfAsync(criteria, cancellationToken);
        }

        public Task<IReadOnlyList<PurchaseDetailsReportRecord>> GetPurchaseDetailsReportAsync(
            PurchaseDetailsReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            return _context.Database.IsSqlServer()
                ? GetPurchaseDetailsReportFromStoredProcedureAsync(criteria, cancellationToken)
                : GetPurchaseDetailsReportFromEfAsync(criteria, cancellationToken);
        }

        public Task<IReadOnlyList<PurchaseVatReportRecord>> GetPurchaseVatReportAsync(
            PurchaseVatReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            return _context.Database.IsSqlServer()
                ? GetPurchaseVatReportFromStoredProcedureAsync(criteria, cancellationToken)
                : GetPurchaseVatReportFromEfAsync(criteria, cancellationToken);
        }

        private async Task<IReadOnlyList<PurchaseDetailsReportRecord>> GetPurchaseDetailsReportFromStoredProcedureAsync(
            PurchaseDetailsReportCriteria criteria,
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
                command.CommandText = "dbo.usp_PurchaseReport_Details";
                command.CommandType = CommandType.StoredProcedure;
                AddParameter(command, "@CompanyId", criteria.CompanyId, 450);
                AddParameter(command, "@Code", Optional(criteria.Code), 100);
                AddParameter(command, "@Tax", criteria.Tax, 10);
                AddParameter(command, "@Status", Optional(criteria.Status), 100);
                AddParameter(command, "@Supplier", Optional(criteria.Supplier), 450);
                AddParameter(command, "@Product", Optional(criteria.Product), 450);
                AddParameter(command, "@Timeline", criteria.Timeline, 20);
                AddParameter(command, "@FromDate", Optional(criteria.From), 10);
                AddParameter(command, "@ToDate", Optional(criteria.To), 10);

                var rows = new List<PurchaseDetailsReportRecord>();
                await using var reader = await command.ExecuteReaderAsync(cancellationToken);
                var idOrdinal = reader.GetOrdinal(nameof(PurchaseDetailsReportRecord.Id));
                var purchaseNoOrdinal = reader.GetOrdinal(nameof(PurchaseDetailsReportRecord.PurchaseNo));
                var purchaseDateOrdinal = reader.GetOrdinal(nameof(PurchaseDetailsReportRecord.PurchaseDate));
                var referenceOrdinal = reader.GetOrdinal(nameof(PurchaseDetailsReportRecord.ReferenceNo));
                var supplierOrdinal = reader.GetOrdinal(nameof(PurchaseDetailsReportRecord.Supplier));
                var itemsJsonOrdinal = reader.GetOrdinal(nameof(PurchaseDetailsReportRecord.ItemsJson));
                var statusOrdinal = reader.GetOrdinal(nameof(PurchaseDetailsReportRecord.PurchaseStatus));
                var shipmentOrdinal = reader.GetOrdinal(nameof(PurchaseDetailsReportRecord.Shipment));
                var amountOrdinal = reader.GetOrdinal(nameof(PurchaseDetailsReportRecord.AmountExcludingVat));
                var vatOrdinal = reader.GetOrdinal(nameof(PurchaseDetailsReportRecord.Vat));
                var grandTotalOrdinal = reader.GetOrdinal(nameof(PurchaseDetailsReportRecord.GrandTotal));
                var paidOrdinal = reader.GetOrdinal(nameof(PurchaseDetailsReportRecord.Paid));
                var creatorOrdinal = reader.GetOrdinal(nameof(PurchaseDetailsReportRecord.Creator));

                while (await reader.ReadAsync(cancellationToken))
                {
                    rows.Add(new PurchaseDetailsReportRecord
                    {
                        Id = ReadString(reader, idOrdinal),
                        PurchaseNo = ReadString(reader, purchaseNoOrdinal),
                        PurchaseDate = ReadString(reader, purchaseDateOrdinal),
                        ReferenceNo = ReadString(reader, referenceOrdinal),
                        Supplier = ReadString(reader, supplierOrdinal),
                        ItemsJson = ReadString(reader, itemsJsonOrdinal),
                        PurchaseStatus = ReadString(reader, statusOrdinal),
                        Shipment = ReadNullableDecimal(reader, shipmentOrdinal),
                        AmountExcludingVat = ReadDecimal(reader, amountOrdinal),
                        Vat = ReadDecimal(reader, vatOrdinal),
                        GrandTotal = ReadDecimal(reader, grandTotalOrdinal),
                        Paid = ReadNullableDecimal(reader, paidOrdinal),
                        Creator = ReadString(reader, creatorOrdinal)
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

        private async Task<IReadOnlyList<PurchaseDetailsReportRecord>> GetPurchaseDetailsReportFromEfAsync(
            PurchaseDetailsReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            var ordersQuery = _context.PurchaseOrders.AsNoTracking();
            if (criteria.CompanyId != "all")
            {
                ordersQuery = ordersQuery.Where(order => order.CompanyId == criteria.CompanyId);
            }

            if (!string.IsNullOrWhiteSpace(criteria.Code))
            {
                ordersQuery = ordersQuery.Where(order =>
                    order.Id.Contains(criteria.Code)
                    || order.PurchaseOrderNo.Contains(criteria.Code)
                    || order.PurchaseEnquiryId.Contains(criteria.Code));
            }

            if (criteria.Status != "all")
            {
                var status = criteria.Status.ToLowerInvariant();
                ordersQuery = ordersQuery.Where(order => order.Status.ToLower() == status);
            }

            if (criteria.Supplier != "all")
            {
                var supplier = criteria.Supplier.ToLowerInvariant();
                ordersQuery = ordersQuery.Where(order => order.SupplierName.ToLower() == supplier);
            }

            if (criteria.Timeline == "range")
            {
                if (!string.IsNullOrWhiteSpace(criteria.From))
                {
                    ordersQuery = ordersQuery.Where(order => string.Compare(order.OrderDate, criteria.From) >= 0);
                }

                if (!string.IsNullOrWhiteSpace(criteria.To))
                {
                    ordersQuery = ordersQuery.Where(order => string.Compare(order.OrderDate, criteria.To) <= 0);
                }
            }

            var orders = await ordersQuery
                .OrderByDescending(order => order.OrderDate)
                .ThenByDescending(order => order.PurchaseOrderNo)
                .ToListAsync(cancellationToken);

            return orders
                .Where(order => MatchesTaxAndProduct(
                    order.Id,
                    order.ItemsJson,
                    Math.Max(order.TotalAmount - order.DiscountAmount, 0),
                    Math.Max(order.TotalAmount - order.DiscountAmount, 0),
                    order.VatAmount,
                    criteria.Tax,
                    criteria.Product))
                .Select(order =>
                {
                    var amount = Math.Max(order.TotalAmount - order.DiscountAmount, 0);
                    return new PurchaseDetailsReportRecord
                    {
                        Id = order.Id,
                        PurchaseNo = order.PurchaseOrderNo,
                        PurchaseDate = order.OrderDate,
                        ReferenceNo = order.PurchaseEnquiryId,
                        Supplier = order.SupplierName,
                        ItemsJson = order.ItemsJson,
                        PurchaseStatus = order.Status,
                        Shipment = null,
                        AmountExcludingVat = amount,
                        Vat = order.VatAmount,
                        GrandTotal = order.NetAmount != 0 ? order.NetAmount : amount + order.VatAmount,
                        Paid = null,
                        Creator = string.Empty
                    };
                })
                .ToArray();
        }

        private async Task<IReadOnlyList<PurchaseVatReportRecord>> GetPurchaseVatReportFromStoredProcedureAsync(
            PurchaseVatReportCriteria criteria,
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
                command.CommandText = "dbo.usp_PurchaseReport_Vat";
                command.CommandType = CommandType.StoredProcedure;
                AddParameter(command, "@CompanyId", criteria.CompanyId, 450);
                AddParameter(command, "@FromDate", Optional(criteria.From), 10);
                AddParameter(command, "@ToDate", Optional(criteria.To), 10);
                AddParameter(command, "@Vat", criteria.Vat, 10);
                AddParameter(command, "@Branch", Optional(criteria.Branch), 450);

                var rows = new List<PurchaseVatReportRecord>();
                await using var reader = await command.ExecuteReaderAsync(cancellationToken);
                var purchaseNoOrdinal = reader.GetOrdinal(nameof(PurchaseVatReportRecord.PurchaseNo));
                var purchaseDateOrdinal = reader.GetOrdinal(nameof(PurchaseVatReportRecord.PurchaseDate));
                var vendorOrdinal = reader.GetOrdinal(nameof(PurchaseVatReportRecord.Vendor));
                var vendorVatNoOrdinal = reader.GetOrdinal(nameof(PurchaseVatReportRecord.VendorVatNo));
                var shipmentOrdinal = reader.GetOrdinal(nameof(PurchaseVatReportRecord.Shipment));
                var totalAmountOrdinal = reader.GetOrdinal(nameof(PurchaseVatReportRecord.TotalAmount));
                var discountAmountOrdinal = reader.GetOrdinal(nameof(PurchaseVatReportRecord.DiscountAmount));
                var vatAmountOrdinal = reader.GetOrdinal(nameof(PurchaseVatReportRecord.VatAmount));
                var netAmountOrdinal = reader.GetOrdinal(nameof(PurchaseVatReportRecord.NetAmount));
                var vatRateOrdinal = reader.GetOrdinal(nameof(PurchaseVatReportRecord.VatRate));
                var branchOrdinal = reader.GetOrdinal(nameof(PurchaseVatReportRecord.Branch));

                while (await reader.ReadAsync(cancellationToken))
                {
                    rows.Add(new PurchaseVatReportRecord
                    {
                        PurchaseNo = ReadString(reader, purchaseNoOrdinal),
                        PurchaseDate = ReadString(reader, purchaseDateOrdinal),
                        Vendor = ReadString(reader, vendorOrdinal),
                        VendorVatNo = ReadString(reader, vendorVatNoOrdinal),
                        Shipment = ReadDecimal(reader, shipmentOrdinal),
                        TotalAmount = ReadDecimal(reader, totalAmountOrdinal),
                        DiscountAmount = ReadDecimal(reader, discountAmountOrdinal),
                        VatAmount = ReadDecimal(reader, vatAmountOrdinal),
                        NetAmount = ReadDecimal(reader, netAmountOrdinal),
                        VatRate = ReadDecimal(reader, vatRateOrdinal),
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

        private async Task<IReadOnlyList<PurchaseVatReportRecord>> GetPurchaseVatReportFromEfAsync(
            PurchaseVatReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            var ordersQuery = _context.PurchaseOrders.AsNoTracking();
            if (criteria.CompanyId != "all")
            {
                ordersQuery = ordersQuery.Where(order => order.CompanyId == criteria.CompanyId);
            }

            if (!string.IsNullOrWhiteSpace(criteria.From))
            {
                ordersQuery = ordersQuery.Where(order => string.Compare(order.OrderDate, criteria.From) >= 0);
            }

            if (!string.IsNullOrWhiteSpace(criteria.To))
            {
                ordersQuery = ordersQuery.Where(order => string.Compare(order.OrderDate, criteria.To) <= 0);
            }

            var orders = await ordersQuery
                .OrderBy(order => order.OrderDate)
                .ThenBy(order => order.PurchaseOrderNo)
                .ToListAsync(cancellationToken);
            if (orders.Count == 0)
            {
                return Array.Empty<PurchaseVatReportRecord>();
            }

            var companies = await _context.Companies
                .AsNoTracking()
                .Where(company => criteria.CompanyId == "all" || company.Id == criteria.CompanyId)
                .Select(company => new { company.Id, company.Branch })
                .ToListAsync(cancellationToken);
            var branchByCompany = companies.ToDictionary(company => company.Id, company => company.Branch);

            var suppliers = await _context.Suppliers
                .AsNoTracking()
                .Where(supplier => criteria.CompanyId == "all" || supplier.CompanyId == criteria.CompanyId)
                .Select(supplier => new { supplier.CompanyId, supplier.Name, supplier.VatNumber })
                .ToListAsync(cancellationToken);
            var supplierVatByKey = suppliers
                .GroupBy(supplier => $"{supplier.CompanyId}|{supplier.Name}", StringComparer.OrdinalIgnoreCase)
                .ToDictionary(
                    group => group.Key,
                    group => group.Select(supplier => supplier.VatNumber)
                        .FirstOrDefault(vatNumber => !string.IsNullOrWhiteSpace(vatNumber)) ?? string.Empty,
                    StringComparer.OrdinalIgnoreCase);

            return orders
                .Select(order =>
                {
                    branchByCompany.TryGetValue(order.CompanyId, out var branch);
                    supplierVatByKey.TryGetValue($"{order.CompanyId}|{order.SupplierName}", out var supplierVatNo);
                    var taxableAmount = Math.Max(order.TotalAmount - order.DiscountAmount, 0);
                    var vatRate = taxableAmount > 0 ? order.VatAmount / taxableAmount * 100 : 0;
                    var grossAmount = order.GrossAmount != 0
                        ? order.GrossAmount
                        : taxableAmount + order.VatAmount;

                    return new PurchaseVatReportRecord
                    {
                        PurchaseNo = order.PurchaseOrderNo,
                        PurchaseDate = order.OrderDate,
                        Vendor = order.SupplierName,
                        VendorVatNo = supplierVatNo ?? string.Empty,
                        Shipment = 0,
                        TotalAmount = order.TotalAmount,
                        DiscountAmount = order.DiscountAmount,
                        VatAmount = order.VatAmount,
                        NetAmount = grossAmount,
                        VatRate = vatRate,
                        Branch = branch ?? string.Empty
                    };
                })
                .Where(record =>
                    (criteria.Branch == "all" || string.Equals(record.Branch, criteria.Branch, StringComparison.OrdinalIgnoreCase))
                    && (criteria.Vat == "all"
                        || (criteria.Vat == "0" && record.VatAmount == 0)
                        || (criteria.Vat == "5" && Math.Abs(record.VatRate - 5) <= 0.5m)))
                .ToArray();
        }

        private async Task<IReadOnlyList<PurchaseBasicReportRecord>> GetBasicPurchaseReportFromStoredProcedureAsync(
            PurchaseBasicReportCriteria criteria,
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
                command.CommandText = "dbo.usp_PurchaseReport_Basic";
                command.CommandType = CommandType.StoredProcedure;
                AddParameter(command, "@CompanyId", criteria.CompanyId, 450);
                AddParameter(command, "@Code", Optional(criteria.Code), 100);
                AddParameter(command, "@Tax", criteria.Tax, 10);
                AddParameter(command, "@Status", Optional(criteria.Status), 100);
                AddParameter(command, "@Supplier", Optional(criteria.Supplier), 450);
                AddParameter(command, "@Product", Optional(criteria.Product), 450);
                AddParameter(command, "@Timeline", criteria.Timeline, 20);
                AddParameter(command, "@FromDate", Optional(criteria.From), 10);
                AddParameter(command, "@ToDate", Optional(criteria.To), 10);

                var rows = new List<PurchaseBasicReportRecord>();
                await using var reader = await command.ExecuteReaderAsync(cancellationToken);
                var idOrdinal = reader.GetOrdinal(nameof(PurchaseBasicReportRecord.Id));
                var purchaseOrderNoOrdinal = reader.GetOrdinal(nameof(PurchaseBasicReportRecord.PurchaseOrderNo));
                var supplierOrdinal = reader.GetOrdinal(nameof(PurchaseBasicReportRecord.SupplierName));
                var orderDateOrdinal = reader.GetOrdinal(nameof(PurchaseBasicReportRecord.OrderDate));
                var netAmountOrdinal = reader.GetOrdinal(nameof(PurchaseBasicReportRecord.NetAmount));
                var totalAmountOrdinal = reader.GetOrdinal(nameof(PurchaseBasicReportRecord.TotalAmount));
                var vatAmountOrdinal = reader.GetOrdinal(nameof(PurchaseBasicReportRecord.VatAmount));
                var grossAmountOrdinal = reader.GetOrdinal(nameof(PurchaseBasicReportRecord.GrossAmount));
                var statusOrdinal = reader.GetOrdinal(nameof(PurchaseBasicReportRecord.Status));
                var itemsJsonOrdinal = reader.GetOrdinal(nameof(PurchaseBasicReportRecord.ItemsJson));

                while (await reader.ReadAsync(cancellationToken))
                {
                    rows.Add(new PurchaseBasicReportRecord
                    {
                        Id = ReadString(reader, idOrdinal),
                        PurchaseOrderNo = ReadString(reader, purchaseOrderNoOrdinal),
                        SupplierName = ReadString(reader, supplierOrdinal),
                        OrderDate = ReadString(reader, orderDateOrdinal),
                        NetAmount = ReadDecimal(reader, netAmountOrdinal),
                        TotalAmount = ReadDecimal(reader, totalAmountOrdinal),
                        VatAmount = ReadDecimal(reader, vatAmountOrdinal),
                        GrossAmount = ReadDecimal(reader, grossAmountOrdinal),
                        Status = ReadString(reader, statusOrdinal),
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

        private async Task<IReadOnlyList<PurchaseBasicReportRecord>> GetBasicPurchaseReportFromEfAsync(
            PurchaseBasicReportCriteria criteria,
            CancellationToken cancellationToken)
        {
            var ordersQuery = _context.PurchaseOrders.AsNoTracking();

            if (criteria.CompanyId != "all")
            {
                ordersQuery = ordersQuery.Where(order => order.CompanyId == criteria.CompanyId);
            }

            if (!string.IsNullOrWhiteSpace(criteria.Code))
            {
                ordersQuery = ordersQuery.Where(order =>
                    order.Id.Contains(criteria.Code) || order.PurchaseOrderNo.Contains(criteria.Code));
            }

            if (criteria.Status != "all")
            {
                var status = criteria.Status.ToLowerInvariant();
                ordersQuery = ordersQuery.Where(order => order.Status.ToLower() == status);
            }

            if (criteria.Supplier != "all")
            {
                var supplier = criteria.Supplier.ToLowerInvariant();
                ordersQuery = ordersQuery.Where(order => order.SupplierName.ToLower() == supplier);
            }

            if (criteria.Timeline == "range")
            {
                if (!string.IsNullOrWhiteSpace(criteria.From))
                {
                    ordersQuery = ordersQuery.Where(order => string.Compare(order.OrderDate, criteria.From) >= 0);
                }

                if (!string.IsNullOrWhiteSpace(criteria.To))
                {
                    ordersQuery = ordersQuery.Where(order => string.Compare(order.OrderDate, criteria.To) <= 0);
                }
            }

            var orders = await ordersQuery
                .OrderByDescending(order => order.OrderDate)
                .ThenByDescending(order => order.Id)
                .ToListAsync(cancellationToken);

            return orders
                .Where(order => MatchesTaxAndProduct(
                    order.Id,
                    order.ItemsJson,
                    order.NetAmount,
                    order.TotalAmount,
                    order.VatAmount,
                    criteria.Tax,
                    criteria.Product))
                .Select(order => new PurchaseBasicReportRecord
                {
                    Id = order.Id,
                    PurchaseOrderNo = order.PurchaseOrderNo,
                    SupplierName = order.SupplierName,
                    OrderDate = order.OrderDate,
                    NetAmount = order.NetAmount,
                    TotalAmount = order.TotalAmount,
                    VatAmount = order.VatAmount,
                    GrossAmount = order.GrossAmount,
                    Status = order.Status,
                    ItemsJson = order.ItemsJson
                })
                .ToArray();
        }

        private bool MatchesTaxAndProduct(
            string orderId,
            string itemsJson,
            decimal netAmount,
            decimal totalAmount,
            decimal vatAmount,
            string tax,
            string product)
        {
            if (tax == "all" && product == "all")
            {
                return true;
            }

            var matchingProductFound = product == "all";
            var matchingLineRateFound = false;
            var matchingProductLineWithoutRate = false;
            try
            {
                using var document = JsonDocument.Parse(string.IsNullOrWhiteSpace(itemsJson) ? "[]" : itemsJson);
                if (document.RootElement.ValueKind == JsonValueKind.Array)
                {
                    foreach (var item in document.RootElement.EnumerateArray())
                    {
                        if (product != "all")
                        {
                            var name = ReadJsonString(item, "description");
                            if (string.IsNullOrWhiteSpace(name))
                            {
                                name = ReadJsonString(item, "itemName");
                            }

                            if (!string.Equals(name, product, StringComparison.OrdinalIgnoreCase))
                            {
                                continue;
                            }
                        }

                        matchingProductFound = true;
                        if (tax == "all")
                        {
                            return true;
                        }

                        var lineRate = ReadJsonDecimal(item, "vatRate")
                            ?? ReadJsonDecimal(item, "vatPercent")
                            ?? ReadJsonDecimal(item, "vatPct");
                        if (lineRate is null)
                        {
                            matchingProductLineWithoutRate = true;
                            continue;
                        }

                        matchingLineRateFound = true;
                        var normalizedLineRate = Math.Abs(lineRate.Value) <= 1
                            ? lineRate.Value * 100
                            : lineRate.Value;
                        if (normalizedLineRate == decimal.Parse(tax, CultureInfo.InvariantCulture))
                        {
                            return true;
                        }
                    }
                }
            }
            catch (JsonException exception)
            {
                _logger.LogWarning(exception, "Purchase order {PurchaseOrderId} has invalid item JSON in the basic report.", orderId);
            }

            if (!matchingProductFound || (matchingLineRateFound && !matchingProductLineWithoutRate))
            {
                return false;
            }

            var net = netAmount != 0 ? netAmount : totalAmount;
            var orderRate = net > 0 ? vatAmount / net * 100 : 0;
            return Math.Abs(orderRate - decimal.Parse(tax, CultureInfo.InvariantCulture)) <= 0.5m;
        }

        private static string ReadJsonString(JsonElement element, string propertyName)
        {
            return element.ValueKind == JsonValueKind.Object
                && element.TryGetProperty(propertyName, out var property)
                && property.ValueKind == JsonValueKind.String
                    ? property.GetString() ?? string.Empty
                    : string.Empty;
        }

        private static decimal? ReadJsonDecimal(JsonElement element, string propertyName)
        {
            if (element.ValueKind != JsonValueKind.Object || !element.TryGetProperty(propertyName, out var property))
            {
                return null;
            }

            if (property.ValueKind == JsonValueKind.Number && property.TryGetDecimal(out var number))
            {
                return number;
            }

            return property.ValueKind == JsonValueKind.String
                && decimal.TryParse(property.GetString(), NumberStyles.Number, CultureInfo.InvariantCulture, out number)
                    ? number
                    : null;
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

        private static decimal? ReadNullableDecimal(System.Data.Common.DbDataReader reader, int ordinal)
        {
            return reader.IsDBNull(ordinal)
                ? null
                : Convert.ToDecimal(reader.GetValue(ordinal), CultureInfo.InvariantCulture);
        }
    }
}
