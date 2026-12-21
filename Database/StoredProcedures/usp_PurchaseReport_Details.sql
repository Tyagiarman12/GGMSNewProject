CREATE OR ALTER PROCEDURE dbo.usp_PurchaseReport_Details
    @CompanyId NVARCHAR(450),
    @Code NVARCHAR(100) = NULL,
    @Tax NVARCHAR(10) = NULL,
    @Status NVARCHAR(100) = NULL,
    @Supplier NVARCHAR(450) = NULL,
    @Product NVARCHAR(450) = NULL,
    @Timeline NVARCHAR(20),
    @FromDate NVARCHAR(10) = NULL,
    @ToDate NVARCHAR(10) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        purchaseOrder.Id,
        purchaseOrder.PurchaseOrderNo AS PurchaseNo,
        purchaseOrder.OrderDate AS PurchaseDate,
        purchaseOrder.PurchaseEnquiryId AS ReferenceNo,
        purchaseOrder.SupplierName AS Supplier,
        purchaseOrder.ItemsJson,
        purchaseOrder.Status AS PurchaseStatus,
        CAST(NULL AS DECIMAL(18, 3)) AS Shipment,
        taxableAmount.Amount AS AmountExcludingVat,
        purchaseOrder.VatAmount AS Vat,
        CASE
            WHEN purchaseOrder.NetAmount <> 0 THEN purchaseOrder.NetAmount
            ELSE taxableAmount.Amount + purchaseOrder.VatAmount
        END AS GrandTotal,
        CAST(NULL AS DECIMAL(18, 3)) AS Paid,
        N'' AS Creator
    FROM dbo.PurchaseOrders AS purchaseOrder
    CROSS APPLY
    (
        SELECT CASE
            WHEN purchaseOrder.TotalAmount - purchaseOrder.DiscountAmount > 0
            THEN purchaseOrder.TotalAmount - purchaseOrder.DiscountAmount
            ELSE 0
        END AS Amount
    ) AS taxableAmount
    WHERE (@CompanyId = N'all' OR purchaseOrder.CompanyId = @CompanyId)
      AND (
            @Code IS NULL
            OR purchaseOrder.Id LIKE N'%' + @Code + N'%'
            OR purchaseOrder.PurchaseOrderNo LIKE N'%' + @Code + N'%'
            OR purchaseOrder.PurchaseEnquiryId LIKE N'%' + @Code + N'%'
          )
      AND (@Status IS NULL OR LOWER(purchaseOrder.Status) = LOWER(@Status))
      AND (@Supplier IS NULL OR LOWER(purchaseOrder.SupplierName) = LOWER(@Supplier))
      AND (
            @Timeline = N'all'
            OR @FromDate IS NULL
            OR purchaseOrder.OrderDate >= @FromDate
          )
      AND (
            @Timeline = N'all'
            OR @ToDate IS NULL
            OR purchaseOrder.OrderDate <= @ToDate
          )
      AND (
            @Product IS NULL
            OR EXISTS
            (
                SELECT 1
                FROM OPENJSON(
                    CASE WHEN ISJSON(purchaseOrder.ItemsJson) = 1 THEN purchaseOrder.ItemsJson ELSE N'[]' END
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
                @Tax = N'0'
                AND (
                    EXISTS
                    (
                        SELECT 1
                        FROM OPENJSON(
                            CASE WHEN ISJSON(purchaseOrder.ItemsJson) = 1 THEN purchaseOrder.ItemsJson ELSE N'[]' END
                        )
                        WITH
                        (
                            VatRate DECIMAL(18, 6) '$.vatRate',
                            VatPercent DECIMAL(18, 6) '$.vatPercent',
                            VatPct DECIMAL(18, 6) '$.vatPct'
                        ) AS item
                        WHERE CASE
                            WHEN COALESCE(item.VatRate, item.VatPercent, item.VatPct) BETWEEN -1 AND 1
                            THEN COALESCE(item.VatRate, item.VatPercent, item.VatPct) * 100
                            ELSE COALESCE(item.VatRate, item.VatPercent, item.VatPct)
                        END = 0
                    )
                    OR ABS(
                        CASE
                            WHEN taxableAmount.Amount > 0
                            THEN purchaseOrder.VatAmount / taxableAmount.Amount * 100
                            ELSE 0
                        END
                    ) <= 0.5
                )
            )
            OR (
                @Tax = N'5'
                AND (
                    EXISTS
                    (
                        SELECT 1
                        FROM OPENJSON(
                            CASE WHEN ISJSON(purchaseOrder.ItemsJson) = 1 THEN purchaseOrder.ItemsJson ELSE N'[]' END
                        )
                        WITH
                        (
                            VatRate DECIMAL(18, 6) '$.vatRate',
                            VatPercent DECIMAL(18, 6) '$.vatPercent',
                            VatPct DECIMAL(18, 6) '$.vatPct'
                        ) AS item
                        WHERE CASE
                            WHEN COALESCE(item.VatRate, item.VatPercent, item.VatPct) BETWEEN -1 AND 1
                            THEN COALESCE(item.VatRate, item.VatPercent, item.VatPct) * 100
                            ELSE COALESCE(item.VatRate, item.VatPercent, item.VatPct)
                        END = 5
                    )
                    OR ABS(
                        CASE
                            WHEN taxableAmount.Amount > 0
                            THEN purchaseOrder.VatAmount / taxableAmount.Amount * 100
                            ELSE 0
                        END - 5
                    ) <= 0.5
                )
            )
          )
      AND (
            @Tax IS NULL
            OR @Tax = N'all'
            OR @Product IS NULL
            OR EXISTS
            (
                SELECT 1
                FROM OPENJSON(
                    CASE WHEN ISJSON(purchaseOrder.ItemsJson) = 1 THEN purchaseOrder.ItemsJson ELSE N'[]' END
                )
                WITH
                (
                    Description NVARCHAR(4000) '$.description',
                    ItemName NVARCHAR(4000) '$.itemName',
                    VatRate DECIMAL(18, 6) '$.vatRate',
                    VatPercent DECIMAL(18, 6) '$.vatPercent',
                    VatPct DECIMAL(18, 6) '$.vatPct'
                ) AS item
                WHERE LOWER(COALESCE(NULLIF(item.Description, N''), item.ItemName)) = LOWER(@Product)
                  AND (
                        (
                            COALESCE(item.VatRate, item.VatPercent, item.VatPct) IS NOT NULL
                            AND CASE
                                WHEN COALESCE(item.VatRate, item.VatPercent, item.VatPct) BETWEEN -1 AND 1
                                THEN COALESCE(item.VatRate, item.VatPercent, item.VatPct) * 100
                                ELSE COALESCE(item.VatRate, item.VatPercent, item.VatPct)
                            END = TRY_CONVERT(DECIMAL(18, 6), @Tax)
                        )
                        OR (
                            COALESCE(item.VatRate, item.VatPercent, item.VatPct) IS NULL
                            AND ABS(
                                CASE
                                    WHEN taxableAmount.Amount > 0
                                    THEN purchaseOrder.VatAmount / taxableAmount.Amount * 100
                                    ELSE 0
                                END - TRY_CONVERT(DECIMAL(18, 6), @Tax)
                            ) <= 0.5
                        )
                      )
            )
          )
    ORDER BY purchaseOrder.OrderDate DESC, purchaseOrder.PurchaseOrderNo DESC;
END;
