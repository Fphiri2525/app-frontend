// app/chelf/DashBoard.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  FlatList,
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { API_URL } from '../../constants/api';

type OrderItem = {
  name: string;
  quantity: number;
};

type ChefOrder = {
  order_id: string;
  username: string;
  contactnumber: string;
  order_status: 'preparing' | 'ready';
  scheduled_date: string | null;
  scheduled_time: string | null;
  delivery_status: string;
  order_date: string;
  items: OrderItem[];
};

// Raw shape returned by /api/orders/status/paid
type RawOrder = {
  order_id: string;
  status: 'preparing' | 'ready' | 'delivered';
  order_time: string;
  customer_name: string;
  customer_phone: string;
  delivery_status: string;
  scheduled_date: string | null;
  scheduled_time: string | null;
  items: { name: string; quantity: number; price?: number; category?: string }[];
};

const mapOrder = (raw: RawOrder): ChefOrder => {
  console.log('🔵 [mapOrder] raw.order_id:', raw.order_id, 'raw.status:', raw.status);
  return {
    order_id: raw.order_id,
    username: raw.customer_name,
    contactnumber: raw.customer_phone,
    order_status: raw.status as 'preparing' | 'ready',
    scheduled_date: raw.scheduled_date,
    scheduled_time: raw.scheduled_time,
    delivery_status: raw.delivery_status,
    order_date: raw.order_time,
    items: (raw.items || []).map((i) => ({ name: i.name, quantity: i.quantity })),
  };
};

