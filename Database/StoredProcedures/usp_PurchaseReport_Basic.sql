CREATE OR ALTER PROCEDURE dbo.usp_PurchaseReport_Basic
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
        [Id],
        [PurchaseOrderNo],
        [SupplierName],
        [OrderDate],
        [NetAmount],
        [TotalAmount],
        [VatAmount],
        [GrossAmount],
        [Status],
        [ItemsJson]
    FROM dbo.PurchaseOrders AS purchaseOrder
    WHERE (@CompanyId = N'all' OR purchaseOrder.CompanyId = @CompanyId)
      AND (
            @Code IS NULL
            OR purchaseOrder.Id LIKE N'%' + @Code + N'%'
            OR purchaseOrder.PurchaseOrderNo LIKE N'%' + @Code + N'%'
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
                        WITH (VatPercent DECIMAL(18, 6) '$.vatPercent') AS item
                        WHERE item.VatPercent = 0
                    )
                    OR CASE
                        WHEN COALESCE(NULLIF(purchaseOrder.NetAmount, 0), purchaseOrder.TotalAmount, 0) > 0
                        THEN ABS(
                            purchaseOrder.VatAmount
                            / COALESCE(NULLIF(purchaseOrder.NetAmount, 0), purchaseOrder.TotalAmount)
                            * 100
                        )
                        ELSE 0
                    END <= 0.5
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
                        WITH (VatPercent DECIMAL(18, 6) '$.vatPercent') AS item
                        WHERE item.VatPercent = 5
                    )
                    OR ABS(
                        CASE
                            WHEN COALESCE(NULLIF(purchaseOrder.NetAmount, 0), purchaseOrder.TotalAmount, 0) > 0
                            THEN purchaseOrder.VatAmount
                                 / COALESCE(NULLIF(purchaseOrder.NetAmount, 0), purchaseOrder.TotalAmount)
                                 * 100
                            ELSE 0
                        END - 5
                    ) <= 0.5
                )
            )
          )
    ORDER BY purchaseOrder.OrderDate DESC, purchaseOrder.Id DESC;
END;
