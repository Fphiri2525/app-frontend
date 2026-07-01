import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { API_URL } from '../../constants/api';

const { width } = Dimensions.get('window');
const GRID_GAP   = 14;
const H_PADDING  = 16;
const CARD_WIDTH = (width - H_PADDING * 2 - GRID_GAP) / 2;

// ─── Types ────────────────────────────────────────────────
type MenuItem = {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  available: boolean;
  photo: string | null;
};

export type CartItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  photo: string | null;
};

// ─── Helpers ──────────────────────────────────────────────
const fmt = (n: number) => `MWK ${n.toLocaleString()}`;

const resolveImage = (item: any): string | null => {
  const raw = item.image || item.photo || null;
  if (!raw || raw.startsWith('file://')) return null;
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  if (raw.startsWith('/')) return `${API_URL}${raw}`;
  return `${API_URL}/uploads/${encodeURIComponent(raw)}`;
};

const CATEGORIES = [
  { id: 'All',       label: 'All',       icon: 'grid-outline'      },
  { id: 'Breakfast', label: 'Breakfast', icon: 'cafe-outline'       },
  { id: 'Lunch',     label: 'Lunch',     icon: 'restaurant-outline' },
  { id: 'Supper',    label: 'Supper',    icon: 'moon-outline'       },
] as const;

