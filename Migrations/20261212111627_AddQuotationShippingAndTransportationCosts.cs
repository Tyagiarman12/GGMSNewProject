using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GGMSNEWPROJECT.Migrations
{
    /// <inheritdoc />
    public partial class AddQuotationShippingAndTransportationCosts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "ShippingCost",
                table: "Quotations",
                type: "TEXT",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "TransportationCost",
                table: "Quotations",
                type: "TEXT",
                nullable: false,
                defaultValue: 0m);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ShippingCost",
                table: "Quotations");

            migrationBuilder.DropColumn(
                name: "TransportationCost",
                table: "Quotations");
        }
    }
}
