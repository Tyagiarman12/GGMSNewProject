CREATE OR ALTER PROCEDURE dbo.usp_Invoices_Get
    @CompanyId NVARCHAR(450),
    @Search NVARCHAR(200) = N'',
    @CursorDate NVARCHAR(50) = NULL,
    @CursorId NVARCHAR(450) = NULL,
    @Direction NVARCHAR(10) = N'next',
    @PageSize INT = 25
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Take INT = CASE WHEN @PageSize < 1 THEN 2 WHEN @PageSize > 100 THEN 101 ELSE @PageSize + 1 END;
    DECLARE @SearchPattern NVARCHAR(202) = CASE WHEN NULLIF(LTRIM(RTRIM(@Search)), N'') IS NULL THEN N'%' ELSE LTRIM(RTRIM(@Search)) + N'%' END;

    IF @Direction = N'previous'
    BEGIN
        SELECT Id, CompanyId, Customer, Amount, InvoiceDate, ReferenceNo, Due, Status, SalesType, Vat
        FROM dbo.Invoices
        WHERE (@CompanyId = N'all' OR CompanyId = @CompanyId)
          AND (@SearchPattern = N'%' OR Id LIKE @SearchPattern OR Customer LIKE @SearchPattern OR ReferenceNo LIKE @SearchPattern)
          AND (@CursorDate IS NULL OR @CursorId IS NULL OR InvoiceDate > @CursorDate OR (InvoiceDate = @CursorDate AND Id >= @CursorId))
        ORDER BY InvoiceDate ASC, Id ASC
        OFFSET 0 ROWS FETCH NEXT @Take ROWS ONLY
        OPTION (RECOMPILE);
    END
    ELSE
    BEGIN
        SELECT Id, CompanyId, Customer, Amount, InvoiceDate, ReferenceNo, Due, Status, SalesType, Vat
        FROM dbo.Invoices
        WHERE (@CompanyId = N'all' OR CompanyId = @CompanyId)
          AND (@SearchPattern = N'%' OR Id LIKE @SearchPattern OR Customer LIKE @SearchPattern OR ReferenceNo LIKE @SearchPattern)
          AND (@CursorDate IS NULL OR @CursorId IS NULL OR InvoiceDate < @CursorDate OR (InvoiceDate = @CursorDate AND Id < @CursorId))
        ORDER BY InvoiceDate DESC, Id DESC
        OFFSET 0 ROWS FETCH NEXT @Take ROWS ONLY
        OPTION (RECOMPILE);
    END;
END;
