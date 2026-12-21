CREATE OR ALTER PROCEDURE dbo.usp_PurchaseReport_Vat
    @CompanyId NVARCHAR(450),
    @FromDate NVARCHAR(10) = NULL,
    @ToDate NVARCHAR(10) = NULL,
    @Vat NVARCHAR(10) = NULL,
    @Branch NVARCHAR(450) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        purchaseOrder.PurchaseOrderNo AS PurchaseNo,
        purchaseOrder.OrderDate AS PurchaseDate,
        purchaseOrder.SupplierName AS Vendor,
        COALESCE(supplierVat.VatNumber, N'') AS VendorVatNo,
        CAST(0 AS DECIMAL(18, 3)) AS Shipment,
        purchaseOrder.TotalAmount,
        purchaseOrder.DiscountAmount,
        purchaseOrder.VatAmount,
        CASE
            WHEN purchaseOrder.GrossAmount <> 0 THEN purchaseOrder.GrossAmount
            ELSE taxableAmount.Amount + purchaseOrder.VatAmount
        END AS NetAmount,
        vatAmounts.VatRate,
        COALESCE(company.Branch, N'') AS Branch
    FROM dbo.PurchaseOrders AS purchaseOrder
    LEFT JOIN dbo.Companies AS company
        ON company.Id = purchaseOrder.CompanyId
    OUTER APPLY
    (
        SELECT TOP (1) supplier.VatNumber
        FROM dbo.Suppliers AS supplier
        WHERE supplier.CompanyId = purchaseOrder.CompanyId
          AND LOWER(supplier.Name) = LOWER(purchaseOrder.SupplierName)
        ORDER BY CASE WHEN NULLIF(supplier.VatNumber, N'') IS NULL THEN 1 ELSE 0 END
    ) AS supplierVat
    CROSS APPLY
    (
        SELECT CASE
            WHEN purchaseOrder.TotalAmount - purchaseOrder.DiscountAmount > 0
            THEN purchaseOrder.TotalAmount - purchaseOrder.DiscountAmount
            ELSE 0
        END AS Amount
    ) AS taxableAmount
    CROSS APPLY
    (
        SELECT CASE
            WHEN taxableAmount.Amount > 0
            THEN purchaseOrder.VatAmount / taxableAmount.Amount * 100
            ELSE 0
        END AS VatRate
    ) AS vatAmounts
    WHERE (@CompanyId = N'all' OR purchaseOrder.CompanyId = @CompanyId)
      AND (@FromDate IS NULL OR purchaseOrder.OrderDate >= @FromDate)
      AND (@ToDate IS NULL OR purchaseOrder.OrderDate <= @ToDate)
      AND (@Branch IS NULL OR LOWER(company.Branch) = LOWER(@Branch))
      AND (
            @Vat IS NULL
            OR @Vat = N'all'
            OR (@Vat = N'0' AND purchaseOrder.VatAmount = 0)
            OR (@Vat = N'5' AND ABS(vatAmounts.VatRate - 5) <= 0.5)
          )
    ORDER BY purchaseOrder.OrderDate, purchaseOrder.PurchaseOrderNo;
END;
