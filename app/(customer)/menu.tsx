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
const CARD_WIDTH = (width - 48) / 2;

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
              <Ionicons name="fast-food-outline" size={34} color="#BFDBFE" />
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
              <TouchableOpacity style={styles.addBtn} onPress={() => addToCart(item)} activeOpacity={0.8}>
                <Ionicons name="add" size={18} color="#ffffff" />
              </TouchableOpacity>
            ) : (
              <View style={styles.qtyRow}>
                <TouchableOpacity style={styles.qtyBtn} onPress={() => decreaseQty(item.id)} activeOpacity={0.8}>
                  <Ionicons name="remove" size={13} color="#2563EB" />
                </TouchableOpacity>
                <Text style={styles.qtyText}>{qty}</Text>
                <TouchableOpacity style={styles.qtyBtn} onPress={() => addToCart(item)} activeOpacity={0.8}>
                  <Ionicons name="add" size={13} color="#2563EB" />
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
                activeOpacity={0.8}
              >
                <Ionicons name={cat.icon as any} size={13} color={active ? '#ffffff' : '#2563EB'} />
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
            <Ionicons name="restaurant-outline" size={40} color="#93C5FD" />
          </View>
          <Text style={styles.emptyTitle}>{error}</Text>
          <Text style={styles.emptySubtitle}>Check your server connection</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchMenuItems} activeOpacity={0.8}>
            <Ionicons name="refresh-outline" size={15} color="#2563EB" />
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.emptyCircle}>
            <Ionicons name="search-outline" size={40} color="#93C5FD" />
          </View>
          <Text style={styles.emptyTitle}>No items in this category</Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.grid,
            { paddingBottom: cart.length > 0 ? insets.bottom + 100 : insets.bottom + 24 },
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

// ─── Styles (blue & white only) ────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFF' },

  // Category bar
  catBar:             { backgroundColor: '#FFFFFF', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#EFF6FF' },
  catScroll:          { paddingHorizontal: 16, gap: 8 },
  catChip:            { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F0F7FF', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 100, borderWidth: 1, borderColor: '#DBEAFE' },
  catChipActive:      { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  catLabel:           { fontSize: 13, fontWeight: '600', color: '#2563EB' },
  catLabelActive:     { color: '#FFFFFF' },
  catBadge:           { backgroundColor: '#DBEAFE', paddingHorizontal: 7, paddingVertical: 1, borderRadius: 100, minWidth: 20, alignItems: 'center' },
  catBadgeActive:     { backgroundColor: 'rgba(255,255,255,0.25)' },
  catBadgeText:       { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  catBadgeTextActive: { color: '#FFFFFF' },

  // Grid
  grid:      { paddingTop: 16 },
  gridInner: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingHorizontal: 16, gap: 16 },

  // Card
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EFF6FF',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  cardImageWrap:        { width: '100%', height: 130, position: 'relative' },
  cardImage:            { width: '100%', height: '100%' },
  cardImagePlaceholder: { width: '100%', height: '100%', backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  catPill:              { position: 'absolute', top: 8, left: 8, backgroundColor: 'rgba(37,99,235,0.82)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 100 },
  catPillText:          { fontSize: 10, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.4 },

  cardBody:   { padding: 12 },
  cardName:   { fontSize: 14, fontWeight: '700', color: '#1E3A5F', marginBottom: 4 },
  cardDesc:   { fontSize: 11, color: '#5E89C2', lineHeight: 15, marginBottom: 10 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardPrice:  { fontSize: 13, fontWeight: '800', color: '#2563EB' },

  addBtn: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center',
  },

  qtyRow: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#EFF6FF', borderRadius: 10,
    paddingHorizontal: 5, paddingVertical: 4,
  },
  qtyBtn:  { width: 22, height: 22, borderRadius: 6, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#DBEAFE' },
  qtyText: { fontSize: 13, fontWeight: '700', color: '#2563EB', minWidth: 14, textAlign: 'center' },

  // States
  center:        { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  centerText:    { marginTop: 12, fontSize: 14, color: '#5E89C2', fontWeight: '500' },
  emptyCircle:   { width: 88, height: 88, borderRadius: 44, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 1, borderColor: '#DBEAFE' },
  emptyTitle:    { fontSize: 16, fontWeight: '700', color: '#1E3A5F', marginBottom: 6, textAlign: 'center' },
  emptySubtitle: { fontSize: 13, color: '#5E89C2', textAlign: 'center', marginBottom: 20 },
  retryBtn:      { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: '#2563EB', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  retryText:     { color: '#2563EB', fontWeight: '600', fontSize: 14 },

  // Floating cart bar
  cartBar: {
    position: 'absolute', left: 16, right: 16,
    backgroundColor: '#2563EB', borderRadius: 16,
    paddingHorizontal: 18, paddingVertical: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    shadowColor: '#2563EB', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 16,
    elevation: 10, zIndex: 999,
  },
  cartBarLeft:   { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cartBadge:     { width: 26, height: 26, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  cartBadgeText: { fontSize: 12, fontWeight: '800', color: '#2563EB' },
  cartBarLabel:  { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  cartBarRight:  { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cartBarTotal:  { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});