export default function DashBoard() {
  const [orders, setOrders] = useState<ChefOrder[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const filters = [
    { id: 'all', label: 'All Orders', icon: 'grid-outline' },
    { id: 'preparing', label: 'Preparing', icon: 'restaurant-outline' },
    { id: 'ready', label: 'Ready', icon: 'checkmark-circle-outline' },
  ];

  useEffect(() => {
    fetchChefOrders();
  }, []);

  const fetchChefOrders = async () => {
    try {
      setIsFetching(true);
      setError(null);
      // Paid orders that are not yet delivered (preparing / ready)
      const response = await fetch(`${API_URL}/api/orders/status/paid`, {
        method: 'GET',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const text = await response.text();
      let result;
      try {
        result = JSON.parse(text);
      } catch {
        throw new Error('Invalid server response');
      }
      if (result.success && result.data) {
        const mapped = result.data.map(mapOrder);
        console.log('🔵 [fetchChefOrders] mapped order_status values:', mapped.map((o: ChefOrder) => ({ id: o.order_id, status: o.order_status })));
        setOrders(mapped);
      } else {
        setOrders([]);
        setError(result.message || 'No orders found');
      }
    } catch (err: any) {
      console.log('Fetch error:', err);
      setOrders([]);
      setError(err.message || 'Failed to load orders. Please check your connection.');
    } finally {
      setIsFetching(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchChefOrders().finally(() => {
      setRefreshing(false);
    });
  }, []);

  const updateOrderStatus = async (orderId: string, newStatus: 'preparing' | 'ready') => {
    console.log('🟡 [updateOrderStatus] called with', { orderId, newStatus });
    try {
      setIsLoading(true);
      const url = `${API_URL}/api/orders/${orderId}/status`;
      console.log('🟡 [updateOrderStatus] PATCH ->', url, { body: { status: newStatus } });

      const response = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      console.log('🟡 [updateOrderStatus] response status:', response.status, response.ok);

      if (!response.ok) {
        const errText = await response.text();
        console.log('🔴 [updateOrderStatus] non-OK response body:', errText);
        throw new Error('Failed to update status');
      }

      const result = await response.json();
      console.log('🟢 [updateOrderStatus] parsed result:', result);

      if (result.success) {
        setOrders((currentOrders) =>
          currentOrders.map((order) =>
            order.order_id === orderId
              ? { ...order, order_status: newStatus }
              : order
          )
        );
        Alert.alert('Success', `Order #${orderId} has been marked as ${newStatus}`);
      } else {
        console.log('🔴 [updateOrderStatus] result.success was falsy:', result);
      }
    } catch (error: any) {
      console.log('🔴 [updateOrderStatus] caught error:', error);
      Alert.alert('Error', error.message || 'Failed to update order status');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'preparing': return '#D97706';
      case 'ready': return '#16A34A';
      default: return '#6B7280';
    }
  };

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case 'preparing': return '#FFF7ED';
      case 'ready': return '#F0FDF4';
      default: return '#F9FAFB';
    }
  };

  const getStatusIcon = (status: string): any => {
    switch (status) {
      case 'preparing': return 'restaurant-outline';
      case 'ready': return 'checkmark-circle-outline';
      default: return 'help-outline';
    }
  };

  const getFilteredOrders = () => {
    if (selectedFilter === 'all') return orders;
    return orders.filter(order => order.order_status === selectedFilter);
  };

  const getStatusCount = (status: string) => {
    if (status === 'all') return orders.length;
    return orders.filter(order => order.order_status === status).length;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Not scheduled';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const renderOrderCard = ({ item }: { item: ChefOrder }) => {
    const statusColor = getStatusColor(item.order_status);
    const statusBg = getStatusBgColor(item.order_status);

    return (
      <View style={styles.card}>
        {/* Header */}
        <View style={styles.cardHeader}>
          <View style={styles.orderInfo}>
            <View style={styles.orderIdContainer}>
              <Text style={styles.orderId}>#{item.order_id}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
              <Ionicons name={getStatusIcon(item.order_status)} size={14} color={statusColor} />
              <Text style={[styles.statusText, { color: statusColor }]}>
                {item.order_status.charAt(0).toUpperCase() + item.order_status.slice(1)}
              </Text>
            </View>
          </View>
          <View style={styles.deliveryBadge}>
            <Ionicons
              name={item.delivery_status === 'delivered' ? 'checkmark-circle' : 'time-outline'}
              size={14}
              color="#6B7280"
            />
            <Text style={styles.deliveryText}>
              {item.delivery_status === 'delivered' ? 'Delivered' : 'Pending'}
            </Text>
          </View>
        </View>

        {/* Body */}
        <View style={styles.cardBody}>
          {/* Customer */}
          <View style={styles.infoRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="person-outline" size={16} color="#6B7280" />
            </View>
            <Text style={styles.customerName}>{item.username}</Text>
          </View>

          {/* Contact */}
          <View style={styles.infoRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="call-outline" size={16} color="#6B7280" />
            </View>
            <Text style={styles.infoText}>{item.contactnumber || 'No contact'}</Text>
          </View>

          {/* Scheduled Pickup */}
          <View style={styles.infoRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="calendar-outline" size={16} color="#6B7280" />
            </View>
            <Text style={styles.infoText}>
              Pickup: {item.scheduled_date ? formatDate(item.scheduled_date) : 'Not scheduled'}
              {item.scheduled_time ? ` at ${item.scheduled_time}` : ''}
            </Text>
          </View>

          {/* Order Items */}
          <View style={styles.itemsContainer}>
            <View style={styles.itemsHeader}>
              <Ionicons name="list-outline" size={14} color="#6B7280" />
              <Text style={styles.itemsHeaderText}>Order Items</Text>
              <View style={styles.itemsCount}>
                <Text style={styles.itemsCountText}>{item.items.length}</Text>
              </View>
            </View>
            {item.items && item.items.length > 0 ? (
              item.items.map((orderItem, index) => (
                <View key={index} style={styles.itemRow}>
                  <Text style={styles.itemName}>• {orderItem.name}</Text>
                  <Text style={styles.itemQuantity}>x{orderItem.quantity}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.noItemsText}>No items found</Text>
            )}
          </View>
        </View>

        {/* Footer */}
        <View style={styles.cardFooter}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.notifyButton,
              item.order_status === 'ready' && styles.notifyButtonDone,
            ]}
            onPress={() => {
              console.log('🟣 [Button] Notify Ready pressed for order', item.order_id, 'current status:', item.order_status, 'isLoading:', isLoading);
              updateOrderStatus(item.order_id, 'ready');
            }}
            disabled={isLoading || item.order_status === 'ready'}
            activeOpacity={0.8}
          >
            <Ionicons
              name={item.order_status === 'ready' ? 'checkmark-circle-outline' : 'notifications-outline'}
              size={18}
              color="#FFFFFF"
            />
            <Text style={styles.buttonText}>
              {item.order_status === 'ready' ? 'Customer Notified' : 'Notify Ready'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <SafeAreaView style={styles.container} edges={['top']}>
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Chef Dashboard</Text>
            <Text style={styles.headerSub}>{orders.length} orders total</Text>
          </View>
          <TouchableOpacity style={styles.refreshBtn} onPress={onRefresh} activeOpacity={0.85}>
            <Ionicons name="refresh-outline" size={18} color="#FFFFFF" />
            <Text style={styles.refreshBtnText}>Refresh</Text>
          </TouchableOpacity>
        </View>

        {/* STATS */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{getStatusCount('preparing')}</Text>
            <Text style={styles.statLabel}>Preparing</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{getStatusCount('ready')}</Text>
            <Text style={styles.statLabel}>Ready</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{getStatusCount('all')}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
        </View>

        {/* FILTERS */}
        <View style={styles.filterWrap}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}
            data={filters}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.filterChip, selectedFilter === item.id && styles.filterChipActive]}
                onPress={() => setSelectedFilter(item.id)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={item.icon as any}
                  size={14}
                  color={selectedFilter === item.id ? '#FFFFFF' : '#2563EB'}
                />
                <Text style={[styles.filterText, selectedFilter === item.id && styles.filterTextActive]}>
                  {item.label}
                </Text>
                <View style={[styles.filterBadge, selectedFilter === item.id && styles.filterBadgeActive]}>
                  <Text style={[styles.filterBadgeText, selectedFilter === item.id && styles.filterBadgeTextActive]}>
                    {getStatusCount(item.id)}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </View>

        {/* CONTENT */}
        {isFetching ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.centerText}>Loading orders...</Text>
          </View>
        ) : getFilteredOrders().length === 0 ? (
          <View style={styles.center}>
            <View style={styles.emptyCircle}>
              <Ionicons name="restaurant-outline" size={40} color="#9CA3AF" />
            </View>
            <Text style={styles.emptyTitle}>{error || 'No orders found'}</Text>
            <Text style={styles.emptySubtitle}>
              {error ? 'Check your server connection' : 'Orders will appear here when available'}
            </Text>
            {error && (
              <TouchableOpacity style={styles.retryBtn} onPress={fetchChefOrders}>
                <Ionicons name="refresh-outline" size={15} color="#2563EB" />
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <FlatList
            data={getFilteredOrders()}
            renderItem={renderOrderCard}
            keyExtractor={(item) => item.order_id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" />
            }
          />
        )}
      </SafeAreaView>
    </View>
  );
}

const BLUE = '#2563EB';
const TEXT_DARK = '#1F2937';
const TEXT_MUTED = '#6B7280';
const BORDER = '#E5E7EB';
const SURFACE = '#F9FAFB';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: TEXT_DARK,
    letterSpacing: -0.8,
  },
  headerSub: {
    fontSize: 13,
    color: TEXT_MUTED,
    marginTop: 2,
    fontWeight: '500',
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BLUE,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  refreshBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },

  // Stats
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  statCard: {
    flex: 1,
    backgroundColor: SURFACE,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BORDER,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: TEXT_DARK,
  },
  statLabel: {
    fontSize: 12,
    color: TEXT_MUTED,
    fontWeight: '500',
    marginTop: 2,
  },

  // Filters
  filterWrap: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  filterScroll: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: SURFACE,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 100,
    gap: 6,
    borderWidth: 1,
    borderColor: BORDER,
  },
  filterChipActive: {
    backgroundColor: BLUE,
    borderColor: BLUE,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: TEXT_MUTED,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  filterBadge: {
    backgroundColor: BORDER,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 100,
    minWidth: 20,
    alignItems: 'center',
  },
  filterBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  filterBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: TEXT_MUTED,
  },
  filterBadgeTextActive: {
    color: '#FFFFFF',
  },

  // List
  list: {
    padding: 16,
    paddingTop: 12,
  },

  // Card
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: SURFACE,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  orderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  orderIdContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: BORDER,
  },
  orderId: {
    fontSize: 13,
    fontWeight: '700',
    color: TEXT_DARK,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  deliveryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: BORDER,
  },
  deliveryText: {
    fontSize: 10,
    fontWeight: '600',
    color: TEXT_MUTED,
  },

  cardBody: {
    padding: 16,
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: SURFACE,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: BORDER,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '600',
    color: TEXT_DARK,
  },
  infoText: {
    fontSize: 13,
    color: TEXT_MUTED,
  },

  itemsContainer: {
    marginTop: 4,
    backgroundColor: SURFACE,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: BORDER,
  },
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  itemsHeaderText: {
    fontSize: 13,
    fontWeight: '600',
    color: TEXT_DARK,
  },
  itemsCount: {
    backgroundColor: BORDER,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 100,
    marginLeft: 'auto',
  },
  itemsCountText: {
    fontSize: 10,
    fontWeight: '700',
    color: TEXT_MUTED,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  itemRowLast: {
    borderBottomWidth: 0,
  },
  itemName: {
    fontSize: 13,
    color: '#374151',
    flex: 1,
  },
  itemQuantity: {
    fontSize: 13,
    color: TEXT_MUTED,
    fontWeight: '500',
  },
  noItemsText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },

  cardFooter: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: BORDER,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  readyButton: {
    backgroundColor: BLUE,
  },
  notifyButton: {
    backgroundColor: '#1D4ED8',
  },
  notifyButtonDone: {
    backgroundColor: '#16A34A',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // States
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  centerText: {
    marginTop: 12,
    fontSize: 14,
    color: TEXT_MUTED,
    fontWeight: '500',
  },
  emptyCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: SURFACE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BORDER,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: TEXT_DARK,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: TEXT_MUTED,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: {
    color: TEXT_DARK,
    fontWeight: '600',
    fontSize: 14,
  },
});