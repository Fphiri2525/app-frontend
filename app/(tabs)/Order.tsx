import {
  FlatList,
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect, useCallback } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { API_URL as API_BASE } from '../../constants/api';

// ─── API bases for this screen ────────────────────────────────────────────────
const OM = `${API_BASE}/api/order-management`;
const USERS = `${API_BASE}/api/users`;
const ASSIGN_DRIVER = `${API_BASE}/api/assign-driver`;

// ─── Types ────────────────────────────────────────────────────────────────────
type OrderStatus  = 'pending' | 'accepted' | 'preparing' | 'ready' | 'on_the_way' | 'delivered' | 'cancelled';
type PayStatus    = 'paid' | 'unpaid' | 'failed';
type PayMethod    = string;
type DeliveryType = 'pickup' | 'delivery';
type Priority     = 'new' | 'urgent' | 'delayed' | 'high_value' | null;

interface Driver {
  id: string;
  name: string;
  email: string;
  phone: string;
}

interface Order {
  id: string;
  customer: string;
  phone: string;
  items: { name: string; qty: number; price: number }[];
  total: number;
  status: OrderStatus;
  paymentMethod: PayMethod;
  paymentStatus: PayStatus;
  deliveryType: DeliveryType;
  time: string;
  estPrepTime: number;
  elapsedMin: number;
  priority: Priority;
  address?: string | null;
  assignedDriver?: Driver | null;
}

interface TodayStats {
  total: number; pending: number; accepted: number; preparing: number;
  ready: number; delivered: number; cancelled: number; revenue: number;
  avg_order_value: number; top_meal: string | null; top_meal_qty: number;
  pending_overdue: number;
  trends: { total_vs_yesterday: number; revenue_vs_yesterday: number; delivered_vs_yesterday: number };
}
interface HourData  { hour: number; label: string; order_count: number; revenue: number }
interface PayData   { method: string; count: number; total_amount: number; percentage: number }
interface MealData  { rank: number; name: string; category: string; count: number; pct: number }
interface AlertItem { id: string; message: string; type: 'warn' | 'info' | 'success' }
interface KitchenOrder {
  id: string; customer: string; status: string;
  deliveryType: string; items: { name: string; qty: number }[];
  elapsedMin: number; estPrepTime: number;
}

const EMPTY_STATS: TodayStats = {
  total: 0, pending: 0, accepted: 0, preparing: 0, ready: 0,
  delivered: 0, cancelled: 0, revenue: 0, avg_order_value: 0,
  top_meal: null, top_meal_qty: 0, pending_overdue: 0,
  trends: { total_vs_yesterday: 0, revenue_vs_yesterday: 0, delivered_vs_yesterday: 0 },
};

// ─── Mini Bar Chart ───────────────────────────────────────────────────────────
function MiniBarChart({ data }: { data: HourData[] }) {
  const maxVal = Math.max(...data.map(d => d.order_count), 1);
  const chartH = 80;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: chartH, gap: 3 }}>
        {data.map((d, i) => {
          const barH   = Math.round((d.order_count / maxVal) * chartH);
          const isPeak = d.order_count === maxVal && d.order_count > 0;
          return (
            <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
              <View style={{ width: '100%', height: Math.max(barH, 2), backgroundColor: isPeak ? '#111' : '#d4d4d4', borderRadius: 3 }} />
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 4, gap: 3 }}>
        {data.map((d, i) => (
          <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 8, color: '#94a3b8' }}>{d.label}</Text>
        ))}
      </View>
    </View>
  );
}

// ─── Stacked bar (payment / status) ──────────────────────────────────────────
function MiniDonut({ segments }: { segments: { value: number; color: string; label: string }[] }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden' }}>
          {segments.map((s, i) => (
            <View key={i} style={{ flex: s.value / total, backgroundColor: s.color }} />
          ))}
        </View>
      </View>
      <View style={{ gap: 4 }}>
        {segments.map((s, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: s.color }} />
            <Text style={{ fontSize: 10, color: '#64748b' }}>{s.label} {Math.round((s.value / total) * 100)}%</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({
  label, value, icon, iconColor, iconBg, trend, trendUp, alert,
}: {
  label: string; value: string; icon: any; iconColor: string; iconBg: string;
  trend?: string; trendUp?: boolean; alert?: boolean;
}) {
  return (
    <View style={styles.statCard}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Text style={styles.statLabel}>{label}</Text>
        <View style={[styles.statIconBox, { backgroundColor: iconBg }]}>
          <Ionicons name={icon} size={16} color={iconColor} />
        </View>
      </View>
      <Text style={[styles.statValue, alert && { color: '#111' }]}>{value}</Text>
      {trend ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 }}>
          <Ionicons name={trendUp ? 'arrow-up' : 'arrow-down'} size={10} color={trendUp ? '#059669' : '#555'} />
          <Text style={{ fontSize: 10, color: trendUp ? '#059669' : '#555' }}>{trend}</Text>
        </View>
      ) : null}
    </View>
  );
}

