using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GGMSNEWPROJECT.Migrations
{
    /// <inheritdoc />
    public partial class AddPurchaseDiscountFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DiscountType",
                table: "PurchaseOrders",
                type: "TEXT",
                nullable: false,
                defaultValue: "Amount");

            migrationBuilder.AddColumn<decimal>(
                name: "DiscountValue",
                table: "PurchaseOrders",
                type: "TEXT",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "Discount",
                table: "PurchaseEnquiries",
                type: "TEXT",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<string>(
                name: "DiscountType",
                table: "PurchaseEnquiries",
                type: "TEXT",
                nullable: false,
                defaultValue: "Percentage");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DiscountType",
                table: "PurchaseOrders");

            migrationBuilder.DropColumn(
                name: "DiscountValue",
                table: "PurchaseOrders");

            migrationBuilder.DropColumn(
                name: "Discount",
                table: "PurchaseEnquiries");

            migrationBuilder.DropColumn(
                name: "DiscountType",
                table: "PurchaseEnquiries");

        }
    }
}
