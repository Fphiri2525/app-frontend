import {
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

// ─── API base ─────────────────────────────────────────────────────────────────
const PM = `${API_BASE}/api/payment-management`;

// ─── Types ────────────────────────────────────────────────────────────────────
type PayStatus   = 'paid' | 'pending' | 'failed' | 'refunded';
type PayMethod   = 'Airtel Money' | 'TNM Mpamba' | 'PayChangu' | 'Cash' | string;
type FailReason  = 'Insufficient funds' | 'User cancelled' | 'Network timeout' | 'Verification failed' | null;
type RefundStatus = 'pending' | 'approved' | 'rejected' | null;

interface Transaction {
  id:              string;
  orderId:         string;
  customer:        string;
  phone:           string;
  amount:          number;
  method:          PayMethod;
  status:          PayStatus;
  reference:       string;
  date:            string;
  time:            string;
  items:           { name: string; qty: number; price: number }[];
  failReason?:     FailReason;
  gatewayResponse?: string;
  refundRequested?: boolean;
  refundStatus?:   RefundStatus;
}

interface TodayStats {
  total:    number; paid:     number; pending:  number;
  failed:   number; refunded: number; revenue:  number; avg_value: number;
  trends: { revenue_vs_yesterday: number; total_vs_yesterday: number; paid_vs_yesterday: number };
}

interface HourData   { hour: number; label: string; transaction_count: number; revenue: number }
interface MethodData { method: string; count: number; total_amount: number; successful: number; failed: number; percentage: number }
interface AlertItem  { id: string; message: string; type: 'warn' | 'info' | 'success' }

const EMPTY_STATS: TodayStats = {
  total: 0, paid: 0, pending: 0, failed: 0, refunded: 0, revenue: 0, avg_value: 0,
  trends: { revenue_vs_yesterday: 0, total_vs_yesterday: 0, paid_vs_yesterday: 0 },
};

// ─── Revenue Bar Chart ────────────────────────────────────────────────────────
function RevenueBarChart({ data }: { data: HourData[] }) {
  const maxVal = Math.max(...data.map(d => d.revenue), 1);
  const chartH = 90;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: chartH, gap: 3 }}>
        {data.map((d, i) => {
          const barH   = Math.round((d.revenue / maxVal) * chartH);
          const isPeak = d.revenue === maxVal && d.revenue > 0;
          return (
            <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
              <View style={{
                width: '100%',
                height: Math.max(barH, 3),
                backgroundColor: isPeak ? '#111' : d.revenue === 0 ? '#f1f5f9' : '#d4d4d4',
                borderRadius: 3,
              }} />
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 4, gap: 3 }}>
        {data.map((d, i) => (
          <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 9, color: '#94a3b8' }}>{d.label}</Text>
        ))}
      </View>
    </View>
  );
}

// ─── Method Progress Bar ──────────────────────────────────────────────────────
function MethodBar({ label, value, maxValue, count }: { label: string; value: number; maxValue: number; count: number }) {
  const pct = maxValue > 0 ? Math.round((value / maxValue) * 100) : 0;
  return (
    <View style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
        <Text style={{ fontSize: 12, color: '#1e293b', fontWeight: '600' }}>{label}</Text>
        <Text style={{ fontSize: 12, color: '#94a3b8' }}>MWK {(value / 1000).toFixed(0)}K · {count} txns</Text>
      </View>
      <View style={{ height: 8, backgroundColor: '#f1f5f9', borderRadius: 4, overflow: 'hidden' }}>
        <View style={{ height: 8, width: `${pct}%`, backgroundColor: '#111', borderRadius: 4 }} />
      </View>
    </View>
  );
}