// ─── Priority Badge ───────────────────────────────────────────────────────────
function PriorityBadge({ priority }: { priority: Priority }) {
  if (!priority) return null;
  const map: Record<string, { label: string; bg: string; color: string }> = {
    new:        { label: 'NEW',     bg: '#f0f0f0', color: '#111' },
    urgent:     { label: 'URGENT',  bg: '#222',    color: '#fff' },
    delayed:    { label: 'DELAYED', bg: '#e8e8e8', color: '#333' },
    high_value: { label: 'HIGH $$', bg: '#f0f0f0', color: '#111' },
  };
  const cfg = map[priority] ?? { label: priority.toUpperCase(), bg: '#f0f0f0', color: '#111' };
  return (
    <View style={{ backgroundColor: cfg.bg, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2, alignSelf: 'flex-start' }}>
      <Text style={{ fontSize: 9, fontWeight: '700', color: cfg.color, letterSpacing: 0.5 }}>{cfg.label}</Text>
    </View>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: OrderStatus }) {
  const map: Record<string, { label: string; bg: string; color: string; dot: string }> = {
    pending:    { label: 'Pending',    bg: '#f5f5f5', color: '#444',    dot: '#999' },
    accepted:   { label: 'Accepted',   bg: '#efefef', color: '#222',    dot: '#555' },
    preparing:  { label: 'Preparing',  bg: '#e8e8e8', color: '#111',    dot: '#333' },
    ready:      { label: 'Ready',      bg: '#f0fdf4', color: '#16a34a', dot: '#4ade80' },
    on_the_way: { label: 'On The Way', bg: '#eff6ff', color: '#2563eb', dot: '#60a5fa' },
    delivered:  { label: 'Delivered',  bg: '#f0fdf4', color: '#059669', dot: '#34d399' },
    completed:  { label: 'Delivered',  bg: '#f0fdf4', color: '#059669', dot: '#34d399' },
    cancelled:  { label: 'Cancelled',  bg: '#f5f5f5', color: '#777',    dot: '#bbb' },
    canceled:   { label: 'Cancelled',  bg: '#f5f5f5', color: '#777',    dot: '#bbb' },
  };
  const cfg = map[status] ?? { label: status ?? 'Unknown', bg: '#f5f5f5', color: '#777', dot: '#bbb' };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: cfg.bg, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 }}>
      <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: cfg.dot }} />
      <Text style={{ fontSize: 11, color: cfg.color, fontWeight: '600' }}>{cfg.label}</Text>
    </View>
  );
}

// ─── Payment Badge ────────────────────────────────────────────────────────────
function PayBadge({ status }: { status: PayStatus }) {
  const map: Record<string, { label: string; bg: string; color: string }> = {
    paid:   { label: 'Paid',   bg: '#f0fdf4', color: '#16a34a' },
    unpaid: { label: 'Unpaid', bg: '#f5f5f5', color: '#666'    },
    failed: { label: 'Failed', bg: '#eeeeee', color: '#333'    },
  };
  const cfg = map[status] ?? { label: status ?? 'Unknown', bg: '#f5f5f5', color: '#666' };
  return (
    <View style={{ backgroundColor: cfg.bg, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 }}>
      <Text style={{ fontSize: 10, color: cfg.color, fontWeight: '600' }}>{cfg.label}</Text>
    </View>
  );
}

