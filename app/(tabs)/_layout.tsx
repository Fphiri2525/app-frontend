import React, { useState, useRef, useEffect } from 'react';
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

// ─── Nav items (sidebar + quick actions) ─────────────────
const NAV_ITEMS = [
  { label: 'Dashboard',  icon: 'grid-outline',        route: '/(tabs)/DashBoard', activeIcon: 'grid'        },
  { label: 'All Orders', icon: 'receipt-outline',     route: '/Order',            activeIcon: 'receipt'     },
  { label: 'Menu / Add', icon: 'fast-food-outline',   route: '/menu',             activeIcon: 'fast-food'   },
  { label: 'Payments',   icon: 'cash-outline',        route: '/payment',          activeIcon: 'cash'        },
  { label: 'Customers',  icon: 'people-outline',      route: '/users',            activeIcon: 'people'      },
  { label: 'Reports',    icon: 'bar-chart-outline',   route: '/Order',            activeIcon: 'bar-chart'   },
  { label: 'Settings',   icon: 'settings-outline',    route: '/settings',         activeIcon: 'settings'    },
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

  // Capitalize role for display, e.g. "manager" -> "Manager"
  const roleLabel = currentUser?.role
    ? currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1).toLowerCase()
    : 'Eatery';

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
              const isActive =
                pathname === item.route ||
                pathname.startsWith(item.route + '/');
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

// ─── Three-dot menu ───────────────────────────────────────
function TopMenu({ onLogout }: { onLogout: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <View>
      <TouchableOpacity
        style={topMenuStyles.btn}
        onPress={() => setOpen(true)}
        activeOpacity={0.7}
      >
        <Ionicons name="ellipsis-vertical" size={20} color="#111" />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={topMenuStyles.overlay} onPress={() => setOpen(false)}>
          <View style={topMenuStyles.menu}>
            <TouchableOpacity
              style={topMenuStyles.menuItem}
              onPress={() => { setOpen(false); onLogout(); }}
              activeOpacity={0.7}
            >
              <Ionicons name="log-out-outline" size={16} color="#c0392b" />
              <Text style={topMenuStyles.menuItemText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

// ─── Custom Header ────────────────────────────────────────
function AppHeader({
  title,
  onMenuPress,
  onLogout,
}: {
  title: string;
  onMenuPress: () => void;
  onLogout: () => void;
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

      {/* Title — shows the logged-in user's name */}
      <Text style={headerStyles.title} numberOfLines={1}>{title}</Text>

      {/* Three-dot menu */}
      <TopMenu onLogout={onLogout} />
    </View>
  );
}

// ─── Root Layout ──────────────────────────────────────────
export default function TabsLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const router = useRouter();

  // Load the logged-in user's name/role from AsyncStorage (set at login)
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
    // Navigates to app/index.tsx (your login/landing page)
    router.replace('/' as any);
  };

  // Top bar title: logged-in user's name, falling back to brand name if not yet loaded
  const topBarTitle = currentUser?.fullname ?? 'La Crisco';

  return (
    <View style={{ flex: 1 }}>
      {/* Persistent header across all tab screens */}
      <AppHeader
        title={topBarTitle}
        onMenuPress={() => setDrawerOpen(true)}
        onLogout={handleLogout}
      />

      {/* Tabs — hidden tab bar since we use the sidebar for navigation */}
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { display: 'none' },
        }}
      >
        {/* ↓ name must exactly match the filename (case-sensitive) */}
        <Tabs.Screen name="DashBoard" />
      </Tabs>

      {/* Side drawer */}
      <SideDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onLogout={handleLogout}
        currentUser={currentUser}
      />
    </View>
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

const topMenuStyles = StyleSheet.create({
  btn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#f5f5f5',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  menu: {
    position: 'absolute',
    top: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) + 56 : 100,
    right: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
    minWidth: 150,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  menuItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#c0392b',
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