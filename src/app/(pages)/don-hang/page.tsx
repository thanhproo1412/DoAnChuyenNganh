'use client'

import {
  Box,
  Container,
  SimpleGrid,
  Heading,
  Text,
  Icon,
  VStack,
  useColorModeValue,
  Badge,
} from '@chakra-ui/react'
import { FiFileText, FiArrowRight, FiPackage } from 'react-icons/fi'
import NextLink from 'next/link'

interface OrderCardProps {
  title: string
  description: string
  href: string
  icon: React.ElementType
  disabled?: boolean
}

function OrderCard({ title, description, href, icon, disabled }: OrderCardProps) {
  const cardBg = useColorModeValue('white', 'gray.700')
  const borderColor = useColorModeValue('gray.200', 'gray.600')
  const iconBg = useColorModeValue('blue.50', 'blue.900')
  const iconColor = useColorModeValue('blue.500', 'blue.300')

  const content = (
    <Box
      bg={cardBg}
      borderWidth="1px"
      borderColor={borderColor}
      rounded="xl"
      p={6}
      h="full"
      transition="all 0.2s"
      cursor={disabled ? 'not-allowed' : 'pointer'}
      opacity={disabled ? 0.6 : 1}
      _hover={
        disabled
          ? {}
          : { transform: 'translateY(-4px)', boxShadow: 'lg', borderColor: iconColor }
      }
    >
      <VStack align="start" spacing={4}>
        <Box bg={iconBg} color={iconColor} p={3} rounded="lg">
          <Icon as={icon} boxSize={6} />
        </Box>
        <Box>
          <Box display="flex" alignItems="center" gap={2}>
            <Heading fontSize="lg">{title}</Heading>
            {disabled && (
              <Badge colorScheme="gray" fontSize="xs">
                Sắp có
              </Badge>
            )}
          </Box>
          <Text color={useColorModeValue('gray.500', 'gray.400')} mt={1} fontSize="sm">
            {description}
          </Text>
        </Box>
        {!disabled && (
          <Box display="flex" alignItems="center" color={iconColor} fontSize="sm" fontWeight="medium">
            Xem chi tiết
            <Icon as={FiArrowRight} ml={1} />
          </Box>
        )}
      </VStack>
    </Box>
  )

  if (disabled) return content

  return (
    <NextLink href={href} passHref legacyBehavior>
      <Box as="a">{content}</Box>
    </NextLink>
  )
}

export default function DonHangPage() {
  return (
    <Box bg={useColorModeValue('gray.50', 'gray.900')} minH="100vh" py={{ base: 8, md: 12 }}>
      <Container maxW="6xl">
        <VStack align="start" spacing={1} mb={8}>
          <Text
            fontSize="sm"
            fontWeight="700"
            letterSpacing="0.14em"
            textTransform="uppercase"
            color="blue.500"
          >
            Quản lý đơn hàng
          </Text>
          <Heading fontSize={{ base: '2xl', md: '3xl' }}>Đơn hàng</Heading>
          <Text color={useColorModeValue('gray.500', 'gray.400')}>
            Chọn loại đơn hàng bạn muốn quản lý.
          </Text>
        </VStack>

        <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} spacing={6}>
          <OrderCard
            title="Phiếu Xuất"
            description="Tạo và quản lý phiếu xuất kho, theo dõi thanh toán."
            href="/don-hang/phieu-xuat"
            icon={FiFileText}
          />
          <OrderCard
            title="Phiếu Nhập"
            description="Quản lý phiếu nhập kho từ nhà cung cấp."
            href="/don-hang/phieu-nhap"
            icon={FiPackage}
            disabled
          />
        </SimpleGrid>
      </Container>
    </Box>
  )
}