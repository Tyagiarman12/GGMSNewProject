using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GGMSNEWPROJECT.Migrations
{
    /// <inheritdoc />
    public partial class AddInvoiceSalesType : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "SalesType",
                table: "Invoices",
                type: "TEXT",
                nullable: false,
                defaultValue: "Credit");

            migrationBuilder.UpdateData(
                table: "EmployeeTasks",
                keyColumn: "Id",
                keyValue: "TSK-1001",
                columns: new[] { "CreatedAt", "DueDate" },
                values: new object[] { new DateTime(2026, 12, 11, 9, 49, 51, 996, DateTimeKind.Utc).AddTicks(3820), new DateTime(2026, 12, 16, 9, 49, 51, 996, DateTimeKind.Utc).AddTicks(3830) });

            migrationBuilder.UpdateData(
                table: "EmployeeTasks",
                keyColumn: "Id",
                keyValue: "TSK-1002",
                columns: new[] { "CompletedAt", "CreatedAt", "DueDate" },
                values: new object[] { new DateTime(2026, 12, 13, 9, 49, 51, 996, DateTimeKind.Utc).AddTicks(3840), new DateTime(2026, 12, 9, 9, 49, 51, 996, DateTimeKind.Utc).AddTicks(3840), new DateTime(2026, 12, 13, 9, 49, 51, 996, DateTimeKind.Utc).AddTicks(3840) });

            migrationBuilder.UpdateData(
                table: "EmployeeTasks",
                keyColumn: "Id",
                keyValue: "TSK-1003",
                columns: new[] { "CreatedAt", "DueDate" },
                values: new object[] { new DateTime(2026, 12, 12, 9, 49, 51, 996, DateTimeKind.Utc).AddTicks(3850), new DateTime(2026, 12, 15, 9, 49, 51, 996, DateTimeKind.Utc).AddTicks(3850) });

            migrationBuilder.UpdateData(
                table: "EmployeeTasks",
                keyColumn: "Id",
                keyValue: "TSK-1004",
                columns: new[] { "CreatedAt", "DueDate" },
                values: new object[] { new DateTime(2026, 12, 13, 9, 49, 51, 996, DateTimeKind.Utc).AddTicks(3860), new DateTime(2026, 12, 17, 9, 49, 51, 996, DateTimeKind.Utc).AddTicks(3860) });

            migrationBuilder.UpdateData(
                table: "EmployeeTasks",
                keyColumn: "Id",
                keyValue: "TSK-1005",
                columns: new[] { "CreatedAt", "DueDate" },
                values: new object[] { new DateTime(2026, 12, 10, 9, 49, 51, 996, DateTimeKind.Utc).AddTicks(3870), new DateTime(2026, 12, 16, 9, 49, 51, 996, DateTimeKind.Utc).AddTicks(3870) });

            migrationBuilder.UpdateData(
                table: "EmployeeTasks",
                keyColumn: "Id",
                keyValue: "TSK-1006",
                columns: new[] { "CreatedAt", "DueDate" },
                values: new object[] { new DateTime(2026, 12, 13, 9, 49, 51, 996, DateTimeKind.Utc).AddTicks(3880), new DateTime(2026, 12, 18, 9, 49, 51, 996, DateTimeKind.Utc).AddTicks(3880) });

            migrationBuilder.UpdateData(
                table: "Invoices",
                keyColumn: "Id",
                keyValue: "INV-3028",
                column: "SalesType",
                value: "Credit");

            migrationBuilder.UpdateData(
                table: "Invoices",
                keyColumn: "Id",
                keyValue: "INV-3031",
                column: "SalesType",
                value: "Credit");

            migrationBuilder.UpdateData(
                table: "Invoices",
                keyColumn: "Id",
                keyValue: "INV-3036",
                column: "SalesType",
                value: "Credit");

            migrationBuilder.UpdateData(
                table: "TimelineEvents",
                keyColumn: "Id",
                keyValue: 1,
                column: "Timestamp",
                value: new DateTime(2026, 12, 13, 15, 19, 51, 996, DateTimeKind.Local).AddTicks(3620));

            migrationBuilder.UpdateData(
                table: "TimelineEvents",
                keyColumn: "Id",
                keyValue: 2,
                column: "Timestamp",
                value: new DateTime(2026, 12, 14, 3, 19, 51, 996, DateTimeKind.Local).AddTicks(3720));

            migrationBuilder.UpdateData(
                table: "TimelineEvents",
                keyColumn: "Id",
                keyValue: 3,
                column: "Timestamp",
                value: new DateTime(2026, 12, 14, 11, 19, 51, 996, DateTimeKind.Local).AddTicks(3730));

            migrationBuilder.UpdateData(
                table: "TimelineEvents",
                keyColumn: "Id",
                keyValue: 4,
                column: "Timestamp",
                value: new DateTime(2026, 12, 14, 14, 19, 51, 996, DateTimeKind.Local).AddTicks(3740));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: 1,
                column: "CreatedAt",
                value: new DateTime(2026, 12, 14, 15, 19, 51, 996, DateTimeKind.Local).AddTicks(3950));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: 2,
                column: "CreatedAt",
                value: new DateTime(2026, 12, 14, 15, 19, 51, 996, DateTimeKind.Local).AddTicks(3970));
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "SalesType",
                table: "Invoices");

            migrationBuilder.UpdateData(
                table: "EmployeeTasks",
                keyColumn: "Id",
                keyValue: "TSK-1001",
                columns: new[] { "CreatedAt", "DueDate" },
                values: new object[] { new DateTime(2026, 12, 10, 6, 20, 18, 918, DateTimeKind.Utc).AddTicks(9730), new DateTime(2026, 12, 15, 6, 20, 18, 918, DateTimeKind.Utc).AddTicks(9730) });

            migrationBuilder.UpdateData(
                table: "EmployeeTasks",
                keyColumn: "Id",
                keyValue: "TSK-1002",
                columns: new[] { "CompletedAt", "CreatedAt", "DueDate" },
                values: new object[] { new DateTime(2026, 12, 12, 6, 20, 18, 918, DateTimeKind.Utc).AddTicks(9750), new DateTime(2026, 12, 8, 6, 20, 18, 918, DateTimeKind.Utc).AddTicks(9750), new DateTime(2026, 12, 12, 6, 20, 18, 918, DateTimeKind.Utc).AddTicks(9750) });

            migrationBuilder.UpdateData(
                table: "EmployeeTasks",
                keyColumn: "Id",
                keyValue: "TSK-1003",
                columns: new[] { "CreatedAt", "DueDate" },
                values: new object[] { new DateTime(2026, 12, 11, 6, 20, 18, 918, DateTimeKind.Utc).AddTicks(9760), new DateTime(2026, 12, 14, 6, 20, 18, 918, DateTimeKind.Utc).AddTicks(9760) });

            migrationBuilder.UpdateData(
                table: "EmployeeTasks",
                keyColumn: "Id",
                keyValue: "TSK-1004",
                columns: new[] { "CreatedAt", "DueDate" },
                values: new object[] { new DateTime(2026, 12, 12, 6, 20, 18, 918, DateTimeKind.Utc).AddTicks(9770), new DateTime(2026, 12, 16, 6, 20, 18, 918, DateTimeKind.Utc).AddTicks(9780) });

            migrationBuilder.UpdateData(
                table: "EmployeeTasks",
                keyColumn: "Id",
                keyValue: "TSK-1005",
                columns: new[] { "CreatedAt", "DueDate" },
                values: new object[] { new DateTime(2026, 12, 9, 6, 20, 18, 918, DateTimeKind.Utc).AddTicks(9790), new DateTime(2026, 12, 15, 6, 20, 18, 918, DateTimeKind.Utc).AddTicks(9790) });

            migrationBuilder.UpdateData(
                table: "EmployeeTasks",
                keyColumn: "Id",
                keyValue: "TSK-1006",
                columns: new[] { "CreatedAt", "DueDate" },
                values: new object[] { new DateTime(2026, 12, 12, 6, 20, 18, 918, DateTimeKind.Utc).AddTicks(9800), new DateTime(2026, 12, 17, 6, 20, 18, 918, DateTimeKind.Utc).AddTicks(9800) });

            migrationBuilder.UpdateData(
                table: "TimelineEvents",
                keyColumn: "Id",
                keyValue: 1,
                column: "Timestamp",
                value: new DateTime(2026, 12, 12, 11, 50, 18, 918, DateTimeKind.Local).AddTicks(9450));

            migrationBuilder.UpdateData(
                table: "TimelineEvents",
                keyColumn: "Id",
                keyValue: 2,
                column: "Timestamp",
                value: new DateTime(2026, 12, 12, 23, 50, 18, 918, DateTimeKind.Local).AddTicks(9600));

            migrationBuilder.UpdateData(
                table: "TimelineEvents",
                keyColumn: "Id",
                keyValue: 3,
                column: "Timestamp",
                value: new DateTime(2026, 12, 13, 7, 50, 18, 918, DateTimeKind.Local).AddTicks(9610));

            migrationBuilder.UpdateData(
                table: "TimelineEvents",
                keyColumn: "Id",
                keyValue: 4,
                column: "Timestamp",
                value: new DateTime(2026, 12, 13, 10, 50, 18, 918, DateTimeKind.Local).AddTicks(9620));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: 1,
                column: "CreatedAt",
                value: new DateTime(2026, 12, 13, 11, 50, 18, 918, DateTimeKind.Local).AddTicks(9900));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: 2,
                column: "CreatedAt",
                value: new DateTime(2026, 12, 13, 11, 50, 18, 918, DateTimeKind.Local).AddTicks(9910));
        }
    }
}
