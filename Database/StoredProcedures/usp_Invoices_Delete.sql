CREATE OR ALTER PROCEDURE dbo.usp_Invoices_Delete
    @Id NVARCHAR(450)
AS
BEGIN
    SET NOCOUNT ON;

    DELETE FROM dbo.Invoices
    WHERE Id = @Id;
END;
