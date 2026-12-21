using System.Globalization;
using System.Text.Json;
using GGMSNEWPROJECT.Models;
using GGMSNEWPROJECT.Repositories;

namespace GGMSNEWPROJECT.Services
{
    public sealed class SalesReportService : ISalesReportService
    {
        private readonly ISalesReportRepository _repository;
        private readonly ITenantService _tenantService;
        private readonly ILogger<SalesReportService> _logger;

        public SalesReportService(
            ISalesReportRepository repository,
            ITenantService tenantService,
            ILogger<SalesReportService> logger)
        {
            _repository = repository;
            _tenantService = tenantService;
            _logger = logger;
        }

        public async Task<IReadOnlyList<SalesBasicReportRow>> GetBasicSalesReportAsync(
            SalesBasicReportRequest request,
            CancellationToken cancellationToken)
        {
            var currentCompanyId = _tenantService.GetCurrentTenantId();
            var companyId = string.IsNullOrWhiteSpace(request.CompanyId)
                ? currentCompanyId
                : request.CompanyId.Trim();

            if (currentCompanyId != "all" && companyId != currentCompanyId)
            {
                throw new UnauthorizedAccessException("The selected company is not available in the current tenant.");
            }

            var tax = NormalizeSelection(request.Tax);
            if (tax is not ("all" or "0" or "5"))
            {
                throw new ArgumentException("Tax must be all, 0, or 5.");
            }

            var timeline = string.IsNullOrWhiteSpace(request.Timeline)
                ? "range"
                : NormalizeSelection(request.Timeline);
            timeline = timeline == "all" ? "all" : timeline.ToLowerInvariant();
            if (timeline is not ("range" or "all"))
            {
                throw new ArgumentException("Timeline must be range or all.");
            }

            var from = timeline == "all" ? string.Empty : NormalizeDate(request.From, "From");
            var to = timeline == "all" ? string.Empty : NormalizeDate(request.To, "To");
            if (timeline == "range" && from.Length > 0 && to.Length > 0 && string.CompareOrdinal(from, to) > 0)
            {
                throw new ArgumentException("The From date must be on or before the To date.");
            }

            var code = request.Code?.Trim() ?? string.Empty;
            EnsureMaxLength(code, 100, "Code search");
            var status = NormalizeSelection(request.Status);
            var customer = NormalizeSelection(request.Customer);
            var product = NormalizeSelection(request.Product);
            var saleType = NormalizeSelection(request.SaleType);
            EnsureMaxLength(status, 100, "Status");
            EnsureMaxLength(customer, 450, "Customer");
            EnsureMaxLength(product, 450, "Product");
            EnsureMaxLength(saleType, 100, "Sale type");

            var records = await _repository.GetBasicSalesReportAsync(new SalesBasicReportCriteria
            {
                CompanyId = companyId,
                Code = code,
                Tax = tax,
                Status = status,
                Customer = customer,
                Product = product,
                SaleType = saleType,
                Timeline = timeline,
                From = timeline == "all" ? string.Empty : from,
                To = timeline == "all" ? string.Empty : to
            }, cancellationToken);

            return records.Select(CreateReportRow).ToArray();
        }

        public async Task<IReadOnlyList<SalesVatReportRow>> GetSalesVatReportAsync(
            SalesVatReportRequest request,
            CancellationToken cancellationToken)
        {
            var currentCompanyId = _tenantService.GetCurrentTenantId();
            var companyId = string.IsNullOrWhiteSpace(request.CompanyId)
                ? currentCompanyId
                : request.CompanyId.Trim();

            if (currentCompanyId != "all" && companyId != currentCompanyId)
            {
                throw new UnauthorizedAccessException("The selected company is not available in the current tenant.");
            }

            var from = NormalizeDate(request.From, "From");
            var to = NormalizeDate(request.To, "To");
            if (from.Length > 0 && to.Length > 0 && string.CompareOrdinal(from, to) > 0)
            {
                throw new ArgumentException("The From date must be on or before the To date.");
            }

            var vat = NormalizeSelection(request.Vat);
            if (vat is not ("all" or "0" or "5"))
            {
                throw new ArgumentException("VAT must be all, 0, or 5.");
            }

            var branch = NormalizeSelection(request.Branch);
            EnsureMaxLength(branch, 450, "Branch");

            var invoices = await _repository.GetSalesVatReportAsync(new SalesVatReportCriteria
            {
                CompanyId = companyId,
                From = from,
                To = to,
                Branch = branch
            }, cancellationToken);

            return invoices
                .SelectMany(BuildVatRows)
                .Where(row => vat == "all" || Math.Abs(row.VatRate - decimal.Parse(vat, CultureInfo.InvariantCulture)) < 0.01m)
                .ToArray();
        }

