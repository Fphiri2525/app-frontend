import {
  ScrollView,
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect, useCallback, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import OrderCard from '../../components/DashBoard/orderCard';
import { API_URL as API_BASE } from '../../constants/api';

const { width } = Dimensions.get('window');
const TILE_WIDTH = (width - 32 - 10) / 2;

// ─── Types ────────────────────────────────────────────────
interface Stats {
  totalOrders:      number;
  totalRevenue:     string;
  pendingOrders:    number;
  activeDeliveries: number;
  completedOrders:  number;
}
interface TopMeal {
  name: string;
  count: number;
  category: string;
}
interface SaleDay {
  day: string;
  revenue: number;
  orders: number;
}
interface TopCustomer {
  customer_name: string;
  phone:         string;
  total_orders:  number;
  total_spent:   string;
  initials:      string;
}
interface PaymentSummary {
  airtel:  string;
  tnm:     string;
  pending: string;
  failed:  string;
}

// ─── Helpers ─────────────────────────────────────────────
function toInitials(name: string): string {
  if (!name || typeof name !== 'string') return '??';
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || '??'
  );
}

function fmtMWK(amount: number | string): string {
  const num =
    typeof amount === 'string'
      ? parseFloat(amount.replace(/[^0-9.]/g, ''))
      : amount;
  if (isNaN(num)) return 'MWK 0';
  return `MWK ${Number(num).toLocaleString()}`;
}

// ── Safe fetch: never throws, always returns parsed JSON or null ──
async function safeFetch(url: string): Promise<any | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  } catch {
    return null;
  }
}

// ─── Mini bar chart ───────────────────────────────────────
function SalesBarChart({ data }: { data: SaleDay[] }) {
  const maxRev = Math.max(...data.map((d) => d.revenue), 1);
  return (
    <View style={chartStyles.wrap}>
      {data.map((d, i) => {
        const barH = Math.max(4, (d.revenue / maxRev) * 88);
        return (
          <View key={i} style={chartStyles.col}>
            <Text style={chartStyles.val}>
              {d.revenue >= 1000 ? `${Math.round(d.revenue / 1000)}k` : String(d.revenue)}
            </Text>
            <View style={chartStyles.barBg}>
              <View style={[chartStyles.barFill, { height: barH }]} />
            </View>
            <Text style={chartStyles.day}>{d.day.slice(0, 3)}</Text>
          </View>
        );
      })}
    </View>
  );
}
const chartStyles = StyleSheet.create({
  wrap:    { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 132, paddingTop: 20 },
  col:     { flex: 1, alignItems: 'center', gap: 3 },
  val:     { fontSize: 9, color: '#aaa', marginBottom: 2 },
  barBg:   { width: 18, height: 88, backgroundColor: '#f0f0f0', borderRadius: 6, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', backgroundColor: '#111', borderRadius: 6 },
  day:     { fontSize: 10, color: '#aaa', marginTop: 4 },
});

// ─── Meal popularity bar ──────────────────────────────────
function MealBar({ meal, max, rank }: { meal: TopMeal; max: number; rank: number }) {
  const pct = max > 0 ? (meal.count / max) * 100 : 0;
  return (
    <View style={mealStyles.row}>
      <Text style={mealStyles.rank}>{rank}</Text>
      <View style={mealStyles.info}>
        <View style={mealStyles.nameRow}>
          <Text style={mealStyles.name} numberOfLines={1}>{meal.name}</Text>
          <Text style={mealStyles.cat}>{meal.category || '—'}</Text>
        </View>
        <View style={mealStyles.trackBg}>
          <View style={[mealStyles.trackFill, { width: `${pct}%` }]} />
        </View>
      </View>
      <Text style={mealStyles.count}>{meal.count}</Text>
    </View>
  );
}
const mealStyles = StyleSheet.create({
  row:       { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  rank:      { fontSize: 11, color: '#ccc', width: 14, textAlign: 'right' },
  info:      { flex: 1 },
  nameRow:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 },
  name:      { fontSize: 13, color: '#111', fontWeight: '600', flex: 1 },
  cat:       { fontSize: 10, color: '#bbb', marginLeft: 6 },
  trackBg:   { height: 5, backgroundColor: '#f0f0f0', borderRadius: 3, overflow: 'hidden' },
  trackFill: { height: '100%', backgroundColor: '#111', borderRadius: 3 },
  count:     { fontSize: 13, fontWeight: '700', color: '#111', width: 26, textAlign: 'right' },
});

// ─── Status pill ──────────────────────────────────────────
const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  Paid:    { bg: '#f0f7ee', text: '#3a7d44' },
  Pending: { bg: '#fff8ec', text: '#b76e00' },
  Failed:  { bg: '#fff0f0', text: '#c0392b' },
};
function StatusPill({ status }: { status: string }) {
  const c = STATUS_COLORS[status] ?? { bg: '#f5f5f5', text: '#777' };
  return (
    <View style={[pillStyles.pill, { backgroundColor: c.bg }]}>
      <Text style={[pillStyles.text, { color: c.text }]}>{status}</Text>
    </View>
  );
}
const pillStyles = StyleSheet.create({
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  text: { fontSize: 10, fontWeight: '700' },
});

