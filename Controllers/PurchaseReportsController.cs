using GGMSNEWPROJECT.Models;
using GGMSNEWPROJECT.Services;
using Microsoft.AspNetCore.Mvc;

namespace GGMSNEWPROJECT.Controllers
{
    [ApiController]
    [Route("api/Reports/purchase")]
    public sealed class PurchaseReportsController : ControllerBase
    {
        private readonly IPurchaseReportService _purchaseReportService;

        public PurchaseReportsController(IPurchaseReportService purchaseReportService)
        {
            _purchaseReportService = purchaseReportService;
        }

        [HttpGet("basic")]
        public async Task<IActionResult> GetBasicPurchaseReport(
            [FromQuery] PurchaseBasicReportRequest request,
            CancellationToken cancellationToken)
        {
            try
            {
                var rows = await _purchaseReportService.GetBasicPurchaseReportAsync(request, cancellationToken);
                return Ok(rows);
            }
            catch (ArgumentException exception)
            {
                return BadRequest(new { message = exception.Message });
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid();
            }
        }

        [HttpGet("vat")]
        public async Task<IActionResult> GetPurchaseVatReport(
            [FromQuery] PurchaseVatReportRequest request,
            CancellationToken cancellationToken)
        {
            try
            {
                var rows = await _purchaseReportService.GetPurchaseVatReportAsync(request, cancellationToken);
                return Ok(rows);
            }
            catch (ArgumentException exception)
            {
                return BadRequest(new { message = exception.Message });
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid();
            }
        }

        [HttpGet("details")]
        public async Task<IActionResult> GetPurchaseDetailsReport(
            [FromQuery] PurchaseDetailsReportRequest request,
            CancellationToken cancellationToken)
        {
            try
            {
                var rows = await _purchaseReportService.GetPurchaseDetailsReportAsync(request, cancellationToken);
                return Ok(rows);
            }
            catch (ArgumentException exception)
            {
                return BadRequest(new { message = exception.Message });
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid();
            }
        }
    }
}
