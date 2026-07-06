"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Table,
  DatePicker,
  Select,
  Card,
  Typography,
  Button,
  Space,
} from "antd";
import {
  DownloadOutlined,
  ReloadOutlined,
} from "@ant-design/icons";

const Line = dynamic(
  () => import("@ant-design/charts").then((m) => m.Line),
  {
    ssr: false,
  }
);

const { RangePicker } = DatePicker;
const { Title } = Typography;

interface ImportReport {
  key: number;
  date: string;
  supplier: string;
  quantity: number;
}

export default function BaoCaoNhapHang() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const data: ImportReport[] = useMemo(
    () => [
      {
        key: 1,
        date: "2025-08-01",
        supplier: "Nhà cung cấp A",
        quantity: 120,
      },
      {
        key: 2,
        date: "2025-08-02",
        supplier: "Nhà cung cấp B",
        quantity: 80,
      },
      {
        key: 3,
        date: "2025-08-03",
        supplier: "Nhà cung cấp A",
        quantity: 200,
      },
    ],
    []
  );

  const columns = useMemo(
    () => [
      {
        title: "Ngày nhập",
        dataIndex: "date",
      },
      {
        title: "Nhà cung cấp",
        dataIndex: "supplier",
      },
      {
        title: "Số lượng",
        dataIndex: "quantity",
      },
    ],
    []
  );

  const config = useMemo(
    () => ({
      data,
      xField: "date",
      yField: "quantity",
      smooth: true,
      point: {
        size: 4,
      },
    }),
    [data]
  );

  return (
    <div style={{ padding: 24 }}>
      <Title level={3}>Báo cáo nhập hàng</Title>

      <Card style={{ marginBottom: 20 }}>
        <Space wrap style={{ marginBottom: 16 }}>
          <RangePicker />

          <Select
            placeholder="Nhà cung cấp"
            style={{ width: 220 }}
            options={[
              {
                label: "Nhà cung cấp A",
                value: "A",
              },
              {
                label: "Nhà cung cấp B",
                value: "B",
              },
            ]}
          />

          <Button icon={<ReloadOutlined />}>
            Lọc
          </Button>

          <Button
            type="primary"
            icon={<DownloadOutlined />}
          >
            Xuất báo cáo
          </Button>
        </Space>

        <Table
          rowKey="key"
          columns={columns}
          dataSource={data}
          bordered
        />
      </Card>

      <Card>
        <Title level={4}>Biểu đồ</Title>

        {mounted && <Line {...config} />}
      </Card>
    </div>
  );
}