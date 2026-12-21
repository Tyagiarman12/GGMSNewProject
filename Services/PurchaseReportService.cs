using System.Globalization;
using System.Text.Json;
using GGMSNEWPROJECT.Models;
using GGMSNEWPROJECT.Repositories;

namespace GGMSNEWPROJECT.Services
{
    public sealed class PurchaseReportService : IPurchaseReportService
    {
        private readonly IPurchaseReportRepository _repository;
        private readonly ITenantService _tenantService;
        private readonly ILogger<PurchaseReportService> _logger;

        public PurchaseReportService(
            IPurchaseReportRepository repository,
            ITenantService tenantService,
            ILogger<PurchaseReportService> logger)
        {
            _repository = repository;
            _tenantService = tenantService;
            _logger = logger;
        }

        public async Task<IReadOnlyList<PurchaseBasicReportRow>> GetBasicPurchaseReportAsync(
            PurchaseBasicReportRequest request,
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
            var supplier = NormalizeSelection(request.Supplier);
            var product = NormalizeSelection(request.Product);
            EnsureMaxLength(code, 100, "Code or reference search");
            EnsureMaxLength(status, 100, "Status");
            EnsureMaxLength(supplier, 450, "Supplier");
            EnsureMaxLength(product, 450, "Product");

            var records = await _repository.GetBasicPurchaseReportAsync(new PurchaseBasicReportCriteria
            {
                CompanyId = companyId,
                Code = code,
                Tax = tax,
                Status = status,
                Supplier = supplier,
                Product = product,
                Timeline = timeline,
                From = from,
                To = to
            }, cancellationToken);

            return records.Select(record => new PurchaseBasicReportRow
            {
                Id = record.Id,
                PurchaseOrderNo = record.PurchaseOrderNo,
                SupplierName = record.SupplierName,
                OrderDate = record.OrderDate,
                NetAmount = record.NetAmount,
                TotalAmount = record.TotalAmount,
                VatAmount = record.VatAmount,
                GrossAmount = record.GrossAmount,
                Status = record.Status
            }).ToArray();
        }

        public async Task<IReadOnlyList<PurchaseVatReportRow>> GetPurchaseVatReportAsync(
            PurchaseVatReportRequest request,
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

            var records = await _repository.GetPurchaseVatReportAsync(new PurchaseVatReportCriteria
            {
                CompanyId = companyId,
                From = from,
                To = to,
                Vat = vat,
                Branch = branch
            }, cancellationToken);

            return records.Select(record => new PurchaseVatReportRow
            {
                PurchaseNo = record.PurchaseNo,
                PurchaseDate = record.PurchaseDate,
                Vendor = record.Vendor,
                VendorVatNo = record.VendorVatNo,
                Shipment = record.Shipment,
                TotalAmount = record.TotalAmount,
                DiscountAmount = record.DiscountAmount,
                VatAmount = record.VatAmount,
                NetAmount = record.NetAmount,
                VatRate = record.VatRate
            }).ToArray();
        }

        public async Task<IReadOnlyList<PurchaseDetailsReportRow>> GetPurchaseDetailsReportAsync(
            PurchaseDetailsReportRequest request,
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
            var supplier = NormalizeSelection(request.Supplier);
            var product = NormalizeSelection(request.Product);
            EnsureMaxLength(code, 100, "Code or reference search");
            EnsureMaxLength(status, 100, "Status");
            EnsureMaxLength(supplier, 450, "Supplier");
            EnsureMaxLength(product, 450, "Product");

            var records = await _repository.GetPurchaseDetailsReportAsync(new PurchaseDetailsReportCriteria
            {
                CompanyId = companyId,
                Code = code,
                Tax = tax,
                Status = status,
                Supplier = supplier,
                Product = product,
                Timeline = timeline,
                From = from,
                To = to
            }, cancellationToken);

            return records.Select(record => CreatePurchaseDetailsReportRow(record, tax, product)).ToArray();
        }

        private PurchaseDetailsReportRow CreatePurchaseDetailsReportRow(
            PurchaseDetailsReportRecord record,
            string tax,
            string product)
        {
            return new PurchaseDetailsReportRow
            {
                Id = record.Id,
                PurchaseNo = record.PurchaseNo,
                PurchaseDate = record.PurchaseDate,
                ReferenceNo = record.ReferenceNo,
                Supplier = record.Supplier,
                Items = ReadPurchaseItems(record, tax, product),
                PurchaseStatus = string.IsNullOrWhiteSpace(record.PurchaseStatus) ? "Pending" : record.PurchaseStatus,
                Shipment = record.Shipment,
                AmountExcludingVat = record.AmountExcludingVat,
                Vat = record.Vat,
                GrandTotal = record.GrandTotal,
                Paid = record.Paid,
                Balance = record.Paid is null ? null : record.GrandTotal - record.Paid.Value,
                PaymentStatus = record.Paid is null ? "-" : record.Paid.Value >= record.GrandTotal ? "Paid" : record.Paid.Value > 0 ? "Partially Paid" : "Pending",
                Creator = record.Creator
            };
        }

        private string ReadPurchaseItems(PurchaseDetailsReportRecord record, string tax, string product)
        {
            if (string.IsNullOrWhiteSpace(record.ItemsJson))
            {
                return "-";
            }

            try
            {
                using var document = JsonDocument.Parse(record.ItemsJson);
                if (document.RootElement.ValueKind != JsonValueKind.Array)
                {
                    return "-";
                }

                var matchingItems = new List<string>();
                foreach (var item in document.RootElement.EnumerateArray())
                {
                    var description = ReadJsonString(item, "description");
                    var name = string.IsNullOrWhiteSpace(description)
                        ? ReadJsonString(item, "itemName")
                        : description;
                    if (string.IsNullOrWhiteSpace(name)
                        || (product != "all" && !string.Equals(name, product, StringComparison.OrdinalIgnoreCase)))
                    {
                        continue;
                    }

                    if (tax != "all")
                    {
                        var lineRate = ReadJsonDecimal(item, "vatRate")
                            ?? ReadJsonDecimal(item, "vatPercent")
                            ?? ReadJsonDecimal(item, "vatPct");
                        if (lineRate is not null && Math.Abs(lineRate.Value) <= 1)
                        {
                            lineRate *= 100;
                        }

                        if (lineRate is not null
                            && lineRate.Value != decimal.Parse(tax, CultureInfo.InvariantCulture))
                        {
                            continue;
                        }
                    }

                    matchingItems.Add(name);
                }

                return matchingItems.Count == 0 ? "-" : string.Join(", ", matchingItems.Distinct(StringComparer.OrdinalIgnoreCase));
            }
            catch (JsonException exception)
            {
                _logger.LogWarning(exception, "Purchase order {PurchaseOrderId} has invalid item JSON in the details report.", record.Id);
                return "-";
            }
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