        public async Task<IReadOnlyList<SalesDetailsReportRow>> GetSalesDetailsReportAsync(
            SalesDetailsReportRequest request,
            CancellationToken cancellationToken)
        {
            var currentCompanyId = _tenantService.GetCurrentTenantId();
            var companyId = string.IsNullOrWhiteSpace(request.CompanyId)
                ? currentCompanyId
                : request.CompanyId.Trim();

            if (currentCompanyId != "all" && companyId != currentCompanyId)
            {
                throw new UnauthorizedAccessException("The selected company is not available in the current tenant.");
            }

            var tax = NormalizeSelection(request.Tax);
            if (tax is not ("all" or "0" or "5"))
            {
                throw new ArgumentException("Tax must be all, 0, or 5.");
            }

            var timeline = string.IsNullOrWhiteSpace(request.Timeline)
                ? "range"
                : NormalizeSelection(request.Timeline).ToLowerInvariant();
            if (timeline is not ("range" or "all"))
            {
                throw new ArgumentException("Timeline must be range or all.");
            }

            var from = timeline == "all" ? string.Empty : NormalizeDate(request.From, "From");
            var to = timeline == "all" ? string.Empty : NormalizeDate(request.To, "To");
            if (from.Length > 0 && to.Length > 0 && string.CompareOrdinal(from, to) > 0)
            {
                throw new ArgumentException("The From date must be on or before the To date.");
            }

            var code = request.Code?.Trim() ?? string.Empty;
            var status = NormalizeSelection(request.Status);
            var customer = NormalizeSelection(request.Customer);
            var product = NormalizeSelection(request.Product);
            var saleType = NormalizeSelection(request.SaleType);
            EnsureMaxLength(code, 100, "Code or reference search");
            EnsureMaxLength(status, 100, "Status");
            EnsureMaxLength(customer, 450, "Customer");
            EnsureMaxLength(product, 450, "Product");
            EnsureMaxLength(saleType, 100, "Sale type");

            var invoices = await _repository.GetSalesDetailsReportAsync(new SalesDetailsReportCriteria
            {
                CompanyId = companyId,
                Code = code,
                Tax = tax,
                Status = status,
                Customer = customer,
                Product = product,
                SaleType = saleType,
                Timeline = timeline,
                From = from,
                To = to
            }, cancellationToken);

            return invoices
                .Select(invoice => CreateDetailsReportRow(invoice, tax, product))
                .Where(row => row != null)
                .Select(row => row!)
                .ToArray();
        }

        private static string NormalizeSelection(string? value)
        {
            return string.IsNullOrWhiteSpace(value) || string.Equals(value.Trim(), "all", StringComparison.OrdinalIgnoreCase)
                ? "all"
                : value.Trim();
        }

        private static void EnsureMaxLength(string value, int maxLength, string fieldName)
        {
            if (value != "all" && value.Length > maxLength)
            {
                throw new ArgumentException($"{fieldName} must not exceed {maxLength} characters.");
            }
        }

        private static SalesBasicReportRow CreateReportRow(SalesBasicReportRecord record)
        {
            var paid = record.Paid;
            if (paid == 0 && string.Equals(record.InvoiceStatus, "Paid", StringComparison.OrdinalIgnoreCase))
            {
                paid = record.Amount;
            }

            var paymentStatus = record.Amount > 0 && paid >= record.Amount
                ? "Paid"
                : paid > 0
                    ? "Partially Paid"
                    : "Pending";

            return new SalesBasicReportRow
            {
                InvoiceId = record.InvoiceId,
                Customer = record.Customer,
                DueDate = record.DueDate,
                SalesType = string.IsNullOrWhiteSpace(record.SalesType) ? "Credit" : record.SalesType,
                InvoiceStatus = record.InvoiceStatus,
                AmountExcludingVat = Math.Max(record.Amount - record.Vat, 0),
                Vat = record.Vat,
                GrandTotal = record.Amount,
                Paid = paid,
                Balance = record.Amount - paid,
                PaymentStatus = paymentStatus
            };
        }