// ─── Segmented Bar ────────────────────────────────────────────────────────────
function SegmentedBar({ segments }: { segments: { value: number; color: string; label: string }[] }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden' }}>
        {segments.map((s, i) => (
          <View key={i} style={{ flex: s.value / total, backgroundColor: s.color }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {segments.map((s, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 9, height: 9, borderRadius: 2, backgroundColor: s.color }} />
            <Text style={{ fontSize: 11, color: '#64748b' }}>
              {s.label} {Math.round((s.value / total) * 100)}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon, iconColor, iconBg, trend, trendUp, highlight }: {
  label: string; value: string; icon: any; iconColor: string; iconBg: string;
  trend?: string; trendUp?: boolean; highlight?: boolean;
}) {
  return (
    <View style={[styles.statCard, highlight && { borderColor: '#333', borderWidth: 1 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Text style={styles.statLabel}>{label}</Text>
        <View style={[styles.statIcon, { backgroundColor: iconBg }]}>
          <Ionicons name={icon} size={15} color={iconColor} />
        </View>
      </View>
      <Text style={[styles.statValue, highlight && { color: '#111' }]}>{value}</Text>
      {trend ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 }}>
          <Ionicons name={trendUp ? 'arrow-up' : 'arrow-down'} size={10} color={trendUp ? '#059669' : '#555'} />
          <Text style={{ fontSize: 10, color: trendUp ? '#059669' : '#555' }}>{trend}</Text>
        </View>
      ) : null}
    </View>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: PayStatus }) {
  const map: Record<string, { label: string; bg: string; color: string }> = {
    paid:     { label: 'Paid',     bg: '#f0fdf4', color: '#16a34a' },
    pending:  { label: 'Pending',  bg: '#f5f5f5', color: '#555'    },
    failed:   { label: 'Failed',   bg: '#f0f0f0', color: '#333'    },
    refunded: { label: 'Refunded', bg: '#efefef', color: '#222'    },
  };
  const c = map[status] ?? { label: status, bg: '#f5f5f5', color: '#666' };
  return (
    <View style={{ backgroundColor: c.bg, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
      <Text style={{ fontSize: 11, color: c.color, fontWeight: '700' }}>{c.label}</Text>
    </View>
  );
}

// ─── Method Badge ─────────────────────────────────────────────────────────────
function MethodBadge({ method }: { method: PayMethod }) {
  const icon: any = method === 'Cash' ? 'cash-outline' : method === 'PayChangu' ? 'card-outline' : 'phone-portrait-outline';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#f5f5f5', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
      <Ionicons name={icon} size={13} color="#333" />
      <Text style={{ fontSize: 11, color: '#333', fontWeight: '600' }}>{method}</Text>
    </View>
  );
}

// ─── Alert Banner ─────────────────────────────────────────────────────────────
function AlertBanner({ message, type, onDismiss }: { message: string; type: 'warn' | 'info' | 'success'; onDismiss: () => void }) {
  const map = {
    warn:    { bg: '#f5f5f5', border: '#ccc',    text: '#111',    icon: 'warning-outline'             as any },
    info:    { bg: '#f0f0f0', border: '#bbb',    text: '#222',    icon: 'information-circle-outline'  as any },
    success: { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', icon: 'checkmark-circle-outline'    as any },
  };
  const c = map[type];
  return (
    <View style={{ backgroundColor: c.bg, borderColor: c.border, borderWidth: 1, borderRadius: 8, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
      <Ionicons name={c.icon} size={15} color={c.text} />
      <Text style={{ flex: 1, fontSize: 12, color: c.text }}>{message}</Text>
      <TouchableOpacity onPress={onDismiss}>
        <Ionicons name="close" size={15} color={c.text} />
      </TouchableOpacity>
    </View>
  );
}

// ─── Transaction Card ─────────────────────────────────────────────────────────
function TransactionCard({
  txn, onView, onVerify, onRefund, onRetry,
}: {
  txn: Transaction;
  onView:   (t: Transaction) => void;
  onVerify: (t: Transaction) => void;
  onRefund: (t: Transaction) => void;
  onRetry:  (t: Transaction) => void;
}) {
  return (
    <View style={[styles.txnCard, txn.status === 'failed' && styles.txnCardFailed]}>
      {/* Header */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#1e293b' }}>{txn.id}</Text>
            <Text style={{ fontSize: 11, color: '#94a3b8' }}>· {txn.orderId}</Text>
          </View>
          <Text style={{ fontSize: 12, color: '#475569', fontWeight: '600' }}>{txn.customer}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="call-outline" size={11} color="#94a3b8" />
            <Text style={{ fontSize: 11, color: '#94a3b8' }}>{txn.phone}</Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <StatusBadge status={txn.status} />
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#1e293b' }}>
            MWK {txn.amount.toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        <MethodBadge method={txn.method} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name="time-outline" size={12} color="#94a3b8" />
          <Text style={{ fontSize: 11, color: '#64748b' }}>{txn.time} · {txn.date}</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#f8fafc', borderRadius: 6, padding: 8, marginBottom: 8 }}>
        <Ionicons name="key-outline" size={12} color="#94a3b8" />
        <Text style={{ fontSize: 11, color: '#64748b', flex: 1 }}>Ref: {txn.reference}</Text>
      </View>

      {txn.status === 'failed' && txn.failReason && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#f0f0f0', borderRadius: 6, padding: 8, marginBottom: 8 }}>
          <Ionicons name="alert-circle-outline" size={13} color="#333" />
          <Text style={{ fontSize: 11, color: '#333', flex: 1 }}>{txn.failReason}</Text>
        </View>
      )}

      {txn.refundRequested && txn.refundStatus === 'pending' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#f5f5f5', borderRadius: 6, padding: 8, marginBottom: 8 }}>
          <Ionicons name="return-up-back-outline" size={13} color="#555" />
          <Text style={{ fontSize: 11, color: '#555', flex: 1 }}>Refund requested — pending approval</Text>
        </View>
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
        <TouchableOpacity style={[styles.actionBtn, styles.btnGhost]} onPress={() => onView(txn)}>
          <Ionicons name="eye-outline" size={12} color="#64748b" />
          <Text style={styles.btnGhostText}>Details</Text>
        </TouchableOpacity>

        {txn.status === 'pending' && (
          <TouchableOpacity style={[styles.actionBtn, styles.btnVerify]} onPress={() => onVerify(txn)}>
            <Ionicons name="checkmark-outline" size={12} color="#16a34a" />
            <Text style={[styles.actionBtnText, { color: '#16a34a' }]}>Verify</Text>
          </TouchableOpacity>
        )}

        {txn.status === 'failed' && (
          <TouchableOpacity style={[styles.actionBtn, styles.btnRetry]} onPress={() => onRetry(txn)}>
            <Ionicons name="refresh-outline" size={12} color="#333" />
            <Text style={[styles.actionBtnText, { color: '#333' }]}>Retry</Text>
          </TouchableOpacity>
        )}

        {(txn.status === 'paid' || (txn.refundRequested && txn.refundStatus === 'pending')) && (
          <TouchableOpacity style={[styles.actionBtn, styles.btnRefund]} onPress={() => onRefund(txn)}>
            <Ionicons name="return-up-back-outline" size={12} color="#555" />
            <Text style={[styles.actionBtnText, { color: '#555' }]}>
              {txn.refundRequested ? 'Review Refund' : 'Refund'}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={[styles.actionBtn, styles.btnGhost]} onPress={() => Alert.alert('Download', `Downloading receipt for ${txn.id}…`)}>
          <Ionicons name="download-outline" size={12} color="#64748b" />
          <Text style={styles.btnGhostText}>Receipt</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Section constants ────────────────────────────────────────────────────────
const SECTIONS = ['overview', 'transactions', 'methods', 'failed', 'refunds'] as const;
type Section = typeof SECTIONS[number];
const SECTION_LABELS: Record<Section, string> = {
  overview: 'Overview', transactions: 'Transactions', methods: 'Methods', failed: 'Failed', refunds: 'Refunds',
};

const STATUS_FILTERS = ['all', 'paid', 'pending', 'failed', 'refunded'] as const;
const METHOD_FILTERS = ['all', 'Airtel Money', 'TNM Mpamba', 'PayChangu', 'Cash'];

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function PaymentsScreen() {
  const [transactions,   setTransactions]   = useState<Transaction[]>([]);
  const [todayStats,     setTodayStats]     = useState<TodayStats>(EMPTY_STATS);
  const [hourlyData,     setHourlyData]     = useState<HourData[]>([]);
  const [methodData,     setMethodData]     = useState<MethodData[]>([]);
  const [alerts,         setAlerts]         = useState<AlertItem[]>([]);
  const [refundsPending, setRefundsPending] = useState<Transaction[]>([]);
  const [refundsHistory, setRefundsHistory] = useState<Transaction[]>([]);

  const [overviewLoading,     setOverviewLoading]     = useState(true);
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [refundsLoading,      setRefundsLoading]      = useState(true);

  const [activeSection,   setActiveSection]   = useState<Section>('overview');
  const [statusFilter,    setStatusFilter]    = useState('all');
  const [methodFilter,    setMethodFilter]    = useState('all');
  const [searchQuery,     setSearchQuery]     = useState('');
  const [activePeriod,    setActivePeriod]    = useState<'today' | 'week' | 'month'>('today');
  const [selectedTxn,     setSelectedTxn]     = useState<Transaction | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refreshing,      setRefreshing]      = useState(false);

  useEffect(() => { loadAll(); }, []);
  useEffect(() => { loadTransactions(); }, [statusFilter, methodFilter, searchQuery]);

  const loadAll = useCallback(async () => {
    await Promise.all([loadOverview(), loadTransactions(), loadRefunds(), loadAlerts()]);
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }, []);

  // ── Fetchers ──────────────────────────────────────────────────────────────
  const loadOverview = async () => {
    setOverviewLoading(true);
    try {
      const [statsRes, hourlyRes, methodsRes] = await Promise.allSettled([
        fetch(`${PM}/analytics/today`),
        fetch(`${PM}/analytics/hourly`),
        fetch(`${PM}/analytics/methods`),
      ]);
      if (statsRes.status === 'fulfilled' && statsRes.value.ok) {
        const j = await statsRes.value.json(); if (j.success) setTodayStats(j.data);
      }
      if (hourlyRes.status === 'fulfilled' && hourlyRes.value.ok) {
        const j = await hourlyRes.value.json(); if (j.success) setHourlyData(j.data.hours);
      }
      if (methodsRes.status === 'fulfilled' && methodsRes.value.ok) {
        const j = await methodsRes.value.json(); if (j.success) setMethodData(j.data);
      }
    } catch (e) { console.error('loadOverview:', e); }
    finally { setOverviewLoading(false); }
  };

  const loadTransactions = async () => {
    setTransactionsLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (methodFilter !== 'all') params.append('method', methodFilter);
      if (searchQuery)            params.append('search', searchQuery);
      params.append('limit', '100');

      const res  = await fetch(`${PM}/transactions?${params}`);
      const json = await res.json();
      if (json.success) setTransactions(json.data);
    } catch (e) { console.error('loadTransactions:', e); }
    finally { setTransactionsLoading(false); }
  };

  const loadRefunds = async () => {
    setRefundsLoading(true);
    try {
      const res  = await fetch(`${PM}/refunds`);
      const json = await res.json();
      if (json.success) {
        setRefundsPending(json.data.pending);
        setRefundsHistory(json.data.history);
      }
    } catch (e) { console.error('loadRefunds:', e); }
    finally { setRefundsLoading(false); }
  };

  const loadAlerts = async () => {
    try {
      const res  = await fetch(`${PM}/alerts`);
      const json = await res.json();
      if (json.success) setAlerts(json.data);
    } catch (e) { console.error('loadAlerts:', e); }
  };

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleVerify = async (txn: Transaction) => {
    try {
      const res  = await fetch(`${PM}/transactions/${txn.id}/verify`, { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        setTransactions(p => p.map(t => t.id === txn.id ? { ...t, status: 'paid' } : t));
        Alert.alert('Verified ✅', `Payment ${txn.id} marked as paid.`);
        loadOverview();
      } else {
        Alert.alert('Error', json.message);
      }
    } catch { Alert.alert('Error', 'Network error — please try again'); }
  };

  const handleRetry = async (txn: Transaction) => {
    try {
      const res  = await fetch(`${PM}/transactions/${txn.id}/retry`, { method: 'POST' });
      const json = await res.json();
      Alert.alert(json.success ? 'Retry Sent' : 'Error', json.message);
      if (json.success) loadTransactions();
    } catch { Alert.alert('Error', 'Network error'); }
  };

  const handleRefundAction = async (txn: Transaction, action: 'approve' | 'reject') => {
    try {
      const res  = await fetch(`${PM}/transactions/${txn.id}/refund/${action}`, { method: 'PATCH' });
      const json = await res.json();
      if (json.success) {
        setTransactions(p => p.map(t => t.id === txn.id ? {
          ...t,
          refundStatus: action === 'approve' ? 'approved' : 'rejected',
          status:       action === 'approve' ? 'refunded' : t.status,
        } : t));
        setShowRefundModal(false);
        setSelectedTxn(null);
        Alert.alert(
          action === 'approve' ? 'Refund Approved ✅' : 'Refund Rejected',
          action === 'approve'
            ? `MWK ${txn.amount.toLocaleString()} will be refunded to ${txn.customer}.`
            : `Refund for ${txn.customer} has been rejected.`
        );
        loadRefunds();
        loadOverview();
      } else {
        Alert.alert('Error', json.message);
      }
    } catch { Alert.alert('Error', 'Network error'); }
  };

  const handleExport = async (format: string) => {
    if (format === 'CSV') {
      // Open CSV export endpoint
      Alert.alert('Export CSV', `Fetching CSV from server…\n${PM}/export?format=csv&date=${activePeriod}`);
    } else {
      Alert.alert('Export', `Exporting as ${format}… (implement PDF/Excel on backend)`);
    }
  };

  const dismissAlert = (id: string) => setAlerts(a => a.filter(x => x.id !== id));

  // ── Derived ───────────────────────────────────────────────────────────────
  const filtered = transactions.filter(t => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (methodFilter !== 'all' && t.method !== methodFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        t.id.toLowerCase().includes(q) ||
        t.customer.toLowerCase().includes(q) ||
        t.phone.includes(q) ||
        t.reference.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const failedTxns = transactions.filter(t => t.status === 'failed');

  const maxMethodRevenue = Math.max(...methodData.map(m => m.total_amount), 1);

  const trendLabel = (pct: number) => `${pct >= 0 ? '+' : ''}${pct}% vs yesterday`;

  const periods = [
    { id: 'today' as const, label: 'Today' },
    { id: 'week'  as const, label: 'This Week' },
    { id: 'month' as const, label: 'This Month' },
  ];

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container}>

      {/* ── Header ── */}
      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.pageTitle}>Payment Management</Text>
          <Text style={styles.pageSub}>La Crisco Eatery · Mzuni Campus</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity
            style={styles.exportBtn}
            onPress={() =>
              Alert.alert('Export', 'Choose format:', [
                { text: 'CSV',    onPress: () => handleExport('CSV') },
                { text: 'PDF',    onPress: () => handleExport('PDF') },
                { text: 'Excel',  onPress: () => handleExport('Excel') },
                { text: 'Cancel', style: 'cancel' },
              ])
            }
          >
            <Ionicons name="download-outline" size={16} color="#111" />
            <Text style={{ fontSize: 12, color: '#111', fontWeight: '600' }}>Export</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onRefresh} style={{ backgroundColor: '#f0f0f0', borderRadius: 8, padding: 6 }}>
            <Ionicons name="refresh-outline" size={18} color="#111" />
          </TouchableOpacity>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>Live</Text>
          </View>
        </View>
      </View>

      {/* ── Section Tabs ── */}
      <ScrollView
        horizontal showsHorizontalScrollIndicator={false}
        style={{ backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#e2e8f0', maxHeight: 48 }}
        contentContainerStyle={{ paddingHorizontal: 12 }}
      >
        {SECTIONS.map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.sectionTab, activeSection === s && styles.sectionTabActive]}
            onPress={() => setActiveSection(s)}
          >
            <Text style={[styles.sectionTabText, activeSection === s && styles.sectionTabTextActive]}>
              {SECTION_LABELS[s]}
              {s === 'failed'  && failedTxns.length   > 0 ? ` (${failedTxns.length})`   : ''}
              {s === 'refunds' && refundsPending.length > 0 ? ` (${refundsPending.length})` : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#111" />}
      >
        {/* ── Alerts ── */}
        {alerts.length > 0 && (
          <View style={{ padding: 16, paddingBottom: 0 }}>
            {alerts.map(a => (
              <AlertBanner key={a.id} message={a.message} type={a.type} onDismiss={() => dismissAlert(a.id)} />
            ))}
          </View>
        )}

        {/* ══════════════════ OVERVIEW ══════════════════ */}
        {activeSection === 'overview' && (
          <View style={{ padding: 16, gap: 14 }}>
            {/* Period picker */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {periods.map(p => (
                <TouchableOpacity
                  key={p.id}
                  style={[styles.periodBtn, activePeriod === p.id && styles.periodBtnActive]}
                  onPress={() => setActivePeriod(p.id)}
                >
                  <Text style={[styles.periodBtnText, activePeriod === p.id && { color: '#fff' }]}>{p.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {overviewLoading ? (
              <ActivityIndicator color="#111" size="large" style={{ paddingVertical: 40 }} />
            ) : (
              <>
                {/* Revenue hero */}
                <View style={styles.heroCard}>
                  <Text style={styles.heroLabel}>Total Revenue ({activePeriod})</Text>
                  <Text style={styles.heroValue}>MWK {todayStats.revenue.toLocaleString()}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                    <Ionicons name={todayStats.trends.revenue_vs_yesterday >= 0 ? 'arrow-up' : 'arrow-down'} size={12} color="#ccc" />
                    <Text style={{ fontSize: 12, color: '#ccc' }}>{trendLabel(todayStats.trends.revenue_vs_yesterday)}</Text>
                  </View>
                  <View style={styles.heroDivider} />
                  <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                    {[
                      { val: todayStats.paid,     label: 'Paid',     color: '#fff' },
                      { val: todayStats.pending,  label: 'Pending',  color: '#aaa' },
                      { val: todayStats.failed,   label: 'Failed',   color: '#888' },
                      { val: todayStats.refunded, label: 'Refunded', color: '#999' },
                    ].map((item, i) => (
                      <View key={i} style={{ alignItems: 'center' }}>
                        <Text style={{ fontSize: 18, fontWeight: '700', color: item.color }}>{item.val}</Text>
                        <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>{item.label}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Stats grid */}
                <View style={styles.statsGrid}>
                  <StatCard label="Total Transactions" value={String(todayStats.total)}
                    icon="receipt-outline" iconColor="#111" iconBg="#f0f0f0"
                    trend={trendLabel(todayStats.trends.total_vs_yesterday)} trendUp={todayStats.trends.total_vs_yesterday >= 0} />
                  <StatCard label="Successful" value={String(todayStats.paid)}
                    icon="checkmark-circle-outline" iconColor="#16a34a" iconBg="#f0fdf4"
                    trend={trendLabel(todayStats.trends.paid_vs_yesterday)} trendUp={todayStats.trends.paid_vs_yesterday >= 0} />
                  <StatCard label="Failed" value={String(todayStats.failed)}
                    icon="close-circle-outline" iconColor="#555" iconBg="#f5f5f5"
                    highlight={todayStats.failed > 2} />
                  <StatCard label="Pending" value={String(todayStats.pending)}
                    icon="time-outline" iconColor="#555" iconBg="#f5f5f5" />
                  <StatCard label="Refunded" value={String(todayStats.refunded)}
                    icon="return-up-back-outline" iconColor="#333" iconBg="#ebebeb" />
                  <StatCard label="Avg Transaction" value={`MWK ${(todayStats.avg_value / 1000).toFixed(1)}K`}
                    icon="calculator-outline" iconColor="#333" iconBg="#ebebeb" />
                </View>

                {/* Hourly chart */}
                <View style={styles.chartCard}>
                  <Text style={styles.chartTitle}>Revenue per hour — today</Text>
                  {hourlyData.length > 0
                    ? <RevenueBarChart data={hourlyData} />
                    : <Text style={{ fontSize: 12, color: '#94a3b8' }}>No hourly data yet</Text>
                  }
                </View>

                {/* Method breakdown */}
                <View style={styles.chartCard}>
                  <Text style={styles.chartTitle}>Revenue by payment method</Text>
                  {methodData.length === 0
                    ? <Text style={{ fontSize: 12, color: '#94a3b8' }}>No payment data yet</Text>
                    : methodData.map((m, i) => (
                        <MethodBar key={i} label={m.method} value={m.total_amount}
                          maxValue={maxMethodRevenue} count={m.count} />
                      ))
                  }
                </View>

                {/* Outcomes distribution */}
                <View style={styles.chartCard}>
                  <Text style={styles.chartTitle}>Payment outcomes</Text>
                  <SegmentedBar segments={[
                    { value: todayStats.paid,     color: '#4ade80', label: 'Paid'     },
                    { value: todayStats.pending,  color: '#aaa',    label: 'Pending'  },
                    { value: todayStats.failed,   color: '#555',    label: 'Failed'   },
                    { value: todayStats.refunded, color: '#888',    label: 'Refunded' },
                  ].filter(s => s.value > 0)} />
                </View>
              </>
            )}
          </View>
        )}

        {/* ══════════════════ TRANSACTIONS ══════════════════ */}
        {activeSection === 'transactions' && (
          <View style={{ padding: 16, gap: 12 }}>
            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={17} color="#94a3b8" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search ID, customer, phone, ref…"
                placeholderTextColor="#cbd5e1"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={17} color="#94a3b8" />
                </TouchableOpacity>
              ) : null}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {STATUS_FILTERS.map(f => (
                  <TouchableOpacity key={f}
                    style={[styles.pill, statusFilter === f && styles.pillActive]}
                    onPress={() => setStatusFilter(f)}
                  >
                    <Text style={[styles.pillText, statusFilter === f && styles.pillTextActive]}>
                      {f.charAt(0).toUpperCase() + f.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {METHOD_FILTERS.map(f => (
                  <TouchableOpacity key={f}
                    style={[styles.pill, methodFilter === f && styles.pillActive]}
                    onPress={() => setMethodFilter(f)}
                  >
                    <Text style={[styles.pillText, methodFilter === f && styles.pillTextActive]}>
                      {f === 'all' ? 'All Methods' : f}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <Text style={{ fontSize: 12, color: '#94a3b8' }}>
              {filtered.length} transaction{filtered.length !== 1 ? 's' : ''} found
            </Text>

            {transactionsLoading ? (
              <ActivityIndicator color="#111" size="large" style={{ paddingVertical: 40 }} />
            ) : filtered.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 60 }}>
                <Ionicons name="receipt-outline" size={52} color="#e2e8f0" />
                <Text style={{ color: '#94a3b8', marginTop: 10 }}>No transactions found</Text>
              </View>
            ) : (
              filtered.map(t => (
                <TransactionCard
                  key={t.id} txn={t}
                  onView={txn => { setSelectedTxn(txn); setShowDetailModal(true); }}
                  onVerify={handleVerify}
                  onRefund={txn => { setSelectedTxn(txn); setShowRefundModal(true); }}
                  onRetry={handleRetry}
                />
              ))
            )}
          </View>
        )}

        {/* ══════════════════ METHODS ══════════════════ */}
        {activeSection === 'methods' && (
          <View style={{ padding: 16, gap: 14 }}>
            {overviewLoading
              ? <ActivityIndicator color="#111" size="large" style={{ paddingVertical: 40 }} />
              : methodData.length === 0
                ? (
                  <View style={{ alignItems: 'center', paddingVertical: 60 }}>
                    <Ionicons name="card-outline" size={52} color="#e2e8f0" />
                    <Text style={{ color: '#94a3b8', marginTop: 10 }}>No payment method data yet</Text>
                  </View>
                )
                : methodData.map((m, i) => {
                    const icon: any = m.method === 'Cash' ? 'cash-outline' : m.method === 'PayChangu' ? 'card-outline' : 'phone-portrait-outline';
                    const successRate = m.count > 0 ? Math.round((m.successful / m.count) * 100) : 0;
                    return (
                      <View key={i} style={styles.methodCard}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' }}>
                            <Ionicons name={icon} size={20} color="#111" />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b' }}>{m.method}</Text>
                            <Text style={{ fontSize: 11, color: '#94a3b8' }}>{m.count} transactions</Text>
                          </View>
                          <Text style={{ fontSize: 16, fontWeight: '700', color: '#111' }}>
                            MWK {(m.total_amount / 1000).toFixed(0)}K
                          </Text>
                        </View>
                        <View style={{ flexDirection: 'row', gap: 10 }}>
                          <View style={{ flex: 1, backgroundColor: '#f0fdf4', borderRadius: 8, padding: 10, alignItems: 'center' }}>
                            <Text style={{ fontSize: 16, fontWeight: '700', color: '#16a34a' }}>{m.successful}</Text>
                            <Text style={{ fontSize: 10, color: '#16a34a' }}>Successful</Text>
                          </View>
                          <View style={{ flex: 1, backgroundColor: '#f5f5f5', borderRadius: 8, padding: 10, alignItems: 'center' }}>
                            <Text style={{ fontSize: 16, fontWeight: '700', color: '#555' }}>{m.failed}</Text>
                            <Text style={{ fontSize: 10, color: '#555' }}>Failed</Text>
                          </View>
                          <View style={{ flex: 1, backgroundColor: '#f0f0f0', borderRadius: 8, padding: 10, alignItems: 'center' }}>
                            <Text style={{ fontSize: 16, fontWeight: '700', color: '#333' }}>{successRate}%</Text>
                            <Text style={{ fontSize: 10, color: '#333' }}>Success rate</Text>
                          </View>
                        </View>
                      </View>
                    );
                  })
            }
          </View>
        )}

        {/* ══════════════════ FAILED ══════════════════ */}
        {activeSection === 'failed' && (
          <View style={{ padding: 16, gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b' }}>Failed transactions</Text>
              <View style={{ backgroundColor: '#f0f0f0', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
                <Text style={{ fontSize: 12, color: '#333', fontWeight: '700' }}>{failedTxns.length} failures today</Text>
              </View>
            </View>

            {/* Failure reasons chart */}
            {failedTxns.length > 0 && (
              <View style={styles.chartCard}>
                <Text style={styles.chartTitle}>Failure reasons</Text>
                {[
                  'Insufficient funds', 'Network timeout', 'User cancelled', 'Verification failed',
                ].map(reason => {
                  const count = failedTxns.filter(t => t.failReason === reason).length;
                  const pct   = failedTxns.length > 0 ? Math.round((count / failedTxns.length) * 100) : 0;
                  return (
                    <View key={reason} style={{ marginBottom: 10 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                        <Text style={{ fontSize: 12, color: '#475569' }}>{reason}</Text>
                        <Text style={{ fontSize: 12, color: '#94a3b8' }}>{count} cases</Text>
                      </View>
                      <View style={{ height: 6, backgroundColor: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                        <View style={{ height: 6, width: `${pct}%`, backgroundColor: '#333', borderRadius: 3 }} />
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {transactionsLoading ? (
              <ActivityIndicator color="#111" />
            ) : failedTxns.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                <Ionicons name="checkmark-circle-outline" size={48} color="#86efac" />
                <Text style={{ color: '#64748b', marginTop: 8 }}>No failed payments today!</Text>
              </View>
            ) : (
              failedTxns.map(t => (
                <View key={t.id} style={[styles.txnCard, styles.txnCardFailed]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#1e293b' }}>{t.id}</Text>
                      <Text style={{ fontSize: 12, color: '#475569' }}>{t.customer} · {t.phone}</Text>
                      <Text style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{t.time} · {t.date}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                      <StatusBadge status="failed" />
                      <Text style={{ fontSize: 14, fontWeight: '700', color: '#333' }}>
                        MWK {t.amount.toLocaleString()}
                      </Text>
                    </View>
                  </View>
                  <View style={{ marginTop: 10, backgroundColor: '#f0f0f0', borderRadius: 8, padding: 10, gap: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="alert-circle-outline" size={14} color="#333" />
                      <Text style={{ fontSize: 12, color: '#333', fontWeight: '600' }}>{t.failReason}</Text>
                    </View>
                    {t.gatewayResponse && (
                      <Text style={{ fontSize: 11, color: '#555' }}>{t.gatewayResponse}</Text>
                    )}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.btnRetry, { flex: 1, justifyContent: 'center' }]}
                      onPress={() => handleRetry(t)}
                    >
                      <Ionicons name="refresh-outline" size={14} color="#333" />
                      <Text style={[styles.actionBtnText, { color: '#333' }]}>Retry Payment</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.btnGhost]}
                      onPress={() => { setSelectedTxn(t); setShowDetailModal(true); }}
                    >
                      <Ionicons name="eye-outline" size={14} color="#64748b" />
                      <Text style={styles.btnGhostText}>Details</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* ══════════════════ REFUNDS ══════════════════ */}
        {activeSection === 'refunds' && (
          <View style={{ padding: 16, gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b' }}>Refund management</Text>
              {refundsPending.length > 0 && (
                <View style={{ backgroundColor: '#f5f5f5', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
                  <Text style={{ fontSize: 12, color: '#333', fontWeight: '700' }}>{refundsPending.length} pending</Text>
                </View>
              )}
            </View>

            {refundsLoading ? (
              <ActivityIndicator color="#111" size="large" style={{ paddingVertical: 40 }} />
            ) : (
              <>
                {/* Pending */}
                {refundsPending.length > 0 && (
                  <>
                    <Text style={styles.sectionLabel}>Awaiting approval</Text>
                    {refundsPending.map(t => (
                      <View key={t.id} style={[styles.txnCard, { borderLeftWidth: 3, borderLeftColor: '#555' }]}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 13, fontWeight: '700', color: '#1e293b' }}>{t.id}</Text>
                            <Text style={{ fontSize: 12, color: '#475569' }}>{t.customer}</Text>
                            <Text style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{t.time} · {t.method}</Text>
                          </View>
                          <View style={{ alignItems: 'flex-end', gap: 6 }}>
                            <View style={{ backgroundColor: '#f5f5f5', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
                              <Text style={{ fontSize: 11, color: '#555', fontWeight: '700' }}>Pending</Text>
                            </View>
                            <Text style={{ fontSize: 15, fontWeight: '700', color: '#1e293b' }}>
                              MWK {t.amount.toLocaleString()}
                            </Text>
                          </View>
                        </View>
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                          <TouchableOpacity
                            style={[styles.actionBtn, styles.btnAccept, { flex: 1, justifyContent: 'center' }]}
                            onPress={() => { setSelectedTxn(t); setShowRefundModal(true); }}
                          >
                            <Ionicons name="checkmark-outline" size={14} color="#fff" />
                            <Text style={{ fontSize: 12, color: '#fff', fontWeight: '600' }}>Approve Refund</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.actionBtn, styles.btnReject, { flex: 1, justifyContent: 'center' }]}
                            onPress={() => handleRefundAction(t, 'reject')}
                          >
                            <Ionicons name="close-outline" size={14} color="#555" />
                            <Text style={{ fontSize: 12, color: '#555', fontWeight: '600' }}>Reject</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </>
                )}

                {/* History */}
                <Text style={styles.sectionLabel}>Refund history</Text>
                {refundsHistory.length === 0 ? (
                  <View style={{ alignItems: 'center', paddingVertical: 40 }}>
                    <Ionicons name="return-up-back-outline" size={48} color="#e2e8f0" />
                    <Text style={{ color: '#94a3b8', marginTop: 10 }}>No refunds on record</Text>
                  </View>
                ) : (
                  refundsHistory.map(t => (
                    <View key={t.id} style={styles.txnCard}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <View>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#1e293b' }}>{t.id}</Text>
                          <Text style={{ fontSize: 12, color: '#475569' }}>{t.customer}</Text>
                          <Text style={{ fontSize: 11, color: '#94a3b8' }}>{t.time}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end', gap: 6 }}>
                          <View style={{
                            backgroundColor: t.refundStatus === 'approved' ? '#f0fdf4' : t.refundStatus === 'rejected' ? '#f5f5f5' : '#f0f0f0',
                            borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3,
                          }}>
                            <Text style={{
                              fontSize: 11, fontWeight: '700',
                              color: t.refundStatus === 'approved' ? '#16a34a' : '#555',
                            }}>
                              {t.refundStatus ? t.refundStatus.charAt(0).toUpperCase() + t.refundStatus.slice(1) : ''}
                            </Text>
                          </View>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b' }}>
                            MWK {t.amount.toLocaleString()}
                          </Text>
                        </View>
                      </View>
                    </View>
                  ))
                )}
              </>
            )}
          </View>
        )}
      </ScrollView>

      {/* ── Transaction Detail Modal ── */}
      <Modal visible={showDetailModal} animationType="slide" transparent
        onRequestClose={() => { setShowDetailModal(false); setSelectedTxn(null); }}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: '90%' }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{selectedTxn?.id}</Text>
                <Text style={styles.modalSub}>Order {selectedTxn?.orderId} · {selectedTxn?.time}</Text>
              </View>
              <TouchableOpacity onPress={() => { setShowDetailModal(false); setSelectedTxn(null); }}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>
            {selectedTxn && (
              <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Customer</Text>
                  <Text style={styles.detailRow}>{selectedTxn.customer}</Text>
                  <Text style={styles.detailRow}>{selectedTxn.phone}</Text>
                </View>

                {selectedTxn.items.length > 0 && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailSectionTitle}>Items Ordered</Text>
                    {selectedTxn.items.map((item, i) => (
                      <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}>
                        <Text style={styles.detailRow}>{item.qty}× {item.name}</Text>
                        <Text style={styles.detailRow}>MWK {(item.qty * item.price).toLocaleString()}</Text>
                      </View>
                    ))}
                    <View style={[styles.divider, { marginVertical: 6 }]} />
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b' }}>Total</Text>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: '#111' }}>MWK {selectedTxn.amount.toLocaleString()}</Text>
                    </View>
                  </View>
                )}

                <View style={styles.detailSection}>
                  <Text style={styles.detailSectionTitle}>Payment Details</Text>
                  {[
                    { label: 'Method',     value: selectedTxn.method },
                    { label: 'Reference',  value: selectedTxn.reference },
                    { label: 'Date & Time', value: `${selectedTxn.date} ${selectedTxn.time}` },
                  ].map(({ label, value }) => (
                    <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}>
                      <Text style={{ fontSize: 12, color: '#94a3b8' }}>{label}</Text>
                      <Text style={styles.detailRow}>{value}</Text>
                    </View>
                  ))}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}>
                    <Text style={{ fontSize: 12, color: '#94a3b8' }}>Status</Text>
                    <StatusBadge status={selectedTxn.status} />
                  </View>
                </View>

                {selectedTxn.gatewayResponse && (
                  <View style={styles.detailSection}>
                    <Text style={styles.detailSectionTitle}>Gateway Response</Text>
                    <View style={{ backgroundColor: selectedTxn.status === 'failed' ? '#f0f0f0' : '#f8fafc', borderRadius: 8, padding: 10 }}>
                      <Text style={{ fontSize: 12, color: selectedTxn.status === 'failed' ? '#333' : '#475569' }}>
                        {selectedTxn.gatewayResponse}
                      </Text>
                    </View>
                  </View>
                )}

                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => Alert.alert('Download', `Downloading receipt for ${selectedTxn.id}…`)}
                >
                  <Ionicons name="download-outline" size={17} color="#fff" />
                  <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>Download Receipt</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* ── Refund Approval Modal ── */}
      <Modal visible={showRefundModal} animationType="slide" transparent
        onRequestClose={() => { setShowRefundModal(false); setSelectedTxn(null); }}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: '55%' }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Approve Refund</Text>
              <TouchableOpacity onPress={() => { setShowRefundModal(false); setSelectedTxn(null); }}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>
            {selectedTxn && (
              <View style={{ padding: 20, gap: 16 }}>
                <View style={{ backgroundColor: '#f5f5f5', borderRadius: 12, padding: 16, gap: 6 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#1e293b' }}>Refund Summary</Text>
                  {[
                    { label: 'Customer',      value: selectedTxn.customer },
                    { label: 'Transaction',   value: selectedTxn.id },
                    { label: 'Method',        value: selectedTxn.method },
                  ].map(({ label, value }) => (
                    <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 12, color: '#64748b' }}>{label}</Text>
                      <Text style={{ fontSize: 12, color: '#1e293b', fontWeight: '600' }}>{value}</Text>
                    </View>
                  ))}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 12, color: '#64748b' }}>Refund Amount</Text>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#111' }}>
                      MWK {selectedTxn.amount.toLocaleString()}
                    </Text>
                  </View>
                </View>
                <Text style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center' }}>
                  Approving will initiate the refund to the customer's {selectedTxn.method} account.
                </Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.btnAccept, { flex: 1, justifyContent: 'center', padding: 14 }]}
                    onPress={() => handleRefundAction(selectedTxn, 'approve')}
                  >
                    <Ionicons name="checkmark-circle-outline" size={16} color="#fff" />
                    <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>Approve Refund</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.btnReject, { flex: 1, justifyContent: 'center', padding: 14 }]}
                    onPress={() => handleRefundAction(selectedTxn, 'reject')}
                  >
                    <Ionicons name="close-circle-outline" size={16} color="#555" />
                    <Text style={{ fontSize: 13, color: '#555', fontWeight: '700' }}>Reject</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: '#f8fafc' },
  pageHeader: {
    backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 0.5, borderBottomColor: '#e2e8f0',
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  pageTitle:  { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  pageSub:    { fontSize: 12, color: '#94a3b8', marginTop: 2 },

  liveBadge:  { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#f0fdf4', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  liveDot:    { width: 7, height: 7, borderRadius: 4, backgroundColor: '#22c55e' },
  liveText:   { fontSize: 11, color: '#16a34a', fontWeight: '600' },

  exportBtn:  { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#f8fafc' },

  sectionTab:          { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  sectionTabActive:    { borderBottomColor: '#111' },
  sectionTabText:      { fontSize: 13, color: '#94a3b8', fontWeight: '500' },
  sectionTabTextActive:{ color: '#111', fontWeight: '700' },

  periodBtn:           { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#f1f5f9', borderWidth: 0.5, borderColor: '#e2e8f0' },
  periodBtnActive:     { backgroundColor: '#111', borderColor: '#111' },
  periodBtnText:       { fontSize: 12, color: '#64748b', fontWeight: '600' },

  heroCard:    { backgroundColor: '#111', borderRadius: 16, padding: 20 },
  heroLabel:   { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginBottom: 4 },
  heroValue:   { fontSize: 30, fontWeight: '700', color: '#fff', letterSpacing: -0.5 },
  heroDivider: { height: 0.5, backgroundColor: 'rgba(255,255,255,0.2)', marginVertical: 16 },

  statsGrid:   { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard:    { backgroundColor: '#fff', borderRadius: 12, padding: 14, width: '47.5%', borderWidth: 0.5, borderColor: '#e2e8f0', gap: 4 },
  statLabel:   { fontSize: 11, color: '#94a3b8', fontWeight: '500' },
  statValue:   { fontSize: 20, fontWeight: '700', color: '#1e293b' },
  statIcon:    { width: 28, height: 28, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },

  chartCard:   { backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 0.5, borderColor: '#e2e8f0', gap: 8 },
  chartTitle:  { fontSize: 13, fontWeight: '700', color: '#1e293b' },

  searchBar:   { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 0.5, borderColor: '#e2e8f0', gap: 8 },
  searchInput: { flex: 1, fontSize: 14, color: '#1e293b' },

  pill:         { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#f1f5f9' },
  pillActive:   { backgroundColor: '#111' },
  pillText:     { fontSize: 12, color: '#64748b', fontWeight: '500' },
  pillTextActive:{ color: '#fff', fontWeight: '700' },

  txnCard:      { backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 0.5, borderColor: '#e2e8f0' },
  txnCardFailed:{ borderColor: '#ccc', borderWidth: 1 },
  divider:      { height: 0.5, backgroundColor: '#e2e8f0', marginVertical: 10 },

  actionBtn:      { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 },
  actionBtnText:  { fontSize: 11, fontWeight: '600' },
  btnGhost:       { backgroundColor: '#f8fafc', borderWidth: 0.5, borderColor: '#e2e8f0' },
  btnGhostText:   { fontSize: 11, color: '#64748b', fontWeight: '600' },
  btnVerify:      { backgroundColor: '#f0fdf4', borderWidth: 0.5, borderColor: '#86efac' },
  btnRetry:       { backgroundColor: '#f0f0f0', borderWidth: 0.5, borderColor: '#ccc' },
  btnRefund:      { backgroundColor: '#f5f5f5', borderWidth: 0.5, borderColor: '#ccc' },
  btnAccept:      { backgroundColor: '#111', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 },
  btnReject:      { backgroundColor: '#f5f5f5', borderWidth: 0.5, borderColor: '#ccc', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 },

  methodCard:   { backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 0.5, borderColor: '#e2e8f0', borderLeftWidth: 3, borderLeftColor: '#111' },

  sectionLabel: { fontSize: 11, color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },

  primaryBtn:   { backgroundColor: '#111', borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet:   { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%', paddingBottom: 24 },
  modalHandle:  { width: 40, height: 4, backgroundColor: '#e2e8f0', borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 8 },
  modalHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#e2e8f0' },
  modalTitle:   { fontSize: 17, fontWeight: '700', color: '#1e293b' },
  modalSub:     { fontSize: 12, color: '#94a3b8', marginTop: 2 },

  detailSection:      { backgroundColor: '#f8fafc', borderRadius: 12, padding: 14, gap: 4 },
  detailSectionTitle: { fontSize: 11, fontWeight: '700', color: '#94a3b8', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  detailRow:          { fontSize: 13, color: '#475569' },
});