// ─── Kitchen Timer Card ───────────────────────────────────────────────────────
function KitchenCard({ order }: { order: KitchenOrder }) {
  const [elapsed, setElapsed] = useState(order.elapsedMin);
  useEffect(() => {
    if (order.status !== 'preparing') return;
    const t = setInterval(() => setElapsed(e => e + 1), 60000);
    return () => clearInterval(t);
  }, [order.status]);
  const overdue  = elapsed > order.estPrepTime;
  const progress = Math.min(elapsed / order.estPrepTime, 1);
  return (
    <View style={[styles.kitchenCard, overdue && styles.kitchenCardUrgent]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontSize: 11, fontWeight: '700', color: '#1e293b' }}>#{order.id}</Text>
        {overdue && (
          <View style={{ backgroundColor: '#e8e8e8', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 }}>
            <Text style={{ fontSize: 9, color: '#111', fontWeight: '700' }}>OVERDUE</Text>
          </View>
        )}
      </View>
      <Text style={{ fontSize: 12, color: '#475569', marginTop: 4 }} numberOfLines={1}>
        {order.items.map(i => `${i.name} x${i.qty}`).join(', ')}
      </Text>
      <Text style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>{order.customer}</Text>
      <View style={{ marginTop: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
          <Text style={{ fontSize: 10, color: '#64748b' }}>{elapsed}m / {order.estPrepTime}m</Text>
          <Text style={[{ fontSize: 11, fontWeight: '700' }, overdue ? { color: '#111' } : { color: '#059669' }]}>
            {overdue ? `+${elapsed - order.estPrepTime}m late` : `${order.estPrepTime - elapsed}m left`}
          </Text>
        </View>
        <View style={{ height: 4, backgroundColor: '#e2e8f0', borderRadius: 2, overflow: 'hidden' }}>
          <View style={{ height: 4, width: `${Math.round(progress * 100)}%`, backgroundColor: overdue ? '#333' : '#111', borderRadius: 2 }} />
        </View>
      </View>
    </View>
  );
}

// ─── Order Card ───────────────────────────────────────────────────────────────
function OrderCardFull({
  order, onStatusChange, onAssignDriver, onViewDetails, onVerifyQR,
}: {
  order: Order;
  onStatusChange: (id: string, s: OrderStatus) => void;
  onAssignDriver: (order: Order) => void;
  onViewDetails:  (order: Order) => void;
  onVerifyQR:     (order: Order) => void;
}) {
  const canAccept  = order.status === 'pending';
  const canPrepare = order.status === 'accepted';
  const canReady   = order.status === 'preparing';

  return (
    <View style={styles.orderCard}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Text style={styles.orderId}>#{order.id}</Text>
            <PriorityBadge priority={order.priority} />
          </View>
          <Text style={styles.orderCustomer}>{order.customer}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="call-outline" size={12} color="#94a3b8" />
            <Text style={{ fontSize: 11, color: '#64748b' }}>{order.phone}</Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <StatusBadge status={order.status} />
          <Text style={styles.orderTotal}>MWK {order.total.toLocaleString()}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={{ gap: 2, marginBottom: 8 }}>
        {order.items.map((item, i) => (
          <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 12, color: '#475569' }}>{item.qty}× {item.name}</Text>
            <Text style={{ fontSize: 12, color: '#94a3b8' }}>MWK {(item.qty * item.price).toLocaleString()}</Text>
          </View>
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name="card-outline" size={13} color="#94a3b8" />
          <Text style={{ fontSize: 11, color: '#64748b' }}>{order.paymentMethod}</Text>
          <PayBadge status={order.paymentStatus} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name={order.deliveryType === 'pickup' ? 'walk-outline' : 'bicycle-outline'} size={13} color="#94a3b8" />
          <Text style={{ fontSize: 11, color: '#64748b' }}>{order.deliveryType === 'pickup' ? 'Self Pickup' : 'Delivery'}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name="time-outline" size={13} color="#94a3b8" />
          <Text style={{ fontSize: 11, color: '#64748b' }}>{order.time}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name="restaurant-outline" size={13} color="#94a3b8" />
          <Text style={{ fontSize: 11, color: '#64748b' }}>Est. {order.estPrepTime}m</Text>
        </View>
      </View>

      {order.deliveryType === 'delivery' && (
        <View style={styles.driverRow}>
          <Ionicons name="bicycle-outline" size={14} color="#64748b" />
          {order.assignedDriver
            ? <Text style={{ fontSize: 12, color: '#475569', flex: 1 }}>Driver: <Text style={{ fontWeight: '600' }}>{order.assignedDriver.name}</Text></Text>
            : <Text style={{ fontSize: 12, color: '#888', flex: 1 }}>No driver assigned</Text>
          }
          <TouchableOpacity onPress={() => onAssignDriver(order)} style={styles.btnOutline}>
            <Text style={styles.btnOutlineText}>{order.assignedDriver ? 'Reassign' : 'Assign Driver'}</Text>
          </TouchableOpacity>
        </View>
      )}

      {order.deliveryType === 'pickup' && order.status === 'ready' && (
        <TouchableOpacity style={styles.qrRow} onPress={() => onVerifyQR(order)}>
          <Ionicons name="qr-code-outline" size={14} color="#111" />
          <Text style={{ fontSize: 12, color: '#111', fontWeight: '600' }}>Verify QR & Mark Collected</Text>
        </TouchableOpacity>
      )}

      <View style={styles.actionRow}>
        {canAccept && (
          <TouchableOpacity style={[styles.actionBtn, styles.btnAccept]} onPress={() => onStatusChange(order.id, 'accepted')}>
            <Ionicons name="checkmark-outline" size={13} color="#fff" />
            <Text style={styles.actionBtnTextWhite}>Accept</Text>
          </TouchableOpacity>
        )}
        {canAccept && (
          <TouchableOpacity style={[styles.actionBtn, styles.btnReject]} onPress={() => onStatusChange(order.id, 'cancelled')}>
            <Ionicons name="close-outline" size={13} color="#555" />
            <Text style={[styles.actionBtnText, { color: '#555' }]}>Reject</Text>
          </TouchableOpacity>
        )}
        {canPrepare && (
          <TouchableOpacity style={[styles.actionBtn, styles.btnPrepare]} onPress={() => onStatusChange(order.id, 'preparing')}>
            <Ionicons name="flame-outline" size={13} color="#111" />
            <Text style={[styles.actionBtnText, { color: '#111' }]}>Preparing</Text>
          </TouchableOpacity>
        )}
        {canReady && (
          <TouchableOpacity style={[styles.actionBtn, styles.btnReady]} onPress={() => onStatusChange(order.id, 'ready')}>
            <Ionicons name="checkmark-circle-outline" size={13} color="#111" />
            <Text style={[styles.actionBtnText, { color: '#111' }]}>Mark Ready</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.actionBtn, styles.btnGhost]} onPress={() => onViewDetails(order)}>
          <Ionicons name="eye-outline" size={13} color="#64748b" />
          <Text style={styles.actionBtnText}>Details</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Alert Banner ─────────────────────────────────────────────────────────────
function AlertBanner({ message, type, onDismiss }: { message: string; type: 'warn' | 'info' | 'success'; onDismiss: () => void }) {
  const colors = {
    warn:    { bg: '#f5f5f5', border: '#ccc',    text: '#111',    icon: 'warning-outline'              as any },
    info:    { bg: '#f0f0f0', border: '#bbb',    text: '#222',    icon: 'information-circle-outline'   as any },
    success: { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', icon: 'checkmark-circle-outline'     as any },
  };
  const c = colors[type];
  return (
    <View style={{ backgroundColor: c.bg, borderColor: c.border, borderWidth: 1, borderRadius: 8, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
      <Ionicons name={c.icon} size={16} color={c.text} />
      <Text style={{ flex: 1, fontSize: 12, color: c.text }}>{message}</Text>
      <TouchableOpacity onPress={onDismiss}>
        <Ionicons name="close" size={16} color={c.text} />
      </TouchableOpacity>
    </View>
  );
}

function trendLabel(pct: number, suffix = 'vs yesterday'): { label: string; up: boolean } {
  const up = pct >= 0;
  return { label: `${up ? '+' : ''}${pct}% ${suffix}`, up };
}

const SECTION = { ORDERS: 'orders', ANALYTICS: 'analytics', KITCHEN: 'kitchen' } as const;
type SectionKey = typeof SECTION[keyof typeof SECTION];

const FILTER_OPTIONS = [
  { id: 'all',        label: 'All'        },
  { id: 'pending',    label: 'Pending'    },
  { id: 'accepted',   label: 'Accepted'   },
  { id: 'preparing',  label: 'Preparing'  },
  { id: 'ready',      label: 'Ready'      },
  { id: 'on_the_way', label: 'On The Way' },
  { id: 'delivered',  label: 'Delivered'  },
  { id: 'cancelled',  label: 'Cancelled'  },
];

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function OrdersScreen() {
  const [orders,           setOrders]           = useState<Order[]>([]);
  const [activeFilter,     setActiveFilter]     = useState('all');
  const [searchQuery,      setSearchQuery]      = useState('');
  const [ordersLoading,    setOrdersLoading]    = useState(true);

  const [todayStats,       setTodayStats]       = useState<TodayStats>(EMPTY_STATS);
  const [hourlyData,       setHourlyData]       = useState<HourData[]>([]);
  const [payMethods,       setPayMethods]       = useState<PayData[]>([]);
  const [topMeals,         setTopMeals]         = useState<MealData[]>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  const [cookingQueue,     setCookingQueue]     = useState<KitchenOrder[]>([]);
  const [readyQueue,       setReadyQueue]       = useState<KitchenOrder[]>([]);
  const [overdueCount,     setOverdueCount]     = useState(0);
  const [kitchenLoading,   setKitchenLoading]   = useState(true);

  const [drivers,          setDrivers]          = useState<Driver[]>([]);
  const [alerts,           setAlerts]           = useState<AlertItem[]>([]);

  const [activeSection,    setActiveSection]    = useState<SectionKey>(SECTION.ORDERS);
  const [showDriverModal,  setShowDriverModal]  = useState(false);
  const [showDetailModal,  setShowDetailModal]  = useState(false);
  const [showQRModal,      setShowQRModal]      = useState(false);
  const [selectedOrder,    setSelectedOrder]    = useState<Order | null>(null);
  const [refreshing,       setRefreshing]       = useState(false);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const [assigningDriverId, setAssigningDriverId] = useState<string | null>(null);

  // Load data on mount only - no automatic refresh interval
  useEffect(() => {
    loadAll();
  }, []);

  // Load orders when filter or search changes
  useEffect(() => {
    loadOrders();
  }, [activeFilter, searchQuery]);

  const loadAll = useCallback(async () => {
    await Promise.all([loadOrders(), loadAnalytics(), loadKitchen(), loadAlerts(), loadDrivers()]);
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }, []);

  // Manual refresh with visual feedback
  const handleManualRefresh = useCallback(async () => {
    setIsManualRefreshing(true);
    await loadAll();
    setIsManualRefreshing(false);
  }, []);

  // ── Fetch helpers ──────────────────────────────────────────────────────────
  const loadOrders = async () => {
    setOrdersLoading(true);
    try {
      const params = new URLSearchParams();
      if (activeFilter !== 'all') params.append('status', activeFilter);
      if (searchQuery)            params.append('search', searchQuery);
      params.append('limit', '100');

      const res  = await fetch(`${OM}/orders?${params}`);
      const json = await res.json();
      if (json.success) setOrders(json.data);
    } catch (err) {
      console.error('loadOrders:', err);
    } finally {
      setOrdersLoading(false);
    }
  };

  const loadAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const [statsRes, hourlyRes, payRes, mealsRes] = await Promise.allSettled([
        fetch(`${OM}/analytics/today`),
        fetch(`${OM}/analytics/hourly`),
        fetch(`${OM}/analytics/payments`),
        fetch(`${OM}/analytics/top-meals`),
      ]);
      if (statsRes.status  === 'fulfilled' && statsRes.value.ok)  { const j = await statsRes.value.json();  if (j.success) setTodayStats(j.data); }
      if (hourlyRes.status === 'fulfilled' && hourlyRes.value.ok) { const j = await hourlyRes.value.json(); if (j.success) setHourlyData(j.data.hours); }
      if (payRes.status    === 'fulfilled' && payRes.value.ok)    { const j = await payRes.value.json();    if (j.success) setPayMethods(j.data); }
      if (mealsRes.status  === 'fulfilled' && mealsRes.value.ok)  { const j = await mealsRes.value.json();  if (j.success) setTopMeals(j.data); }
    } catch (err) {
      console.error('loadAnalytics:', err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const loadKitchen = async () => {
    setKitchenLoading(true);
    try {
      const res  = await fetch(`${OM}/kitchen`);
      const json = await res.json();
      if (json.success) {
        setCookingQueue(json.data.cooking_queue);
        setReadyQueue(json.data.ready_queue);
        setOverdueCount(json.data.overdue_count);
      }
    } catch (err) {
      console.error('loadKitchen:', err);
    } finally {
      setKitchenLoading(false);
    }
  };

  const loadAlerts = async () => {
    try {
      const res  = await fetch(`${OM}/alerts`);
      const json = await res.json();
      if (json.success) setAlerts(json.data);
    } catch (err) { console.error('loadAlerts:', err); }
  };

  // Pulls the real driver list (registered users with role = 'driver')
  const loadDrivers = async () => {
    try {
      const res  = await fetch(`${USERS}/drivers`);
      const json = await res.json();
      if (json.success) {
        setDrivers(
          json.data.map((d: any) => ({
            id: String(d.id),
            name: d.name,
            email: d.email,
            phone: d.phone,
          }))
        );
      }
    } catch (err) { console.error('loadDrivers:', err); }
  };

  // ── Action handlers ────────────────────────────────────────────────────────
  const handleStatusChange = async (id: string, newStatus: OrderStatus) => {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status: newStatus } : o));
    try {
      const res  = await fetch(`${OM}/orders/${id}/status`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (!json.success) {
        loadOrders();
        Alert.alert('Error', json.message || 'Failed to update order status');
      } else {
        loadKitchen();
        loadAnalytics();
      }
    } catch {
      loadOrders();
      Alert.alert('Error', 'Network error — please try again');
    }
  };

  const handleAssignDriver = (order: Order) => { setSelectedOrder(order); setShowDriverModal(true); };

  // Calls POST /api/assign-driver/assign-rider with order_id, rider_name, rider_phone, rider_email
  const handleSelectDriver = async (driver: Driver) => {
    if (!selectedOrder) return;
    setAssigningDriverId(driver.id);
    try {
      const res = await fetch(`${ASSIGN_DRIVER}/assign-rider`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          order_id: selectedOrder.id,
          rider_name: driver.name,
          rider_phone: driver.phone,
          rider_email: driver.email,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setOrders(prev => prev.map(o =>
          o.id === selectedOrder.id
            ? { ...o, assignedDriver: driver, status: 'on_the_way' }
            : o
        ));
        Alert.alert('Driver Assigned', `${driver.name} assigned to Order #${selectedOrder.id}`);
        loadKitchen();
        loadAnalytics();
      } else {
        Alert.alert('Error', json.message || 'Failed to assign driver');
      }
    } catch {
      Alert.alert('Error', 'Failed to assign driver — check your connection');
    }
    setAssigningDriverId(null);
    setShowDriverModal(false);
    setSelectedOrder(null);
  };

  const handleViewDetails = (order: Order) => { setSelectedOrder(order); setShowDetailModal(true); };
  const handleVerifyQR    = (order: Order) => { setSelectedOrder(order); setShowQRModal(true); };

  const handleConfirmQR = async () => {
    if (!selectedOrder) return;
    try {
      const res  = await fetch(`${OM}/orders/${selectedOrder.id}/verify-qr`, { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        setOrders(prev => prev.map(o => o.id === selectedOrder.id ? { ...o, status: 'delivered' } : o));
        Alert.alert('Verified', 'Order marked as collected successfully.');
        loadKitchen();
        loadAnalytics();
      } else {
        Alert.alert('Error', json.message);
      }
    } catch {
      Alert.alert('Error', 'Network error');
    }
    setShowQRModal(false);
    setSelectedOrder(null);
  };

  const dismissAlert = (id: string) => setAlerts(a => a.filter(x => x.id !== id));

  // ── Derived ────────────────────────────────────────────────────────────────
  const filtered = orders.filter(o => {
    if (activeFilter !== 'all' && o.status !== activeFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q) || o.phone.includes(q);
    }
    return true;
  });

  const PAY_COLORS: Record<string, string> = {
    'Airtel Money': '#555',
    'TNM Mpamba':   '#333',
    'Cash':         '#777',
    'Card':         '#999',
  };
  const paySegments = payMethods.map(m => ({
    value: m.count,
    color: PAY_COLORS[m.method] ?? '#aaa',
    label: m.method.split(' ')[0],
  }));

  const statusSegments = [
    { value: todayStats.pending,   color: '#aaa',    label: 'Pending'   },
    { value: todayStats.preparing, color: '#555',    label: 'Preparing' },
    { value: todayStats.delivered, color: '#4ade80', label: 'Done'      },
    { value: todayStats.cancelled, color: '#bbb',    label: 'Cancelled' },
  ].filter(s => s.value > 0);

  const sectionTabs = [
    { key: SECTION.ORDERS,    label: 'Orders',    icon: 'receipt-outline'   as any },
    { key: SECTION.ANALYTICS, label: 'Analytics', icon: 'bar-chart-outline' as any },
    { key: SECTION.KITCHEN,   label: 'Kitchen',   icon: 'flame-outline'     as any },
  ];

  const t = todayStats.trends;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container}>

      {/* ── Header ── */}
      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.pageTitle}>Order Management</Text>
          <Text style={styles.pageSubtitle}>La Crisco Eatery · Mzuni Campus</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>Live</Text>
          </View>
          <TouchableOpacity
            onPress={handleManualRefresh}
            style={{ backgroundColor: '#f0f0f0', borderRadius: 8, padding: 6 }}
            disabled={isManualRefreshing}
          >
            {isManualRefreshing ? (
              <ActivityIndicator size="small" color="#111" />
            ) : (
              <Ionicons name="refresh-outline" size={20} color="#111" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Section Tabs ── */}
      <View style={styles.sectionTabs}>
        {sectionTabs.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.sectionTab, activeSection === tab.key && styles.sectionTabActive]}
            onPress={() => setActiveSection(tab.key)}
          >
            <Ionicons name={tab.icon} size={15} color={activeSection === tab.key ? '#111' : '#94a3b8'} />
            <Text style={[styles.sectionTabText, activeSection === tab.key && styles.sectionTabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#111" />}
      >
        {/* ── Alerts ── */}
        {alerts.length > 0 && (
          <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
            {alerts.map(a => (
              <AlertBanner key={a.id} message={a.message} type={a.type} onDismiss={() => dismissAlert(a.id)} />
            ))}
          </View>
        )}

        {/* ══════════════════════════════════════════════════════
            ANALYTICS SECTION
        ══════════════════════════════════════════════════════ */}
        {activeSection === SECTION.ANALYTICS && (
          <View style={{ padding: 16, gap: 16 }}>
            {analyticsLoading ? (
              <ActivityIndicator color="#111" size="large" style={{ paddingVertical: 40 }} />
            ) : (
              <>
                <View style={styles.statsGrid}>
                  <StatCard label="Total Today"  value={String(todayStats.total)}
                    icon="receipt-outline"          iconColor="#111" iconBg="#f0f0f0"
                    trend={trendLabel(t.total_vs_yesterday).label} trendUp={trendLabel(t.total_vs_yesterday).up} />
                  <StatCard label="Pending"       value={String(todayStats.pending)}
                    icon="time-outline"             iconColor="#555" iconBg="#f5f5f5"
                    trend={todayStats.pending_overdue > 0 ? `${todayStats.pending_overdue} waiting >10 min` : 'All on time'}
                    trendUp={todayStats.pending_overdue === 0} alert={todayStats.pending > 5} />
                  <StatCard label="Preparing"     value={String(todayStats.preparing)}
                    icon="flame-outline"            iconColor="#333" iconBg="#ebebeb"
                    trend="Kitchen active" trendUp />
                  <StatCard label="Completed"     value={String(todayStats.delivered)}
                    icon="checkmark-circle-outline" iconColor="#16a34a" iconBg="#f0fdf4"
                    trend={trendLabel(t.delivered_vs_yesterday).label} trendUp={trendLabel(t.delivered_vs_yesterday).up} />
                  <StatCard label="Cancelled"     value={String(todayStats.cancelled)}
                    icon="close-circle-outline"     iconColor="#777" iconBg="#f5f5f5" />
                  <StatCard label="Revenue Today" value={`MWK ${(todayStats.revenue / 1000).toFixed(0)}K`}
                    icon="cash-outline"             iconColor="#111" iconBg="#f0f0f0"
                    trend={trendLabel(t.revenue_vs_yesterday).label} trendUp={trendLabel(t.revenue_vs_yesterday).up} />
                  <StatCard label="Avg Order"     value={`MWK ${(todayStats.avg_order_value / 1000).toFixed(1)}K`}
                    icon="calculator-outline"       iconColor="#333" iconBg="#ebebeb" />
                  <StatCard label="Top Meal"      value={todayStats.top_meal ?? '—'}
                    icon="star-outline"             iconColor="#555" iconBg="#f5f5f5"
                    trend={todayStats.top_meal ? `${todayStats.top_meal_qty} sold today` : undefined} trendUp />
                </View>

                <View style={styles.chartCard}>
                  <Text style={styles.chartTitle}>Orders per hour — today</Text>
                  {hourlyData.length > 0
                    ? <MiniBarChart data={hourlyData} />
                    : <Text style={{ fontSize: 12, color: '#94a3b8' }}>No orders recorded yet today</Text>
                  }
                </View>

                <View style={styles.chartCard}>
                  <Text style={styles.chartTitle}>Payment methods — today</Text>
                  {paySegments.length > 0
                    ? <MiniDonut segments={paySegments} />
                    : <Text style={{ fontSize: 12, color: '#94a3b8' }}>No confirmed payments yet today</Text>
                  }
                </View>

                <View style={styles.chartCard}>
                  <Text style={styles.chartTitle}>Order status distribution</Text>
                  {statusSegments.length > 0
                    ? <MiniDonut segments={statusSegments} />
                    : <Text style={{ fontSize: 12, color: '#94a3b8' }}>No orders yet today</Text>
                  }
                </View>

                <View style={styles.chartCard}>
                  <Text style={styles.chartTitle}>Top meals today</Text>
                  {topMeals.length === 0
                    ? <Text style={{ fontSize: 12, color: '#94a3b8' }}>No meal data yet</Text>
                    : topMeals.slice(0, 5).map((m, i) => (
                        <View key={i} style={{ marginBottom: 10 }}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                            <Text style={{ fontSize: 12, color: '#1e293b' }}>{m.name}</Text>
                            <Text style={{ fontSize: 12, color: '#94a3b8' }}>{m.count} orders</Text>
                          </View>
                          <View style={{ height: 6, backgroundColor: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                            <View style={{ height: 6, width: `${m.pct}%`, backgroundColor: '#111', borderRadius: 3 }} />
                          </View>
                        </View>
                      ))
                  }
                </View>

                <View style={styles.chartCard}>
                  <Text style={styles.chartTitle}>QR Pickup Verification</Text>
                  <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>
                    Verify a customer QR code to confirm payment and mark order as collected.
                  </Text>
                  <TouchableOpacity style={styles.primaryBtn}>
                    <Ionicons name="qr-code-outline" size={20} color="#fff" />
                    <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>Scan QR Code</Text>
                  </TouchableOpacity>
                  <View style={{ marginTop: 12, gap: 6 }}>
                    <Text style={{ fontSize: 11, color: '#94a3b8', fontWeight: '600' }}>RECENT PICKUPS</Text>
                    {orders.filter(o => o.status === 'delivered' && o.deliveryType === 'pickup').slice(0, 5).map(o => (
                      <View key={o.id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 0.5, borderBottomColor: '#e2e8f0' }}>
                        <Text style={{ fontSize: 12, color: '#475569' }}>#{o.id} — {o.customer}</Text>
                        <Text style={{ fontSize: 11, color: '#94a3b8' }}>{o.time}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </>
            )}
          </View>
        )}

        {/* ══════════════════════════════════════════════════════
            KITCHEN SECTION
        ══════════════════════════════════════════════════════ */}
        {activeSection === SECTION.KITCHEN && (
          <View style={{ padding: 16, gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b' }}>Cooking queue</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {overdueCount > 0 && (
                  <View style={{ backgroundColor: '#e8e8e8', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
                    <Text style={{ fontSize: 11, color: '#111', fontWeight: '600' }}>{overdueCount} overdue</Text>
                  </View>
                )}
                <View style={{ backgroundColor: '#f0f0f0', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
                  <Text style={{ fontSize: 11, color: '#333', fontWeight: '600' }}>{cookingQueue.length} active</Text>
                </View>
              </View>
            </View>

            {kitchenLoading
              ? <ActivityIndicator color="#111" />
              : cookingQueue.length === 0
                ? (
                  <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                    <Ionicons name="checkmark-circle-outline" size={48} color="#86efac" />
                    <Text style={{ color: '#64748b', marginTop: 8 }}>Kitchen is clear!</Text>
                  </View>
                )
                : cookingQueue.map(o => <KitchenCard key={o.id} order={o} />)
            }

            <Text style={{ fontSize: 13, fontWeight: '700', color: '#1e293b', marginTop: 8 }}>
              Ready for pickup / delivery
            </Text>
            {readyQueue.length === 0
              ? <Text style={{ fontSize: 12, color: '#94a3b8' }}>No orders ready yet</Text>
              : readyQueue.map(o => (
                  <View key={o.id} style={[styles.kitchenCard, { borderColor: '#86efac' }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#1e293b' }}>#{o.id}</Text>
                      <View style={{ backgroundColor: '#f0fdf4', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
                        <Text style={{ fontSize: 10, color: '#16a34a', fontWeight: '700' }}>READY</Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>{o.customer}</Text>
                    <Text style={{ fontSize: 11, color: '#94a3b8' }}>
                      {o.items.map(i => `${i.name} x${i.qty}`).join(', ')}
                    </Text>
                    <Text style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                      {o.deliveryType === 'pickup' ? 'Waiting for pickup' : 'Out for delivery'}
                    </Text>
                  </View>
                ))
            }
          </View>
        )}

        {/* ══════════════════════════════════════════════════════
            ORDERS SECTION
        ══════════════════════════════════════════════════════ */}
        {activeSection === SECTION.ORDERS && (
          <View style={{ padding: 16, gap: 12 }}>
            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={18} color="#94a3b8" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search ID, customer, phone…"
                placeholderTextColor="#cbd5e1"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color="#94a3b8" />
                </TouchableOpacity>
              ) : null}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {FILTER_OPTIONS.map(f => (
                  <TouchableOpacity
                    key={f.id}
                    style={[styles.filterPill, activeFilter === f.id && styles.filterPillActive]}
                    onPress={() => setActiveFilter(f.id)}
                  >
                    <Text style={[styles.filterPillText, activeFilter === f.id && styles.filterPillTextActive]}>
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 12, color: '#94a3b8' }}>
                {filtered.length} order{filtered.length !== 1 ? 's' : ''} found
              </Text>
              <TouchableOpacity
                onPress={handleManualRefresh}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                disabled={isManualRefreshing}
              >
                {isManualRefreshing ? (
                  <ActivityIndicator size="small" color="#94a3b8" />
                ) : (
                  <>
                    <Ionicons name="refresh-outline" size={14} color="#94a3b8" />
                    <Text style={{ fontSize: 12, color: '#94a3b8' }}>Refresh</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {ordersLoading ? (
              <ActivityIndicator color="#111" size="large" style={{ paddingVertical: 40 }} />
            ) : filtered.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 60 }}>
                <Ionicons name="receipt-outline" size={56} color="#e2e8f0" />
                <Text style={{ color: '#94a3b8', marginTop: 10 }}>No orders found</Text>
              </View>
            ) : (
              filtered.map(order => (
                <OrderCardFull
                  key={order.id}
                  order={order}
                  onStatusChange={handleStatusChange}
                  onAssignDriver={handleAssignDriver}
                  onViewDetails={handleViewDetails}
                  onVerifyQR={handleVerifyQR}
                />
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* ── Driver Modal ── */}
      <Modal visible={showDriverModal} animationType="slide" transparent
        onRequestClose={() => { setShowDriverModal(false); setSelectedOrder(null); }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Assign Driver</Text>
                <Text style={styles.modalSub}>Order #{selectedOrder?.id}</Text>
              </View>
              <TouchableOpacity onPress={() => { setShowDriverModal(false); setSelectedOrder(null); }}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>
            {drivers.length === 0 ? (
              <View style={{ padding: 24, alignItems: 'center' }}>
                <Ionicons name="bicycle-outline" size={40} color="#e2e8f0" />
                <Text style={{ color: '#94a3b8', marginTop: 8, textAlign: 'center' }}>
                  No drivers found.{'\n'}Add drivers in your system first.
                </Text>
              </View>
            ) : (
              <FlatList
                data={drivers}
                keyExtractor={d => d.id}
                contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
                renderItem={({ item: d }) => (
                  <TouchableOpacity
                    style={styles.driverItem}
                    onPress={() => handleSelectDriver(d)}
                    disabled={assigningDriverId !== null}
                  >
                    <View style={styles.driverAvatar}>
                      <Text style={styles.driverAvatarText}>
                        {d.name.split(' ').map(n => n[0]).join('')}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b' }}>{d.name}</Text>
                      <Text style={{ fontSize: 12, color: '#64748b' }}>{d.phone}</Text>
                    </View>
                    {assigningDriverId === d.id && (
                      <ActivityIndicator size="small" color="#111" />
                    )}
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </View>
      </Modal>

      {/* ── Order Detail Modal ── */}
      <Modal visible={showDetailModal} animationType="slide" transparent
        onRequestClose={() => { setShowDetailModal(false); setSelectedOrder(null); }}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: '90%' }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Order #{selectedOrder?.id}</Text>
                <Text style={styles.modalSub}>{selectedOrder?.time} · {selectedOrder?.customer}</Text>
              </View>
              <TouchableOpacity onPress={() => { setShowDetailModal(false); setSelectedOrder(null); }}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>
            {selectedOrder && (
              <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Customer</Text>
                  <Text style={styles.detailRow}>{selectedOrder.customer}</Text>
                  <Text style={styles.detailRow}>{selectedOrder.phone}</Text>
                </View>
                {selectedOrder.address && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailSectionTitle}>Delivery Address</Text>
                    <Text style={styles.detailRow}>{selectedOrder.address}</Text>
                  </View>
                )}
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Items Ordered</Text>
                  {selectedOrder.items.map((item, i) => (
                    <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
                      <Text style={styles.detailRow}>{item.qty}× {item.name}</Text>
                      <Text style={styles.detailRow}>MWK {(item.qty * item.price).toLocaleString()}</Text>
                    </View>
                  ))}
                  <View style={[styles.divider, { marginVertical: 6 }]} />
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b' }}>Total</Text>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#111' }}>MWK {selectedOrder.total.toLocaleString()}</Text>
                  </View>
                </View>
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Payment & Delivery</Text>
                  <Text style={styles.detailRow}>Method: {selectedOrder.paymentMethod}</Text>
                  <Text style={styles.detailRow}>Status: {selectedOrder.paymentStatus}</Text>
                  <Text style={styles.detailRow}>Type: {selectedOrder.deliveryType === 'pickup' ? 'Self Pickup' : 'Delivery'}</Text>
                  {selectedOrder.assignedDriver && (
                    <Text style={styles.detailRow}>Driver: {selectedOrder.assignedDriver.name}</Text>
                  )}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* ── QR Verification Modal ── */}
      <Modal visible={showQRModal} animationType="slide" transparent
        onRequestClose={() => { setShowQRModal(false); setSelectedOrder(null); }}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: '60%' }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>QR Verification</Text>
              <TouchableOpacity onPress={() => { setShowQRModal(false); setSelectedOrder(null); }}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>
            <View style={{ padding: 24, alignItems: 'center', gap: 16 }}>
              <View style={{ width: 120, height: 120, borderRadius: 16, backgroundColor: '#f8fafc', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#e2e8f0', borderStyle: 'dashed' }}>
                <Ionicons name="qr-code-outline" size={64} color="#94a3b8" />
              </View>
              <Text style={{ fontSize: 13, color: '#64748b', textAlign: 'center' }}>
                Scanning QR for Order #{selectedOrder?.id}{'\n'}Customer: {selectedOrder?.customer}
              </Text>
              <TouchableOpacity style={[styles.primaryBtn, { width: '100%' }]} onPress={handleConfirmQR}>
                <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
                <Text style={{ color: '#fff', fontWeight: '600' }}>Confirm & Mark Collected</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#f8fafc' },
  pageHeader:   { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#e2e8f0', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pageTitle:    { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  pageSubtitle: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  liveBadge:    { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#f0fdf4', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  liveDot:      { width: 7, height: 7, borderRadius: 4, backgroundColor: '#22c55e' },
  liveText:     { fontSize: 11, color: '#16a34a', fontWeight: '600' },

  sectionTabs:          { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#e2e8f0' },
  sectionTab:           { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  sectionTabActive:     { borderBottomColor: '#111' },
  sectionTabText:       { fontSize: 13, color: '#94a3b8', fontWeight: '500' },
  sectionTabTextActive: { color: '#111', fontWeight: '700' },

  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard:  { backgroundColor: '#fff', borderRadius: 12, padding: 14, width: '47.5%', borderWidth: 0.5, borderColor: '#e2e8f0', gap: 4 },
  statLabel: { fontSize: 11, color: '#94a3b8', fontWeight: '500' },
  statValue: { fontSize: 20, fontWeight: '700', color: '#1e293b' },
  statIconBox: { width: 30, height: 30, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },

  chartCard:  { backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 0.5, borderColor: '#e2e8f0', gap: 8 },
  chartTitle: { fontSize: 13, fontWeight: '700', color: '#1e293b' },

  searchBar:   { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 0.5, borderColor: '#e2e8f0', gap: 8 },
  searchInput: { flex: 1, fontSize: 14, color: '#1e293b' },

  filterPill:           { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#f1f5f9' },
  filterPillActive:     { backgroundColor: '#111' },
  filterPillText:       { fontSize: 12, color: '#64748b', fontWeight: '500' },
  filterPillTextActive: { color: '#fff', fontWeight: '700' },

  orderCard:     { backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 0.5, borderColor: '#e2e8f0' },
  orderId:       { fontSize: 14, fontWeight: '700', color: '#1e293b' },
  orderCustomer: { fontSize: 13, fontWeight: '600', color: '#334155' },
  orderTotal:    { fontSize: 14, fontWeight: '700', color: '#111' },
  divider:       { height: 0.5, backgroundColor: '#e2e8f0', marginVertical: 10 },

  driverRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#f8fafc', borderRadius: 8, padding: 10, marginBottom: 10, borderWidth: 0.5, borderColor: '#e2e8f0' },
  qrRow:     { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#f0f0f0', borderRadius: 8, padding: 10, marginBottom: 10 },

  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },

  btnAccept:  { backgroundColor: '#16a34a' },
  btnReject:  { backgroundColor: '#f5f5f5', borderWidth: 0.5, borderColor: '#ccc' },
  btnPrepare: { backgroundColor: '#ebebeb', borderWidth: 0.5, borderColor: '#ccc' },
  btnReady:   { backgroundColor: '#f0f0f0', borderWidth: 0.5, borderColor: '#bbb' },
  btnGhost:   { backgroundColor: '#f8fafc', borderWidth: 0.5, borderColor: '#e2e8f0' },

  actionBtnText:      { fontSize: 11, fontWeight: '600', color: '#333' },
  actionBtnTextWhite: { fontSize: 11, fontWeight: '600', color: '#fff' },

  btnOutline:     { borderWidth: 0.5, borderColor: '#ccc', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5 },
  btnOutlineText: { fontSize: 11, color: '#555', fontWeight: '600' },

  kitchenCard:       { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 2 },
  kitchenCardUrgent: { borderColor: '#bbb' },

  primaryBtn: { backgroundColor: '#111', borderRadius: 10, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet:   { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%', paddingBottom: 24 },
  modalHandle:  { width: 40, height: 4, backgroundColor: '#e2e8f0', borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 8 },
  modalHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#e2e8f0' },
  modalTitle:   { fontSize: 17, fontWeight: '700', color: '#1e293b' },
  modalSub:     { fontSize: 12, color: '#94a3b8', marginTop: 2 },

  driverItem:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#f1f5f9', gap: 12 },
  driverAvatar:     { width: 42, height: 42, borderRadius: 21, backgroundColor: '#111', justifyContent: 'center', alignItems: 'center' },
  driverAvatarText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  detailSection:      { backgroundColor: '#f8fafc', borderRadius: 12, padding: 14, gap: 4 },
  detailSectionTitle: { fontSize: 11, fontWeight: '700', color: '#94a3b8', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  detailRow:          { fontSize: 13, color: '#475569' },
});