import React, { useState, useRef, useEffect, createContext, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  StatusBar,
  Modal,
  Pressable,
  Platform,
} from 'react-native';
import { Tabs, useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.78;

// ─── Logged-in user shape (matches what LandingScreen stores) ────────────
interface CurrentUser {
  fullname: string;
  role: string;
}

// ─── Shared layout context ────────────────────────────────
// Lets any screen inside (customer)/ do:
//   const { openSidebar } = useCustomerLayout();
// to open the same drawer that the hamburger button controls.
type CustomerLayoutContextType = {
  openSidebar: () => void;
  closeSidebar: () => void;
  sidebarVisible: boolean;
};

const CustomerLayoutContext = createContext<CustomerLayoutContextType | undefined>(undefined);

export function useCustomerLayout() {
  const ctx = useContext(CustomerLayoutContext);
  if (!ctx) {
    throw new Error('useCustomerLayout must be used inside the (customer) layout tree');
  }
  return ctx;
}

// ─── Shared TopBar ─────────────────────────────────────────
// A lightweight secondary bar (back button + title) for screens
// like checkout.tsx that want their own header row underneath
// the global AppHeader below.
export function TopBar({
  title,
  showBack,
  onBack,
}: {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
}) {
  return (
    <View style={topBarStyles.bar}>
      {showBack ? (
        <TouchableOpacity onPress={onBack} style={topBarStyles.btn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={20} color="#111" />
        </TouchableOpacity>
      ) : (
        <View style={topBarStyles.btn} />
      )}
      <Text style={topBarStyles.title} numberOfLines={1}>{title}</Text>
      <View style={topBarStyles.btn} />
    </View>
  );
}

// ─── Nav items (sidebar) ──────────────────────────────────
// Maps directly to screens inside app/(customer)/
const NAV_ITEMS = [
  { label: 'Home',       icon: 'home-outline',        route: '/(customer)',        activeIcon: 'home'     },
  { label: 'Menu',       icon: 'fast-food-outline',   route: '/(customer)/menu',   activeIcon: 'fast-food' },
  { label: 'My Orders',  icon: 'receipt-outline',     route: '/(customer)/orders', activeIcon: 'receipt'   },
];

// ─── Sidebar Drawer ───────────────────────────────────────
function SideDrawer({
  visible,
  onClose,
  onLogout,
  currentUser,
}: {
  visible: boolean;
  onClose: () => void;
  onLogout: () => void;
  currentUser: CurrentUser | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 65,
          friction: 11,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -DRAWER_WIDTH,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleNav = (route: string) => {
    onClose();
    setTimeout(() => router.push(route as any), 150);
  };

  // Capitalize role for display, e.g. "customer" -> "Customer"
  const roleLabel = currentUser?.role
    ? currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1).toLowerCase()
    : 'Customer';

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={drawerStyles.root}>
        {/* Backdrop */}
        <Animated.View style={[drawerStyles.backdrop, { opacity: fadeAnim }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        {/* Drawer panel */}
        <Animated.View style={[drawerStyles.panel, { transform: [{ translateX: slideAnim }] }]}>

          {/* Header */}
          <View style={drawerStyles.header}>
            <View style={drawerStyles.brandRow}>
              <View style={drawerStyles.brandIcon}>
                <Ionicons name="restaurant" size={22} color="#fff" />
              </View>
              <View>
                <Text style={drawerStyles.brandName}>
                  {currentUser?.fullname ?? 'La Crisco'}
                </Text>
                <Text style={drawerStyles.brandSub}>
                  La Crisco Eatery · {roleLabel}
                </Text>
              </View>
            </View>
            <TouchableOpacity style={drawerStyles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color="#888" />
            </TouchableOpacity>
          </View>

          <View style={drawerStyles.divider} />

          {/* Nav items */}
          <View style={drawerStyles.navList}>
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.route || pathname.startsWith(item.route + '/');
              return (
                <TouchableOpacity
                  key={item.label}
                  style={[drawerStyles.navItem, isActive && drawerStyles.navItemActive]}
                  onPress={() => handleNav(item.route)}
                  activeOpacity={0.7}
                >
                  <View style={[drawerStyles.navIconWrap, isActive && drawerStyles.navIconActive]}>
                    <Ionicons
                      name={(isActive ? item.activeIcon : item.icon) as any}
                      size={18}
                      color={isActive ? '#fff' : '#555'}
                    />
                  </View>
                  <Text style={[drawerStyles.navLabel, isActive && drawerStyles.navLabelActive]}>
                    {item.label}
                  </Text>
                  {isActive && <View style={drawerStyles.activeDot} />}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Footer */}
          <View style={drawerStyles.footer}>
            <View style={drawerStyles.divider} />
            <TouchableOpacity style={drawerStyles.logoutBtn} onPress={onLogout} activeOpacity={0.75}>
              <View style={drawerStyles.logoutIcon}>
                <Ionicons name="log-out-outline" size={18} color="#c0392b" />
              </View>
              <Text style={drawerStyles.logoutText}>Logout</Text>
            </TouchableOpacity>
            <Text style={drawerStyles.version}>v1.0.0 · La Crisco Eatery</Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Cart button with badge ───────────────────────────────
function CartButton({ count, onPress }: { count: number; onPress: () => void }) {
  return (
    <TouchableOpacity style={cartStyles.btn} onPress={onPress} activeOpacity={0.7}>
      <Ionicons name="cart-outline" size={20} color="#111" />
      {count > 0 && (
        <View style={cartStyles.badge}>
          <Text style={cartStyles.badgeText}>{count > 99 ? '99+' : count}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ─── Custom Header ────────────────────────────────────────
function AppHeader({
  title,
  onMenuPress,
  cartCount,
  onCartPress,
}: {
  title: string;
  onMenuPress: () => void;
  cartCount: number;
  onCartPress: () => void;
}) {
  return (
    <View style={headerStyles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Hamburger */}
      <TouchableOpacity style={headerStyles.menuBtn} onPress={onMenuPress} activeOpacity={0.7}>
        <View style={headerStyles.hamburgerLine} />
        <View style={[headerStyles.hamburgerLine, { width: 18 }]} />
        <View style={[headerStyles.hamburgerLine, { width: 22 }]} />
      </TouchableOpacity>

      {/* Title — shows the logged-in customer's name */}
      <Text style={headerStyles.title} numberOfLines={1}>{title}</Text>

      {/* Cart icon with badge */}
      <CartButton count={cartCount} onPress={onCartPress} />
    </View>
  );
}

// ─── Root Layout ──────────────────────────────────────────
export default function CustomerLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const router = useRouter();

  const [cartCount] = useState(0);

  // Load the logged-in customer's name/role from AsyncStorage (set at login)
  useEffect(() => {
    const loadUser = async () => {
      try {
        const stored = await AsyncStorage.getItem('userData');
        if (stored) {
          const parsed = JSON.parse(stored);
          setCurrentUser({ fullname: parsed.fullname, role: parsed.role });
        }
      } catch (err) {
        console.error('Failed to load user data:', err);
      }
    };
    loadUser();
  }, []);

  const handleLogout = async () => {
    setDrawerOpen(false);
    try {
      await AsyncStorage.removeItem('userData');
    } catch (err) {
      console.error('Failed to clear user data:', err);
    }
    router.replace('/' as any);
  };

  const openSidebar = () => setDrawerOpen(true);
  const closeSidebar = () => setDrawerOpen(false);

  // Top bar title: logged-in customer's name, falling back to brand name if not yet loaded
  const topBarTitle = currentUser?.fullname ?? 'La Crisco';

  return (
    <CustomerLayoutContext.Provider
      value={{ openSidebar, closeSidebar, sidebarVisible: drawerOpen }}
    >
      <View style={{ flex: 1 }}>  
        {/* Persistent header across all customer screens */}
        <AppHeader
          title={topBarTitle}
          onMenuPress={openSidebar}
          cartCount={cartCount}
          onCartPress={() => router.push('/(customer)/cart' as any)}
        />

        {/* Tabs — hidden tab bar since we use the sidebar for navigation */}
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarStyle: { display: 'none' },
          }}
        >
          <Tabs.Screen name="Dashboard" />
          <Tabs.Screen name="menu" />
          <Tabs.Screen name="cart" />
          <Tabs.Screen name="checkout" />
          <Tabs.Screen name="orders" />
          <Tabs.Screen name="success" />
        </Tabs>

        {/* Side drawer */}
        <SideDrawer
          visible={drawerOpen}
          onClose={closeSidebar}
          onLogout={handleLogout}
          currentUser={currentUser}
        />
      </View>
    </CustomerLayoutContext.Provider>
  );
}

// ─── Styles ───────────────────────────────────────────────
const headerStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) + 8 : 52,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
    zIndex: 10,
  },
  menuBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    gap: 5,
    marginRight: 12,
  },
  hamburgerLine: {
    width: 22,
    height: 2,
    backgroundColor: '#111',
    borderRadius: 2,
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: '#111',
    letterSpacing: -0.3,
  },
});

const cartStyles = StyleSheet.create({
  btn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#f5f5f5',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 3,
    borderRadius: 9,
    backgroundColor: '#c0392b',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#fff',
  },
});

const topBarStyles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  btn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
    textAlign: 'center',
  },
});

const drawerStyles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  panel: {
    width: DRAWER_WIDTH,
    height: SCREEN_HEIGHT,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) + 12 : 56,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#111',
    letterSpacing: -0.3,
  },
  brandSub: {
    fontSize: 11,
    color: '#aaa',
    fontWeight: '500',
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginHorizontal: 20,
    marginVertical: 8,
  },
  navList: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 8,
    gap: 2,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: 12,
  },
  navItemActive: {
    backgroundColor: '#f5f5f5',
  },
  navIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIconActive: {
    backgroundColor: '#111',
  },
  navLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#444',
  },
  navLabelActive: {
    color: '#111',
    fontWeight: '700',
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#111',
  },
  footer: {
    paddingBottom: Platform.OS === 'android' ? 24 : 36,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 12,
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 4,
  },
  logoutIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#fff0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#c0392b',
  },
  version: {
    fontSize: 10,
    color: '#ccc',
    textAlign: 'center',
    marginTop: 12,
    fontWeight: '500',
  },
});