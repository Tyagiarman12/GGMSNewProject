CREATE OR ALTER PROCEDURE dbo.usp_Invoices_Update
    @Id NVARCHAR(450),
    @CompanyId NVARCHAR(450),
    @Customer NVARCHAR(MAX),
    @Amount DECIMAL(18, 3),
    @InvoiceDate NVARCHAR(50),
    @ReferenceNo NVARCHAR(450),
    @ShipmentAmount DECIMAL(18, 3),
    @Due NVARCHAR(50),
    @Status NVARCHAR(100),
    @SalesType NVARCHAR(100),
    @Salesperson NVARCHAR(450),
    @Discount DECIMAL(18, 3),
    @Vat DECIMAL(18, 3),
    @ItemsJson NVARCHAR(MAX),
    @Notes NVARCHAR(MAX),
    @TermsAndConditions NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.Invoices
    SET CompanyId = @CompanyId,
        Customer = @Customer,
        Amount = @Amount,
        InvoiceDate = @InvoiceDate,
        ReferenceNo = @ReferenceNo,
        ShipmentAmount = @ShipmentAmount,
        Due = @Due,
        Status = @Status,
        SalesType = @SalesType,
        Salesperson = @Salesperson,
        Discount = @Discount,
        Vat = @Vat,
        ItemsJson = @ItemsJson,
        Notes = @Notes,
        TermsAndConditions = @TermsAndConditions
    WHERE Id = @Id;
END;
