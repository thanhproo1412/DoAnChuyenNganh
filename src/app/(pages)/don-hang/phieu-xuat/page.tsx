"use client";

import { useEffect, useState } from "react";
import {
  Table, Button, Card, Space, Typography, Modal, Form, Select,
  InputNumber, DatePicker, Input, message, Descriptions, Tag,
} from "antd";
import {
  FileAddOutlined, ReloadOutlined, EyeOutlined, PlusOutlined,
  MinusCircleOutlined, FileTextOutlined,
} from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";

const { Title } = Typography;
const { Option } = Select;

interface PhieuXuat {
  sophieuxuat: string;
  ngayxuat: string;
  manv: string;
  tennv: string;
  makh: string;
  tenkh: string;
  tongtien: number;
  somathang: number;
  trangthaiThanhToan: string | null;
  phuongThucThanhToan: string | null;
}

interface ChiTietDong {
  mahang: string;
  tenhang: string;
  soluongxuat: number;
  dongia: number;
  thanhtien: number;
  dvt: string;
}

interface NhanVien { manv: string; tennv: string; }
interface KhachHang { makh: string; tenkh: string; }
interface HangHoa { mahang: string; tenhang: string; price: number; dvt: string; tonkho: number; }

function renderPaymentStatus(trangthai: string | null, phuongthuc: string | null) {
  const providerLabel = phuongthuc === "momo" ? "MoMo" : phuongthuc === "zalopay" ? "ZaloPay" : "";
  if (trangthai === "success") return <Tag color="green">Đã thanh toán {providerLabel && `(${providerLabel})`}</Tag>;
  if (trangthai === "pending") return <Tag color="orange">Đang chờ {providerLabel && `(${providerLabel})`}</Tag>;
  if (trangthai === "failed") return <Tag color="red">Thất bại {providerLabel && `(${providerLabel})`}</Tag>;
  return <Tag color="default">Chưa thanh toán</Tag>;
}