        private SalesDetailsReportRow? CreateDetailsReportRow(
            SalesDetailsInvoiceRecord invoice,
            string tax,
            string product)
        {
            var matchingItems = ReadDetailsItems(invoice, tax, product);
            if (matchingItems is null)
            {
                return null;
            }

            var paid = invoice.Paid;
            if (paid == 0 && string.Equals(invoice.InvoiceStatus, "Paid", StringComparison.OrdinalIgnoreCase))
            {
                paid = invoice.Amount;
            }

            var paymentStatus = invoice.Amount > 0 && paid >= invoice.Amount
                ? "Paid"
                : paid > 0
                    ? "Partially Paid"
                    : "Pending";

            return new SalesDetailsReportRow
            {
                InvoiceId = invoice.InvoiceId,
                Customer = invoice.Customer,
                InvoiceDate = invoice.InvoiceDate,
                ReferenceNo = invoice.ReferenceNo,
                SalesType = string.IsNullOrWhiteSpace(invoice.SalesType) ? "Credit" : invoice.SalesType,
                Items = matchingItems,
                InvoiceStatus = invoice.InvoiceStatus,
                ShipmentAmount = invoice.ShipmentAmount,
                AmountExcludingVat = invoice.Amount - invoice.Vat,
                Vat = invoice.Vat,
                GrandTotal = invoice.Amount,
                Paid = paid,
                Balance = invoice.Amount - paid,
                PaymentStatus = paymentStatus,
                Creator = invoice.Creator
            };
        }

        private string? ReadDetailsItems(SalesDetailsInvoiceRecord invoice, string tax, string product)
        {
            if (string.IsNullOrWhiteSpace(invoice.ItemsJson))
            {
                return product == "all" && MatchesInvoiceVatRate(invoice, tax) ? "-" : null;
            }

            try
            {
                using var document = JsonDocument.Parse(invoice.ItemsJson);
                if (document.RootElement.ValueKind != JsonValueKind.Array)
                {
                    return product == "all" && MatchesInvoiceVatRate(invoice, tax) ? "-" : null;
                }

                if (document.RootElement.GetArrayLength() == 0)
                {
                    return product == "all" && MatchesInvoiceVatRate(invoice, tax) ? "-" : null;
                }

                var descriptions = new List<string>();
                foreach (var line in document.RootElement.EnumerateArray())
                {
                    var description = ReadJsonString(line, "description");
                    var itemName = ReadJsonString(line, "itemName");
                    var name = string.IsNullOrWhiteSpace(description) ? itemName : description;
                    if (string.IsNullOrWhiteSpace(name))
                    {
                        continue;
                    }

                    if (product != "all" && !string.Equals(name, product, StringComparison.OrdinalIgnoreCase))
                    {
                        continue;
                    }

                    if (tax != "all")
                    {
                        var rateValue = ReadJsonDecimal(line, "vatRate") ?? ReadJsonDecimal(line, "vatPercent");
                        if (rateValue is null)
                        {
                            continue;
                        }

                        var rate = rateValue.Value > 1 ? rateValue.Value : rateValue.Value * 100;
                        if (Math.Abs(rate - decimal.Parse(tax, CultureInfo.InvariantCulture)) >= 0.01m)
                        {
                            continue;
                        }
                    }

                    descriptions.Add(name);
                }

                return descriptions.Count == 0 ? null : string.Join(", ", descriptions);
            }
            catch (JsonException exception)
            {
                _logger.LogWarning(exception, "Invoice {InvoiceId} has invalid item JSON in the details report.", invoice.InvoiceId);
                return product == "all" && MatchesInvoiceVatRate(invoice, tax) ? "-" : null;
            }
        }

        private static bool MatchesInvoiceVatRate(SalesDetailsInvoiceRecord invoice, string tax)
        {
            if (tax == "all")
            {
                return true;
            }

            var net = invoice.Amount - invoice.Vat;
            var rate = net == 0 ? 0 : invoice.Vat / net * 100;
            return Math.Abs(rate - decimal.Parse(tax, CultureInfo.InvariantCulture)) < 0.01m;
        }

