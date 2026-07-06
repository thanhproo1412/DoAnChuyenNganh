"use client";

import { Card, DatePicker, Table, Tabs, Empty, Spin } from "antd";
import { Column, Pie } from "@ant-design/plots";
import { useEffect, useState } from "react";
import dayjs from "dayjs";

const { RangePicker } = DatePicker;

interface ReportRow {
  mahang: string;
  tenhang: string;
  quantity: number;
  revenue: number;
}

interface TableRow {
  key: string;
  product: string;
  quantity: number;
  revenue: number;
}

export default function BaoCaoPage() {
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);
  const [tableData, setTableData] = useState<TableRow[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchReport = async (range: [dayjs.Dayjs, dayjs.Dayjs] | null) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (range) {
        params.set("tuNgay", range[0].format("YYYY-MM-DD"));
        params.set("denNgay", range[1].format("YYYY-MM-DD"));
      }
      const res = await fetch(`/api/baocao?${params.toString()}`);
      const json: ReportRow[] = await res.json();
      if (!res.ok) throw new Error((json as any).error || "Lỗi tải báo cáo");

      const mapped: TableRow[] = json.map((row) => ({
        key: row.mahang,
        product: row.tenhang || row.mahang,
        quantity: row.quantity,
        revenue: row.revenue,
      }));
      setTableData(mapped);
    } catch (err) {
      console.error(err);
      setTableData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport(null); // mặc định: toàn bộ dữ liệu
  }, []);

  const columns = [
    { title: "Sản phẩm", dataIndex: "product", key: "product" },
    { title: "Số lượng", dataIndex: "quantity", key: "quantity" },
    { title: "Doanh thu", dataIndex: "revenue", key: "revenue", render: (v: number) => v.toLocaleString("vi-VN") + " ₫" },
  ];

  const barConfig = {
    data: tableData,
    xField: "revenue",
    yField: "product",
    label: { position: "right" as const },
    legend: false as const,
  };

  const pieConfig = {
    data: tableData,
    angleField: "quantity",
    colorField: "product",
    radius: 1,
    label: { type: "inner" as const, offset: "-30%", content: "{value}" },
  };

  return (
    <div style={{ padding: 24 }}>
      <Card title="Báo cáo tổng hợp" style={{ borderRadius: 16, boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
        <RangePicker
          onChange={(val) => {
            if (val && val[0] && val[1]) {
              const range: [dayjs.Dayjs, dayjs.Dayjs] = [val[0], val[1]];
              setDateRange(range);
              fetchReport(range);
            } else {
              setDateRange(null);
              fetchReport(null);
            }
          }}
          style={{ marginBottom: 16 }}
        />

        <Spin spinning={loading}>
          {tableData.length === 0 && !loading ? (
            <Empty description="Không có dữ liệu xuất trong khoảng thời gian này" />
          ) : (
            <Tabs
              defaultActiveKey="1"
              items={[
                {
                  key: "1",
                  label: "Bảng dữ liệu",
                  children: <Table dataSource={tableData} columns={columns} pagination={false} />,
                },
                {
                  key: "2",
                  label: "Biểu đồ cột",
                  children: <Column {...barConfig} />,
                },
                {
                  key: "3",
                  label: "Biểu đồ tròn",
                  children: <Pie {...pieConfig} />,
                },
              ]}
            />
          )}
        </Spin>
      </Card>
    </div>
  );
}