CREATE OR ALTER PROCEDURE dbo.usp_Invoices_Create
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

    INSERT INTO dbo.Invoices
        (Id, CompanyId, Customer, Amount, InvoiceDate, ReferenceNo, ShipmentAmount, Due,
         Status, SalesType, Salesperson, Discount, Vat, ItemsJson, Notes, TermsAndConditions)
    VALUES
        (@Id, @CompanyId, @Customer, @Amount, @InvoiceDate, @ReferenceNo, @ShipmentAmount, @Due,
         @Status, @SalesType, @Salesperson, @Discount, @Vat, @ItemsJson, @Notes, @TermsAndConditions);
END;
