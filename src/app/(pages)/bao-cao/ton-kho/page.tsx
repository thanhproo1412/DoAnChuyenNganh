"use client";

import { useEffect, useState } from "react";
import { Card, Table, DatePicker, Button, message } from "antd";
import dynamic from "next/dynamic";
import "chart.js/auto";

const Bar = dynamic(
  () => import("react-chartjs-2").then((mod) => mod.Bar),
  {
    ssr: false,
  }
);

interface TonKhoRow {
  key: string;
  maSP: string;
  tenSP: string;
  soLuong: number;
  dvt?: string;
}

export default function TonKhoBaoCaoPage() {
  const [data, setData] = useState<TonKhoRow[]>([]);
  const [loading, setLoading] = useState(false);

  async function fetchData() {
    try {
      setLoading(true);

      const res = await fetch("/api/tonkho");

      if (!res.ok) {
        throw new Error("Không thể tải dữ liệu.");
      }

      const json = await res.json();

      setData(
        json.map((item: any) => ({
          key: item.maSP,
          maSP: item.maSP,
          tenSP: item.tenSP,
          soLuong: item.soLuong,
          dvt: item.dvt,
        }))
      );
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  const columns = [
    {
      title: "Mã sản phẩm",
      dataIndex: "maSP",
    },
    {
      title: "Tên sản phẩm",
      dataIndex: "tenSP",
    },
    {
      title: "Đơn vị tính",
      dataIndex: "dvt",
    },
    {
      title: "Số lượng tồn",
      dataIndex: "soLuong",
    },
  ];

  const chartData = {
    labels: data.map((x) => x.tenSP),
    datasets: [
      {
        label: "Tồn kho",
        data: data.map((x) => x.soLuong),
        backgroundColor: "#1677ff",
      },
    ],
  };

  return (
    <div className="p-6">
      <h1>Báo cáo tồn kho</h1>

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
          <DatePicker picker="month" />

          <Button
            type="primary"
            loading={loading}
            onClick={fetchData}
          >
            Lọc
          </Button>
        </div>

        <Table
          rowKey="key"
          columns={columns}
          dataSource={data}
          loading={loading}
        />
      </Card>

      <Card>
        <Bar data={chartData} />
      </Card>
    </div>
  );
}