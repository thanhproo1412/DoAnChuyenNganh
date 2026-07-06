'use client'

import { useEffect, useMemo, useState } from 'react'
import {
    Box, Container, Stack, HStack, Text, Flex, Badge, Heading, SimpleGrid,
    Table, Thead, Tbody, Tr, Th, Td, Input, InputGroup, InputLeftElement,
    Wrap, WrapItem, Button, Progress, Spinner, useColorModeValue,
} from '@chakra-ui/react'
import { FiSearch, FiBox, FiAlertTriangle, FiXCircle, FiDollarSign } from 'react-icons/fi'

type Material = {
    id: number
    mahang: string
    tenhang: string
    tenloai: string | null
    dvt: string | null
    price: number
    tonkho: number
    ghichu?: string | null
    imageURL?: string | null
    isNew?: boolean
}

const LOW_STOCK_THRESHOLD = 10

function statusOf(item: Material) {
    if (item.tonkho === 0) return { label: 'Hết hàng', scheme: 'red' }
    if (item.tonkho <= LOW_STOCK_THRESHOLD) return { label: 'Sắp hết', scheme: 'orange' }
    return { label: 'Còn hàng', scheme: 'green' }
}

const formatVND = (n: number) => n.toLocaleString('vi-VN') + ' ₫'

