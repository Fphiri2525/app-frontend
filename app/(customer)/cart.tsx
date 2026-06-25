import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { TopBar } from './_layout';

type CartItem = {
  id: string;
  name: string;
  price: string | number;
  quantity: number;
  image: string;
};

export default function CartScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const DELIVERY_FEE           = 1500;
  const SERVICE_FEE            = 500;
  const FREE_DELIVERY_THRESHOLD = 20000;

  useEffect(() => {
    if (params.cartItems) {
      try {
        const items = JSON.parse(params.cartItems as string);
        setCartItems(items.map((item: any) => ({
          id:       item.id,
          name:     item.name,
          price:    item.price,
          quantity: item.quantity,
          image:    item.photo || 'https://via.placeholder.com/150',
        })));
      } catch {
        loadMockData();
      }
    } else {
      loadMockData();
    }
  }, [params.cartItems]);

  const loadMockData = () => {
    setCartItems([
      { id: '1', name: 'Beef Burger',  price: 'MWK 4500', quantity: 1, image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500' },
      { id: '2', name: 'French Fries', price: 'MWK 2000', quantity: 2, image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500' },
    ]);
  };

  // Handles both shapes: a raw number (from the menu screen, e.g. 2000)
  // and a pre-formatted "MWK x,xxx" string (from mock data). Never throws
  // on undefined/null either.
  const parsePrice = (p: string | number | undefined | null): number => {
    if (typeof p === 'number') return p;
    if (typeof p === 'string') {
      const cleaned = p.replace(/[^0-9.]/g, '');
      return parseFloat(cleaned) || 0;
    }
    return 0;
  };

  const fmtPrice = (p: string | number) => `MWK ${parsePrice(p).toLocaleString()}`;

  const calculateSubtotal = () => cartItems.reduce((s, i) => s + parsePrice(i.price) * i.quantity, 0);
  const getDeliveryFee    = () => calculateSubtotal() >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const calculateTotal    = () => calculateSubtotal() + getDeliveryFee() + SERVICE_FEE;

  const updateQuantity = (id: string, change: number) => {
    setCartItems(prev =>
      prev.map(item => {
        if (item.id === id) {
          const newQty = item.quantity + change;
          return newQty <= 0 ? null : { ...item, quantity: newQty };
        }
        return item;
      }).filter(Boolean) as CartItem[]
    );
  };

  const removeItem = (id: string, name: string) => {
    Alert.alert('Remove Item', `Remove ${name} from cart?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => setCartItems(prev => prev.filter(i => i.id !== id)) },
    ]);
  };

  const subtotal    = calculateSubtotal();
  const deliveryFee = getDeliveryFee();
  const total       = calculateTotal();

  const renderCartItem = ({ item }: { item: CartItem }) => (
    <View style={styles.cartItem}>
      <Image source={{ uri: item.image }} style={styles.itemImage} />
      <View style={styles.itemDetails}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemPrice}>{fmtPrice(item.price)}</Text>
      </View>
      <View style={styles.itemControls}>
        <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQuantity(item.id, -1)}>
          <Ionicons name="remove" size={16} color="#2563EB" />
        </TouchableOpacity>
        <Text style={styles.qtyText}>{item.quantity}</Text>
        <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQuantity(item.id, 1)}>
          <Ionicons name="add" size={16} color="#2563EB" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.removeBtn} onPress={() => removeItem(item.id, item.name)}>
          <Ionicons name="trash-outline" size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* ── Shared TopBar ── */}
      <TopBar title="My Cart" showBack onBack={() => router.back()} />

      {cartItems.length > 0 ? (
        <>
          <FlatList
            data={cartItems}
            keyExtractor={item => item.id}
            renderItem={renderCartItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />

          {/* Price Breakdown */}
          <View style={styles.breakdown}>
            <Row label="Subtotal"     value={`MWK ${subtotal.toLocaleString()}`} />
            <Row
              label="Delivery Fee"
              value={deliveryFee === 0 ? 'FREE' : `MWK ${deliveryFee.toLocaleString()}`}
              valueStyle={deliveryFee === 0 ? styles.freeText : undefined}
            />
            <Row label="Service Fee" value={`MWK ${SERVICE_FEE.toLocaleString()}`} />

            {deliveryFee === 0 && (
              <View style={styles.freeBadge}>
                <Ionicons name="trophy" size={13} color="#10B981" />
                <Text style={styles.freeMsg}>Free delivery applied for orders over MWK {FREE_DELIVERY_THRESHOLD.toLocaleString()}</Text>
              </View>
            )}

            <View style={styles.divider} />
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>MWK {total.toLocaleString()}</Text>
            </View>
          </View>

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.checkoutBtn}
              onPress={() =>
                router.push({
                     pathname: '/checkout',
                  params: { cartItems: JSON.stringify(cartItems), total: total.toString() },
                })
               }
            >
              <Text style={styles.checkoutBtnText}>Proceed to Checkout</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="cart-outline" size={52} color="#CBD5E1" />
          </View>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySub}>Add delicious items from the menu</Text>
          <TouchableOpacity style={styles.browseBtn} onPress={() => router.push('./menu' as any)}>
            <Text style={styles.browseBtnText}>Browse Menu</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

function Row({ label, value, valueStyle }: { label: string; value: string; valueStyle?: any }) {
  return (
    <View style={styles.breakdownRow}>
      <Text style={styles.breakdownLabel}>{label}</Text>
      <Text style={[styles.breakdownValue, valueStyle]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#F9FAFB' },
  listContent:  { padding: 16, paddingBottom: 8 },

  cartItem: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    padding: 12, borderRadius: 14, marginBottom: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
    borderWidth: 1, borderColor: '#F3F4F6',
  },
  itemImage:   { width: 58, height: 58, borderRadius: 10 },
  itemDetails: { flex: 1, marginLeft: 12 },
  itemName:    { fontSize: 15, fontWeight: '700', color: '#111827' },
  itemPrice:   { fontSize: 13, color: '#2563EB', fontWeight: '700', marginTop: 3 },
  itemControls:{ flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: '#DBEAFE',
  },
  qtyText:   { fontSize: 15, fontWeight: '700', color: '#111827', minWidth: 22, textAlign: 'center' },
  removeBtn: { padding: 5, marginLeft: 2 },

  // Breakdown
  breakdown: {
    backgroundColor: '#FFFFFF', marginHorizontal: 16, marginBottom: 8,
    padding: 16, borderRadius: 14, borderWidth: 1, borderColor: '#E5E7EB',
  },
  breakdownRow:   { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  breakdownLabel: { fontSize: 13, color: '#6B7280', fontWeight: '500' },
  breakdownValue: { fontSize: 13, fontWeight: '700', color: '#111827' },
  freeText:       { color: '#10B981' },
  freeBadge:      { flexDirection: 'row', alignItems: 'center', gap: 7,
                    backgroundColor: '#D1FAE5', padding: 10, borderRadius: 8, marginBottom: 10 },
  freeMsg:        { fontSize: 11, color: '#065F46', fontWeight: '500', flex: 1 },
  divider:        { height: 1, backgroundColor: '#F3F4F6', marginVertical: 10 },
  totalRow:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel:     { fontSize: 16, fontWeight: '700', color: '#111827' },
  totalValue:     { fontSize: 22, fontWeight: '900', color: '#2563EB' },

  // Footer
  footer:          { padding: 16, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  checkoutBtn:     { backgroundColor: '#2563EB', paddingVertical: 15, borderRadius: 12,
                      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  checkoutBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  // Empty
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 10 },
  emptyIconWrap:  { width: 96, height: 96, borderRadius: 48, backgroundColor: '#F1F5F9',
                    alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  emptyTitle:     { fontSize: 19, fontWeight: '800', color: '#111827' },
  emptySub:       { fontSize: 13, color: '#9CA3AF', textAlign: 'center' },
  browseBtn:      { marginTop: 10, backgroundColor: '#2563EB', paddingHorizontal: 24, paddingVertical: 13, borderRadius: 12 },
  browseBtnText:  { color: '#fff', fontSize: 15, fontWeight: '700' },
});