const PhieuXuatPage = () => {
  const [data, setData] = useState<PhieuXuat[]>([]);
  const [loading, setLoading] = useState(false);

  const [nhanviens, setNhanviens] = useState<NhanVien[]>([]);
  const [khachhangs, setKhachhangs] = useState<KhachHang[]>([]);
  const [hanghoas, setHanghoas] = useState<HangHoa[]>([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form] = Form.useForm();

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<ChiTietDong[]>([]);
  const [detailPhieu, setDetailPhieu] = useState<PhieuXuat | null>(null);

  // State cho thanh toán MoMo
  const [payLoading, setPayLoading] = useState(false);
  const [payStatus, setPayStatus] = useState<string | null>(null);

  // State cho thanh toán ZaloPay
  const [zpLoading, setZpLoading] = useState(false);
  const [zpStatus, setZpStatus] = useState<string | null>(null);

  // State cho modal hóa đơn
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [invoicePhieu, setInvoicePhieu] = useState<PhieuXuat | null>(null);
  const [invoiceItems, setInvoiceItems] = useState<ChiTietDong[]>([]);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/xuat");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Lỗi tải dữ liệu");
      setData(json);
    } catch (err: any) {
      message.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchOptions = async () => {
    try {
      const [nvRes, khRes, hhRes] = await Promise.all([
        fetch("/api/nhanvien"),
        fetch("/api/khachhang"),
        fetch("/api/hanghoa"),
      ]);
      setNhanviens(await nvRes.json());
      setKhachhangs(await khRes.json());
      setHanghoas(await hhRes.json());
    } catch {
      message.error("Không tải được danh sách nhân viên/khách hàng/hàng hóa");
    }
  };

  useEffect(() => {
    fetchData();
    fetchOptions();
  }, []);

  const openDetail = async (record: PhieuXuat) => {
    setDetailPhieu(record);
    setDetailOpen(true);
    setDetailLoading(true);

    // Khởi tạo trạng thái nút theo dữ liệu thật từ DB
    setPayStatus(record.phuongThucThanhToan === "momo" ? record.trangthaiThanhToan : null);
    setZpStatus(record.phuongThucThanhToan === "zalopay" ? record.trangthaiThanhToan : null);

    try {
      const res = await fetch(`/api/xuat/${record.sophieuxuat}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Lỗi tải chi tiết");
      setDetailData(json);
    } catch (err: any) {
      message.error(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  // Mở modal xem hóa đơn (chỉ dành cho phiếu đã thanh toán thành công)
  const openInvoice = async (record: PhieuXuat) => {
    setInvoicePhieu(record);
    setInvoiceOpen(true);

    // Nếu đang xem đúng phiếu này trong modal chi tiết và đã có dữ liệu thì tái sử dụng, khỏi gọi lại API
    if (detailPhieu?.sophieuxuat === record.sophieuxuat && detailData.length > 0) {
      setInvoiceItems(detailData);
      return;
    }

    setInvoiceLoading(true);
    try {
      const res = await fetch(`/api/xuat/${record.sophieuxuat}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Lỗi tải chi tiết hóa đơn");
      setInvoiceItems(json);
    } catch (err: any) {
      message.error(err.message);
      setInvoiceOpen(false);
    } finally {
      setInvoiceLoading(false);
    }
  };

  // In hóa đơn ra cửa sổ mới
  const handlePrintInvoice = () => {
    if (!invoicePhieu) return;
    const printWindow = window.open("", "_blank", "width=800,height=900");
    if (!printWindow) {
      message.error("Trình duyệt đã chặn cửa sổ in. Vui lòng cho phép popup.");
      return;
    }

    const rowsHtml = invoiceItems
      .map(
        (it, idx) => `
        <tr>
          <td style="text-align:center">${idx + 1}</td>
          <td>${it.tenhang}</td>
          <td style="text-align:center">${it.dvt}</td>
          <td style="text-align:right">${it.soluongxuat}</td>
          <td style="text-align:right">${Number(it.dongia || 0).toLocaleString("vi-VN")}₫</td>
          <td style="text-align:right">${Number(it.thanhtien || 0).toLocaleString("vi-VN")}₫</td>
        </tr>`
      )
      .join("");

    printWindow.document.write(`
      <html>
        <head>
          <title>Hóa đơn ${invoicePhieu.sophieuxuat}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #222; }
            h1 { text-align: center; margin-bottom: 4px; }
            .sub { text-align: center; color: #666; margin-bottom: 24px; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; }
            th, td { border: 1px solid #ccc; padding: 8px; font-size: 14px; }
            th { background: #fafafa; }
            .info { display: flex; justify-content: space-between; margin-top: 16px; font-size: 14px; }
            .total { text-align: right; margin-top: 16px; font-size: 16px; font-weight: bold; }
            @media print { .no-print { display: none; } }
          </style>
        </head>
        <body>
          <h1>HÓA ĐƠN BÁN HÀNG</h1>
          <div class="sub">Số phiếu: ${invoicePhieu.sophieuxuat}</div>
          <div class="info">
            <div>
              <div><b>Ngày xuất:</b> ${invoicePhieu.ngayxuat ? dayjs(invoicePhieu.ngayxuat).format("DD/MM/YYYY") : "-"}</div>
              <div><b>Nhân viên:</b> ${invoicePhieu.tennv}</div>
            </div>
            <div>
              <div><b>Khách hàng:</b> ${invoicePhieu.tenkh}</div>
              <div><b>Trạng thái:</b> Đã thanh toán ${
                invoicePhieu.phuongThucThanhToan === "momo"
                  ? "(MoMo)"
                  : invoicePhieu.phuongThucThanhToan === "zalopay"
                  ? "(ZaloPay)"
                  : ""
              }</div>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>#</th><th>Tên hàng</th><th>ĐVT</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div class="total">Tổng cộng: ${Number(invoicePhieu.tongtien || 0).toLocaleString("vi-VN")}₫</div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Hàm xử lý thanh toán MoMo
  const handlePayMomo = async () => {
    if (!detailPhieu) return;
    setPayLoading(true);
    try {
      const res = await fetch("/api/payment/momo/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sophieuxuat: detailPhieu.sophieuxuat }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Tạo thanh toán thất bại");

      window.open(json.payUrl, "_blank");
      message.info("Đang chờ xác nhận thanh toán từ MoMo...");

      const interval = setInterval(async () => {
        const statusRes = await fetch(`/api/payment/status?sophieuxuat=${detailPhieu.sophieuxuat}`);
        const statusJson = await statusRes.json();
        if (statusJson.trangthai === "success") {
          clearInterval(interval);
          setPayStatus("success");
          message.success("Thanh toán MoMo thành công!");
          fetchData();
        } else if (statusJson.trangthai === "failed") {
          clearInterval(interval);
          setPayStatus("failed");
          message.error("Thanh toán MoMo thất bại");
          fetchData();
        }
      }, 3000);
    } catch (err: any) {
      message.error(err.message);
    } finally {
      setPayLoading(false);
    }
  };

  // Hàm xử lý thanh toán ZaloPay
  const handlePayZaloPay = async () => {
    if (!detailPhieu) return;
    setZpLoading(true);
    try {
      const res = await fetch("/api/payment/zalopay/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sophieuxuat: detailPhieu.sophieuxuat }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Tạo đơn ZaloPay thất bại");

      window.open(json.orderUrl, "_blank");
      message.info("Đang chờ xác nhận thanh toán từ ZaloPay...");

      const interval = setInterval(async () => {
        const statusRes = await fetch(`/api/payment/zalopay/status?appTransId=${json.appTransId}`);
        const statusJson = await statusRes.json();
        if (statusJson.trangthai === "success") {
          clearInterval(interval);
          setZpStatus("success");
          message.success("Thanh toán ZaloPay thành công!");
          fetchData();
        } else if (statusJson.trangthai === "failed") {
          clearInterval(interval);
          setZpStatus("failed");
          message.error("Thanh toán ZaloPay thất bại");
          fetchData();
        }
      }, 3000);
    } catch (err: any) {
      message.error(err.message);
    } finally {
      setZpLoading(false);
    }
  };

  const columns: ColumnsType<PhieuXuat> = [
    { title: "Mã phiếu", dataIndex: "sophieuxuat", key: "sophieuxuat" },
    {
      title: "Ngày xuất", dataIndex: "ngayxuat", key: "ngayxuat",
      render: (val) => (val ? dayjs(val).format("DD/MM/YYYY") : "-"),
    },
    { title: "Người xuất", dataIndex: "tennv", key: "tennv" },
    { title: "Khách hàng", dataIndex: "tenkh", key: "tenkh" },
    { title: "Số mặt hàng", dataIndex: "somathang", key: "somathang" },
    {
      title: "Tổng tiền", dataIndex: "tongtien", key: "tongtien",
      render: (val) => `${Number(val || 0).toLocaleString("vi-VN")}₫`,
    },
    {
      title: "Trạng thái thanh toán", key: "trangthaiThanhToan",
      render: (_, record) => renderPaymentStatus(record.trangthaiThanhToan, record.phuongThucThanhToan),
    },
    {
      title: "Thao tác", key: "actions",
      render: (_, record) => (
        <Space>
          <Button icon={<EyeOutlined />} onClick={() => openDetail(record)}>Xem chi tiết</Button>
          {record.trangthaiThanhToan === "success" && (
            <Button icon={<FileTextOutlined />} onClick={() => openInvoice(record)}>
              Xem hóa đơn
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const detailColumns: ColumnsType<ChiTietDong> = [
    { title: "Mã hàng", dataIndex: "mahang", key: "mahang" },
    { title: "Tên hàng", dataIndex: "tenhang", key: "tenhang" },
    { title: "Số lượng", dataIndex: "soluongxuat", key: "soluongxuat" },
    { title: "Đơn vị", dataIndex: "dvt", key: "dvt" },
    { title: "Đơn giá", dataIndex: "dongia", key: "dongia", render: (v) => `${Number(v || 0).toLocaleString("vi-VN")}₫` },
    { title: "Thành tiền", dataIndex: "thanhtien", key: "thanhtien", render: (v) => `${Number(v || 0).toLocaleString("vi-VN")}₫` },
  ];

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      setCreating(true);

      const payload = {
        manv: values.manv,
        makh: values.makh,
        ngayxuat: values.ngayxuat ? values.ngayxuat.format("YYYY-MM-DD") : undefined,
        ghichu: values.ghichu,
        items: values.items.map((it: any) => ({
          mahang: it.mahang,
          soluongxuat: it.soluongxuat,
          dongia: it.dongia,
        })),
      };

      const res = await fetch("/api/xuat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Tạo phiếu xuất thất bại");

      message.success(`Tạo phiếu xuất ${json.sophieuxuat} thành công`);
      setCreateOpen(false);
      form.resetFields();
      fetchData();
      fetchOptions();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleMahangChange = (index: number, mahang: string) => {
    const hang = hanghoas.find((h) => h.mahang === mahang);
    if (!hang) return;
    const items = form.getFieldValue("items");
    items[index].dongia = hang.price;
    form.setFieldsValue({ items });
  };

  return (
    <Card style={{ margin: 24 }}>
      <Space direction="vertical" style={{ width: "100%" }}>
        <Title level={3}>Danh sách Phiếu Xuất</Title>
        <Space>
          <Button type="primary" icon={<FileAddOutlined />} onClick={() => setCreateOpen(true)}>
            Tạo phiếu xuất
          </Button>
          <Button icon={<ReloadOutlined />} onClick={fetchData}>Làm mới</Button>
        </Space>
        <Table
          rowKey="sophieuxuat"
          columns={columns}
          dataSource={data}
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      </Space>

      <Modal
        title="Tạo phiếu xuất mới"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={handleCreate}
        confirmLoading={creating}
        width={800}
        okText="Tạo phiếu"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical" initialValues={{ items: [{}], ngayxuat: dayjs() }}>
          <Space style={{ width: "100%" }} size="large">
            <Form.Item name="manv" label="Nhân viên xuất" rules={[{ required: true, message: "Chọn nhân viên" }]} style={{ width: 240 }}>
              <Select placeholder="Chọn nhân viên" showSearch optionFilterProp="children">
                {nhanviens.map((nv) => (
                  <Option key={nv.manv} value={nv.manv}>{nv.tennv}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="makh" label="Khách hàng" rules={[{ required: true, message: "Chọn khách hàng" }]} style={{ width: 240 }}>
              <Select placeholder="Chọn khách hàng" showSearch optionFilterProp="children">
                {khachhangs.map((kh) => (
                  <Option key={kh.makh} value={kh.makh}>{kh.tenkh}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="ngayxuat" label="Ngày xuất" style={{ width: 180 }}>
              <DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
            </Form.Item>
          </Space>

          <Form.Item name="ghichu" label="Ghi chú">
            <Input.TextArea rows={2} placeholder="Ghi chú (không bắt buộc)" />
          </Form.Item>

          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map((field, index) => (
                  <Space key={field.key} align="baseline" style={{ display: "flex", marginBottom: 8 }}>
                    <Form.Item {...field} name={[field.name, "mahang"]} rules={[{ required: true, message: "Chọn hàng" }]} style={{ width: 220 }}>
                      <Select
                        placeholder="Chọn mặt hàng"
                        showSearch
                        optionFilterProp="children"
                        onChange={(val) => handleMahangChange(index, val)}
                      >
                        {hanghoas.map((h) => (
                          <Option key={h.mahang} value={h.mahang}>
                            {h.tenhang} (tồn: {h.tonkho})
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                    <Form.Item {...field} name={[field.name, "soluongxuat"]} rules={[{ required: true, message: "Nhập số lượng" }]}>
                      <InputNumber placeholder="Số lượng" min={1} style={{ width: 110 }} />
                    </Form.Item>
                    <Form.Item {...field} name={[field.name, "dongia"]} rules={[{ required: true, message: "Nhập đơn giá" }]}>
                      <InputNumber placeholder="Đơn giá" min={0} style={{ width: 140 }} />
                    </Form.Item>
                    {fields.length > 1 && <MinusCircleOutlined onClick={() => remove(field.name)} />}
                  </Space>
                ))}
                <Form.Item>
                  <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />} block>
                    Thêm mặt hàng
                  </Button>
                </Form.Item>
              </>
            )}
          </Form.List>
        </Form>
      </Modal>

      <Modal
        title={`Chi tiết phiếu xuất ${detailPhieu?.sophieuxuat || ""}`}
        open={detailOpen}
        onCancel={() => setDetailOpen(false)}
        footer={null}
        width={720}
      >
        {detailPhieu && (
          <Descriptions column={2} size="small" style={{ marginBottom: 16 }}>
            <Descriptions.Item label="Ngày xuất">
              {detailPhieu.ngayxuat ? dayjs(detailPhieu.ngayxuat).format("DD/MM/YYYY") : "-"}
            </Descriptions.Item>
            <Descriptions.Item label="Người xuất">{detailPhieu.tennv}</Descriptions.Item>
            <Descriptions.Item label="Khách hàng">{detailPhieu.tenkh}</Descriptions.Item>
            <Descriptions.Item label="Tổng tiền">
              {Number(detailPhieu.tongtien || 0).toLocaleString("vi-VN")}₫
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái thanh toán" span={2}>
              {renderPaymentStatus(detailPhieu.trangthaiThanhToan, detailPhieu.phuongThucThanhToan)}
            </Descriptions.Item>
          </Descriptions>
        )}

        {/* Nút thanh toán MoMo + ZaloPay — chỉ hiện khi phiếu CHƯA thanh toán thành công */}
        {payStatus !== "success" && zpStatus !== "success" && (
          <Space style={{ marginBottom: 16 }}>
            <Button
              type="primary"
              style={{ background: "#a50064", borderColor: "#a50064", display: "flex", alignItems: "center", gap: 8 }}
              loading={payLoading}
              onClick={handlePayMomo}
            >
              <span
                style={{
                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                  width: 20, height: 20, borderRadius: "50%", background: "#fff",
                  color: "#a50064", fontWeight: 800, fontSize: 12,
                }}
              >
                M
              </span>
              Thanh toán qua MoMo
            </Button>

            <Button
              type="primary"
              style={{ background: "#0068ff", borderColor: "#0068ff", display: "flex", alignItems: "center", gap: 8 }}
              loading={zpLoading}
              onClick={handlePayZaloPay}
            >
              <span
                style={{
                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                  width: 20, height: 20, borderRadius: "50%", background: "#fff",
                  color: "#0068ff", fontWeight: 800, fontSize: 12,
                }}
              >
                Z
              </span>
              Thanh toán qua ZaloPay
            </Button>
          </Space>
        )}

        <Table
          rowKey="mahang"
          columns={detailColumns}
          dataSource={detailData}
          loading={detailLoading}
          pagination={false}
          size="small"
        />
      </Modal>

      {/* Modal xem/in hóa đơn */}
      <Modal
        title={`Hóa đơn ${invoicePhieu?.sophieuxuat || ""}`}
        open={invoiceOpen}
        onCancel={() => setInvoiceOpen(false)}
        footer={[
          <Button key="close" onClick={() => setInvoiceOpen(false)}>
            Đóng
          </Button>,
          <Button key="print" type="primary" onClick={handlePrintInvoice} loading={invoiceLoading}>
            In hóa đơn
          </Button>,
        ]}
        width={720}
      >
        {invoicePhieu && (
          <Descriptions column={2} size="small" style={{ marginBottom: 16 }}>
            <Descriptions.Item label="Ngày xuất">
              {invoicePhieu.ngayxuat ? dayjs(invoicePhieu.ngayxuat).format("DD/MM/YYYY") : "-"}
            </Descriptions.Item>
            <Descriptions.Item label="Người xuất">{invoicePhieu.tennv}</Descriptions.Item>
            <Descriptions.Item label="Khách hàng">{invoicePhieu.tenkh}</Descriptions.Item>
            <Descriptions.Item label="Tổng tiền">
              {Number(invoicePhieu.tongtien || 0).toLocaleString("vi-VN")}₫
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái thanh toán" span={2}>
              {renderPaymentStatus(invoicePhieu.trangthaiThanhToan, invoicePhieu.phuongThucThanhToan)}
            </Descriptions.Item>
          </Descriptions>
        )}
        <Table
          rowKey="mahang"
          columns={detailColumns}
          dataSource={invoiceItems}
          loading={invoiceLoading}
          pagination={false}
          size="small"
        />
      </Modal>
    </Card>
  );
};

export default PhieuXuatPage;
