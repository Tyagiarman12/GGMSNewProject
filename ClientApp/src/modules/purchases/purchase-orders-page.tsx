"use client";

import { useState, useEffect } from "react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { SectionTitle, ConfirmDeleteModal } from "../../modules/shared/screen-kit";
import { Plus, Edit, Trash2, Printer, Loader2, ArrowRight, Package, Coins, Barcode, X, Check, Layers } from "lucide-react";
import type { Company } from "../../data/mock";
import type { PurchaseOrderRecord, ProductGroupItem, ProductItem, UomItem } from "../shared/domain";
import { apiFetch } from "../../lib/api";
import { money } from "../../lib/utils";
import { SearchableSelect, UniversalProductSearch } from "../../components/ui/universal-search";

export function PurchaseOrdersPage({
  activeCompany,
  initialEnquiryId,
  onClearInitialEnquiry
}: {
  activeCompany: Company;
  initialEnquiryId?: string;
  onClearInitialEnquiry?: () => void;
}) {
  const [orders, setOrders] = useState<PurchaseOrderRecord[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [productGroups, setProductGroups] = useState<ProductGroupItem[]>([]);
  const [uoms, setUoms] = useState<UomItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState<"list" | "form" | "detail">("list");
  const [search, setSearch] = useState("");

  const [editingOrder, setEditingOrder] = useState<PurchaseOrderRecord | null>(null);
  const [deletingOrder, setDeletingOrder] = useState<PurchaseOrderRecord | null>(null);
  const [printPo, setPrintPo] = useState<PurchaseOrderRecord | null>(null);

  const confirmDeleteOrder = () => {
    if (!deletingOrder) return;
    apiFetch(`api/PurchaseOrders/${deletingOrder.id}`, { method: "DELETE" })
      .then(() => {
        setOrders(prev => prev.filter(o => o.id !== deletingOrder.id));
        setDeletingOrder(null);
      })
      .catch((err) => {
        console.error("Error deleting Purchase Order:", err);
        alert(err.message || "Failed to delete Purchase Order.");
      });
  };
  const [poNo, setPoNo] = useState("");
  const [poDate, setPoDate] = useState(new Date().toISOString().split("T")[0]);
  const [vendorName, setVendorName] = useState("");
  const [vendorEmail, setVendorEmail] = useState("");
  const [purEnquiryNo, setPurEnquiryNo] = useState("");
  const [remarks, setRemarks] = useState("");
  const [termsConditions, setTermsConditions] = useState("");
  const [notes, setNotes] = useState("");
  const [discountAmount, setDiscountAmount] = useState("0.000");
  const [discountType, setDiscountType] = useState<"Percentage" | "Amount">("Amount");

  // Quick Add Supplier State
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [newSupplierId, setNewSupplierId] = useState("");
  const [newSupplierName, setNewSupplierName] = useState("");
  const [newSupplierCategory, setNewSupplierCategory] = useState("");
  const [newSupplierVatNumber, setNewSupplierVatNumber] = useState("");
  const [newSupplierEmail, setNewSupplierEmail] = useState("");
  const [newSupplierContactName, setNewSupplierContactName] = useState("");
  const [newSupplierPhone, setNewSupplierPhone] = useState("");
  const [newSupplierActiveOrders, setNewSupplierActiveOrders] = useState("0");
  const [newSupplierBillsDue, setNewSupplierBillsDue] = useState("0");
  const [newSupplierNotes, setNewSupplierNotes] = useState("");
  const [supplierError, setSupplierError] = useState("");
  const [submittingSupplier, setSubmittingSupplier] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [newProductName, setNewProductName] = useState("");
  const [newProductBarcode, setNewProductBarcode] = useState("");
  const [newProductGroupId, setNewProductGroupId] = useState("");
  const [newProductUom, setNewProductUom] = useState("");
  const [newProductBuyPrice, setNewProductBuyPrice] = useState("");
  const [newProductSellPrice, setNewProductSellPrice] = useState("");
  const [newProductStock, setNewProductStock] = useState("");
  const [quickProductError, setQuickProductError] = useState("");
  const [quickProductSubmitting, setQuickProductSubmitting] = useState(false);
  const [isQuickGroupModalOpen, setIsQuickGroupModalOpen] = useState(false);
  const [quickGroupName, setQuickGroupName] = useState("");
  const [quickGroupVatPercentage, setQuickGroupVatPercentage] = useState("5");
  const [quickGroupError, setQuickGroupError] = useState("");
  const [quickGroupSubmitting, setQuickGroupSubmitting] = useState(false);

  const openQuickAddSupplier = () => {
    setNewSupplierId("");
    setNewSupplierName("");
    setNewSupplierCategory("");
    setNewSupplierVatNumber("");
    setNewSupplierEmail("");
    setNewSupplierContactName("");
    setNewSupplierPhone("");
    setNewSupplierActiveOrders("0");
    setNewSupplierBillsDue("0");
    setNewSupplierNotes("");
    setSupplierError("");
    setIsSupplierModalOpen(true);
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setSupplierError("");
    if (!newSupplierId.trim() || !newSupplierName.trim()) {
      setSupplierError("Supplier ID and Name are required.");
      return;
    }
    setSubmittingSupplier(true);
    try {
      const createdSupplier = await apiFetch<any>("api/Suppliers", {
        method: "POST",
        body: JSON.stringify({
          id: newSupplierId.trim(),
          name: newSupplierName.trim(),
          companyId: activeCompany.id,
          category: newSupplierCategory.trim(),
          vatNumber: newSupplierVatNumber.trim(),
          email: newSupplierEmail.trim(),
          contactPersonName: newSupplierContactName.trim(),
          contactPersonNumber: newSupplierPhone.trim(),
          activeOrders: Number.parseInt(newSupplierActiveOrders, 10) || 0,
          billsDue: Number.parseInt(newSupplierBillsDue, 10) || 0,
          notes: newSupplierNotes.trim()
        })
      });

      setSuppliers((currentSuppliers) => [
        createdSupplier,
        ...currentSuppliers.filter((supplier) => supplier.id !== createdSupplier.id)
      ]);
      setVendorName(createdSupplier.name);
      setVendorEmail(createdSupplier.email || "");
      setIsSupplierModalOpen(false);
    } catch (err: any) {
      console.error("Error creating supplier from Purchase Order:", err);
      setSupplierError(err?.message || "Failed to add supplier.");
    } finally {
      setSubmittingSupplier(false);
    }
  };

  const openQuickProductModal = () => {
    setNewProductName("");
    setNewProductBarcode("");
    setNewProductGroupId("");
    setNewProductUom("");
    setNewProductBuyPrice("");
    setNewProductSellPrice("");
    setNewProductStock("");
    setQuickProductError("");
    setIsProductModalOpen(true);
  };

  // Grid line picker state
  const [pickerBarcode, setPickerBarcode] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [pickerQty, setPickerQty] = useState("1");
  const [pickerUom, setPickerUom] = useState("pcs");
  const [pickerRate, setPickerRate] = useState("0.000");
  const [pickerVatPercent, setPickerVatPercent] = useState("5.000");
  const [pickerSalesRate, setPickerSalesRate] = useState("0.000");

  const [editingLineIdx, setEditingLineIdx] = useState<number | null>(null);

  interface POLine {
    slNo: number;
    barcode: string;
    description: string;
    qty: number;
    uom: string;
    rate: number;
    amount: number;
    vatPercent: number;
    vatRate: number;
    vatAmt: number;
    grossRate: number;
    grossAmt: number;
    salesRate: number;
  }
  const [poLines, setPoLines] = useState<POLine[]>([]);

  const fetchOrders = () => {
    setLoading(true);
    apiFetch<PurchaseOrderRecord[]>(`api/PurchaseOrders?companyId=${activeCompany.id}&search=${search}`)
      .then((data) => {
        setOrders(data || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error loading Purchase Orders:", err);
        setLoading(false);
      });
  };

  const fetchMasterData = () => {
    apiFetch<any[]>(`api/Suppliers?companyId=${activeCompany.id}`)
      .then((data) => setSuppliers(data || []))
      .catch((err) => console.error(err));

    apiFetch<ProductItem[]>(`api/Products?companyId=${activeCompany.id}`)
      .then((data) => setProducts(data || []))
      .catch((err) => console.error(err));

    apiFetch<ProductGroupItem[]>(`api/ProductGroups?companyId=${activeCompany.id}`)
      .then((data) => setProductGroups(data || []))
      .catch((err) => console.error(err));

    apiFetch<UomItem[]>(`api/Uoms?companyId=${activeCompany.id}`)
      .then((data) => setUoms(data || []))
      .catch((err) => console.error(err));
  };

  useEffect(() => {
    fetchOrders();
  }, [activeCompany.id, search]);

  useEffect(() => {
    fetchMasterData();
  }, [activeCompany.id]);

  // Convert Purchase Enquiry automatically if initialEnquiryId passed
  useEffect(() => {
    if (initialEnquiryId) {
      handleConvertFromEnquiry(initialEnquiryId);
    }
  }, [initialEnquiryId]);

  const handleConvertFromEnquiry = (enquiryId: string) => {
    setLoading(true);
    apiFetch<PurchaseOrderRecord>(`api/PurchaseOrders/convert-enquiry/${enquiryId}`, {
      method: "POST"
    })
      .then((newPo) => {
        fetchOrders();
        openEditOrder(newPo);
        if (onClearInitialEnquiry) onClearInitialEnquiry();
        alert(`Successfully converted Purchase Enquiry ${enquiryId} to Purchase Order ${newPo.purchaseOrderNo}!`);
      })
      .catch((err) => {
        console.error("Error converting enquiry:", err);
        alert(err.message || "Failed to convert Purchase Enquiry.");
        setLoading(false);
      });
  };

  const openNewOrder = () => {
    setEditingOrder(null);
    setPoNo(`PO1_${orders.length + 1}`);
    setPoDate(new Date().toISOString().split("T")[0]);
    setVendorName(suppliers[0]?.name || "");
    setVendorEmail(suppliers[0]?.email || "");
    setPurEnquiryNo("");
    setRemarks("");
    setTermsConditions("Payment within 30 days. Delivery at site.");
    setNotes("Standard purchase order terms.");
    setDiscountAmount("0.000");
    setDiscountType("Amount");
    setPoLines([]);
    setViewMode("form");
  };

  const openEditOrder = (order: PurchaseOrderRecord) => {
    setEditingOrder(order);
    setPoNo(order.purchaseOrderNo);
    setPoDate(order.orderDate || new Date().toISOString().split("T")[0]);
    setVendorName(order.supplierName || "");
    setVendorEmail(order.supplierEmail || "");
    setPurEnquiryNo(order.purchaseEnquiryId || "");
    setRemarks(order.remarks || "");
    setTermsConditions(order.termsAndConditions || "");
    setNotes(order.notes || "");
    const savedDiscountType = order.discountType === "Percentage" ? "Percentage" : "Amount";
    setDiscountType(savedDiscountType);
    setDiscountAmount(String(
      savedDiscountType === "Percentage"
        ? order.discountValue ?? 0
        : order.discountValue || order.discountAmount || 0
    ));

    try {
      const parsedItems = JSON.parse(order.itemsJson || "[]");
      if (Array.isArray(parsedItems)) {
        const lines: POLine[] = parsedItems.map((item: any, idx: number) => {
          const qty = parseFloat(item.quantity || item.qty) || 1;
          const rate = parseFloat(item.unitPrice || item.rate) || 0;
          const amt = qty * rate;
          const parsedVatPct = Number.parseFloat(item.vatPercent);
          const vatPct = Number.isFinite(parsedVatPct) ? parsedVatPct : 5.0;
          const vatRate = rate * (vatPct / 100);
          const vatAmt = amt * (vatPct / 100);
          const grossRate = rate + vatRate;
          const grossAmt = amt + vatAmt;
          return {
            slNo: idx + 1,
            barcode: item.barcode || item.productId || "",
            description: item.description || item.itemName || "",
            qty,
            uom: item.uom || "pcs",
            rate,
            amount: amt,
            vatPercent: vatPct,
            vatRate,
            vatAmt,
            grossRate,
            grossAmt,
            salesRate: parseFloat(item.salesRate) || 0
          };
        });
        setPoLines(lines);
      }
    } catch (e) {
      console.error(e);
      setPoLines([]);
    }

    setViewMode("form");
  };

  const handleProductChange = (pId: string) => {
    setSelectedProductId(pId);
    const prod = products.find(p => p.id === pId);
    if (prod) {
      setPickerBarcode(prod.barcode || prod.id);
      setPickerRate(prod.buyPrice.toFixed(3));
      setPickerSalesRate(prod.sellPrice.toFixed(3));
      setPickerUom(prod.uom || "pcs");
      setPickerVatPercent((prod.vatRate * 100).toFixed(3));
    } else {
      setPickerBarcode("");
      setPickerRate("0.000");
      setPickerSalesRate("0.000");
      setPickerVatPercent("5.000");
    }
  };

  const handleQuickAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickProductError("");
    if (!newProductName.trim() || !newProductBarcode.trim() || !newProductGroupId || !newProductUom) {
      setQuickProductError("Product name, barcode, product group, and UOM are required.");
      return;
    }

    const group = productGroups.find((item) => String(item.id) === newProductGroupId);
    setQuickProductSubmitting(true);
    try {
      const createdProduct = await apiFetch<ProductItem>("api/Products", {
        method: "POST",
        body: JSON.stringify({
          companyId: activeCompany.id,
          id: newProductBarcode.trim(),
          barcode: newProductBarcode.trim(),
          name: newProductName.trim(),
          productGroupId: newProductGroupId,
          category: group?.name || "General",
          uom: newProductUom,
          buyPrice: Number(newProductBuyPrice) || 0,
          sellPrice: Number(newProductSellPrice) || 0,
          vatRate: group ? group.vatPercentage / 100 : 0,
          stock: Number.parseInt(newProductStock, 10) || 0,
          minStock: 5,
          type: "Product"
        })
      });

      setProducts((currentProducts) => [
        createdProduct,
        ...currentProducts.filter((product) => product.id !== createdProduct.id)
      ]);
      setSelectedProductId(createdProduct.id);
      setPickerBarcode(createdProduct.barcode || createdProduct.id);
      setPickerRate(String(createdProduct.buyPrice || 0));
      setPickerSalesRate(String(createdProduct.sellPrice || 0));
      setPickerUom(createdProduct.uom || newProductUom);
      setPickerVatPercent(((createdProduct.vatRate || 0) * 100).toFixed(3));
      setIsProductModalOpen(false);
    } catch (err: any) {
      console.error("Error adding product from Purchase Order:", err);
      setQuickProductError(err?.message || "Failed to add product.");
    } finally {
      setQuickProductSubmitting(false);
    }
  };

  const handleQuickAddProductGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickGroupName.trim()) {
      setQuickGroupError("Product Group Name is required.");
      return;
    }

    setQuickGroupSubmitting(true);
    setQuickGroupError("");
    try {
      const newGroup = await apiFetch<ProductGroupItem>("api/ProductGroups", {
        method: "POST",
        body: JSON.stringify({
          name: quickGroupName.trim(),
          vatPercentage: Number(quickGroupVatPercentage),
          companyId: activeCompany.id
        })
      });
      setProductGroups((groups) => [newGroup, ...groups.filter((group) => group.id !== newGroup.id)]);
      setNewProductGroupId(String(newGroup.id));
      setIsQuickGroupModalOpen(false);
    } catch (err: any) {
      console.error("Error creating Product Group from Purchase Order:", err);
      setQuickGroupError(err?.message || "Failed to create Product Group.");
    } finally {
      setQuickGroupSubmitting(false);
    }
  };

  // Line computations
  const qNum = parseFloat(pickerQty) || 0;
  const rNum = parseFloat(pickerRate) || 0;
  const vPctNum = parseFloat(pickerVatPercent) || 0;
  const sRateNum = parseFloat(pickerSalesRate) || 0;

  const derivedAmt = qNum * rNum;
  const derivedVatRate = rNum * (vPctNum / 100);
  const derivedVatAmt = derivedAmt * (vPctNum / 100);
  const derivedGrossRate = rNum + derivedVatRate;
  const derivedGrossAmt = derivedAmt + derivedVatAmt;

  const handleAddOrUpdateLine = () => {
    if (!selectedProductId && !pickerBarcode) return;
    const prod = products.find(p => p.id === selectedProductId);
    const desc = prod ? prod.name : "Custom Item";

    const newLine: POLine = {
      slNo: editingLineIdx !== null ? editingLineIdx + 1 : poLines.length + 1,
      barcode: pickerBarcode || (prod ? prod.barcode || prod.id : ""),
      description: desc,
      qty: qNum,
      uom: pickerUom,
      rate: rNum,
      amount: derivedAmt,
      vatPercent: vPctNum,
      vatRate: derivedVatRate,
      vatAmt: derivedVatAmt,
      grossRate: derivedGrossRate,
      grossAmt: derivedGrossAmt,
      salesRate: sRateNum
    };

    if (editingLineIdx !== null) {
      const updated = [...poLines];
      updated[editingLineIdx] = newLine;
      setPoLines(updated);
      setEditingLineIdx(null);
    } else {
      setPoLines(prev => [...prev, newLine]);
    }

    // Reset picker
    setPickerBarcode("");
    setSelectedProductId("");
    setPickerQty("1");
    setPickerRate("0.000");
    setPickerSalesRate("0.000");
  };

  const handleRemoveLine = (idx: number) => {
    setPoLines(prev => prev.filter((_, i) => i !== idx).map((l, i) => ({ ...l, slNo: i + 1 })));
  };

  const handleEditLine = (idx: number) => {
    const l = poLines[idx];
    setEditingLineIdx(idx);
    setPickerBarcode(l.barcode);
    const prod = products.find(p => p.barcode === l.barcode || p.name === l.description);
    if (prod) setSelectedProductId(prod.id);
    setPickerQty(String(l.qty));
    setPickerUom(l.uom);
    setPickerRate(l.rate.toFixed(3));
    setPickerVatPercent(l.vatPercent.toFixed(3));
    setPickerSalesRate(l.salesRate.toFixed(3));
  };

  // Totals
  const totalQty = poLines.reduce((sum, l) => sum + l.qty, 0);
  const totalAmount = poLines.reduce((sum, l) => sum + l.amount, 0);
  const totalVatAmt = poLines.reduce((sum, l) => sum + l.vatAmt, 0);
  const totalGrossAmt = poLines.reduce((sum, l) => sum + l.grossAmt, 0);

  const discountValue = Math.max(parseFloat(discountAmount) || 0, 0);
  const requestedDiscount = discountType === "Percentage"
    ? totalAmount * discountValue / 100
    : discountValue;
  const discountVal = Math.min(requestedDiscount, totalAmount);
  const taxableAmount = totalAmount - discountVal;
  const discountRatio = totalAmount > 0 ? taxableAmount / totalAmount : 0;
  const discountedVatAmt = totalVatAmt * discountRatio;
  const netAmount = taxableAmount + discountedVatAmt;

  const handleSavePO = () => {
    if (!vendorName) {
      alert("Please select a Vendor.");
      return;
    }
    if (poLines.length === 0) {
      alert("Please add at least one line item to the Purchase Order.");
      return;
    }

    const payload = {
      purchaseOrderNo: poNo,
      purchaseEnquiryId: purEnquiryNo,
      supplierName: vendorName,
      supplierEmail: vendorEmail,
      orderDate: poDate,
      remarks,
      itemsJson: JSON.stringify(
        poLines.map(l => ({
          barcode: l.barcode,
          itemName: l.description,
          description: l.description,
          quantity: l.qty,
          qty: l.qty,
          uom: l.uom,
          unitPrice: l.rate,
          rate: l.rate,
          amount: l.amount,
          vatPercent: l.vatPercent,
          vatRate: l.vatRate,
          vatAmt: l.vatAmt,
          grossRate: l.grossRate,
          grossAmt: l.grossAmt,
          salesRate: l.salesRate
        }))
      ),
      totalAmount,
      vatAmount: discountedVatAmt,
      grossAmount: totalGrossAmt,
      discountAmount: discountVal,
      discountValue,
      discountType,
      netAmount,
      termsAndConditions: termsConditions,
      notes,
      status: "Issued",
      companyId: activeCompany.id
    };

    if (editingOrder) {
      apiFetch(`api/PurchaseOrders/${editingOrder.id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      })
        .then(() => {
          fetchOrders();
          setViewMode("list");
          setEditingOrder(null);
          alert(`Purchase Order ${poNo} updated successfully!`);
        })
        .catch((err) => {
          console.error(err);
          alert("Error updating Purchase Order.");
        });
    } else {
      apiFetch("api/PurchaseOrders", {
        method: "POST",
        body: JSON.stringify(payload)
      })
        .then(() => {
          fetchOrders();
          setViewMode("list");
          alert(`Purchase Order ${poNo} saved successfully!`);
        })
        .catch((err) => {
          console.error(err);
          alert("Error saving Purchase Order.");
        });
    }
  };

  return (
    <div className="space-y-6">
      {viewMode === "list" && (
        <>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <SectionTitle
              title="Purchase Orders"
              subtitle="Generate, view, and process vendor purchase orders linked to approved procurement enquiries."
            />
            <Button
              variant="primary"
              onClick={openNewOrder}
              className="h-10 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/10 px-5 active:scale-98 transition"
            >
              <Plus className="h-4 w-4" /> Create Purchase Order
            </Button>
          </div>

          {/* Search container */}
          <div className="flex justify-between items-center gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm shadow-slate-200/50">
            <div className="flex-1 max-w-sm">
              <input
                type="text"
                placeholder="Search PO number, vendor, RFQ ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-950 placeholder-slate-400 outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white transition"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex h-72 items-center justify-center bg-white rounded-2xl border border-slate-100 shadow-sm shadow-slate-200/50">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
          ) : (
            <Card className="border-slate-200/80 shadow-md shadow-slate-200/50 overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500"></div>
              <CardHeader className="bg-white border-b border-slate-100 py-4 flex flex-row justify-between items-center">
                <div>
                  <CardTitle className="text-base font-bold text-slate-800">PO Register</CardTitle>
                  <p className="text-xs text-slate-500 mt-0.5">Procurement orders sent to suppliers and vendors</p>
                </div>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[1000px]">
                  <thead>
                    <tr className="bg-slate-200/80 border-b border-slate-300 text-[10px] font-extrabold uppercase text-slate-800 tracking-wider">
                      <th className="p-3.5 w-24 text-center">PO ID</th>
                      <th className="p-3.5 w-32">Linked RFQ</th>
                      <th className="p-3.5">Vendor / Supplier</th>
                      <th className="p-3.5">Remarks</th>
                      <th className="p-3.5 text-right">Amount</th>
                      <th className="p-3.5 text-right">VAT</th>
                      <th className="p-3.5 text-right">Net Total</th>
                      <th className="p-3.5 w-24 text-center">Status</th>
                      <th className="p-3.5 w-28">Date</th>
                      <th className="p-3.5 w-48 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs divide-y divide-slate-100 font-semibold">
                    {orders.map((po) => (
                      <tr key={po.id} className="hover:bg-slate-200/60 transition duration-150">
                        <td className="p-3.5 font-mono font-bold text-blue-700 text-center">{po.purchaseOrderNo}</td>
                        <td className="p-3.5">
                          {po.purchaseEnquiryId ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                              <ArrowRight className="h-3 w-3" /> {po.purchaseEnquiryId}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Direct PO</span>
                          )}
                        </td>
                        <td className="p-3.5 font-bold text-slate-900">{po.supplierName}</td>
                        <td className="p-3.5 text-slate-600 font-medium">{po.remarks || "No remarks"}</td>
                        <td className="p-3.5 font-mono text-right font-bold text-slate-800">{money(po.totalAmount, activeCompany.currency)}</td>
                        <td className="p-3.5 font-mono text-right text-slate-500 font-semibold">{money(po.vatAmount, activeCompany.currency)}</td>
                        <td className="p-3.5 font-mono text-right text-slate-950 font-black">{money(po.netAmount, activeCompany.currency)}</td>
                        <td className="p-3.5 text-center">
                          <Badge variant="success" className="font-bold text-[10px] px-2 py-0.5 rounded">
                            {po.status || "Issued"}
                          </Badge>
                        </td>
                        <td className="p-3.5 font-semibold text-slate-500">{po.orderDate}</td>
                        <td className="p-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPrintPo(po)}
                              className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 hover:border-slate-300 flex items-center justify-center transition active:scale-95 shadow-2xs"
                              title="Print Purchase Order Sheet"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditOrder(po)}
                              className="h-8 w-8 rounded-lg border border-blue-200 bg-blue-50/60 text-blue-600 hover:bg-blue-100 hover:text-blue-800 hover:border-blue-300 flex items-center justify-center transition active:scale-95 shadow-2xs"
                              title="Edit Purchase Order"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingOrder(po)}
                              className="h-8 w-8 rounded-lg border border-rose-200 bg-rose-50/60 text-rose-600 hover:bg-rose-100 hover:text-rose-800 hover:border-rose-300 flex items-center justify-center transition active:scale-95 shadow-2xs"
                              title="Delete Purchase Order"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {orders.length === 0 && (
                      <tr>
                        <td colSpan={10} className="p-12 text-center text-slate-400 font-medium">
                          No Purchase Orders registered yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* --- PURCHASE ORDER FORM (MATCHING ENQUIRY DESIGN LAYOUT) --- */}
      {viewMode === "form" && (
        <div className="space-y-6">
          {/* Header Parameters Card */}
          <Card className="border-slate-200/80 shadow-md shadow-slate-200/40 overflow-visible">
            <div className="h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500"></div>
            <CardHeader className="bg-white border-b border-slate-100 py-4 flex flex-row justify-between items-center">
              <div>
                <CardTitle className="text-lg font-black text-slate-900 uppercase">
                  {editingOrder ? `Edit Purchase Order: ${editingOrder.purchaseOrderNo}` : "Construct Purchase Order"}
                </CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">Define PO header parameters, vendor info, line items, and terms</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setViewMode("list")}
                  className="h-10 rounded-xl font-bold text-xs px-4"
                >
                  Back to PO List
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleSavePO}
                  className="h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/10 px-5 active:scale-98 transition"
                >
                  <Check className="h-4 w-4" /> Save Purchase Order
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="grid gap-4 sm:grid-cols-4">
                {/* Vendor select */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Vendor / Supplier *</label>
                    <button
                      type="button"
                      onClick={openQuickAddSupplier}
                      className="text-[10px] font-black text-blue-600 hover:text-blue-700 uppercase tracking-wider flex items-center gap-0.5"
                    >
                      <Plus className="h-3 w-3" /> Quick Add
                    </button>
                  </div>
                  <SearchableSelect
                    value={vendorName}
                    onChange={(e) => {
                      setVendorName(e);
                      const sup = suppliers.find(s => s.name === e);
                      setVendorEmail(sup?.email || "");
                    }}
                    ariaLabel="Purchase Order supplier"
                    placeholder="Search supplier by name, ID, or contact..."
                    className="mt-1.5"
                    allowClear
                    options={suppliers.map((supplier) => ({
                      value: supplier.name,
                      label: supplier.name,
                      searchText: [
                        supplier.id,
                        supplier.category,
                        supplier.email,
                        supplier.contactPersonName,
                        supplier.contactPersonNumber
                      ].filter(Boolean).join(" ")
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Purchase Order No</label>
                  <input
                    type="text"
                    value={poNo}
                    onChange={(e) => setPoNo(e.target.value)}
                    className="mt-1.5 block w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-950 font-mono font-bold outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Purchase Order Date</label>
                  <input
                    type="date"
                    value={poDate}
                    onChange={(e) => setPoDate(e.target.value)}
                    className="mt-1.5 block w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-950 font-mono font-semibold outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Vendor Email</label>
                  <input
                    type="email"
                    placeholder="e.g. vendor@supplier.com"
                    value={vendorEmail}
                    onChange={(e) => setVendorEmail(e.target.value)}
                    className="mt-1.5 block w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-950 placeholder-slate-400 font-semibold outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 transition"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Pur Quotation No / Linked RFQ</label>
                  <input
                    type="text"
                    placeholder="e.g. PE-OM-1001"
                    value={purEnquiryNo}
                    onChange={(e) => setPurEnquiryNo(e.target.value)}
                    className="mt-1.5 block w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-950 font-mono font-semibold outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Remarks / Order Details</label>
                  <input
                    type="text"
                    placeholder="Additional order specifications or instructions..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="mt-1.5 block w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-950 placeholder-slate-400 font-semibold outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 transition"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Builder area: split line-builder and live stock summary */}
          <div className="grid gap-6 lg:grid-cols-3 items-start">
            {/* Line items builder card */}
            <Card className="relative lg:col-span-2 border-slate-200/80 shadow-md shadow-slate-200/40 overflow-visible">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3.5">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Package className="h-4 w-4 text-slate-400" /> Purchase Order Line Items Builder
                </CardTitle>
                <p className="mt-1 text-[10px] text-slate-500">Line amounts are before order discount; final VAT is recalculated after the discount.</p>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Select Product / Description</label>
                      <button
                        type="button"
                        onClick={openQuickProductModal}
                        className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-blue-600 hover:text-blue-700"
                      >
                        <Plus className="h-3 w-3" /> Quick Add Product
                      </button>
                    </div>
                    <UniversalProductSearch
                      products={products}
                      selectedProductId={selectedProductId}
                      onSelectProduct={(product) => handleProductChange(product?.id || "")}
                      placeholder="Search product by name, code, or category..."
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Barcode / Item Code</label>
                    <UniversalProductSearch
                      products={products}
                      selectedProductId={selectedProductId}
                      onSelectProduct={(product) => handleProductChange(product?.id || "")}
                      placeholder="Search or scan barcode..."
                      displayProductAs="barcode"
                      selectExactMatchOnEnter
                      className="mt-1.5"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Quantity</label>
                    <input
                      type="number"
                      min="1"
                      value={pickerQty}
                      onChange={(e) => setPickerQty(e.target.value)}
                      className="mt-1.5 block w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-950 font-mono font-bold outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 transition text-right"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-5 items-end">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">UOM</label>
                    <select
                      value={pickerUom}
                      onChange={(e) => setPickerUom(e.target.value)}
                      className="mt-1.5 block w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-950 font-semibold outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 transition"
                    >
                      {uoms.map(u => (
                        <option key={u.id} value={u.name}>{u.name}</option>
                      ))}
                      {uoms.length === 0 && <option value="pcs">pcs</option>}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Buying Rate (Rate)</label>
                    <input
                      type="number"
                      step="0.001"
                      placeholder="0.000"
                      value={pickerRate}
                      onChange={(e) => setPickerRate(e.target.value)}
                      className="mt-1.5 block w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-950 font-mono font-bold outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 transition text-right"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">VAT %</label>
                    <input
                      type="number"
                      step="0.001"
                      value={pickerVatPercent}
                      onChange={(e) => setPickerVatPercent(e.target.value)}
                      className="mt-1.5 block w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-950 font-mono font-bold outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 transition text-right"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Sales Rate</label>
                    <input
                      type="number"
                      step="0.001"
                      value={pickerSalesRate}
                      onChange={(e) => setPickerSalesRate(e.target.value)}
                      className="mt-1.5 block w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-950 font-mono font-bold outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 transition text-right"
                    />
                  </div>

                  <Button
                    type="button"
                    variant="primary"
                    onClick={handleAddOrUpdateLine}
                    className="h-10 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/10 active:scale-98 transition"
                  >
                    <Plus className="h-4 w-4" /> {editingLineIdx !== null ? "Update Line" : "Add Line Item"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Live calculation sidebar */}
            <Card className="border-slate-200/80 shadow-md shadow-slate-200/40 overflow-hidden">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3.5">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Coins className="h-4 w-4 text-slate-400" /> Item Pricing Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                {selectedProductId ? (
                  <div className="space-y-3.5 text-xs font-semibold">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                      <span className="font-extrabold text-slate-400 uppercase text-[9px] tracking-wider">Stock On Hand</span>
                      <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded text-[10px]">
                        {products.find(p => p.id === selectedProductId)?.stock || 0} units
                      </span>
                    </div>
                    <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                      <span className="font-extrabold text-slate-400 uppercase text-[9px] tracking-wider">Unit Buying Cost</span>
                      <span className="font-mono font-bold text-slate-800">
                        {derivedGrossRate.toFixed(3)} OMR
                      </span>
                    </div>
                    <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                      <span className="font-extrabold text-slate-400 uppercase text-[9px] tracking-wider">Line Gross Amount</span>
                      <span className="font-mono font-bold text-blue-600">
                        {derivedGrossAmt.toFixed(3)} OMR
                      </span>
                    </div>
                    <div className="bg-blue-50/40 border border-blue-100/50 p-2.5 rounded-xl text-[10px] text-blue-800 leading-relaxed font-semibold">
                      Calculates line total with {pickerVatPercent}% VAT included. Verify vendor pricing before saving order.
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-6 text-slate-400 text-center space-y-2">
                    <Package className="h-8 w-8 text-slate-300 stroke-1" />
                    <p className="text-[10px] font-semibold tracking-wide">Select a product to view stock and pricing projections.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Added PO lines table */}
          <Card className="border-slate-200/80 shadow-md shadow-slate-200/40 overflow-hidden">
            <CardHeader className="bg-white border-b border-slate-100 py-3.5 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold text-slate-800">Purchase Order Lines Table</CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">Line amounts are pre-discount; final VAT is calculated after the order discount.</p>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[1000px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-700 tracking-wider">
                    <th className="p-3.5 w-12 text-center">SlNo</th>
                    <th className="p-3.5 w-28">BarCode</th>
                    <th className="p-3.5">Description</th>
                    <th className="p-3.5 w-20 text-right">Qty</th>
                    <th className="p-3.5 w-16 text-center">UOM</th>
                    <th className="p-3.5 w-24 text-right">Rate</th>
                    <th className="p-3.5 w-28 text-right">Amount</th>
                    <th className="p-3.5 w-16 text-right">VAT %</th>
                    <th className="p-3.5 w-20 text-right">VAT Rate</th>
                    <th className="p-3.5 w-24 text-right">VAT Amt</th>
                    <th className="p-3.5 w-24 text-right">Gross Rate</th>
                    <th className="p-3.5 w-28 text-right">Gross Amt</th>
                    <th className="p-3.5 w-24 text-right">Sales Rate</th>
                    <th className="p-3.5 w-20 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-slate-100 font-semibold">
                  {poLines.map((line, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/30 transition duration-100">
                      <td className="p-3.5 text-center font-bold text-slate-500">{line.slNo}</td>
                      <td className="p-3.5 font-mono text-slate-600">{line.barcode}</td>
                      <td className="p-3.5 font-bold text-slate-900 uppercase">{line.description}</td>
                      <td className="p-3.5 font-mono text-right font-bold text-slate-800">{line.qty}</td>
                      <td className="p-3.5 text-center">
                        <Badge variant="default" className="bg-slate-200/50 text-slate-700 font-bold px-2 py-0.5 rounded text-[10px]">
                          {line.uom}
                        </Badge>
                      </td>
                      <td className="p-3.5 font-mono text-right text-slate-600">{line.rate.toFixed(3)}</td>
                      <td className="p-3.5 font-mono text-right font-bold text-slate-800">{line.amount.toFixed(3)}</td>
                      <td className="p-3.5 font-mono text-right text-slate-500">{line.vatPercent.toFixed(1)}%</td>
                      <td className="p-3.5 font-mono text-right text-slate-600">{line.vatRate.toFixed(3)}</td>
                      <td className="p-3.5 font-mono text-right text-slate-600">{line.vatAmt.toFixed(3)}</td>
                      <td className="p-3.5 font-mono text-right text-slate-700">{line.grossRate.toFixed(3)}</td>
                      <td className="p-3.5 font-mono text-right font-black text-slate-950">{line.grossAmt.toFixed(3)}</td>
                      <td className="p-3.5 font-mono text-right text-slate-600">{line.salesRate.toFixed(3)}</td>
                      <td className="p-3.5 text-center">
                        <div className="flex justify-center items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEditLine(idx)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition active:scale-90"
                            title="Edit line"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(idx)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 border border-transparent hover:border-red-100 transition active:scale-90"
                            title="Delete line"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {poLines.length === 0 && (
                    <tr>
                      <td colSpan={14} className="p-12 text-center text-slate-400 font-medium">
                        No products added to this purchase order. Select a product and click "Add Line Item" above.
                      </td>
                    </tr>
                  )}
                  {poLines.length > 0 && (
                    <tr className="bg-slate-50 font-bold text-slate-800 border-t-2 border-slate-200">
                      <td colSpan={3} className="p-3.5 text-right uppercase tracking-wider text-slate-500 text-[10px]">Total:</td>
                      <td className="p-3.5 text-right font-mono font-black text-slate-900">{totalQty}</td>
                      <td colSpan={2}></td>
                      <td className="p-3.5 text-right font-mono text-slate-900">{totalAmount.toFixed(3)}</td>
                      <td colSpan={2}></td>
                      <td className="p-3.5 text-right font-mono text-slate-900">{totalVatAmt.toFixed(3)}</td>
                      <td></td>
                      <td className="p-3.5 text-right font-mono font-black text-slate-950">{totalGrossAmt.toFixed(3)}</td>
                      <td colSpan={2}></td>
                    </tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Pricing statement fields and Action Buttons */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="border-slate-200/80 shadow-md shadow-slate-200/40 p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Terms & Conditions</label>
                <textarea
                  rows={2}
                  placeholder="Payment within 30 days. Standard delivery terms..."
                  value={termsConditions}
                  onChange={(e) => setTermsConditions(e.target.value)}
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-950 font-semibold outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 transition"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Notes</label>
                <textarea
                  rows={2}
                  placeholder="Additional order instructions or notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-950 font-semibold outline-none hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 transition"
                />
              </div>
            </Card>

            <div className="space-y-4">
              <Card className="border-slate-200/80 shadow-md shadow-slate-200/40 p-5 space-y-3 font-semibold text-xs text-slate-600 bg-slate-50/50">
                <div className="flex justify-between items-center text-slate-500">
                  <span>Subtotal before discount:</span>
                  <span className="font-mono text-slate-800 font-bold text-sm">
                    {totalAmount.toFixed(3)} {activeCompany.currency}
                  </span>
                </div>
                <section className="space-y-3 rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50/70 p-3.5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="block text-xs font-bold text-slate-800">Discount</span>
                      <span className="mt-0.5 block text-[10px] text-slate-500">Discount is deducted before VAT is calculated.</span>
                    </div>
                    <span className="rounded-full bg-rose-50 px-2.5 py-1 font-mono text-[10px] font-bold text-rose-600">
                      -{discountVal.toFixed(3)} {activeCompany.currency}
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
                      {(["Percentage", "Amount"] as const).map((type) => (
                        <button
                          key={type}
                          type="button"
                          aria-pressed={discountType === type}
                          onClick={() => setDiscountType(type)}
                          className={`rounded-lg px-2 py-2 text-[10px] font-bold transition ${
                            discountType === type
                              ? "bg-white text-blue-700 shadow-sm"
                              : "text-slate-500 hover:text-slate-800"
                          }`}
                        >
                          {type === "Percentage" ? "Percentage (%)" : "Flat amount"}
                        </button>
                      ))}
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max={discountType === "Percentage" ? 100 : totalAmount}
                        step={discountType === "Percentage" ? "0.1" : "0.001"}
                        placeholder={discountType === "Percentage" ? "0.0" : "0.000"}
                        value={discountAmount}
                        onChange={(e) => setDiscountAmount(e.target.value)}
                        aria-label={discountType === "Percentage" ? "Discount percentage" : "Flat discount amount"}
                        className="block h-10 w-full rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-14 text-right font-mono text-sm font-bold text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-bold text-slate-400">
                        {discountType === "Percentage" ? "%" : activeCompany.currency || "OMR"}
                      </span>
                    </div>
                  </div>
                </section>
                <div className="flex justify-between items-center text-slate-500">
                  <span>Taxable subtotal after discount:</span>
                  <span className="font-mono text-slate-800 font-bold text-sm">
                    {taxableAmount.toFixed(3)} {activeCompany.currency}
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-500">
                  <span>VAT on discounted subtotal:</span>
                  <span className="font-mono text-slate-800 font-bold text-sm">
                    {discountedVatAmt.toFixed(3)} {activeCompany.currency}
                  </span>
                </div>
                <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl p-4 flex justify-between items-center shadow-lg shadow-blue-600/10 font-bold mt-2">
                  <div className="space-y-0.5">
                    <span className="block text-[10px] text-blue-200 uppercase tracking-wider">NET PURCHASE ORDER TOTAL</span>
                    <span className="text-[10px] text-blue-100 font-medium">Inclusive of vendor taxes</span>
                  </div>
                  <span className="font-mono text-xl font-black">
                    {netAmount.toFixed(3)} {activeCompany.currency}
                  </span>
                </div>
              </Card>

              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setViewMode("list")}
                  className="h-11 rounded-xl font-bold text-xs px-6"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleSavePO}
                  className="h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/10 px-8 active:scale-98 transition"
                >
                  <Check className="h-4 w-4" /> Save Purchase Order
                </Button>
              </div>
            </div>
          </div>

          {/* Quick Add Supplier Modal Overlay */}
          {isSupplierModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-md animate-fade-in">
              <div className="my-auto max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl border border-slate-100 bg-white p-6 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                      <Plus className="h-5 w-5 text-blue-600" /> Quick Add Supplier
                    </h3>
                    <p className="mt-0.5 text-xs font-semibold text-slate-500">Enter the supplier details used in the Suppliers register.</p>
                  </div>
                  <button type="button" onClick={() => setIsSupplierModalOpen(false)} disabled={submittingSupplier} aria-label="Close quick add supplier" className="rounded-lg p-1 text-slate-400 hover:bg-slate-50 hover:text-slate-700">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <form onSubmit={handleCreateSupplier} className="space-y-4">
                  {supplierError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{supplierError}</div>}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Supplier ID *
                      <input required value={newSupplierId} onChange={(e) => setNewSupplierId(e.target.value)} placeholder="Supplier ID" className="mt-1.5 block h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold normal-case tracking-normal text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Supplier Name *
                      <input required value={newSupplierName} onChange={(e) => setNewSupplierName(e.target.value)} placeholder="Supplier name" className="mt-1.5 block h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold normal-case tracking-normal text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Category
                      <input value={newSupplierCategory} onChange={(e) => setNewSupplierCategory(e.target.value)} placeholder="e.g. IT Equipment" className="mt-1.5 block h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold normal-case tracking-normal text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      VAT Number
                      <input value={newSupplierVatNumber} onChange={(e) => setNewSupplierVatNumber(e.target.value)} placeholder="VAT number" className="mt-1.5 block h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold normal-case tracking-normal text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Contact Person Name
                      <input value={newSupplierContactName} onChange={(e) => setNewSupplierContactName(e.target.value)} placeholder="Contact name" className="mt-1.5 block h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold normal-case tracking-normal text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Contact Phone Number
                      <input value={newSupplierPhone} onChange={(e) => setNewSupplierPhone(e.target.value)} placeholder="+968 99112233" className="mt-1.5 block h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold normal-case tracking-normal text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 sm:col-span-2">
                      Email Address
                      <input type="email" value={newSupplierEmail} onChange={(e) => setNewSupplierEmail(e.target.value)} placeholder="contact@supplier.com" className="mt-1.5 block h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold normal-case tracking-normal text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Active Orders
                      <input type="number" min="0" value={newSupplierActiveOrders} onChange={(e) => setNewSupplierActiveOrders(e.target.value)} className="mt-1.5 block h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Bills Outstanding
                      <input type="number" min="0" value={newSupplierBillsDue} onChange={(e) => setNewSupplierBillsDue(e.target.value)} className="mt-1.5 block h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 sm:col-span-2">
                      Notes
                      <textarea rows={2} value={newSupplierNotes} onChange={(e) => setNewSupplierNotes(e.target.value)} placeholder="Remarks or payment terms..." className="mt-1.5 block w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold normal-case tracking-normal text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                  </div>
                  <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                    <Button type="button" variant="secondary" onClick={() => setIsSupplierModalOpen(false)} disabled={submittingSupplier} className="h-10 rounded-xl font-bold">Cancel</Button>
                    <Button type="submit" variant="primary" disabled={submittingSupplier} className="h-10 rounded-xl bg-blue-600 px-5 font-bold text-white hover:bg-blue-700">
                      {submittingSupplier ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Supplier"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {isProductModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md">
              <div className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl border border-slate-100 bg-white p-6 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                      <Package className="h-5 w-5 text-emerald-500" /> Quick Add Product
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">Add the product to inventory and this purchase order.</p>
                  </div>
                  <button type="button" onClick={() => setIsProductModalOpen(false)} aria-label="Close quick add product" className="rounded-lg p-1 text-slate-400 hover:bg-slate-50 hover:text-slate-700">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {quickProductError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{quickProductError}</div>}
                <form onSubmit={handleQuickAddProduct} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Product Name *
                      <input required value={newProductName} onChange={(e) => setNewProductName(e.target.value)} placeholder="Product name" className="mt-1 block h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold normal-case tracking-normal text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Barcode / Product Code *
                      <div className="relative mt-1">
                        <Barcode className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <input required value={newProductBarcode} onChange={(e) => setNewProductBarcode(e.target.value)} placeholder="Barcode or product code" className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 font-mono text-sm font-semibold normal-case tracking-normal text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                      </div>
                    </label>
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Product Group *</label>
                        <button type="button" onClick={() => { setQuickGroupName(""); setQuickGroupVatPercentage("5"); setQuickGroupError(""); setIsQuickGroupModalOpen(true); }} className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100" aria-label="Add product group" title="Add Product Group">
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <SearchableSelect
                        value={newProductGroupId}
                        onChange={setNewProductGroupId}
                        ariaLabel="Product group"
                        placeholder="Select Product Group..."
                        options={productGroups.map((group) => ({ value: String(group.id), label: `${group.name} (${group.vatPercentage}% VAT)` }))}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">UOM *</label>
                      <SearchableSelect
                        value={newProductUom}
                        onChange={setNewProductUom}
                        ariaLabel="Product unit of measurement"
                        placeholder="Select UOM..."
                        options={uoms.length > 0
                          ? uoms.map((uom) => ({ value: uom.name, label: uom.name, searchText: uom.description }))
                          : ["Pcs", "Meter", "Box"].map((uom) => ({ value: uom, label: uom }))}
                      />
                    </div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Purchase Price ({activeCompany.currency})
                      <input type="number" min="0" step="0.001" value={newProductBuyPrice} onChange={(e) => setNewProductBuyPrice(e.target.value)} className="mt-1 block h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm font-semibold text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Sales Price ({activeCompany.currency}) *
                      <input required type="number" min="0" step="0.001" value={newProductSellPrice} onChange={(e) => setNewProductSellPrice(e.target.value)} className="mt-1 block h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm font-semibold text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Initial Stock Qty
                      <input type="number" min="0" value={newProductStock} onChange={(e) => setNewProductStock(e.target.value)} className="mt-1 block h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm font-semibold text-slate-800 outline-none focus:border-blue-500 focus:bg-white" />
                    </label>
                  </div>
                  <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                    <Button type="button" variant="secondary" onClick={() => setIsProductModalOpen(false)} disabled={quickProductSubmitting} className="h-10 rounded-xl font-bold">Cancel</Button>
                    <Button type="submit" variant="primary" disabled={quickProductSubmitting} className="h-10 rounded-xl bg-emerald-600 px-5 font-bold text-white hover:bg-emerald-700">
                      {quickProductSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Product"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {isQuickGroupModalOpen && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-6 py-4">
                  <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900"><Layers className="h-5 w-5 text-blue-600" /> Add Product Group</h3>
                  <button type="button" onClick={() => setIsQuickGroupModalOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><X className="h-4 w-4" /></button>
                </div>
                <form onSubmit={handleQuickAddProductGroup} className="space-y-4 p-6">
                  {quickGroupError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{quickGroupError}</div>}
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">Product Group Name *</label>
                    <input required value={quickGroupName} onChange={(e) => setQuickGroupName(e.target.value)} placeholder="e.g. CCTV, Storage, Cable" className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold outline-none focus:border-blue-500 focus:bg-white" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">VAT Percentage</label>
                    <SearchableSelect
                      value={quickGroupVatPercentage}
                      onChange={setQuickGroupVatPercentage}
                      ariaLabel="Product group VAT percentage"
                      options={[
                        { value: "5", label: "5% VAT (Standard Rate)" },
                        { value: "0", label: "0% VAT (Exempt / Zero-Rated)" }
                      ]}
                    />
                  </div>
                  <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                    <Button type="button" variant="secondary" onClick={() => setIsQuickGroupModalOpen(false)} disabled={quickGroupSubmitting} className="h-10 rounded-xl font-bold">Cancel</Button>
                    <Button type="submit" variant="primary" disabled={quickGroupSubmitting} className="h-10 rounded-xl bg-blue-600 px-5 font-bold text-white hover:bg-blue-700">
                      {quickGroupSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Product Group"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
      {/* --- PRINTABLE PURCHASE ORDER MODAL OVERLAY --- */}
      {printPo && (
        <div className="po-print-overlay fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-md p-4 animate-fade-in print:bg-white print:p-0 print:static print:z-auto">
          <div className="relative max-h-[95vh] w-full max-w-5xl space-y-6 overflow-y-auto rounded-3xl border border-slate-100 bg-white p-6 shadow-2xl sm:p-8 print:max-h-none print:shadow-none print:border-none print:p-0">
            {/* Top Toolbar */}
            <div className="flex justify-between items-center border-b border-slate-100 pb-4 print:hidden">
              <div className="flex items-center gap-2">
                <Badge variant="success" className="font-bold text-xs">
                  Official Purchase Order
                </Badge>
                <span className="font-mono font-bold text-slate-700">{printPo.purchaseOrderNo}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => window.print()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 px-4 rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-500/10"
                >
                  <Printer className="h-4 w-4" /> Print Order Sheet
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setPrintPo(null)}
                  className="font-bold text-xs h-9 px-3 rounded-xl"
                >
                  Close
                </Button>
              </div>
            </div>

            {/* Official PO Letterhead Content */}
            <div id="purchase-order-print" className="po-print-document space-y-6 rounded-2xl border border-slate-100 bg-white p-4 sm:p-6 print:rounded-none print:border-none print:p-0">
              <div className="po-print-header flex justify-between items-start border-b border-slate-200 pb-6">
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white font-black text-base shadow-md">
                      GG
                    </div>
                    <div>
                      <h2 className="text-lg font-black text-slate-950 leading-tight">{activeCompany.name}</h2>
                      <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block mt-0.5">
                        Commercial Registration / VAT {activeCompany.taxNumber}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-slate-500 space-y-0.5">
                    <p>HQ: Al Khuwair, Muscat, Sultanate of Oman</p>
                    <p>Email: procurement@ggms.om | Tel: +968 24490011</p>
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Purchase Order</h1>
                  <div className="text-xs text-slate-600 font-semibold space-y-0.5">
                    <p><span className="font-extrabold text-slate-400 uppercase text-[10px]">PO NO:</span> {printPo.purchaseOrderNo}</p>
                    <p><span className="font-extrabold text-slate-400 uppercase text-[10px]">DATE:</span> {printPo.orderDate}</p>
                    {printPo.purchaseEnquiryId && (
                      <p><span className="font-extrabold text-slate-400 uppercase text-[10px]">LINKED RFQ:</span> {printPo.purchaseEnquiryId}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Vendor & Order Metadata */}
              <div className="po-print-section grid grid-cols-2 gap-6 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200/60 print:bg-white print:border-slate-300">
                <div>
                  <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1">Vendor / Supplier:</h4>
                  <span className="font-black text-slate-950 block text-sm">{printPo.supplierName}</span>
                  {printPo.supplierEmail && <span className="text-slate-600 block mt-0.5">{printPo.supplierEmail}</span>}
                </div>
                <div className="text-right">
                  <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1">Status & Reference:</h4>
                  <span className="font-bold text-emerald-700 block text-sm">{printPo.status || "Issued"}</span>
                  {printPo.remarks && <span className="text-slate-500 block mt-0.5 italic">Ref: {printPo.remarks}</span>}
                </div>
              </div>

              {/* Line Items Table */}
              <div className="po-print-section rounded-2xl border border-slate-200 overflow-hidden">
                <p className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-[10px] font-medium text-slate-500">
                  Item amounts below are before the order discount. VAT is recalculated on the discounted subtotal.
                </p>
                <table className="po-print-table w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-[10px] font-black uppercase text-slate-700 tracking-wider">
                      <th className="p-3 w-8 text-center">#</th>
                      <th className="p-3 w-28">Barcode</th>
                      <th className="p-3">Description</th>
                      <th className="p-3 w-16 text-right">Qty</th>
                      <th className="p-3 w-14 text-center">UOM</th>
                      <th className="p-3 w-20 text-right">Rate</th>
                      <th className="p-3 w-20 text-right">VAT %</th>
                      <th className="p-3 w-20 text-right">VAT Amt</th>
                      <th className="p-3 w-24 text-right">Gross Amt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-semibold">
                    {(() => {
                      try {
                        const items = JSON.parse(printPo.itemsJson || "[]");
                        return items.map((item: any, idx: number) => {
                          const qty = parseFloat(item.quantity ?? item.qty) || 0;
                          const rate = parseFloat(item.unitPrice ?? item.rate) || 0;
                          const parsedVatPct = Number.parseFloat(item.vatPercent);
                          const vatPct = Number.isFinite(parsedVatPct) ? parsedVatPct : 5.0;
                          const vatAmt = parseFloat(item.vatAmt) || (qty * rate * (vatPct / 100));
                          const grossAmt = parseFloat(item.grossAmt) || (qty * rate + vatAmt);

                          return (
                            <tr key={idx}>
                              <td className="p-3 text-slate-500 text-center font-bold">{idx + 1}</td>
                              <td className="p-3 font-mono text-slate-600">{item.barcode}</td>
                              <td className="p-3 font-bold text-slate-900">{item.itemName || item.description}</td>
                              <td className="p-3 font-mono text-right font-bold text-slate-800">{qty}</td>
                              <td className="p-3 text-center text-slate-600">{item.uom || "pcs"}</td>
                              <td className="p-3 font-mono text-right text-slate-700">{rate.toFixed(3)}</td>
                              <td className="p-3 font-mono text-right text-slate-500">{vatPct.toFixed(1)}%</td>
                              <td className="p-3 font-mono text-right text-slate-600">{vatAmt.toFixed(3)}</td>
                              <td className="p-3 font-mono text-right font-black text-slate-950">{grossAmt.toFixed(3)}</td>
                            </tr>
                          );
                        });
                      } catch (e) {
                        return (
                          <tr>
                            <td colSpan={9} className="p-4 text-center text-rose-500 font-semibold">Error reading purchase order items.</td>
                          </tr>
                        );
                      }
                    })()}
                  </tbody>
                </table>
              </div>

              {/* Totals & Terms Footer */}
              <div className="po-print-summary grid grid-cols-2 items-start gap-6 text-xs pt-2">
                <div className="space-y-3 text-slate-600">
                  {printPo.termsAndConditions && (
                    <div>
                      <h5 className="font-extrabold uppercase text-[10px] text-slate-400 tracking-wider mb-1">Terms & Conditions:</h5>
                      <p className="whitespace-pre-line bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 text-[11px] leading-relaxed">{printPo.termsAndConditions}</p>
                    </div>
                  )}
                  {printPo.notes && (
                    <div>
                      <h5 className="font-extrabold uppercase text-[10px] text-slate-400 tracking-wider mb-1">Notes:</h5>
                      <p className="whitespace-pre-line bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 text-[11px] leading-relaxed">{printPo.notes}</p>
                    </div>
                  )}
                </div>

                <div className="po-print-section bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2 font-semibold text-slate-700">
                  <div className="flex justify-between items-center">
                    <span>Subtotal before discount:</span>
                    <span className="font-mono font-bold">{printPo.totalAmount.toFixed(3)} {activeCompany.currency}</span>
                  </div>
                  {printPo.discountAmount > 0 && (
                    <div className="flex justify-between items-center text-rose-600">
                      <span>
                        {printPo.discountType === "Percentage"
                          ? `Less Discount (${printPo.discountValue ?? 0}%):`
                          : "Less Discount:"}
                      </span>
                      <span className="font-mono font-bold">-{printPo.discountAmount.toFixed(3)} {activeCompany.currency}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center border-t border-slate-200 pt-2">
                    <span>Taxable subtotal:</span>
                    <span className="font-mono font-bold">{Math.max(printPo.totalAmount - printPo.discountAmount, 0).toFixed(3)} {activeCompany.currency}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>VAT on discounted subtotal:</span>
                    <span className="font-mono font-bold">{printPo.vatAmount.toFixed(3)} {activeCompany.currency}</span>
                  </div>
                  <div className="border-t-2 border-slate-300 pt-2 flex justify-between items-center font-black text-slate-950 text-sm">
                    <span>NET AMOUNT PAYABLE:</span>
                    <span className="font-mono text-emerald-700 text-base">{printPo.netAmount.toFixed(3)} {activeCompany.currency}</span>
                  </div>
                </div>
              </div>

              <div className="po-print-signatures grid grid-cols-2 gap-8 border-t border-slate-200 pt-8 text-center text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                <div>
                  <div className="mx-auto h-10 w-40 border-b border-slate-300"></div>
                  <p className="mt-2">Supplier Acceptance</p>
                  <p className="mt-0.5 text-[9px] font-normal normal-case tracking-normal text-slate-400">Authorized signature and stamp</p>
                </div>
                <div>
                  <div className="mx-auto h-10 w-40 border-b border-slate-300"></div>
                  <p className="mt-2">Authorized Procurement Officer</p>
                  <p className="mt-0.5 text-[9px] font-normal normal-case tracking-normal text-slate-400">{activeCompany.name}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={!!deletingOrder}
        title="Delete Purchase Order"
        description="Are you sure you want to delete this purchase order record? This action cannot be undone."
        itemName={deletingOrder?.id ? `${deletingOrder.id} (${deletingOrder.supplierName || 'Supplier'})` : undefined}
        onConfirm={confirmDeleteOrder}
        onClose={() => setDeletingOrder(null)}
      />
    </div>
  );
}