export default function MaterialsList() {
    const [materials, setMaterials] = useState<Material[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [query, setQuery] = useState('')
    const [category, setCategory] = useState('Tất cả')

    useEffect(() => {
        fetch('/api/hanghoa')
            .then((res) => {
                if (!res.ok) throw new Error('Lỗi tải dữ liệu')
                return res.json()
            })
            .then((data) => setMaterials(data))
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false))
    }, [])

    const categories = useMemo(
        () => ['Tất cả', ...Array.from(new Set(materials.map((m) => m.tenloai || 'Chưa phân loại')))],
        [materials]
    )

    const filtered = useMemo(() => {
        return materials.filter((m) => {
            const matchesQuery =
                m.tenhang.toLowerCase().includes(query.toLowerCase()) ||
                m.mahang.toLowerCase().includes(query.toLowerCase())
            const matchesCategory =
                category === 'Tất cả' || (m.tenloai || 'Chưa phân loại') === category
            return matchesQuery && matchesCategory
        })
    }, [query, category, materials])

    const totalItems = materials.length
    const lowStock = materials.filter((m) => m.tonkho > 0 && m.tonkho <= LOW_STOCK_THRESHOLD).length
    const outOfStock = materials.filter((m) => m.tonkho === 0).length
    const totalValue = materials.reduce((sum, m) => sum + m.tonkho * m.price, 0)

    // Tất cả các hook useColorModeValue phải được khai báo Ở ĐÂY — TRƯỚC mọi early return
    // bên dưới (if loading / if error). Nếu gọi hook bên trong JSX của return cuối cùng,
    // hook đó sẽ bị "bỏ qua" mỗi khi loading/error còn true, khiến số lượng hook gọi ra
    // thay đổi giữa các lần render -> vi phạm Rules of Hooks (đúng lỗi bạn đang gặp).
    const cardBg = useColorModeValue('white', 'gray.800')
    const borderColor = useColorModeValue('gray.200', 'gray.700')
    const headerBg = useColorModeValue('gray.50', 'gray.900')
    const mutedText = useColorModeValue('gray.500', 'gray.400')
    const pageBg = useColorModeValue('gray.50', 'gray.900')

    if (loading) {
        return (
            <Flex justify="center" align="center" minH="60vh">
                <Spinner size="lg" color="orange.500" />
            </Flex>
        )
    }

    if (error) {
        return (
            <Flex justify="center" align="center" minH="60vh" color="red.500">
                <Text>{error}</Text>
            </Flex>
        )
    }

    return (
        <Box bg={pageBg} minH="100vh" py={{ base: 8, md: 12 }}>
            <Container maxW={'7xl'}>
                <Stack spacing={1} mb={8}>
                    <Text fontSize="sm" fontWeight="700" letterSpacing="0.14em" textTransform="uppercase" color="orange.500">
                        Quản lý kho
                    </Text>
                    <Heading fontSize={{ base: '2xl', md: '3xl' }} fontWeight={700}>
                        Danh sách vật tư
                    </Heading>
                    <Text color={mutedText}>Theo dõi tồn kho, giá trị và tình trạng từng loại vật tư.</Text>
                </Stack>

                <SimpleGrid columns={{ base: 2, md: 4 }} spacing={4} mb={8}>
                    <StatCard icon={FiBox} label="Tổng số vật tư" value={totalItems} accent="blue.500" />
                    <StatCard icon={FiAlertTriangle} label="Sắp hết hàng" value={lowStock} accent="orange.500" />
                    <StatCard icon={FiXCircle} label="Hết hàng" value={outOfStock} accent="red.500" />
                    <StatCard icon={FiDollarSign} label="Giá trị tồn kho" value={formatVND(totalValue)} accent="green.500" />
                </SimpleGrid>

                <Flex direction={{ base: 'column', md: 'row' }} justify="space-between" align={{ base: 'stretch', md: 'center' }} gap={4} mb={5}>
                    <InputGroup maxW={{ base: 'full', md: '320px' }}>
                        <InputLeftElement pointerEvents="none">
                            <FiSearch color="gray" />
                        </InputLeftElement>
                        <Input
                            placeholder="Tìm theo tên hoặc mã vật tư..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            bg={cardBg}
                        />
                    </InputGroup>

                    <Wrap spacing={2}>
                        {categories.map((cat) => (
                            <WrapItem key={cat}>
                                <Button
                                    size="sm"
                                    variant={category === cat ? 'solid' : 'outline'}
                                    colorScheme={category === cat ? 'orange' : 'gray'}
                                    onClick={() => setCategory(cat)}>
                                    {cat}
                                </Button>
                            </WrapItem>
                        ))}
                    </Wrap>
                </Flex>

                <Box bg={cardBg} borderWidth="1px" borderColor={borderColor} rounded="lg" overflow="hidden">
                    <Box overflowX="auto">
                        <Table variant="simple" size="md">
                            <Thead bg={headerBg}>
                                <Tr>
                                    <Th>Mã</Th>
                                    <Th>Tên vật tư</Th>
                                    <Th>Danh mục</Th>
                                    <Th isNumeric>Tồn kho</Th>
                                    <Th>Mức tồn</Th>
                                    <Th isNumeric>Đơn giá</Th>
                                    <Th>Trạng thái</Th>
                                </Tr>
                            </Thead>
                            <Tbody>
                                {filtered.map((item) => {
                                    const status = statusOf(item)
                                    const ratio = Math.min(100, Math.round((item.tonkho / (LOW_STOCK_THRESHOLD * 3)) * 100))
                                    return (
                                        <Tr key={item.id}>
                                            <Td fontFamily="mono" fontSize="sm" color={mutedText}>{item.mahang}</Td>
                                            <Td fontWeight={600}>{item.tenhang}</Td>
                                            <Td color={mutedText}>{item.tenloai || 'Chưa phân loại'}</Td>
                                            <Td isNumeric>{item.tonkho.toLocaleString('vi-VN')} {item.dvt}</Td>
                                            <Td minW="120px">
                                                <Progress value={ratio} size="xs" rounded="full" colorScheme={status.scheme} />
                                            </Td>
                                            <Td isNumeric>{formatVND(item.price)}</Td>
                                            <Td>
                                                <Badge colorScheme={status.scheme} rounded="md" px={2}>{status.label}</Badge>
                                            </Td>
                                        </Tr>
                                    )
                                })}
                            </Tbody>
                        </Table>
                    </Box>

                    {filtered.length === 0 && (
                        <Flex direction="column" align="center" py={16} color={mutedText}>
                            <FiSearch size={28} />
                            <Text mt={3}>Không tìm thấy vật tư phù hợp.</Text>
                        </Flex>
                    )}
                </Box>

                <Text mt={4} fontSize="sm" color={mutedText}>
                    Hiển thị {filtered.length} / {totalItems} vật tư
                </Text>
            </Container>
        </Box>
    )
}

function StatCard({ icon: Icon, label, value, accent }: { icon: any; label: string; value: string | number; accent: string }) {
    const cardBg = useColorModeValue('white', 'gray.800')
    const borderColor = useColorModeValue('gray.200', 'gray.700')
    const mutedText = useColorModeValue('gray.500', 'gray.400')

    return (
        <Box bg={cardBg} borderWidth="1px" borderColor={borderColor} rounded="lg" p={4}>
            <HStack spacing={3} align="center">
                <Flex align="center" justify="center" w="40px" h="40px" rounded="md" bg={`${accent.split('.')[0]}.50`} color={accent} flexShrink={0}>
                    <Icon size={18} />
                </Flex>
                <Box minW={0}>
                    <Text fontSize="xs" color={mutedText} noOfLines={1}>{label}</Text>
                    <Text fontSize="lg" fontWeight={700} noOfLines={1}>{value}</Text>
                </Box>
            </HStack>
        </Box>
    )
}