// ─── Screen ───────────────────────────────────────────────
export default function CustomerMenu() {
  const router  = useRouter();
  const insets  = useSafeAreaInsets();

  const [menuItems,        setMenuItems]        = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isFetching,       setIsFetching]       = useState(true);
  const [error,            setError]            = useState<string | null>(null);
  const [cart,             setCart]             = useState<CartItem[]>([]);
  const [imageErrors,      setImageErrors]      = useState<Record<string, boolean>>({});

  useEffect(() => { fetchMenuItems(); }, []);

  const fetchMenuItems = async () => {
    try {
      setIsFetching(true);
      setError(null);
      const response = await fetch(`${API_URL}/api/menu`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      const result = await response.json();
      if (result.success && result.data?.length > 0) {
        const items: MenuItem[] = result.data
          .filter((i: any) => Boolean(i.available))
          .map((i: any) => ({
            id:          i.id?.toString() ?? Date.now().toString(),
            name:        i.name || i.foodname || 'Unnamed Item',
            description: i.description || 'Freshly prepared with quality ingredients',
            category:    i.category || 'Lunch',
            price:       parseFloat(i.price || 0),
            available:   true,
            photo:       resolveImage(i),
          }));
        setMenuItems(items);
      } else {
        setMenuItems([]);
        setError('No menu items available right now.');
      }
    } catch {
      setMenuItems([]);
      setError('Could not load menu. Please check your connection.');
    } finally {
      setIsFetching(false);
    }
  };

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(c => c.id === item.id);
      if (existing) {
        return prev.map(c => c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, { id: item.id, name: item.name, price: item.price, quantity: 1, photo: item.photo }];
    });
  };

  const decreaseQty = (id: string) => {
    setCart(prev =>
      prev.map(c => c.id === id ? { ...c, quantity: c.quantity - 1 } : c)
          .filter(c => c.quantity > 0)
    );
  };

  const getItemQty    = (id: string) => cart.find(c => c.id === id)?.quantity ?? 0;
  const cartCount     = cart.reduce((s, c) => s + c.quantity, 0);
  const cartTotal     = cart.reduce((s, c) => s + c.price * c.quantity, 0);
  const getCatCount   = (id: string) =>
    id === 'All' ? menuItems.length : menuItems.filter(i => i.category === id).length;

  const filtered =
    selectedCategory === 'All'
      ? menuItems
      : menuItems.filter(i => i.category === selectedCategory);

  const goToCart = () =>
    router.push({ pathname: './cart', params: { cartItems: JSON.stringify(cart) } });

  // ── Card ──────────────────────────────────────────────
  const renderCard = (item: MenuItem) => {
    const qty         = getItemQty(item.id);
    const hasImgError = imageErrors[item.id];
    const showPhoto   = item.photo && !hasImgError;

    return (
      <View style={styles.card} key={item.id}>
        <View style={styles.cardImageWrap}>
          {showPhoto ? (
            <Image
              source={{ uri: item.photo! }}
              style={styles.cardImage}
              onError={() => setImageErrors(p => ({ ...p, [item.id]: true }))}
            />
          ) : (
            <View style={styles.cardImagePlaceholder}>
              <Ionicons name="fast-food-outline" size={42} color="#BFDBFE" />
            </View>
          )}
          <View style={styles.catPill}>
            <Text style={styles.catPillText}>{item.category}</Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>

          <View style={styles.cardFooter}>
            <Text style={styles.cardPrice}>{fmt(item.price)}</Text>

            {qty === 0 ? (
              <TouchableOpacity style={styles.addBtn} onPress={() => addToCart(item)} activeOpacity={0.85}>
                <Ionicons name="add" size={20} color="#ffffff" />
              </TouchableOpacity>
            ) : (
              <View style={styles.qtyRow}>
                <TouchableOpacity style={styles.qtyBtn} onPress={() => decreaseQty(item.id)} activeOpacity={0.85}>
                  <Ionicons name="remove" size={14} color="#2563EB" />
                </TouchableOpacity>
                <Text style={styles.qtyText}>{qty}</Text>
                <TouchableOpacity style={styles.qtyBtn} onPress={() => addToCart(item)} activeOpacity={0.85}>
                  <Ionicons name="add" size={14} color="#2563EB" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      {/* Category bar */}
      <View style={styles.catBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScroll}>
          {CATEGORIES.map(cat => {
            const active = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catChip, active && styles.catChipActive]}
                onPress={() => setSelectedCategory(cat.id)}
                activeOpacity={0.85}
              >
                <Ionicons name={cat.icon as any} size={14} color={active ? '#ffffff' : '#2563EB'} />
                <Text style={[styles.catLabel, active && styles.catLabelActive]}>{cat.label}</Text>
                <View style={[styles.catBadge, active && styles.catBadgeActive]}>
                  <Text style={[styles.catBadgeText, active && styles.catBadgeTextActive]}>
                    {getCatCount(cat.id)}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Content */}
      {isFetching ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.centerText}>Loading menu…</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <View style={styles.emptyCircle}>
            <Ionicons name="restaurant-outline" size={42} color="#2563EB" />
          </View>
          <Text style={styles.emptyTitle}>{error}</Text>
          <Text style={styles.emptySubtitle}>Check your server connection</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchMenuItems} activeOpacity={0.85}>
            <Ionicons name="refresh-outline" size={16} color="#2563EB" />
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.emptyCircle}>
            <Ionicons name="search-outline" size={42} color="#2563EB" />
          </View>
          <Text style={styles.emptyTitle}>No items in this category</Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.grid,
            { paddingBottom: cart.length > 0 ? insets.bottom + 104 : insets.bottom + 24 },
          ]}
        >
          <View style={styles.gridInner}>
            {filtered.map(renderCard)}
            {filtered.length % 2 !== 0 && <View style={{ width: CARD_WIDTH }} />}
          </View>
        </ScrollView>
      )}

      {/* Floating cart bar — navigates DIRECTLY to cart */}
      {cart.length > 0 && (
        <TouchableOpacity
          style={[styles.cartBar, { bottom: insets.bottom > 0 ? insets.bottom + 12 : 20 }]}
          onPress={goToCart}
          activeOpacity={0.92}
        >
          <View style={styles.cartBarLeft}>
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cartCount}</Text>
            </View>
            <Text style={styles.cartBarLabel}>View Cart</Text>
          </View>
          <View style={styles.cartBarRight}>
            <Text style={styles.cartBarTotal}>{fmt(cartTotal)}</Text>
            <Ionicons name="arrow-forward" size={16} color="#ffffff" />
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Styles — white is the dominant surface, blue is decoration only ──
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },

  // Category bar
  catBar:             { backgroundColor: '#FFFFFF', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F1F5FB' },
  catScroll:          { paddingHorizontal: H_PADDING, gap: 8 },
  catChip:            { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 100, borderWidth: 1.3, borderColor: '#DBEAFE' },
  catChipActive:      { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  catLabel:           { fontSize: 13, fontWeight: '600', color: '#2563EB' },
  catLabelActive:     { color: '#FFFFFF' },
  catBadge:           { backgroundColor: '#EFF6FF', paddingHorizontal: 7, paddingVertical: 1, borderRadius: 100, minWidth: 20, alignItems: 'center' },
  catBadgeActive:     { backgroundColor: 'rgba(255,255,255,0.25)' },
  catBadgeText:       { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  catBadgeTextActive: { color: '#FFFFFF' },

  // Grid
  grid:      { paddingTop: 18, backgroundColor: '#FFFFFF' },
  gridInner: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingHorizontal: H_PADDING, gap: GRID_GAP },

  // Card — bigger, more premium proportions
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EAF1FC',
    shadowColor: '#1E3A5F',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
    marginBottom: GRID_GAP,
  },
  cardImageWrap:        { width: '100%', height: 168, position: 'relative' },
  cardImage:            { width: '100%', height: '100%' },
  cardImagePlaceholder: { width: '100%', height: '100%', backgroundColor: '#F5F9FF', alignItems: 'center', justifyContent: 'center' },
  catPill:              { position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(37,99,235,0.88)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 100 },
  catPillText:          { fontSize: 10.5, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.4 },

  cardBody:   { padding: 16 },
  cardName:   { fontSize: 16, fontWeight: '700', color: '#16243A', marginBottom: 5 },
  cardDesc:   { fontSize: 12.5, color: '#7C95B8', lineHeight: 17, marginBottom: 14 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardPrice:  { fontSize: 16, fontWeight: '800', color: '#2563EB' },

  addBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#2563EB', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 6, elevation: 3,
  },

  qtyRow: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: '#FFFFFF', borderRadius: 12,
    paddingHorizontal: 6, paddingVertical: 5,
    borderWidth: 1.3, borderColor: '#DBEAFE',
  },
  qtyBtn:  { width: 26, height: 26, borderRadius: 8, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  qtyText: { fontSize: 14, fontWeight: '700', color: '#2563EB', minWidth: 16, textAlign: 'center' },

  // States
  center:        { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, backgroundColor: '#FFFFFF' },
  centerText:    { marginTop: 12, fontSize: 14, color: '#7C95B8', fontWeight: '500' },
  emptyCircle:   { width: 92, height: 92, borderRadius: 46, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginBottom: 18, borderWidth: 1.5, borderColor: '#2563EB' },
  emptyTitle:    { fontSize: 16, fontWeight: '700', color: '#16243A', marginBottom: 6, textAlign: 'center' },
  emptySubtitle: { fontSize: 13, color: '#7C95B8', textAlign: 'center', marginBottom: 20 },
  retryBtn:      { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: '#2563EB', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  retryText:     { color: '#2563EB', fontWeight: '600', fontSize: 14 },

  // Floating cart bar — the one bold blue surface, as decoration/CTA
  cartBar: {
    position: 'absolute', left: 16, right: 16,
    backgroundColor: '#2563EB', borderRadius: 18,
    paddingHorizontal: 20, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    shadowColor: '#2563EB', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32, shadowRadius: 18,
    elevation: 10, zIndex: 999,
  },
  cartBarLeft:   { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cartBadge:     { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  cartBadgeText: { fontSize: 12, fontWeight: '800', color: '#2563EB' },
  cartBarLabel:  { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  cartBarRight:  { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cartBarTotal:  { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
}); 