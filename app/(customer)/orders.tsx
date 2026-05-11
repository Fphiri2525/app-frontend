import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { TopBar } from './_layout';

type Order = {
  id: string;
  status: 'pending' | 'preparing' | 'ready' | 'delivered';
  items: string;
  date: string;
  total: number;
};

const STATUS_CONFIG: Record<string, { color: string; bg: string; icon: string; label: string }> = {
  pending:   { color: '#D97706', bg: '#FEF3C7', icon: 'time-outline',       label: 'Pending'   },
  preparing: { color: '#2563EB', bg: '#EFF6FF', icon: 'flame-outline',      label: 'Preparing' },
  ready:     { color: '#059669', bg: '#D1FAE5', icon: 'checkmark-circle-outline', label: 'Ready' },
  delivered: { color: '#6B7280', bg: '#F3F4F6', icon: 'bag-check-outline',  label: 'Delivered' },
};

const OrderCard = ({ order }: { order: Order }) => {
  const cfg = STATUS_CONFIG[order.status];

  return (
    <View style={styles.card}>
      {/* Card Header */}
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.orderId}>Order #{order.id}</Text>
          <Text style={styles.orderDate}>{order.date}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
          <Ionicons name={cfg.icon as any} size={13} color={cfg.color} />
          <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      {/* Items */}
      <Text style={styles.orderItems}>{order.items}</Text>

      {/* Footer */}
      <View style={styles.cardFooter}>
        <View style={styles.totalWrap}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>MWK {order.total.toLocaleString()}</Text>
        </View>

        {order.status === 'ready' && (
          <TouchableOpacity style={styles.trackBtn}>
            <Ionicons name="location-outline" size={15} color="#fff" />
            <Text style={styles.trackBtnText}>Track Delivery</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default function OrdersScreen() {
  const orders: Order[] = [
    { id: '1023', status: 'pending',   items: 'Beef Burger x1, French Fries x2', date: 'Oct 24, 2023 • 12:30 PM', total: 8500  },
    { id: '1022', status: 'ready',     items: 'Margherita Pizza x1, Coke x2',    date: 'Oct 23, 2023 • 07:15 PM', total: 12300 },
    { id: '1021', status: 'delivered', items: 'Chicken Salad x2',                date: 'Oct 22, 2023 • 01:45 PM', total: 6700  },
  ];

  return (
    <View style={styles.container}>
      {/* ── Shared TopBar ── */}
      <TopBar title="My Orders" />

      {/* Summary strip */}
      <View style={styles.strip}>
        {[
          { label: 'All Orders', value: String(orders.length) },
          { label: 'Active',     value: String(orders.filter(o => o.status !== 'delivered').length) },
          { label: 'Delivered',  value: String(orders.filter(o => o.status === 'delivered').length) },
        ].map((s, i) => (
          <View key={i} style={[styles.stripItem, i === 1 && styles.stripItemHL]}>
            <Text style={[styles.stripValue, i === 1 && styles.stripValueHL]}>{s.value}</Text>
            <Text style={styles.stripLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      <FlatList
        data={orders}
        keyExtractor={item => item.id}
        renderItem={({ item }) => <OrderCard order={item} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIcon}>
              <Ionicons name="receipt-outline" size={44} color="#CBD5E1" />
            </View>
            <Text style={styles.emptyTitle}>No orders yet</Text>
            <Text style={styles.emptySub}>Your order history will appear here</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#F9FAFB' },
  listContent: { padding: 16, paddingBottom: 30 },

  // Summary strip
  strip: {
    flexDirection: 'row', backgroundColor: '#FFFFFF',
    paddingVertical: 14, paddingHorizontal: 16,
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
    gap: 8,
  },
  stripItem: {
    flex: 1, alignItems: 'center', paddingVertical: 10,
    borderRadius: 10, backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB',
  },
  stripItemHL:  { backgroundColor: '#EFF6FF', borderColor: '#DBEAFE' },
  stripValue:   { fontSize: 20, fontWeight: '900', color: '#6B7280' },
  stripValueHL: { color: '#2563EB' },
  stripLabel:   { fontSize: 10, fontWeight: '600', color: '#9CA3AF', marginTop: 2 },

  // Card
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: '#E5E7EB',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12,
  },
  orderId:    { fontSize: 15, fontWeight: '800', color: '#111827' },
  orderDate:  { fontSize: 11, color: '#9CA3AF', fontWeight: '500', marginTop: 2 },
  statusBadge:{ flexDirection: 'row', alignItems: 'center', gap: 5,
                paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20 },
  statusText: { fontSize: 11, fontWeight: '700' },
  divider:    { height: 1, backgroundColor: '#F3F4F6', marginBottom: 12 },
  orderItems: { fontSize: 13, color: '#4B5563', lineHeight: 19, fontWeight: '500' },

  cardFooter: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14,
  },
  totalWrap:  { gap: 2 },
  totalLabel: { fontSize: 11, color: '#9CA3AF', fontWeight: '500' },
  totalValue: { fontSize: 17, fontWeight: '800', color: '#2563EB' },
  trackBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#2563EB', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10,
  },
  trackBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  // Empty
  emptyWrap:  { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyIcon:  { width: 84, height: 84, borderRadius: 42, backgroundColor: '#F1F5F9',
                alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: '#374151' },
  emptySub:   { fontSize: 13, color: '#9CA3AF', fontWeight: '500' },
});