// ─── Section header ───────────────────────────────────────
function SectionHeader({
  title, actionLabel, onAction,
}: { title: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={shStyles.row}>
      <View style={shStyles.accent} />
      <Text style={shStyles.title}>{title}</Text>
      {actionLabel && onAction && (
        <TouchableOpacity style={shStyles.btn} onPress={onAction} activeOpacity={0.7}>
          <Text style={shStyles.btnText}>{actionLabel}</Text>
          <Ionicons name="arrow-forward" size={12} color="#111" />
        </TouchableOpacity>
      )}
    </View>
  );
}
const shStyles = StyleSheet.create({
  row:     { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  accent:  { width: 3, height: 18, backgroundColor: '#111', borderRadius: 2, marginRight: 8 },
  title:   { fontSize: 16, fontWeight: '800', color: '#111', letterSpacing: -0.3, flex: 1 },
  btn:     { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: '#f5f5f5', borderRadius: 8, borderWidth: 1, borderColor: '#eee' },
  btnText: { fontSize: 11, fontWeight: '700', color: '#111' },
});

// ─── Mock fallbacks ───────────────────────────────────────
const MOCK_STATS: Stats = {
  totalOrders: 0, totalRevenue: 'MWK 0',
  pendingOrders: 0, activeDeliveries: 0, completedOrders: 0,
};
const MOCK_SALES: SaleDay[] = [
  { day: 'Monday',    revenue: 0, orders: 0 },
  { day: 'Tuesday',   revenue: 0, orders: 0 },
  { day: 'Wednesday', revenue: 0, orders: 0 },
  { day: 'Thursday',  revenue: 0, orders: 0 },
  { day: 'Friday',    revenue: 0, orders: 0 },
  { day: 'Saturday',  revenue: 0, orders: 0 },
  { day: 'Sunday',    revenue: 0, orders: 0 },
];
const MOCK_PAYMENTS: PaymentSummary = {
  airtel: 'MWK 0', tnm: 'MWK 0', pending: 'MWK 0', failed: '0 txns',
};

// ─── Main dashboard ───────────────────────────────────────
export default function DashboardScreen() {
  const router = useRouter();

  const [recentOrders,  setRecentOrders]  = useState<any[]>([]);
  const [stats,         setStats]         = useState<Stats>(MOCK_STATS);
  const [topMeals,      setTopMeals]      = useState<TopMeal[]>([]);
  const [salesData,     setSalesData]     = useState<SaleDay[]>(MOCK_SALES);
  const [topCustomers,  setTopCustomers]  = useState<TopCustomer[]>([]);
  const [payments,      setPayments]      = useState<PaymentSummary>(MOCK_PAYMENTS);
  const [loading,       setLoading]       = useState(true);
  const [liveNew,       setLiveNew]       = useState(0);

  // ── useCallback ensures the function reference is stable,
  //    so it won't re-trigger the useEffect on every render ──
  const fetchDashboardData = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);
    try {
      const [dash, sales, meals, customers, tx, orders] = await Promise.all([
        safeFetch(`${API_BASE}/api/statistics/dashboard`),
        safeFetch(`${API_BASE}/api/statistics/sales/weekly`),
        safeFetch(`${API_BASE}/api/statistics/menu/popularity`),
        safeFetch(`${API_BASE}/api/statistics/customers/top?limit=5`),
        safeFetch(`${API_BASE}/api/statistics/transactions`),
        safeFetch(`${API_BASE}/api/orders?limit=10`),
      ]);

      // 1️⃣  Dashboard KPIs
      if (dash?.success && dash?.data) {
        const d = dash.data;
        setStats({
          totalOrders:      Number(d.orders_today?.total      ?? 0),
          totalRevenue:     fmtMWK(d.revenue?.today           ?? 0),
          pendingOrders:    Number(d.orders_today?.pending    ?? 0),
          activeDeliveries: Number(d.orders_today?.preparing  ?? 0),
          completedOrders:  Number(d.orders_today?.delivered  ?? 0),
        });
        setLiveNew(Number(d.orders_today?.pending ?? 0));
      }

      // 2️⃣  Weekly sales — always keep all 7 days
      if (sales?.success && Array.isArray(sales?.data?.days)) {
        const dayMap: Record<string, SaleDay> = {};
        MOCK_SALES.forEach((d) => { dayMap[d.day] = { ...d }; });
        sales.data.days.forEach((d: any) => {
          if (d.day) {
            dayMap[d.day] = {
              day:     d.day,
              revenue: Number(d.total_revenue ?? 0),
              orders:  Number(d.total_orders  ?? 0),
            };
          }
        });
        setSalesData(Object.values(dayMap));
      }

      // 3️⃣  Most ordered meals
      if (meals?.success && Array.isArray(meals?.data?.items)) {
        setTopMeals(
          meals.data.items.slice(0, 5).map((item: any) => ({
            name:     item.menu_name  ?? item.name ?? 'Unknown',
            count:    Number(item.times_ordered ?? item.count ?? 0),
            category: item.category ?? '—',
          }))
        );
      }

      // 4️⃣  Top customers
      if (customers?.success && Array.isArray(customers?.data?.top_customers)) {
        setTopCustomers(
          customers.data.top_customers.map((c: any) => {
            const name = c.customer_name ?? c.name ?? 'Guest';
            return {
              customer_name: name,
              phone:         String(c.phone ?? 'N/A'),
              total_orders:  Number(c.total_orders ?? 0),
              total_spent:   typeof c.total_spent === 'string'
                               ? c.total_spent
                               : fmtMWK(c.total_spent ?? 0),
              initials:      toInitials(name),
            };
          })
        );
      }

      // 5️⃣  Payment summary
      if (tx?.success && Array.isArray(tx?.data?.by_method)) {
        const byMethod: Record<string, number> = {};
        tx.data.by_method.forEach((m: any) => {
          const key = String(m.payment_method ?? '').toLowerCase();
          byMethod[key] = Number(m.total_amount ?? 0);
        });
        const pendingAmt = tx.data.by_method.reduce(
          (sum: number, m: any) =>
            sum + (Number(m.pending ?? 0) > 0 ? Number(m.total_amount ?? 0) : 0),
          0
        );
        const failedTx = Number(tx.data.overall?.failed_count ?? 0);
        setPayments({
          airtel:  fmtMWK(byMethod['airtel_money'] ?? byMethod['mobile_money'] ?? byMethod['airtel'] ?? 0),
          tnm:     fmtMWK(byMethod['mpamba']        ?? byMethod['tnm']          ?? 0),
          pending: fmtMWK(pendingAmt),
          failed:  `${failedTx} txn${failedTx !== 1 ? 's' : ''}`,
        });
      }

      // 6️⃣  Recent orders
      if (orders?.success && Array.isArray(orders?.data)) {
        setRecentOrders(
          orders.data.slice(0, 5).map((o: any) => ({
            id:             o.order_id      ?? o.id ?? String(Math.random()),
            customer:       o.customer_name ?? o.customer ?? 'Guest',
            total:          fmtMWK(o.total_amount ?? o.total ?? 0),
            status:         o.status        ?? 'pending',
            time:           o.created_at    ?? o.time ?? '',
            deliveryMethod: o.order_type    ?? o.delivery_method ?? 'pickup',
            assignedDriver: o.assigned_driver ?? null,
            items:          Array.isArray(o.items) ? o.items : [],
          }))
        );
      }

    } catch (err) {
      console.error('[DASHBOARD] Unexpected error:', err);
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []); // ← empty deps: function never changes between renders

  useEffect(() => {
    // Initial load — show spinner
    fetchDashboardData(true);

    // Poll every 30s silently (no spinner flash)
    const t = setInterval(() => fetchDashboardData(false), 30_000);
    return () => clearInterval(t);
  }, [fetchDashboardData]); // ← stable ref, so this runs only once

  const maxMeal = topMeals.length > 0 ? topMeals[0].count : 1;

  return (
    <View style={s.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        {/* ── Date / Live / Refresh ── */}
        <View style={s.dateBanner}>
          <Ionicons name="calendar-outline" size={13} color="#888" />
          <Text style={s.dateText}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </Text>
          <View style={s.livePill}>
            <View style={s.liveDot} />
            <Text style={s.liveLabel}>Live</Text>
          </View>
          <TouchableOpacity onPress={() => fetchDashboardData(true)} style={s.refreshBtn}>
            <Ionicons name="refresh-outline" size={14} color="#111" />
            <Text style={s.refreshText}>Refresh</Text>
          </TouchableOpacity>
        </View>

        {/* ── Welcome ── */}
        <View style={s.welcomeRow}>
          <View>
            <Text style={s.welcomeTitle}>La Crisco Eatery</Text>
            <Text style={s.welcomeSub}>Mzuzu University · Manager overview</Text>
          </View>
          <View style={s.brandBadge}>
            <Ionicons name="restaurant" size={20} color="#fff" />
          </View>
        </View>

        {/* ── Stats ── */}
        {loading ? (
          <View style={s.loadingWrap}>
            <ActivityIndicator size="large" color="#111" />
            <Text style={s.loadingText}>Loading dashboard…</Text>
          </View>
        ) : (
          <View style={s.statsGrid}>
            <TouchableOpacity style={s.heroCard} activeOpacity={0.88} onPress={() => router.push('/Order' as any)}>
              <View style={s.heroInner}>
                <View>
                  <Text style={s.heroLabel}>Total Orders Today</Text>
                  <Text style={s.heroValue}>{stats.totalOrders}</Text>
                </View>
                <View style={s.heroIcon}>
                  <Ionicons name="receipt-outline" size={28} color="#fff" />
                </View>
              </View>
              <View style={s.heroFooter}>
                <Ionicons name="trending-up" size={13} color="rgba(255,255,255,0.55)" />
                <Text style={s.heroFooterText}>Tap to manage all orders</Text>
                {liveNew > 0 && (
                  <View style={s.newBadge}>
                    <Text style={s.newBadgeText}>{liveNew} pending</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>

            <View style={s.gridRow}>
              <TouchableOpacity style={s.statCard} activeOpacity={0.85} onPress={() => router.push('/payment' as any)}>
                <View style={s.statIcon}><Ionicons name="cash-outline" size={17} color="#111" /></View>
                <Text style={s.statLabel}>Revenue Today</Text>
                <Text style={s.statValue} numberOfLines={1} adjustsFontSizeToFit>{stats.totalRevenue}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.statCard} activeOpacity={0.85} onPress={() => router.push('/Order' as any)}>
                <View style={s.statIcon}><Ionicons name="time-outline" size={17} color="#e05c2a" /></View>
                <Text style={s.statLabel}>Pending</Text>
                <Text style={[s.statValue, { color: stats.pendingOrders > 0 ? '#e05c2a' : '#111' }]}>
                  {stats.pendingOrders}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={s.gridRow}>
              <TouchableOpacity style={s.statCard} activeOpacity={0.85} onPress={() => router.push('/Order' as any)}>
                <View style={s.statIcon}><Ionicons name="checkmark-circle-outline" size={17} color="#3a7d44" /></View>
                <Text style={s.statLabel}>Delivered</Text>
                <Text style={[s.statValue, { color: '#3a7d44' }]}>{stats.completedOrders}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.statCard} activeOpacity={0.85} onPress={() => router.push('/Order' as any)}>
                <View style={s.statIcon}><Ionicons name="bicycle-outline" size={17} color="#2c5fcc" /></View>
                <Text style={s.statLabel}>Preparing</Text>
                <Text style={[s.statValue, { color: '#2c5fcc' }]}>{stats.activeDeliveries}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={s.divider} />

        {/* ── Sales Chart ── */}
        <View style={s.section}>
          <SectionHeader title="Sales This Week" />
          <View style={s.card}>
            <SalesBarChart data={salesData} />
            <View style={s.chartLegend}>
              <View style={s.legendItem}>
                <View style={[s.legendDot, { backgroundColor: '#111' }]} />
                <Text style={s.legendText}>Daily revenue (MWK)</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={s.divider} />

        {/* ── Most Ordered Meals ── */}
        <View style={s.section}>
          <SectionHeader title="Most Ordered Meals" actionLabel="Menu" onAction={() => router.push('/menu' as any)} />
          <View style={s.card}>
            {topMeals.length === 0
              ? <Text style={s.emptyText}>No meal data yet</Text>
              : topMeals.map((m, i) => <MealBar key={i} meal={m} max={maxMeal} rank={i + 1} />)
            }
          </View>
        </View>

        <View style={s.divider} />

        {/* ── Recent Orders ── */}
        <View style={s.section}>
          <SectionHeader title="Recent Orders" actionLabel="View all" onAction={() => router.push('/Order' as any)} />
          {recentOrders.length === 0 ? (
            <View style={s.empty}>
              <Ionicons name="restaurant-outline" size={36} color="#ddd" />
              <Text style={s.emptyText}>No recent orders</Text>
            </View>
          ) : (
            recentOrders.map((order: any) => (
              <OrderCard
                key={order.id}
                orderId={order.id}
                customerName={order.customer}
                total={order.total}
                status={order.status}
                time={order.time}
                deliveryMethod={order.deliveryMethod}
                assignedDriver={order.assignedDriver}
                items={order.items}
                onPress={() => router.push('/Order' as any)}
              />
            ))
          )}
        </View>

        <View style={s.divider} />

        {/* ── Payment Summary ── */}
        <View style={s.section}>
          <SectionHeader title="Payment Summary" actionLabel="Details" onAction={() => router.push('/payment' as any)} />
          <View style={s.gridRow}>
            <View style={[s.payCard, { borderLeftColor: '#e05c2a' }]}>
              <View style={s.payCardTop}>
                <Ionicons name="phone-portrait-outline" size={14} color="#e05c2a" />
                <Text style={s.payProvider}>Airtel Money</Text>
              </View>
              <Text style={s.payAmount}>{payments.airtel}</Text>
              <StatusPill status="Paid" />
            </View>
            <View style={[s.payCard, { borderLeftColor: '#2c5fcc' }]}>
              <View style={s.payCardTop}>
                <Ionicons name="phone-portrait-outline" size={14} color="#2c5fcc" />
                <Text style={s.payProvider}>TNM Mpamba</Text>
              </View>
              <Text style={s.payAmount}>{payments.tnm}</Text>
              <StatusPill status="Paid" />
            </View>
          </View>
          <View style={[s.gridRow, { marginTop: 10 }]}>
            <View style={s.alertCardWarn}>
              <Ionicons name="time-outline" size={15} color="#b76e00" />
              <View>
                <Text style={s.alertLabel}>Pending Amount</Text>
                <Text style={[s.alertValue, { color: '#b76e00' }]}>{payments.pending}</Text>
              </View>
            </View>
            <View style={s.alertCardDanger}>
              <Ionicons name="close-circle-outline" size={15} color="#c0392b" />
              <View>
                <Text style={s.alertLabel}>Failed Txns</Text>
                <Text style={[s.alertValue, { color: '#c0392b' }]}>{payments.failed}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={s.divider} />

        {/* ── QR Ticket Verification ── */}
        <View style={s.section}>
          <SectionHeader title="QR Ticket Verification" />
          <View style={s.qrRow}>
            {[
              { icon: 'qr-code-outline',       label: 'Scan QR',   sub: 'Verify pickup' },
              { icon: 'ticket-outline',         label: 'Tickets',   sub: `${liveNew} awaiting` },
              { icon: 'checkmark-done-outline', label: 'Collected', sub: `${stats.completedOrders} today` },
            ].map((item) => (
              <TouchableOpacity key={item.label} style={s.qrCard} activeOpacity={0.78}>
                <View style={s.qrIcon}>
                  <Ionicons name={item.icon as any} size={26} color="#111" />
                </View>
                <Text style={s.qrLabel}>{item.label}</Text>
                <Text style={s.qrSub}>{item.sub}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={s.divider} />

        {/* ── Top Customers ── */}
        <View style={s.section}>
          <SectionHeader title="Top Customers" actionLabel="All customers" onAction={() => router.push('/users' as any)} />
          {topCustomers.length === 0 ? (
            <View style={s.empty}>
              <Ionicons name="people-outline" size={36} color="#ddd" />
              <Text style={s.emptyText}>No customer data yet</Text>
            </View>
          ) : (
            topCustomers.map((c, i) => (
              <View
                key={`${c.phone}-${i}`}
                style={[s.customerRow, i === topCustomers.length - 1 && { borderBottomWidth: 0 }]}
              >
                <Text style={s.custRank}>#{i + 1}</Text>
                <View style={s.custAvatar}>
                  <Text style={s.custInitials}>{c.initials}</Text>
                </View>
                <View style={s.custInfo}>
                  <Text style={s.custName}>{c.customer_name}</Text>
                  <Text style={s.custPhone}>{c.phone}</Text>
                </View>
                <View style={s.custStats}>
                  <Text style={s.custOrders}>{c.total_orders} orders</Text>
                  <Text style={s.custSpent}>{c.total_spent}</Text>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={s.divider} />

        {/* ── Quick Actions ── */}
        <View style={s.section}>
          <SectionHeader title="Quick Actions" />
          <View style={s.tilesGrid}>
            {[
              { label: 'All Orders',  icon: 'list-outline',        route: '/Order'    },
              { label: 'Add Item',    icon: 'add-circle-outline',  route: '/menu'     },
              { label: 'Payments',    icon: 'cash-outline',        route: '/payment'  },
              { label: 'Customers',   icon: 'people-outline',      route: '/users'    },
              { label: 'Reports',     icon: 'bar-chart-outline',   route: '/Order'    },
              { label: 'Settings',    icon: 'settings-outline',    route: '/settings' },
            ].map((a) => (
              <TouchableOpacity
                key={a.label}
                style={s.tile}
                activeOpacity={0.75}
                onPress={() => router.push(a.route as any)}
              >
                <View style={s.tileIcon}>
                  <Ionicons name={a.icon as any} size={22} color="#111" />
                </View>
                <Text style={s.tileLabel}>{a.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────
const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  scroll:    { flexGrow: 1 },

  dateBanner:  { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 9, backgroundColor: '#fafafa', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  dateText:    { fontSize: 11, color: '#888', fontWeight: '600', flex: 1, letterSpacing: 0.2 },
  livePill:    { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: '#f0f7ee', borderRadius: 20 },
  liveDot:     { width: 6, height: 6, borderRadius: 3, backgroundColor: '#3a7d44' },
  liveLabel:   { fontSize: 10, color: '#3a7d44', fontWeight: '700' },
  refreshBtn:  { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e8e8e8' },
  refreshText: { fontSize: 11, color: '#111', fontWeight: '600' },

  welcomeRow:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 18, paddingBottom: 4 },
  welcomeTitle: { fontSize: 22, fontWeight: '800', color: '#111', letterSpacing: -0.4 },
  welcomeSub:   { fontSize: 12, color: '#999', marginTop: 2, fontWeight: '500' },
  brandBadge:   { width: 42, height: 42, borderRadius: 12, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center' },

  loadingWrap: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  loadingText: { fontSize: 14, color: '#aaa', fontWeight: '500' },

  statsGrid: { padding: 16, gap: 10 },
  gridRow:   { flexDirection: 'row', gap: 10 },

  heroCard:       { backgroundColor: '#111', borderRadius: 18, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.16, shadowRadius: 14, elevation: 8 },
  heroInner:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroLabel:      { fontSize: 12, color: 'rgba(255,255,255,0.5)', fontWeight: '600', letterSpacing: 0.4, marginBottom: 6 },
  heroValue:      { fontSize: 48, fontWeight: '900', color: '#fff', letterSpacing: -1 },
  heroIcon:       { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.14)' },
  heroFooter:     { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' },
  heroFooterText: { fontSize: 12, color: 'rgba(255,255,255,0.45)', fontWeight: '500', flex: 1 },
  newBadge:       { backgroundColor: '#e05c2a', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20 },
  newBadgeText:   { fontSize: 10, color: '#fff', fontWeight: '700' },

  statCard:  { flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#eee', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  statIcon:  { width: 34, height: 34, borderRadius: 9, backgroundColor: '#f5f5f5', alignItems: 'center', justifyContent: 'center', marginBottom: 10, borderWidth: 1, borderColor: '#eee' },
  statLabel: { fontSize: 11, color: '#aaa', fontWeight: '600', letterSpacing: 0.3, marginBottom: 3 },
  statValue: { fontSize: 20, fontWeight: '800', color: '#111', letterSpacing: -0.5 },

  divider: { height: 1, backgroundColor: '#f0f0f0', marginVertical: 2 },
  section: { paddingHorizontal: 16, paddingVertical: 16 },
  card:    { backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#eee', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.03, shadowRadius: 6, elevation: 1 },

  chartLegend: { flexDirection: 'row', marginTop: 10, gap: 14 },
  legendItem:  { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot:   { width: 8, height: 8, borderRadius: 2 },
  legendText:  { fontSize: 10, color: '#aaa' },

  payCard:     { flex: 1, backgroundColor: '#fafafa', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#eee', borderLeftWidth: 3, gap: 6 },
  payCardTop:  { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 2 },
  payProvider: { fontSize: 11, color: '#777', fontWeight: '600' },
  payAmount:   { fontSize: 15, fontWeight: '800', color: '#111', letterSpacing: -0.3 },

  alertCardWarn:   { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fffdf7', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#ffecc5' },
  alertCardDanger: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff8f8', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#ffd5d5' },
  alertLabel:  { fontSize: 10, color: '#aaa', fontWeight: '600' },
  alertValue:  { fontSize: 14, fontWeight: '800' },

  qrRow:  { flexDirection: 'row', gap: 10 },
  qrCard: { flex: 1, alignItems: 'center', paddingVertical: 18, paddingHorizontal: 6, backgroundColor: '#fafafa', borderRadius: 14, borderWidth: 1, borderColor: '#eee', gap: 6 },
  qrIcon: { width: 50, height: 50, borderRadius: 13, backgroundColor: '#f0f0f0', alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  qrLabel:{ fontSize: 12, fontWeight: '700', color: '#111' },
  qrSub:  { fontSize: 10, color: '#aaa', fontWeight: '500' },

  customerRow:  { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  custRank:     { fontSize: 11, color: '#ccc', fontWeight: '700', width: 22 },
  custAvatar:   { width: 38, height: 38, borderRadius: 19, backgroundColor: '#f0f0f0', alignItems: 'center', justifyContent: 'center' },
  custInitials: { fontSize: 13, fontWeight: '700', color: '#555' },
  custInfo:     { flex: 1 },
  custName:     { fontSize: 13, fontWeight: '700', color: '#111' },
  custPhone:    { fontSize: 11, color: '#aaa', marginTop: 1 },
  custStats:    { alignItems: 'flex-end' },
  custOrders:   { fontSize: 12, fontWeight: '700', color: '#111' },
  custSpent:    { fontSize: 10, color: '#aaa', marginTop: 1 },

  tilesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile:      { width: TILE_WIDTH, backgroundColor: '#fafafa', borderRadius: 14, borderWidth: 1, borderColor: '#eee', padding: 16, alignItems: 'center', gap: 8 },
  tileIcon:  { width: 44, height: 44, borderRadius: 12, backgroundColor: '#f0f0f0', alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontSize: 12, fontWeight: '700', color: '#111', textAlign: 'center' },

  empty:     { alignItems: 'center', paddingVertical: 32, gap: 10 },
  emptyText: { fontSize: 14, color: '#ccc', fontWeight: '500' },
});