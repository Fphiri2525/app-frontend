import { 
  ScrollView, 
  Text, 
  View, 
  StyleSheet, 
  TouchableOpacity,
  StatusBar,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import SummaryCard from '../../components/DashBoard/Summarycard';
import OrderCard from '../../components/DashBoard/orderCard';

const API_BASE = 'http://192.168.104.144:3000';

export default function DashboardScreen() {
  const router = useRouter();
  const [viewOrdersPressed, setViewOrdersPressed] = useState(false);
  const [addMenuPressed, setAddMenuPressed] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [recentOrders, setRecentOrders] = useState([]);
  const [stats, setStats] = useState({
    totalOrders: '--',
    totalRevenue: '--',
    pendingOrders: '--',
    activeDeliveries: '--',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [ordersRes, statsRes] = await Promise.allSettled([
        fetch(`${API_BASE}/orders/recent`),
        fetch(`${API_BASE}/dashboard/stats`),
      ]);

      if (ordersRes.status === 'fulfilled' && ordersRes.value.ok) {
        const ordersData = await ordersRes.value.json();
        setRecentOrders(ordersData);
      }

      if (statsRes.status === 'fulfilled' && statsRes.value.ok) {
        const statsData = await statsRes.value.json();
        setStats({
          totalOrders: String(statsData.totalOrders ?? '--'),
          totalRevenue: statsData.totalRevenue ? `MWK ${statsData.totalRevenue}` : '--',
          pendingOrders: String(statsData.pendingOrders ?? '--'),
          activeDeliveries: String(statsData.activeDeliveries ?? '--'),
        });
      }
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar 
        barStyle="dark-content" 
        backgroundColor="#ffffff" 
        translucent={false}
      />

      {/* Sticky Header */}
      <SafeAreaView edges={['top']} style={styles.stickyHeader}>
        {/* Green accent bar */}
        <View style={styles.accentBar} />
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <View style={styles.logoRow}>
              <View style={styles.leafBadge}>
                <Ionicons name="leaf" size={14} color="#ffffff" />
              </View>
              <Text style={styles.brandLabel}>RESTO</Text>
            </View>
            <Text style={styles.title}>Welcome, Manager</Text>
            <Text style={styles.subtitle}>Today's Restaurant Overview</Text>
          </View>

          <TouchableOpacity 
            style={styles.menuButton}
            onPress={() => setMenuVisible(true)}
          >
            <Ionicons name="ellipsis-vertical" size={22} color="#2D6A4F" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Dropdown Menu Modal */}
      <Modal
        visible={menuVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setMenuVisible(false)}
        >
          <View style={styles.dropdownMenu}>
            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => {
                setMenuVisible(false);
                router.push('/settings' as any);
              }}
            >
              <View style={styles.menuIconWrap}>
                <Ionicons name="settings-outline" size={18} color="#2D6A4F" />
              </View>
              <Text style={styles.menuItemText}>Settings</Text>
              <Ionicons name="chevron-forward" size={16} color="#B7DFC9" style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity 
              style={styles.menuItem}
              onPress={() => {
                setMenuVisible(false);
                router.push('/users' as any);
              }}
            >
              <View style={styles.menuIconWrap}>
                <Ionicons name="people-outline" size={18} color="#2D6A4F" />
              </View>
              <Text style={styles.menuItemText}>Users</Text>
              <Ionicons name="chevron-forward" size={16} color="#B7DFC9" style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Scrollable Content */}
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Date banner */}
        <View style={styles.dateBanner}>
          <Ionicons name="calendar-outline" size={13} color="#52B788" />
          <Text style={styles.dateBannerText}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </Text>
          <TouchableOpacity onPress={fetchDashboardData} style={styles.refreshBtn}>
            <Ionicons name="refresh-outline" size={14} color="#2D6A4F" />
            <Text style={styles.refreshText}>Refresh</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Grid */}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#52B788" />
            <Text style={styles.loadingText}>Loading dashboard…</Text>
          </View>
        ) : (
          <View style={styles.statsGrid}>
            {/* Hero card — full width */}
            <TouchableOpacity 
              style={styles.heroCard} 
              activeOpacity={0.88}
              onPress={() => router.push('/Order' as any)}
            >
              <View style={styles.heroCardInner}>
                <View>
                  <Text style={styles.heroCardLabel}>Total Orders Today</Text>
                  <Text style={styles.heroCardValue}>{stats.totalOrders}</Text>
                </View>
                <View style={styles.heroIconCircle}>
                  <Ionicons name="receipt-outline" size={28} color="#ffffff" />
                </View>
              </View>
              <View style={styles.heroCardFooter}>
                <Ionicons name="trending-up" size={13} color="#B7F0D0" />
                <Text style={styles.heroCardFooterText}>Tap to view all orders</Text>
              </View>
            </TouchableOpacity>

            {/* Two-column cards */}
            <View style={styles.gridRow}>
              <TouchableOpacity 
                style={[styles.statCard, styles.statCardLeft]}
                activeOpacity={0.88}
                onPress={() => router.push('/payment' as any)}
              >
                <View style={styles.statIconWrap}>
                  <Ionicons name="cash-outline" size={18} color="#2D6A4F" />
                </View>
                <Text style={styles.statCardLabel}>Revenue</Text>
                <Text style={styles.statCardValue}>{stats.totalRevenue}</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.statCard, styles.statCardRight]}
                activeOpacity={0.88}
                onPress={() => router.push('/Order' as any)}
              >
                <View style={styles.statIconWrap}>
                  <Ionicons name="time-outline" size={18} color="#2D6A4F" />
                </View>
                <Text style={styles.statCardLabel}>Pending</Text>
                <Text style={styles.statCardValue}>{stats.pendingOrders}</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={styles.deliveryBanner}
              activeOpacity={0.88}
              onPress={() => router.push('/Order' as any)}
            >
              <View style={styles.deliveryBannerLeft}>
                <View style={styles.deliveryDot} />
                <Text style={styles.deliveryBannerLabel}>Active Deliveries</Text>
              </View>
              <Text style={styles.deliveryBannerValue}>{stats.activeDeliveries} on the way</Text>
              <Ionicons name="bicycle-outline" size={22} color="#2D6A4F" />
            </TouchableOpacity>
          </View>
        )}

        {/* Section Divider */}
        <View style={styles.sectionDivider}>
          <View style={styles.dividerLine} />
          <View style={styles.dividerLeaf}>
            <Ionicons name="leaf" size={12} color="#52B788" />
          </View>
          <View style={styles.dividerLine} />
        </View>

        {/* Recent Orders */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <View style={styles.sectionAccentDot} />
              <Text style={styles.sectionTitle}>Recent Orders</Text>
            </View>
            <TouchableOpacity 
              style={styles.viewAllBtn}
              onPress={() => router.push('/Order' as any)}
            >
              <Text style={styles.viewAllText}>View All</Text>
              <Ionicons name="arrow-forward" size={14} color="#2D6A4F" />
            </TouchableOpacity>
          </View>
          
          {recentOrders.length === 0 ? (
            <View style={styles.emptyOrders}>
              <Ionicons name="restaurant-outline" size={36} color="#B7DFC9" />
              <Text style={styles.emptyOrdersText}>No recent orders</Text>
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
                onPress={() => console.log('View order', order.id)}
              />
            ))
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.sectionAccentDot} />
            <Text style={styles.sectionTitle}>Quick Actions</Text>
          </View>
          <View style={styles.actionsContainer}>
            <TouchableOpacity 
              style={[
                styles.actionButton,
                viewOrdersPressed && styles.actionButtonPressed
              ]}
              onPress={() => router.push('/Order' as any)}
              onPressIn={() => setViewOrdersPressed(true)}
              onPressOut={() => setViewOrdersPressed(false)}
            >
              <View style={[styles.actionIcon, viewOrdersPressed && styles.actionIconPressed]}>
                <Ionicons 
                  name="list-outline" 
                  size={20} 
                  color={viewOrdersPressed ? '#ffffff' : '#2D6A4F'} 
                />
              </View>
              <Text style={[
                styles.actionButtonText,
                viewOrdersPressed && styles.actionButtonTextPressed
              ]}>View All Orders</Text>
              <Ionicons 
                name="chevron-forward" 
                size={16} 
                color={viewOrdersPressed ? '#B7F0D0' : '#B7DFC9'} 
                style={{ marginLeft: 'auto' }}
              />
            </TouchableOpacity>

            <TouchableOpacity 
              style={[
                styles.actionButton,
                addMenuPressed && styles.actionButtonPressed
              ]}
              onPress={() => router.push('/menu' as any)}
              onPressIn={() => setAddMenuPressed(true)}
              onPressOut={() => setAddMenuPressed(false)}
            >
              <View style={[styles.actionIcon, addMenuPressed && styles.actionIconPressed]}>
                <Ionicons 
                  name="add-circle-outline" 
                  size={20} 
                  color={addMenuPressed ? '#ffffff' : '#2D6A4F'} 
                />
              </View>
              <Text style={[
                styles.actionButtonText,
                addMenuPressed && styles.actionButtonTextPressed
              ]}>Add Menu Item</Text>
              <Ionicons 
                name="chevron-forward" 
                size={16} 
                color={addMenuPressed ? '#B7F0D0' : '#B7DFC9'} 
                style={{ marginLeft: 'auto' }}
              />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7FBF8',
  },

  // ── Header ──────────────────────────────────────────────
  stickyHeader: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0F0E8',
    elevation: 4,
    shadowColor: '#2D6A4F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    zIndex: 1000,
  },
  accentBar: {
    height: 3,
    backgroundColor: '#52B788',
    width: '100%',
  },
  headerContent: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  leafBadge: {
    backgroundColor: '#52B788',
    borderRadius: 6,
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2D6A4F',
    letterSpacing: 2.5,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A3C2A',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: '#74A98A',
    marginTop: 2,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  menuButton: {
    padding: 10,
    backgroundColor: '#F0FAF4',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#C8E6D4',
  },

  // ── Dropdown Modal ───────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(29, 53, 39, 0.35)',
  },
  dropdownMenu: {
    position: 'absolute',
    top: 70,
    right: 16,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    minWidth: 210,
    shadowColor: '#2D6A4F',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#D8EFE3',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 16,
    gap: 12,
  },
  menuIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#F0FAF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuItemText: {
    fontSize: 15,
    color: '#1A3C2A',
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#EAF5EE',
    marginHorizontal: 16,
  },

  // ── Scroll Content ───────────────────────────────────────
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 100,
  },

  // Date banner
  dateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#F0FAF4',
    borderBottomWidth: 1,
    borderBottomColor: '#D8EFE3',
  },
  dateBannerText: {
    fontSize: 12,
    color: '#52B788',
    fontWeight: '600',
    flex: 1,
    letterSpacing: 0.2,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C8E6D4',
  },
  refreshText: {
    fontSize: 12,
    color: '#2D6A4F',
    fontWeight: '600',
  },

  // Loading
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#74A98A',
    fontWeight: '500',
  },

  // ── Stats Grid ───────────────────────────────────────────
  statsGrid: {
    padding: 16,
    gap: 12,
  },

  // Hero card
  heroCard: {
    backgroundColor: '#2D6A4F',
    borderRadius: 18,
    padding: 20,
    shadowColor: '#2D6A4F',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 8,
  },
  heroCardInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroCardLabel: {
    fontSize: 13,
    color: '#B7F0D0',
    fontWeight: '600',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  heroCardValue: {
    fontSize: 48,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -1,
  },
  heroIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  heroCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  heroCardFooterText: {
    fontSize: 12,
    color: '#B7F0D0',
    fontWeight: '500',
  },

  // Two-column stat cards
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#D8EFE3',
    shadowColor: '#2D6A4F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  statCardLeft: {},
  statCardRight: {},
  statIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F0FAF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#C8E6D4',
  },
  statCardLabel: {
    fontSize: 12,
    color: '#74A98A',
    fontWeight: '600',
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  statCardValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A3C2A',
    letterSpacing: -0.5,
  },

  // Delivery banner
  deliveryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#D8EFE3',
    shadowColor: '#2D6A4F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    gap: 10,
  },
  deliveryBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  deliveryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#52B788',
  },
  deliveryBannerLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A3C2A',
  },
  deliveryBannerValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2D6A4F',
    marginRight: 8,
  },

  // ── Section Divider ──────────────────────────────────────
  sectionDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginVertical: 4,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#D8EFE3',
  },
  dividerLeaf: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F0FAF4',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#C8E6D4',
  },

  // ── Sections ─────────────────────────────────────────────
  section: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  sectionAccentDot: {
    width: 4,
    height: 20,
    borderRadius: 2,
    backgroundColor: '#52B788',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1A3C2A',
    letterSpacing: -0.3,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F0FAF4',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C8E6D4',
  },
  viewAllText: {
    color: '#2D6A4F',
    fontWeight: '700',
    fontSize: 13,
  },

  // Empty orders
  emptyOrders: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 10,
  },
  emptyOrdersText: {
    fontSize: 14,
    color: '#74A98A',
    fontWeight: '500',
  },

  // ── Quick Actions ────────────────────────────────────────
  actionsContainer: {
    gap: 10,
  },
  actionButton: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#D8EFE3',
    shadowColor: '#2D6A4F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  actionButtonPressed: {
    backgroundColor: '#2D6A4F',
    borderColor: '#2D6A4F',
    transform: [{ scale: 0.98 }],
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F0FAF4',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#C8E6D4',
  },
  actionIconPressed: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderColor: 'rgba(255,255,255,0.25)',
  },
  actionButtonText: {
    color: '#1A3C2A',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  actionButtonTextPressed: {
    color: '#ffffff',
  },

  bottomPadding: {
    height: 80,
  },
});