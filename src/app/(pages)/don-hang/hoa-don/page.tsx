"use client";

import {
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Flex,
  Grid,
  GridItem,
  Heading,
  Spacer,
  Stack,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  HStack,
} from "@chakra-ui/react";
import { DownloadIcon } from "@chakra-ui/icons";

export default function HoaDonPage() {
  const invoice = {
    maHoaDon: "HD0001",
    maPhieuXuat: "PX0002",
    ngayLap: "02/07/2026",
    trangThai: "Đã thanh toán",

    nhanVien: {
      ten: "Nguyễn Hà Linh",
    },

    khachHang: {
      ten: "Dương Văn Thường",
      sdt: "0912345678",
      email: "thuong@gmail.com",
      diaChi: "Quận Bình Thạnh - TP.HCM",
    },

    payment: {
      method: "MoMo",
      transactionId: "MOMO202607020001",
      paidTime: "02/07/2026 15:30",
    },

    items: [
      {
        mahang: "OCD001",
        tenhang: "Ổ cắm đơn",
        dvt: "Cái",
        soluong: 12,
        dongia: 12000,
      },
      {
        mahang: "CTD001",
        tenhang: "Công tắc đôi",
        dvt: "Cái",
        soluong: 2,
        dongia: 25000,
      },
    ],
  };

  const subtotal = invoice.items.reduce(
    (sum, item) => sum + item.soluong * item.dongia,
    0
  );

  const vat = subtotal * 0.08;

  const total = subtotal + vat;

  return (
    <Container maxW="7xl" py={10}>
      <Box
        bg="white"
        borderRadius="xl"
        boxShadow="lg"
        p={10}
      >
        {/* Header */}

        <Flex mb={8} align="center">
          <Box>
            <Heading size="lg">
              HÓA ĐƠN BÁN HÀNG
            </Heading>

            <Text color="gray.500">
              Hệ thống quản lý vật liệu xây dựng
            </Text>
          </Box>

          <Spacer />

          <Badge
            colorScheme={
              invoice.trangThai === "Đã thanh toán"
                ? "green"
                : "red"
            }
            px={4}
            py={2}
            borderRadius="md"
            fontSize="md"
          >
            {invoice.trangThai}
          </Badge>
        </Flex>

        {/* Thông tin */}

        <Grid
          templateColumns="repeat(2,1fr)"
          gap={8}
          mb={8}
        >
          <GridItem>
            <Heading size="sm" mb={3}>
              Thông tin hóa đơn
            </Heading>

            <Stack spacing={2}>
              <Text>
                <b>Mã hóa đơn:</b> {invoice.maHoaDon}
              </Text>

              <Text>
                <b>Mã phiếu xuất:</b> {invoice.maPhieuXuat}
              </Text>

              <Text>
                <b>Ngày lập:</b> {invoice.ngayLap}
              </Text>

              <Text>
                <b>Nhân viên:</b>{" "}
                {invoice.nhanVien.ten}
              </Text>
            </Stack>
          </GridItem>

          <GridItem>
            <Heading size="sm" mb={3}>
              Thông tin khách hàng
            </Heading>

            <Stack spacing={2}>
              <Text>
                <b>Khách hàng:</b>{" "}
                {invoice.khachHang.ten}
              </Text>

              <Text>
                <b>SĐT:</b>{" "}
                {invoice.khachHang.sdt}
              </Text>

              <Text>
                <b>Email:</b>{" "}
                {invoice.khachHang.email}
              </Text>

              <Text>
                <b>Địa chỉ:</b>{" "}
                {invoice.khachHang.diaChi}
              </Text>
            </Stack>
          </GridItem>
        </Grid>

        <Divider mb={6} />

        {/* Danh sách hàng */}

        <Heading size="md" mb={4}>
          Chi tiết vật liệu
        </Heading>

        <TableContainer mb={8}>
          <Table variant="simple">
            <Thead bg="gray.100">
              <Tr>
                <Th>STT</Th>
                <Th>Mã hàng</Th>
                <Th>Tên hàng</Th>
                <Th>ĐVT</Th>
                <Th isNumeric>Số lượng</Th>
                <Th isNumeric>Đơn giá</Th>
                <Th isNumeric>Thành tiền</Th>
              </Tr>
            </Thead>

            <Tbody>
              {invoice.items.map((item, index) => (
                <Tr key={item.mahang}>
                  <Td>{index + 1}</Td>

                  <Td>{item.mahang}</Td>

                  <Td>{item.tenhang}</Td>

                  <Td>{item.dvt}</Td>

                  <Td isNumeric>
                    {item.soluong}
                  </Td>

                  <Td isNumeric>
                    {item.dongia.toLocaleString()} đ
                  </Td>

                  <Td isNumeric>
                    {(item.soluong * item.dongia).toLocaleString()} đ
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </TableContainer>

        <Divider mb={6} />

        {/* Thanh toán */}

        <Flex mb={8}>
          <Box>
            <Heading size="sm" mb={3}>
              Thông tin thanh toán
            </Heading>

            <Stack spacing={2}>
              <Text>
                <b>Phương thức:</b>{" "}
                {invoice.payment.method}
              </Text>

              <Text>
                <b>Mã giao dịch:</b>{" "}
                {invoice.payment.transactionId}
              </Text>

              <Text>
                <b>Thời gian:</b>{" "}
                {invoice.payment.paidTime}
              </Text>
            </Stack>
          </Box>

          <Spacer />

          <Box minW="320px">
            <Stack spacing={2}>
              <Flex>
                <Text>Tạm tính</Text>
                <Spacer />
                <Text>
                  {subtotal.toLocaleString()} đ
                </Text>
              </Flex>

              <Flex>
                <Text>VAT (8%)</Text>
                <Spacer />
                <Text>
                  {vat.toLocaleString()} đ
                </Text>
              </Flex>

              <Divider />

              <Flex>
                <Heading size="md">
                  Tổng cộng
                </Heading>

                <Spacer />

                <Heading
                  size="md"
                  color="blue.500"
                >
                  {total.toLocaleString()} đ
                </Heading>
              </Flex>
            </Stack>
          </Box>
        </Flex>

        <Divider mb={8} />

        {/* Chữ ký */}

        <Grid
          templateColumns="repeat(2,1fr)"
          textAlign="center"
          mb={10}
        >
          <Box>
            <Heading size="sm">
              Người lập phiếu
            </Heading>

            <Box h="80px" />

            <Text fontWeight="bold">
              {invoice.nhanVien.ten}
            </Text>
          </Box>

          <Box>
            <Heading size="sm">
              Khách hàng
            </Heading>

            <Box h="80px" />

            <Text fontWeight="bold">
              {invoice.khachHang.ten}
            </Text>
          </Box>
        </Grid>

        {/* Button */}

        <HStack justify="flex-end">
          <Button
            colorScheme="blue"
            onClick={() => window.print()}
          >
            In hóa đơn
          </Button>

          <Button
            leftIcon={<DownloadIcon />}
            colorScheme="green"
          >
            Xuất PDF
          </Button>
        </HStack>
      </Box>
    </Container>
  );
}