        private static string ReadJsonString(JsonElement element, string propertyName)
        {
            return element.ValueKind == JsonValueKind.Object
                && element.TryGetProperty(propertyName, out var property)
                && property.ValueKind == JsonValueKind.String
                    ? property.GetString() ?? string.Empty
                    : string.Empty;
        }

        private IEnumerable<SalesVatReportRow> BuildVatRows(SalesVatInvoiceRecord invoice)
        {
            if (TryReadVatLines(invoice, out var lineGroups))
            {
                var lineNetTotal = lineGroups.Values.Sum(group => group.Net);
                var discount = lineNetTotal > 0 ? Math.Clamp(invoice.Discount, 0, lineNetTotal) : 0;
                var discountFactor = lineNetTotal > 0 ? (lineNetTotal - discount) / lineNetTotal : 1m;

                return lineGroups.Select(group =>
                {
                    var net = decimal.Round(group.Value.Net * discountFactor, 3);
                    var vat = decimal.Round(group.Value.Vat * discountFactor, 3);
                    return new SalesVatReportRow
                    {
                        InvoiceId = invoice.InvoiceId,
                        Customer = invoice.Customer,
                        InvoiceDate = invoice.InvoiceDate,
                        Branch = invoice.Branch,
                        VatRate = group.Key,
                        NetSales = net,
                        VatOutput = vat,
                        GrossInvoice = net + vat
                    };
                }).ToArray();
            }

            var netSales = invoice.Amount - invoice.Vat;
            var vatRate = netSales != 0 ? decimal.Round(invoice.Vat / netSales * 100, 2) : 0;
            return new[]
            {
                new SalesVatReportRow
                {
                    InvoiceId = invoice.InvoiceId,
                    Customer = invoice.Customer,
                    InvoiceDate = invoice.InvoiceDate,
                    Branch = invoice.Branch,
                    VatRate = vatRate,
                    NetSales = netSales,
                    VatOutput = invoice.Vat,
                    GrossInvoice = invoice.Amount
                }
            };
        }

        private bool TryReadVatLines(
            SalesVatInvoiceRecord invoice,
            out Dictionary<decimal, (decimal Net, decimal Vat)> lineGroups)
        {
            lineGroups = new Dictionary<decimal, (decimal Net, decimal Vat)>();
            if (string.IsNullOrWhiteSpace(invoice.ItemsJson))
            {
                return false;
            }

            try
            {
                using var document = JsonDocument.Parse(invoice.ItemsJson);
                if (document.RootElement.ValueKind != JsonValueKind.Array)
                {
                    return false;
                }

                foreach (var line in document.RootElement.EnumerateArray())
                {
                    var rateValue = ReadJsonDecimal(line, "vatRate") ?? ReadJsonDecimal(line, "vatPercent");
                    if (rateValue is null)
                    {
                        lineGroups.Clear();
                        return false;
                    }

                    var quantity = ReadJsonDecimal(line, "quantity") ?? ReadJsonDecimal(line, "qty") ?? 0;
                    var unitPrice = ReadJsonDecimal(line, "unitPrice") ?? ReadJsonDecimal(line, "rate") ?? 0;
                    var net = ReadJsonDecimal(line, "amount") ?? quantity * unitPrice;
                    var rate = rateValue.Value > 1 ? rateValue.Value : rateValue.Value * 100;
                    var vat = ReadJsonDecimal(line, "vatAmt") ?? net * (rate / 100);
                    lineGroups.TryGetValue(rate, out var amounts);
                    lineGroups[rate] = (amounts.Net + net, amounts.Vat + vat);
                }

                return lineGroups.Count > 0;
            }
            catch (JsonException exception)
            {
                _logger.LogWarning(exception, "Invoice {InvoiceId} has invalid item JSON in the VAT report.", invoice.InvoiceId);
                lineGroups.Clear();
                return false;
            }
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

        private static string NormalizeDate(string? value, string fieldName)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                return string.Empty;
            }

            if (!DateTime.TryParseExact(
                    value,
                    "yyyy-MM-dd",
                    CultureInfo.InvariantCulture,
                    DateTimeStyles.None,
                    out var date))
            {
                throw new ArgumentException($"{fieldName} must be a valid date in yyyy-MM-dd format.");
            }

            return date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        }
    }
}
