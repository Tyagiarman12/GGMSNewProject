using GGMSNEWPROJECT.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace GGMSNEWPROJECT.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class LeadsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public LeadsController(AppDbContext context)
        {
            _context = context;
        }

        private async Task EnsureClientFromLeadAsync(Lead lead)
        {
            var client = await _context.Clients
                .Include(c => c.Locations)
                .FirstOrDefaultAsync(c =>
                    c.CompanyId == lead.CompanyId &&
                    c.Name.ToLower() == lead.ClientName.ToLower());

            if (client == null)
            {
                var clientIds = await _context.Clients
                    .Where(c => c.Id.StartsWith("CL-OM-"))
                    .Select(c => c.Id)
                    .ToListAsync();
                var maxClientIdNum = 1000;
                foreach (var clientId in clientIds)
                {
                    if (int.TryParse(clientId.Substring(6), out var number))
                    {
                        maxClientIdNum = Math.Max(maxClientIdNum, number);
                    }
                }

                client = new Client
                {
                    Id = $"CL-OM-{maxClientIdNum + 1}",
                    CompanyId = lead.CompanyId,
                    Name = lead.ClientName,
                    Industry = "General",
                    Notes = lead.Remarks,
                    Email = lead.Email,
                    ContactPersonName = lead.Contact,
                    ContactPersonNumber = string.IsNullOrWhiteSpace(lead.MobileNumber)
                        ? lead.LandlineNumber
                        : lead.MobileNumber
                };
                if (!string.IsNullOrWhiteSpace(lead.Address))
                {
                    client.Locations.Add(new ClientLocation { LocationName = lead.Address });
                }

                _context.Clients.Add(client);
                return;
            }

            if (string.IsNullOrWhiteSpace(client.Email)) client.Email = lead.Email;
            if (string.IsNullOrWhiteSpace(client.ContactPersonName)) client.ContactPersonName = lead.Contact;
            if (string.IsNullOrWhiteSpace(client.ContactPersonNumber))
            {
                client.ContactPersonNumber = string.IsNullOrWhiteSpace(lead.MobileNumber)
                    ? lead.LandlineNumber
                    : lead.MobileNumber;
            }
            if (client.Locations.Count == 0 && !string.IsNullOrWhiteSpace(lead.Address))
            {
                client.Locations.Add(new ClientLocation { LocationName = lead.Address });
            }
        }

        [HttpGet]
        public async Task<IActionResult> GetLeads(
            [FromQuery] string companyId = "ggms-oman",
            [FromQuery] bool paginate = false,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 5,
            [FromQuery] string search = "")
        {
            try
            {
                var allList = await _context.Leads
                    .Where(l => l.CompanyId == companyId)
                    .OrderByDescending(l => l.CreatedAt)
                    .ThenByDescending(l => l.Id)
                    .ToListAsync();

                if (!string.IsNullOrWhiteSpace(search))
                {
                    var lowerSearch = search.ToLower();
                    allList = allList.Where(l => (l.ClientName != null && l.ClientName.ToLower().Contains(lowerSearch)) || 
                                                 (l.Requirement != null && l.Requirement.ToLower().Contains(lowerSearch)) || 
                                                 (l.Status != null && l.Status.ToLower().Contains(lowerSearch)) || 
                                                 (l.Owner != null && l.Owner.ToLower().Contains(lowerSearch))).ToList();
                }

                if (paginate)
                {
                    if (page < 1) page = 1;
                    if (pageSize < 1) pageSize = 5;

                    var totalItems = allList.Count;
                    var totalPages = (int)System.Math.Ceiling((double)totalItems / pageSize);
                    if (totalPages < 1) totalPages = 1;

                    var items = allList
                        .Skip((page - 1) * pageSize)
                        .Take(pageSize)
                        .ToList();

                    var hotLeads = allList.Count(l => l.Status == "Hot");
                    var pipelineValue = allList.Sum(l => l.Value);
                    var overdueFollowUps = allList.Count(l => l.NextFollowUp == "Overdue");

                    return Ok(new
                    {
                        items,
                        totalItems,
                        page,
                        pageSize,
                        totalPages,
                        hotLeads,
                        pipelineValue,
                        overdueFollowUps
                    });
                }
                else
                {
                    return Ok(allList);
                }
            }
            catch (System.Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        public class CreateLeadDto
        {
            public string ClientName { get; set; } = string.Empty;
            public string Contact { get; set; } = string.Empty;
            public string MobileNumber { get; set; } = string.Empty;
            public string LandlineNumber { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
            public string Address { get; set; } = string.Empty;
            public string Remarks { get; set; } = string.Empty;
            public string Requirement { get; set; } = string.Empty;
            public decimal Value { get; set; }
            public string Status { get; set; } = "New";
            public string Owner { get; set; } = "Sales";
            public string NextFollowUp { get; set; } = "Today";
        }

        [HttpPost]
        public async Task<IActionResult> CreateLead([FromBody] CreateLeadDto dto)
        {
            var lead = new Lead
            {
                Id = $"LEAD-OM-{Guid.NewGuid().ToString().Substring(0, 4).ToUpper()}",
                CompanyId = _context.CurrentCompanyId,
                ClientName = dto.ClientName,
                Contact = dto.Contact,
                MobileNumber = dto.MobileNumber,
                LandlineNumber = dto.LandlineNumber,
                Email = dto.Email,
                Address = dto.Address,
                Remarks = dto.Remarks,
                Requirement = dto.Requirement,
                Value = dto.Value,
                Status = dto.Status,
                Owner = dto.Owner,
                NextFollowUp = dto.NextFollowUp,
                CreatedAt = DateTime.UtcNow
            };

            _context.Leads.Add(lead);
            
            _context.TimelineEvents.Add(new TimelineEvent
            {
                CompanyId = lead.CompanyId,
                Timestamp = DateTime.Now,
                Message = $"Sales registered new Lead: {lead.ClientName} ({lead.Value} OMR)"
            });

            await _context.SaveChangesAsync();
            return Ok(lead);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateLead(string id, [FromBody] CreateLeadDto dto)
        {
            var lead = await _context.Leads.FindAsync(id);
            if (lead == null)
            {
                return NotFound(new { message = $"Lead {id} not found" });
            }

            lead.ClientName = dto.ClientName;
            lead.Contact = dto.Contact;
            lead.MobileNumber = dto.MobileNumber;
            lead.LandlineNumber = dto.LandlineNumber;
            lead.Email = dto.Email;
            lead.Address = dto.Address;
            lead.Remarks = dto.Remarks;
            lead.Requirement = dto.Requirement;
            lead.Value = dto.Value;
            lead.Status = dto.Status;
            lead.Owner = dto.Owner;
            lead.NextFollowUp = dto.NextFollowUp;

            await _context.SaveChangesAsync();

            // Log event
            _context.TimelineEvents.Add(new TimelineEvent
            {
                Timestamp = DateTime.Now,
                Message = $"Updated lead profile: {lead.ClientName} ({lead.Value} OMR)"
            });
            await _context.SaveChangesAsync();

            return Ok(lead);
        }

        [HttpPut("{id}/status")]
        public async Task<IActionResult> UpdateStatus(string id, [FromBody] string status)
        {
            var lead = await _context.Leads.FindAsync(id);
            if (lead == null)
            {
                return NotFound(new { message = $"Lead {id} not found" });
            }

            lead.Status = status;
            await _context.SaveChangesAsync();

            return Ok(lead);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteLead(string id)
        {
            var lead = await _context.Leads.FindAsync(id);
            if (lead == null || (_context.CurrentCompanyId != "all" && lead.CompanyId != _context.CurrentCompanyId))
            {
                return NotFound(new { message = $"Lead {id} not found" });
            }

            _context.Leads.Remove(lead);
            _context.TimelineEvents.Add(new TimelineEvent
            {
                CompanyId = lead.CompanyId,
                Timestamp = DateTime.Now,
                Message = $"Deleted Lead: {lead.ClientName} ({lead.Id})"
            });

            await _context.SaveChangesAsync();
            return Ok(new { message = "Lead deleted successfully" });
        }

        [HttpPost("{id}/convert-to-quotation")]
        public async Task<IActionResult> ConvertToQuotation(string id)
        {
            var lead = await _context.Leads.FindAsync(id);
            if (lead == null || (_context.CurrentCompanyId != "all" && lead.CompanyId != _context.CurrentCompanyId))
            {
                return NotFound(new { message = $"Lead {id} not found" });
            }

            await EnsureClientFromLeadAsync(lead);

            if (!string.IsNullOrWhiteSpace(lead.ConvertedQuotationId))
            {
                var existingQuotation = await _context.Quotations.FindAsync(lead.ConvertedQuotationId);
                if (existingQuotation != null)
                {
                    if (string.IsNullOrWhiteSpace(existingQuotation.ContactName)) existingQuotation.ContactName = lead.Contact;
                    if (string.IsNullOrWhiteSpace(existingQuotation.Email)) existingQuotation.Email = lead.Email;
                    if (string.IsNullOrWhiteSpace(existingQuotation.Telephone))
                    {
                        existingQuotation.Telephone = string.IsNullOrWhiteSpace(lead.MobileNumber)
                            ? lead.LandlineNumber
                            : lead.MobileNumber;
                    }
                    if (string.IsNullOrWhiteSpace(existingQuotation.Address)) existingQuotation.Address = lead.Address;
                    await _context.SaveChangesAsync();
                    return Ok(existingQuotation);
                }
            }

            var quotes = await _context.Quotations.ToListAsync();
            var maxIdNum = 2204;
            foreach (var quotation in quotes)
            {
                if (quotation.Id.StartsWith("QT-OM-") && int.TryParse(quotation.Id.Substring(6), out var number))
                {
                    maxIdNum = Math.Max(maxIdNum, number);
                }
            }

            var quoteId = $"QT-OM-{maxIdNum + 1}";
            var title = string.IsNullOrWhiteSpace(lead.Requirement)
                ? $"Quotation for {lead.ClientName}"
                : lead.Requirement;
            var vat = Math.Round(lead.Value * 0.05m, 2);
            var quotationToCreate = new Quotation
            {
                Id = quoteId,
                CompanyId = lead.CompanyId,
                Customer = lead.ClientName,
                ContactName = lead.Contact,
                Email = lead.Email,
                Telephone = string.IsNullOrWhiteSpace(lead.MobileNumber) ? lead.LandlineNumber : lead.MobileNumber,
                Address = lead.Address,
                Title = title,
                Amount = lead.Value,
                Vat = vat,
                Status = "Draft",
                Expires = DateTime.Now.AddDays(30).ToString("yyyy-MM-dd"),
                LastFollowUp = "Not sent",
                Salesperson = lead.Owner,
                Notes = lead.Remarks,
                ItemsJson = System.Text.Json.JsonSerializer.Serialize(new[]
                {
                    new
                    {
                        slNo = 1,
                        description = title,
                        qty = 1,
                        uom = "job",
                        rate = lead.Value,
                        amount = lead.Value,
                        vatPercent = 5.0m,
                        vatAmt = vat,
                        grossAmt = lead.Value + vat
                    }
                })
            };

            lead.ConvertedQuotationId = quotationToCreate.Id;
            lead.Status = "Converted";
            _context.Quotations.Add(quotationToCreate);
            _context.TimelineEvents.Add(new TimelineEvent
            {
                CompanyId = lead.CompanyId,
                Timestamp = DateTime.Now,
                Message = $"Converted lead {lead.ClientName} to Quotation {quotationToCreate.Id}"
            });

            await _context.SaveChangesAsync();
            return Ok(quotationToCreate);
        }
    }
}
