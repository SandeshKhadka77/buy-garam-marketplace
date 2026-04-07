import jsPDF from 'jspdf';
import { formatNPR, formatDate } from './index.js';

export const downloadOrderInvoicePdf = (order) => {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const left = 40;
  const right = 555;
  let y = 42;

  const line = (txt, opts = {}) => {
    const { size = 10, x = left, bold = false, align = 'left', maxWidth } = opts;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.text(String(txt ?? ''), x, y, { align, maxWidth: maxWidth ?? Math.max(0, right - x) });
  };

  const sectionGap = (h = 18) => {
    y += h;
  };

  line('BUY GARAM - TAX INVOICE', { size: 16, bold: true });
  sectionGap(18);
  line(`Invoice #: INV-${String(order._id || '').slice(-8).toUpperCase()}`, { bold: true });
  sectionGap(14);
  line(`Order ID: ${order._id}`);
  sectionGap(14);
  line(`Date: ${formatDate(order.createdAt)}`);
  sectionGap(14);
  line(`Status: ${order.status || 'Pending'}`);
  sectionGap(14);
  line(`Payment: ${order.isPaid ? 'Paid' : 'Pending'}`);

  sectionGap(24);
  line('Customer Details', { size: 12, bold: true });
  sectionGap(14);
  line(`Name: ${order.user?.name || order.shippingAddress?.fullName || 'N/A'}`);
  sectionGap(14);
  line(`Email: ${order.user?.email || 'N/A'}`);
  sectionGap(14);
  line(`Phone: ${order.shippingAddress?.phone || 'N/A'}`);

  sectionGap(24);
  line('Shipping Address', { size: 12, bold: true });
  sectionGap(14);
  const address = [
    order.shippingAddress?.area,
    order.shippingAddress?.city,
    order.shippingAddress?.province,
  ]
    .filter(Boolean)
    .join(', ');
  line(address || 'N/A');
  if (order.shippingAddress?.landmark) {
    sectionGap(14);
    line(`Landmark: ${order.shippingAddress.landmark}`);
  }

  sectionGap(24);
  line('Items', { size: 12, bold: true });
  sectionGap(16);
  line('Item', { bold: true });
  line('Qty', { x: 338, bold: true });
  line('Price', { x: 455, bold: true, align: 'right' });
  line('Total', { x: 555, bold: true, align: 'right' });
  sectionGap(8);
  doc.setLineWidth(0.7);
  doc.line(left, y, right, y);
  sectionGap(14);

  (order.orderItems || []).forEach((item) => {
    if (y > 700) {
      doc.addPage();
      y = 48;
    }
    line(item.name || '-', { x: left, maxWidth: 285 });
    line(item.qty || 0, { x: 338 });
    line(formatNPR(item.price || 0), { x: 455, align: 'right' });
    line(formatNPR((item.qty || 0) * (item.price || 0)), { x: 555, align: 'right' });
    sectionGap(16);
  });

  sectionGap(8);
  doc.line(left, y, right, y);
  sectionGap(16);
  line(`Items: ${formatNPR(order.itemsPrice || 0)}`, { x: 380, align: 'right' });
  sectionGap(14);
  line(`Shipping: ${formatNPR(order.shippingPrice || 0)}`, { x: 380, align: 'right' });
  sectionGap(16);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Grand Total: ${formatNPR(order.totalPrice || 0)}`, 555, y, { align: 'right' });

  if (order.note) {
    sectionGap(24);
    line('Order Note', { size: 12, bold: true });
    sectionGap(14);
    const wrapped = doc.splitTextToSize(order.note, right - left);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(wrapped, left, y);
  }

  doc.save(`invoice-${String(order._id || '').slice(-8).toUpperCase()}.pdf`);
};

export const downloadVendorOrderInvoicePdf = (order, vendorProfile = {}, options = {}) => {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const left = 40;
  const right = 555;
  let y = 42;

  const line = (txt, opts = {}) => {
    const { size = 10, x = left, bold = false, align = 'left', maxWidth } = opts;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.text(String(txt ?? ''), x, y, { align, maxWidth: maxWidth ?? Math.max(0, right - x) });
  };

  const sectionGap = (h = 18) => {
    y += h;
  };

  const vendorItems = order.vendorItems?.length ? order.vendorItems : (order.orderItems || []);
  const vendorSubtotal = Number(order.vendorItemsPrice || 0);

  const vendorName = vendorProfile?.name || 'Vendor Store';
  const vendorPan = vendorProfile?.business?.taxId || 'N/A';
  const registrationNo = vendorProfile?.business?.registrationNumber || 'N/A';
  const vendorPhone = vendorProfile?.contact?.phone || 'N/A';
  const vendorEmail = vendorProfile?.contact?.email || 'N/A';
  const vendorCity = vendorProfile?.address?.city || 'N/A';
  const copyType = options.copyType === 'buyer' ? 'buyer' : 'seller';
  const copyLabel = copyType === 'buyer' ? 'BUYER COPY' : 'SELLER COPY';

  // Professional letterhead with platform branding.
  doc.setFillColor(14, 116, 209);
  doc.rect(left, 30, right - left, 48, 'F');
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(left + 12, 40, 26, 26, 4, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(14, 116, 209);
  doc.text('BG', left + 25, 57, { align: 'center' });
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('BUY GARAM', left + 50, 58);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Marketplace Vendor Invoice', right - 10, 58, { align: 'right' });
  doc.setTextColor(0, 0, 0);

  doc.setDrawColor(14, 116, 209);
  doc.setFillColor(234, 242, 255);
  doc.roundedRect(right - 120, 84, 110, 20, 6, 6, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(14, 116, 209);
  doc.text(copyLabel, right - 65, 98, { align: 'center' });
  doc.setTextColor(0, 0, 0);

  y = 100;
  line(`Invoice #: VINV-${String(order._id || '').slice(-8).toUpperCase()}`, { bold: true });
  sectionGap(14);
  line(`Order ID: ${order._id}`);
  sectionGap(14);
  line(`Date: ${formatDate(order.createdAt)}`);
  sectionGap(14);
  line(`Status: ${order.status || 'Pending'}`);

  sectionGap(20);
  line('Bill From (Vendor)', { size: 12, bold: true });
  sectionGap(14);
  line(`Shop Name: ${vendorName}`);
  sectionGap(14);
  line(`PAN / Tax ID: ${vendorPan}`);
  sectionGap(14);
  line(`Registration No: ${registrationNo}`);
  sectionGap(14);
  line(`Phone: ${vendorPhone}`);
  sectionGap(14);
  line(`Email: ${vendorEmail}`);
  sectionGap(14);
  line(`City: ${vendorCity}`);

  sectionGap(24);
  line('Customer Details', { size: 12, bold: true });
  sectionGap(14);
  line(`Name: ${order.user?.name || order.shippingAddress?.fullName || 'N/A'}`);
  sectionGap(14);
  line(`Email: ${order.user?.email || 'N/A'}`);
  sectionGap(14);
  line(`Phone: ${order.shippingAddress?.phone || 'N/A'}`);

  sectionGap(24);
  line('Shipping Address', { size: 12, bold: true });
  sectionGap(14);
  const address = [
    order.shippingAddress?.area,
    order.shippingAddress?.municipality || order.shippingAddress?.city,
    order.shippingAddress?.district,
    order.shippingAddress?.province,
  ]
    .filter(Boolean)
    .join(', ');
  line(address || 'N/A');

  sectionGap(24);
  line('Vendor Items', { size: 12, bold: true });
  sectionGap(16);
  line('Item', { bold: true });
  line('Qty', { x: 338, bold: true });
  line('Price', { x: 455, bold: true, align: 'right' });
  line('Total', { x: 555, bold: true, align: 'right' });
  sectionGap(8);
  doc.setLineWidth(0.7);
  doc.line(left, y, right, y);
  sectionGap(14);

  vendorItems.forEach((item) => {
    if (y > 700) {
      doc.addPage();
      y = 48;
    }
    line(item.name || '-', { x: left, maxWidth: 285 });
    line(item.qty || 0, { x: 338 });
    line(formatNPR(item.price || 0), { x: 455, align: 'right' });
    line(formatNPR((item.qty || 0) * (item.price || 0)), { x: 555, align: 'right' });
    sectionGap(16);
  });

  sectionGap(8);
  doc.line(left, y, right, y);
  sectionGap(16);
  line(`Vendor Subtotal: ${formatNPR(vendorSubtotal)}`, { x: 555, align: 'right', bold: true, size: 12 });

  // Keep signature and compliance notes readable by moving to a fresh page if needed.
  if (y > 690) {
    doc.addPage();
    y = 60;
  }

  sectionGap(26);
  doc.setLineWidth(0.7);
  doc.line(360, y, right, y);
  sectionGap(12);
  line('Authorized Signature (Vendor)', { x: 360, size: 10, bold: true });
  sectionGap(20);
  line(`Shop: ${vendorName}`, { size: 9 });
  sectionGap(12);
  line(`PAN: ${vendorPan} | Registration: ${registrationNo}`, { size: 9 });
  sectionGap(12);
  line(`This is a computer-generated ${copyType === 'buyer' ? 'buyer' : 'vendor'} invoice and does not require a physical signature.`, { size: 8 });
  sectionGap(12);
  line('Tax disclaimer: PAN details are provided by the vendor and used for billing/compliance reference.', { size: 8 });

  const footerY = 822;
  doc.setDrawColor(220, 220, 220);
  doc.line(left, footerY - 14, right, footerY - 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `BUY GARAM Marketplace | Support: support@buygaram.com | Generated for ${copyType === 'buyer' ? 'customer' : 'seller'} operations`,
    left,
    footerY
  );
  doc.text(`Generated: ${formatDate(new Date())}`, right, footerY, { align: 'right' });

  doc.save(`vendor-invoice-${copyType}-${String(order._id || '').slice(-8).toUpperCase()}.pdf`);
};

