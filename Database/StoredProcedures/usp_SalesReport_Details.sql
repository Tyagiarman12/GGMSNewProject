CREATE OR ALTER PROCEDURE dbo.usp_SalesReport_Details
    @CompanyId NVARCHAR(450),
    @Code NVARCHAR(100) = NULL,
    @Tax NVARCHAR(10) = NULL,
    @Status NVARCHAR(100) = NULL,
    @Customer NVARCHAR(450) = NULL,
    @Product NVARCHAR(450) = NULL,
    @SaleType NVARCHAR(100) = NULL,
    @Timeline NVARCHAR(20),
    @FromDate NVARCHAR(10) = NULL,
    @ToDate NVARCHAR(10) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    WITH PostedPayments AS
    (
        SELECT
            payment.CompanyId,
            payment.InvoiceId,
            SUM(payment.Amount) AS Paid
        FROM dbo.CustomerPayments AS payment
        WHERE payment.Status = N'Posted'
          AND (@CompanyId = N'all' OR payment.CompanyId = @CompanyId)
        GROUP BY payment.CompanyId, payment.InvoiceId
    )
    SELECT
        invoice.Id AS InvoiceId,
        invoice.Customer,
        COALESCE(NULLIF(invoice.InvoiceDate, N''), invoice.Due) AS InvoiceDate,
        invoice.ReferenceNo,
        COALESCE(NULLIF(invoice.SalesType, N''), N'Credit') AS SalesType,
        invoice.Status AS InvoiceStatus,
        invoice.ShipmentAmount,
        invoice.Amount,
        invoice.Vat,
        COALESCE(payment.Paid, 0) AS Paid,
        invoice.Salesperson AS Creator,
        invoice.ItemsJson
    FROM dbo.Invoices AS invoice
    LEFT JOIN PostedPayments AS payment
        ON payment.CompanyId = invoice.CompanyId
       AND payment.InvoiceId = invoice.Id
    WHERE (@CompanyId = N'all' OR invoice.CompanyId = @CompanyId)
      AND (
            @Code IS NULL
            OR invoice.Id LIKE N'%' + @Code + N'%'
            OR invoice.ReferenceNo LIKE N'%' + @Code + N'%'
          )
      AND (@Status IS NULL OR LOWER(invoice.Status) = LOWER(@Status))
      AND (@Customer IS NULL OR LOWER(invoice.Customer) = LOWER(@Customer))
      AND (@SaleType IS NULL OR LOWER(invoice.SalesType) = LOWER(@SaleType))
      AND (
            @Timeline = N'all'
            OR @FromDate IS NULL
            OR COALESCE(NULLIF(invoice.InvoiceDate, N''), invoice.Due) >= @FromDate
          )
      AND (
            @Timeline = N'all'
            OR @ToDate IS NULL
            OR COALESCE(NULLIF(invoice.InvoiceDate, N''), invoice.Due) <= @ToDate
          )
      AND (
            @Product IS NULL
            OR EXISTS
            (
                SELECT 1
                FROM OPENJSON(
                    CASE WHEN ISJSON(invoice.ItemsJson) = 1 THEN invoice.ItemsJson ELSE N'[]' END
                )
                WITH
                (
                    Description NVARCHAR(4000) '$.description',
                    ItemName NVARCHAR(4000) '$.itemName'
                ) AS item
                WHERE LOWER(COALESCE(NULLIF(item.Description, N''), item.ItemName)) = LOWER(@Product)
            )
          )
      AND (
            @Tax IS NULL
            OR @Tax = N'all'
            OR (
                NOT EXISTS
                (
                    SELECT 1
                    FROM OPENJSON(
                        CASE WHEN ISJSON(invoice.ItemsJson) = 1 THEN invoice.ItemsJson ELSE N'[]' END
                    )
                    WITH
                    (
                        VatRate DECIMAL(18, 6) '$.vatRate',
                        VatPercent DECIMAL(18, 6) '$.vatPercent'
                    ) AS item
                    WHERE item.VatRate IS NOT NULL OR item.VatPercent IS NOT NULL
                )
                AND (
                    (@Tax = N'0' AND invoice.Vat = 0)
                    OR (@Tax = N'5' AND invoice.Vat <> 0)
                )
            )
            OR EXISTS
            (
                SELECT 1
                FROM OPENJSON(
                    CASE WHEN ISJSON(invoice.ItemsJson) = 1 THEN invoice.ItemsJson ELSE N'[]' END
                )
                WITH
                (
                    VatRate DECIMAL(18, 6) '$.vatRate',
                    VatPercent DECIMAL(18, 6) '$.vatPercent'
                ) AS item
                WHERE (
                        CASE
                            WHEN item.VatPercent IS NOT NULL THEN item.VatPercent
                            WHEN ABS(item.VatRate) <= 1 THEN item.VatRate * 100
                            ELSE item.VatRate
                        END
                      ) = TRY_CONVERT(DECIMAL(18, 6), @Tax)
            )
          )
    ORDER BY COALESCE(NULLIF(invoice.InvoiceDate, N''), invoice.Due) DESC, invoice.Id DESC;
END;
