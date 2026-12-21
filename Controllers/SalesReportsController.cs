using GGMSNEWPROJECT.Models;
using GGMSNEWPROJECT.Services;
using Microsoft.AspNetCore.Mvc;

namespace GGMSNEWPROJECT.Controllers
{
    [ApiController]
    [Route("api/Reports/sales")]
    public sealed class SalesReportsController : ControllerBase
    {
        private readonly ISalesReportService _salesReportService;

        public SalesReportsController(ISalesReportService salesReportService)
        {
            _salesReportService = salesReportService;
        }

        [HttpGet("basic")]
        public async Task<IActionResult> GetBasicSalesReport(
            [FromQuery] SalesBasicReportRequest request,
            CancellationToken cancellationToken)
        {
            try
            {
                var rows = await _salesReportService.GetBasicSalesReportAsync(request, cancellationToken);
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
        public async Task<IActionResult> GetSalesVatReport(
            [FromQuery] SalesVatReportRequest request,
            CancellationToken cancellationToken)
        {
            try
            {
                var rows = await _salesReportService.GetSalesVatReportAsync(request, cancellationToken);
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
        public async Task<IActionResult> GetSalesDetailsReport(
            [FromQuery] SalesDetailsReportRequest request,
            CancellationToken cancellationToken)
        {
            try
            {
                var rows = await _salesReportService.GetSalesDetailsReportAsync(request, cancellationToken);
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
