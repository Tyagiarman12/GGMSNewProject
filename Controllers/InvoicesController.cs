using GGMSNEWPROJECT.Models;
using GGMSNEWPROJECT.Repositories;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Globalization;
using System.Threading.Tasks;

namespace GGMSNEWPROJECT.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class InvoicesController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IInvoiceRepository _invoiceRepository;

        public InvoicesController(AppDbContext context, IInvoiceRepository invoiceRepository)
        {
            _context = context;
            _invoiceRepository = invoiceRepository;
        }

        [HttpGet]
        public async Task<IActionResult> GetInvoices(
            [FromQuery] string companyId = "ggms-oman",
            [FromQuery] bool paginate = false,
            [FromQuery] string search = "",
            [FromQuery] string? cursorDate = null,
            [FromQuery] string? cursorId = null,
            [FromQuery] string direction = "next",
            [FromQuery] int pageSize = 20,
            CancellationToken cancellationToken = default)
        {
            var targetCompany = string.IsNullOrWhiteSpace(companyId) ? "ggms-oman" : companyId;
            if (!paginate)
            {
                // Keep the established array contract for finance and reporting screens.
                var existingInvoices = await _context.Invoices
                    .Where(invoice => targetCompany == "all" || invoice.CompanyId == targetCompany)
                    .ToListAsync(cancellationToken);
                existingInvoices.Reverse();
                return Ok(existingInvoices);
            }

            var currentTenant = _context.CurrentCompanyId;
            if (targetCompany == "all" && currentTenant != "all")
            {
                targetCompany = currentTenant;
            }
            else if (currentTenant != "all" && targetCompany != currentTenant)
            {
                return Ok(new { items = Array.Empty<object>(), hasMore = false, pageSize = System.Math.Clamp(pageSize, 1, 100) });
            }

            var safeDirection = direction.Equals("previous", StringComparison.OrdinalIgnoreCase) ? "previous" : "next";
            var safePageSize = System.Math.Clamp(pageSize, 1, 100);
            var safeSearch = (search ?? string.Empty).Trim();
            if (safeSearch.Length > 200)
            {
                safeSearch = safeSearch[..200];
            }
            var page = await _invoiceRepository.GetInvoicesPageAsync(
                targetCompany,
                safeSearch,
                cursorDate,
                cursorId,
                safeDirection,
                safePageSize,
                cancellationToken);
            return Ok(new { items = page.Items, hasMore = page.HasMore, pageSize = safePageSize });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetInvoice(string id, CancellationToken cancellationToken)
        {
            var invoice = await _invoiceRepository.GetInvoiceByIdAsync(id, cancellationToken);
            return invoice == null ? NotFound(new { message = $"Invoice {id} was not found." }) : Ok(invoice);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateInvoice(string id, [FromBody] CreateInvoiceDto dto)
        {
            if (!string.IsNullOrWhiteSpace(dto.InvoiceDate)
                && !DateTime.TryParseExact(dto.InvoiceDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _))
            {
                return BadRequest("Invoice date must be in yyyy-MM-dd format.");
            }

            await using var transaction = await _context.Database.BeginTransactionAsync(HttpContext.RequestAborted);
            var currentInvoice = await _invoiceRepository.GetInvoiceByIdAsync(id, HttpContext.RequestAborted);
            if (currentInvoice == null)
            {
                return NotFound(new { message = $"Invoice {id} was not found." });
            }

            var updatedInvoice = new Invoice
            {
                Id = currentInvoice.Id,
                CompanyId = currentInvoice.CompanyId,
                Customer = string.IsNullOrWhiteSpace(dto.Customer) ? currentInvoice.Customer : dto.Customer.Trim(),
                Amount = dto.Amount,
                InvoiceDate = string.IsNullOrWhiteSpace(dto.InvoiceDate) ? currentInvoice.InvoiceDate : dto.InvoiceDate,
                ReferenceNo = dto.ReferenceNo?.Trim() ?? string.Empty,
                ShipmentAmount = dto.ShipmentAmount,
                Due = string.IsNullOrWhiteSpace(dto.Due) ? currentInvoice.Due : dto.Due,
                Status = string.IsNullOrWhiteSpace(dto.Status) ? currentInvoice.Status : dto.Status,
                SalesType = string.IsNullOrWhiteSpace(dto.SalesType) ? currentInvoice.SalesType : dto.SalesType,
                Salesperson = dto.Salesperson ?? currentInvoice.Salesperson,
                Discount = dto.Discount,
                Vat = dto.Vat,
                ItemsJson = string.IsNullOrWhiteSpace(dto.ItemsJson) ? "[]" : dto.ItemsJson,
                Notes = dto.Notes ?? string.Empty,
                TermsAndConditions = dto.TermsAndConditions ?? string.Empty
            };

            await _invoiceRepository.UpdateInvoiceAsync(updatedInvoice, HttpContext.RequestAborted);
            await ApplyInvoiceStockDifferenceAsync(currentInvoice.CompanyId, currentInvoice.ItemsJson, updatedInvoice.ItemsJson);
            _context.TimelineEvents.Add(new TimelineEvent
            {
                Timestamp = DateTime.Now,
                CompanyId = currentInvoice.CompanyId,
                Message = $"Updated Invoice: {updatedInvoice.Id} ({updatedInvoice.Customer}, {updatedInvoice.Amount} OMR)"
            });

            await _context.SaveChangesAsync(HttpContext.RequestAborted);
            await transaction.CommitAsync(HttpContext.RequestAborted);
            return Ok(updatedInvoice);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteInvoice(string id)
        {
            await using var transaction = await _context.Database.BeginTransactionAsync(HttpContext.RequestAborted);
            var invoice = await _invoiceRepository.GetInvoiceByIdAsync(id, HttpContext.RequestAborted);
            if (invoice == null)
            {
                return NotFound(new { message = $"Invoice {id} was not found." });
            }

            var hasPayments = await _context.CustomerPayments
                .AnyAsync(payment => payment.InvoiceId == id, HttpContext.RequestAborted);
            if (hasPayments)
            {
                return Conflict(new { message = "This invoice has payment records and cannot be deleted." });
            }

            await _invoiceRepository.DeleteInvoiceAsync(id, HttpContext.RequestAborted);
            await ApplyInvoiceStockDifferenceAsync(invoice.CompanyId, invoice.ItemsJson, "[]");
            _context.TimelineEvents.Add(new TimelineEvent
            {
                Timestamp = DateTime.Now,
                CompanyId = invoice.CompanyId,
                Message = $"Deleted Invoice: {invoice.Id} ({invoice.Customer})"
            });
            await _context.SaveChangesAsync(HttpContext.RequestAborted);
            await transaction.CommitAsync(HttpContext.RequestAborted);
            return Ok(new { message = "Invoice deleted successfully." });
        }

        public class CreateInvoiceDto
        {
            public string CompanyId { get; set; } = "ggms-oman";
            public string Customer { get; set; } = string.Empty;
            public decimal Amount { get; set; }
            public string InvoiceDate { get; set; } = string.Empty;
            public string ReferenceNo { get; set; } = string.Empty;
            public decimal ShipmentAmount { get; set; }
            public string Due { get; set; } = string.Empty;
            public string Status { get; set; } = "Open";
            public string SalesType { get; set; } = "Credit";
            public string Salesperson { get; set; } = string.Empty;
            public decimal Discount { get; set; }
            public decimal Vat { get; set; }
            public string ItemsJson { get; set; } = "[]";
            public string Notes { get; set; } = string.Empty;
            public string TermsAndConditions { get; set; } = string.Empty;
        }

        [HttpPost]
        public async Task<IActionResult> CreateInvoice([FromBody] CreateInvoiceDto dto)
        {
            if (!string.IsNullOrWhiteSpace(dto.InvoiceDate)
                && !System.DateTime.TryParseExact(
                    dto.InvoiceDate,
                    "yyyy-MM-dd",
                    CultureInfo.InvariantCulture,
                    DateTimeStyles.None,
                    out _))
            {
                return BadRequest("Invoice date must be in yyyy-MM-dd format.");
            }

            try
            {
                await using var transaction = await _context.Database.BeginTransactionAsync(HttpContext.RequestAborted);
                var invoiceId = await GenerateNextInvoiceIdAsync();

                var invoice = new Invoice
                {
                    Id = invoiceId,
                    CompanyId = string.IsNullOrWhiteSpace(dto.CompanyId) ? "ggms-oman" : dto.CompanyId,
                    Customer = dto.Customer ?? "General Customer",
                    Amount = dto.Amount,
                    InvoiceDate = string.IsNullOrWhiteSpace(dto.InvoiceDate)
                        ? System.DateTime.Now.ToString("yyyy-MM-dd")
                        : dto.InvoiceDate,
                    ReferenceNo = dto.ReferenceNo?.Trim() ?? string.Empty,
                    ShipmentAmount = dto.ShipmentAmount,
                    Due = string.IsNullOrEmpty(dto.Due) ? System.DateTime.Now.AddDays(30).ToString("yyyy-MM-dd") : dto.Due,
                    Status = dto.Status ?? "Open",
                    SalesType = string.IsNullOrWhiteSpace(dto.SalesType) ? "Credit" : dto.SalesType,
                    Salesperson = dto.Salesperson ?? "Commercial",
                    Discount = dto.Discount,
                    Vat = dto.Vat,
                    ItemsJson = dto.ItemsJson ?? "[]",
                    Notes = dto.Notes ?? "",
                    TermsAndConditions = dto.TermsAndConditions ?? ""
                };

                await _invoiceRepository.AddInvoiceAsync(invoice, HttpContext.RequestAborted);

                // Process inventory stock adjustments for returned & sold items
                if (!string.IsNullOrWhiteSpace(dto.ItemsJson) && dto.ItemsJson != "[]")
                {
                    try
                    {
                        var items = System.Text.Json.JsonDocument.Parse(dto.ItemsJson).RootElement;
                        if (items.ValueKind == System.Text.Json.JsonValueKind.Array)
                        {
                            foreach (var item in items.EnumerateArray())
                            {
                                string productId = "";
                                if (item.TryGetProperty("productId", out var pIdProp))
                                {
                                    productId = pIdProp.GetString() ?? "";
                                }
                                else if (item.TryGetProperty("barcode", out var bProp))
                                {
                                    productId = bProp.GetString() ?? "";
                                }

                                decimal qty = 0;
                                if (item.TryGetProperty("quantity", out var qProp) || item.TryGetProperty("qty", out qProp))
                                {
                                    if (qProp.ValueKind == System.Text.Json.JsonValueKind.Number)
                                    {
                                        qty = qProp.GetDecimal();
                                    }
                                    else if (qProp.ValueKind == System.Text.Json.JsonValueKind.String)
                                    {
                                        decimal.TryParse(qProp.GetString(), out qty);
                                    }
                                }

                                if (!string.IsNullOrEmpty(productId) && qty != 0)
                                {
                                    var product = await _context.ProductItems.FirstOrDefaultAsync(p => p.Id == productId || p.Barcode == productId);
                                    if (product != null)
                                    {
                                        int intQty = (int)System.Math.Round(qty);
                                        if (intQty < 0)
                                        {
                                            // Product return: add stock back to inventory!
                                            product.Stock += System.Math.Abs(intQty);
                                        }
                                        else
                                        {
                                            // Normal sale: deduct stock
                                            product.Stock = System.Math.Max(0, product.Stock - intQty);
                                        }
                                    }
                                }
                            }
                        }
                    }
                    catch (System.Exception ex)
                    {
                        System.Console.WriteLine($"Error parsing itemsJson for inventory update: {ex.Message}");
                    }
                }

                _context.TimelineEvents.Add(new TimelineEvent
                {
                    Timestamp = System.DateTime.Now,
                    Message = $"Accounts posted Invoice: {invoice.Customer} ({invoice.Amount} OMR)"
                });

                await _context.SaveChangesAsync(HttpContext.RequestAborted);
                await transaction.CommitAsync(HttpContext.RequestAborted);
                return Ok(invoice);
            }
            catch (System.Exception ex)
            {
                System.Console.WriteLine($"Error creating invoice: {ex}");
                return StatusCode(500, new { message = $"Failed to post invoice: {ex.Message}" });
            }
        }

        [HttpPost("convert-quotation/{quotationId}")]
        public async Task<IActionResult> ConvertQuotation(string quotationId)
        {
            await using var transaction = await _context.Database.BeginTransactionAsync(HttpContext.RequestAborted);
            var quotation = await _context.Quotations.FindAsync(quotationId);
            if (quotation == null)
            {
                return NotFound(new { message = $"Quotation {quotationId} not found." });
            }

            var invoiceId = await GenerateNextInvoiceIdAsync();

            var invoice = new Invoice
            {
                Id = invoiceId,
                Customer = quotation.Customer,
                Amount = quotation.Amount,
                InvoiceDate = System.DateTime.Now.ToString("yyyy-MM-dd"),
                ReferenceNo = quotation.Id,
                Due = System.DateTime.Now.AddDays(30).ToString("yyyy-MM-dd"),
                Status = "Open",
                SalesType = "Credit",
                Salesperson = quotation.Salesperson,
                Discount = quotation.Discount,
                Vat = quotation.Vat,
                ItemsJson = quotation.ItemsJson,
                Notes = quotation.Notes,
                TermsAndConditions = quotation.TermsAndConditions
            };

            await _invoiceRepository.AddInvoiceAsync(invoice, HttpContext.RequestAborted);

            // Mark quotation as Approved if not already
            quotation.Status = "Approved";

            _context.TimelineEvents.Add(new TimelineEvent
            {
                Timestamp = System.DateTime.Now,
                Message = $"Converted Approved Quotation {quotationId} to Sales Invoice {invoiceId}"
            });

            await _context.SaveChangesAsync(HttpContext.RequestAborted);
            await transaction.CommitAsync(HttpContext.RequestAborted);
            return Ok(invoice);
        }

        private async Task<string> GenerateNextInvoiceIdAsync()
        {
            const string sequentialPrefix = "INV-OM-";
            var invoiceIds = await _context.Invoices
                .Select(invoice => invoice.Id)
                .ToListAsync(HttpContext.RequestAborted);

            var maxIdNumber = 3040;
            foreach (var id in invoiceIds)
            {
                var numberText = id.StartsWith(sequentialPrefix, StringComparison.OrdinalIgnoreCase)
                    ? id.Substring(sequentialPrefix.Length)
                    : id.StartsWith("INV-", StringComparison.OrdinalIgnoreCase)
                        ? id.Substring("INV-".Length)
                        : string.Empty;

                if (int.TryParse(numberText, out var number) && number > maxIdNumber)
                {
                    maxIdNumber = number;
                }
            }

            return $"{sequentialPrefix}{maxIdNumber + 1}";
        }

        [HttpPut("{id}/status")]
        public async Task<IActionResult> UpdateStatus(string id, [FromBody] string status)
        {
            var invoice = await _context.Invoices.FirstOrDefaultAsync(item => item.Id == id);
            if (invoice == null)
            {
                return NotFound(new { message = $"Invoice {id} was not found." });
            }

            var allowedStatuses = new[] { "Draft", "Sent", "Partially Paid", "Paid", "Overdue", "Cancelled", "Void" };
            if (!allowedStatuses.Contains(status, StringComparer.OrdinalIgnoreCase))
            {
                return BadRequest("Invalid invoice status.");
            }

            invoice.Status = status;
            await _context.SaveChangesAsync();
            return Ok(invoice);
        }

        private async Task ApplyInvoiceStockDifferenceAsync(string companyId, string oldItemsJson, string newItemsJson)
        {
            var oldQuantities = ParseInvoiceStockQuantities(oldItemsJson);
            var newQuantities = ParseInvoiceStockQuantities(newItemsJson);
            foreach (var productId in oldQuantities.Keys.Union(newQuantities.Keys))
            {
                var stockChange = oldQuantities.GetValueOrDefault(productId) - newQuantities.GetValueOrDefault(productId);
                if (stockChange == 0) continue;

                var product = await _context.ProductItems.FirstOrDefaultAsync(item =>
                    item.CompanyId == companyId && (item.Id == productId || item.Barcode == productId),
                    HttpContext.RequestAborted);
                if (product != null)
                {
                    product.Stock = Math.Max(0, product.Stock + stockChange);
                }
            }
        }

        private static Dictionary<string, int> ParseInvoiceStockQuantities(string? itemsJson)
        {
            var quantities = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            if (string.IsNullOrWhiteSpace(itemsJson)) return quantities;

            try
            {
                using var document = System.Text.Json.JsonDocument.Parse(itemsJson);
                if (document.RootElement.ValueKind != System.Text.Json.JsonValueKind.Array) return quantities;
                foreach (var item in document.RootElement.EnumerateArray())
                {
                    var productId = item.TryGetProperty("productId", out var productIdProperty)
                        ? productIdProperty.GetString() ?? string.Empty
                        : string.Empty;
                    if (string.IsNullOrWhiteSpace(productId) && item.TryGetProperty("barcode", out var barcodeProperty))
                    {
                        productId = barcodeProperty.GetString() ?? string.Empty;
                    }
                    if (string.IsNullOrWhiteSpace(productId)) continue;

                    var quantity = 0m;
                    if (item.TryGetProperty("quantity", out var quantityProperty) || item.TryGetProperty("qty", out quantityProperty))
                    {
                        if (quantityProperty.ValueKind == System.Text.Json.JsonValueKind.Number)
                        {
                            quantity = quantityProperty.GetDecimal();
                        }
                        else if (quantityProperty.ValueKind == System.Text.Json.JsonValueKind.String)
                        {
                            decimal.TryParse(quantityProperty.GetString(), NumberStyles.Number, CultureInfo.InvariantCulture, out quantity);
                        }
                    }

                    quantities[productId] = quantities.GetValueOrDefault(productId) + (int)Math.Round(quantity);
                }
            }
            catch (System.Text.Json.JsonException)
            {
                return new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            }

            return quantities;
        }
    }
}
