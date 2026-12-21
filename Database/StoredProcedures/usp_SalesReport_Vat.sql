CREATE OR ALTER PROCEDURE dbo.usp_SalesReport_Vat
    @CompanyId NVARCHAR(450),
    @FromDate NVARCHAR(10) = NULL,
    @ToDate NVARCHAR(10) = NULL,
    @Branch NVARCHAR(450) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        invoice.Id AS InvoiceId,
        invoice.Customer,
        COALESCE(NULLIF(invoice.InvoiceDate, N''), invoice.Due) AS InvoiceDate,
        invoice.Amount,
        invoice.Vat,
        invoice.Discount,
        invoice.ItemsJson,
        COALESCE(company.Branch, N'') AS Branch
    FROM dbo.Invoices AS invoice
    LEFT JOIN dbo.Companies AS company
        ON company.Id = invoice.CompanyId
    WHERE (@CompanyId = N'all' OR invoice.CompanyId = @CompanyId)
      AND (
            @FromDate IS NULL
            OR COALESCE(NULLIF(invoice.InvoiceDate, N''), invoice.Due) >= @FromDate
          )
      AND (
            @ToDate IS NULL
            OR COALESCE(NULLIF(invoice.InvoiceDate, N''), invoice.Due) <= @ToDate
          )
      AND (@Branch IS NULL OR LOWER(company.Branch) = LOWER(@Branch))
    ORDER BY COALESCE(NULLIF(invoice.InvoiceDate, N''), invoice.Due), invoice.Id;
END;
