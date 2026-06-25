import React, { useState, useEffect } from 'react';
import {
  ScrollView,
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { API_URL } from '../../constants/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = Math.min(200, SCREEN_WIDTH * 0.52);

type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: string;
  available: boolean;
  photo: string | null;
};

const CATEGORY_ICONS: Record<string, any> = {
  Breakfast: 'sunny-outline',
  Lunch:     'restaurant-outline',
  Supper:    'moon-outline',
  Drinks:    'cafe-outline',
  Dessert:   'ice-cream-outline',
};

// ── Same image-URL resolver used in menu.tsx ──────────────────────────────
function resolveImageUrl(rawItem: any): string | null {
  const imagePath = rawItem.image || rawItem.photo || null;
  if (!imagePath) return null;

  const isLocalFile = imagePath.startsWith('file://');
  if (isLocalFile) return null;

  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  if (imagePath.startsWith('/')) {
    return `${API_URL}${imagePath}`;
  }
  return `${API_URL}/uploads/${encodeURIComponent(imagePath)}`;
}

export default function HomeTab() {
  const router = useRouter();
  const [featuredMeals, setFeaturedMeals] = useState<MenuItem[]>([]);
  const [allAvailable, setAllAvailable]   = useState<MenuItem[]>([]);
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);
  const [searchQuery, setSearchQuery]     = useState('');
  const [categories, setCategories]       = useState<string[]>([]);
  const [imageErrors, setImageErrors]     = useState<Record<string, boolean>>({});

  const fetchMenuItems = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/menu`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      const result = await response.json();

      if (result.success && result.data) {
        const transformed: MenuItem[] = result.data.map((item: any) => ({
          id:        item.id.toString(),
          name:      item.foodname || item.name || 'Unnamed Item',
          category:  item.category || 'Lunch',
          price:     item.price.toString().includes('MWK') ? item.price : `MWK ${parseFloat(item.price || 0).toLocaleString()}`,
          available: Boolean(item.available),
          photo:     resolveImageUrl(item),
        }));
        const available        = transformed.filter(i => i.available);
        const uniqueCategories = [...new Set(available.map(i => i.category))] as string[];
        setCategories(uniqueCategories);
        setAllAvailable(available);
        setFeaturedMeals([...available].sort(() => 0.5 - Math.random()).slice(0, 8));
      } else {
        setFallbackData();
      }
    } catch {
      setFallbackData();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const setFallbackData = () => {
    const items: MenuItem[] = [
      { id: '1', name: 'Beef Burger',     category: 'Lunch',     price: 'MWK 4,500', available: true, photo: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80' },
      { id: '2', name: 'French Fries',    category: 'Lunch',     price: 'MWK 2,000', available: true, photo: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&q=80' },
      { id: '3', name: 'Pancakes',        category: 'Breakfast', price: 'MWK 3,500', available: true, photo: 'https://images.unsplash.com/photo-1528207771073-eafd897ad849?w=600&q=80' },
      { id: '4', name: 'Chicken Pizza',   category: 'Supper',    price: 'MWK 8,000', available: true, photo: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80' },
      { id: '5', name: 'Fruit Salad',     category: 'Breakfast', price: 'MWK 2,500', available: true, photo: 'https://images.unsplash.com/photo-1519996529931-28324d5a630e?w=600&q=80' },
      { id: '6', name: 'Grilled Chicken', category: 'Lunch',     price: 'MWK 6,000', available: true, photo: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=600&q=80' },
    ];
    setAllAvailable(items);
    setFeaturedMeals(items);
    setCategories([...new Set(items.map(i => i.category))] as string[]);
  };

  useEffect(() => { fetchMenuItems(); }, []);

  const onRefresh = () => { setRefreshing(true); fetchMenuItems(); };

  const handleImageError = (itemId: string) => {
    setImageErrors(prev => ({ ...prev, [itemId]: true }));
  };

  const handleSearch = (text: string) => {
    setSearchQuery(text);
    if (!text.trim()) {
      setFeaturedMeals([...allAvailable].sort(() => 0.5 - Math.random()).slice(0, 8));
    } else {
      setFeaturedMeals(
        allAvailable.filter(i =>
          i.name.toLowerCase().includes(text.toLowerCase()) ||
          i.category.toLowerCase().includes(text.toLowerCase())
        )
      );
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setFeaturedMeals([...allAvailable].sort(() => 0.5 - Math.random()).slice(0, 8));
  };

  const handleMealPress = (meal: MenuItem) => {
    router.push({
      pathname: './menu',
      params: { selectedMeal: meal.id, mealName: meal.name, mealCategory: meal.category },
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563EB']} tintColor="#2563EB" />
        }
      >
        {/* ── Hero ── */}
        <View style={styles.hero}>
          <View style={styles.heroTextBlock}>
            <Text style={styles.heroGreeting}>Good day 👋</Text>
            <Text style={styles.heroTitle}>What are you{'\n'}craving today?</Text>
            <Text style={styles.heroSub}>Fresh meals, delivered fast to your door</Text>
          </View>
          <Text style={styles.heroEmoji}>🍽️</Text>
        </View>

        {/* ── Search ── */}
        <View style={styles.searchWrap}>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={18} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search meals or categories…"
              placeholderTextColor="#C4C9D4"
              value={searchQuery}
              onChangeText={handleSearch}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={clearSearch}>
                <Ionicons name="close-circle" size={18} color="#9CA3AF" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => router.push('./menu')}>
                <Ionicons name="options-outline" size={18} color="#2563EB" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* ── Featured Meals ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleWrap}>
              <Text style={styles.sectionTitle}>
                {searchQuery ? `Results for "${searchQuery}"` : 'Featured Meals'}
              </Text>
              <Text style={styles.sectionSub}>
                {searchQuery
                  ? `${featuredMeals.length} found`
                  : `${allAvailable.length} items available`}
              </Text>
            </View>
            {!searchQuery && (
              <TouchableOpacity style={styles.viewAllBtn} onPress={() => router.push('./menu')}>
                <Text style={styles.viewAllText}>View All</Text>
                <Ionicons name="arrow-forward-outline" size={13} color="#2563EB" />
              </TouchableOpacity>
            )}
          </View>

          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color="#2563EB" />
              <Text style={styles.loadingText}>Loading menu…</Text>
            </View>
          ) : featuredMeals.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Ionicons name="fast-food-outline" size={48} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>Nothing found</Text>
              <Text style={styles.emptySub}>Try a different keyword</Text>
              <TouchableOpacity style={styles.clearBtn} onPress={clearSearch}>
                <Text style={styles.clearBtnText}>Clear Search</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hScrollContent}
            >
              {featuredMeals.map(meal => {
                const hasValidImage = meal.photo && !imageErrors[meal.id];
                return (
                  <TouchableOpacity
                    key={meal.id}
                    style={styles.mealCard}
                    activeOpacity={0.9}
                    onPress={() => handleMealPress(meal)}
                  >
                    {hasValidImage ? (
                      <Image
                        source={{ uri: meal.photo as string }}
                        style={styles.mealImage}
                        resizeMode="cover"
                        onError={() => handleImageError(meal.id)}
                      />
                    ) : (
                      <View style={[styles.mealImage, styles.mealImagePlaceholder]}>
                        <Ionicons name="fast-food-outline" size={32} color="#9CA3AF" />
                      </View>
                    )}

                    <View style={styles.categoryPill}>
                      <Text style={styles.categoryPillText}>{meal.category}</Text>
                    </View>

                    <View style={styles.mealFooter}>
                      <Text style={styles.mealName} numberOfLines={1}>{meal.name}</Text>
                      <View style={styles.mealPriceRow}>
                        <Text style={styles.mealPrice}>{meal.price}</Text>
                        <View style={styles.mealAddBtn}>
                          <Ionicons name="add" size={16} color="#FFFFFF" />
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* ── Categories ── */}
        {categories.length > 0 && !searchQuery && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleWrap}>
                <Text style={styles.sectionTitle}>Categories</Text>
                <Text style={styles.sectionSub}>{categories.length} types</Text>
              </View>
              <TouchableOpacity style={styles.viewAllBtn} onPress={() => router.push('./menu')}>
                <Text style={styles.viewAllText}>View All</Text>
                <Ionicons name="arrow-forward-outline" size={13} color="#2563EB" />
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hScrollContent}
            >
              {categories.map((cat, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.categoryCard}
                  activeOpacity={0.85}
                  onPress={() => router.push(`./menu?category=${encodeURIComponent(cat)}`)}
                >
                  <View style={styles.categoryIconWrap}>
                    <Ionicons
                      name={(CATEGORY_ICONS[cat] || 'fast-food-outline') as any}
                      size={26}
                      color="#2563EB"
                    />
                  </View>
                  <Text style={styles.categoryName}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* ── Special Offers ── */}
        <View style={styles.section}>
          <View style={styles.sectionTitleWrap}>
            <Text style={styles.sectionTitle}>Special Offers</Text>
            <Text style={styles.sectionSub}>Deals just for you</Text>
          </View>

          <View style={{ marginTop: 14, gap: 10 }}>
            <TouchableOpacity style={styles.offerCard} activeOpacity={0.88}>
              <View style={styles.offerLeft}>
                <Text style={styles.offerBig}>50% OFF</Text>
                <Text style={styles.offerDesc}>On your first order</Text>
                <View style={styles.offerCodePill}>
                  <Text style={styles.offerCode}>FOODIE50</Text>
                </View>
              </View>
              <Text style={{ fontSize: 44 }}>🎁</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.offerCard, styles.offerCardDark]} activeOpacity={0.88}>
              <View style={styles.offerLeft}>
                <Text style={[styles.offerBig, { color: '#FFFFFF' }]}>Free Delivery</Text>
                <Text style={[styles.offerDesc, { color: '#DBEAFE' }]}>Orders above MWK 10,000</Text>
                <View style={[styles.offerCodePill, { backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.3)' }]}>
                  <Text style={[styles.offerCode, { color: '#FFFFFF' }]}>Valid until Dec 31</Text>
                </View>
              </View>
              <Text style={{ fontSize: 44 }}>🛵</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Stats ── */}
        {!searchQuery && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { marginBottom: 14 }]}>By the Numbers</Text>
            <View style={styles.statsRow}>
              {[
                { value: String(allAvailable.length), label: 'Menu Items', emoji: '🍴' },
                { value: String(categories.length),   label: 'Categories', emoji: '📋' },
                { value: '24/7',                       label: 'Delivery',   emoji: '🕐' },
              ].map((s, i) => (
                <View key={i} style={styles.statCard}>
                  <Text style={styles.statEmoji}>{s.emoji}</Text>
                  <Text style={styles.statValue}>{s.value}</Text>
                  <Text style={styles.statLabel}>{s.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={{ height: 50 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: '#FFFFFF' },
  scrollContent: { paddingBottom: 24 },
  hero: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#EFF6FF',
    marginHorizontal: 16, marginTop: 16, borderRadius: 18, padding: 22,
    borderWidth: 1, borderColor: '#DBEAFE',
  },
  heroTextBlock: { flex: 1 },
  heroGreeting:  { fontSize: 12, color: '#2563EB', fontWeight: '600', marginBottom: 5, letterSpacing: 0.5 },
  heroTitle: { fontSize: 24, fontWeight: '800', color: '#111827', lineHeight: 30, marginBottom: 8, letterSpacing: -0.5 },
  heroSub:   { fontSize: 12, color: '#6B7280', fontWeight: '500', lineHeight: 18 },
  heroEmoji: { fontSize: 54, marginLeft: 10 },
  searchWrap: { paddingHorizontal: 16, marginTop: 14 },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB',
    borderRadius: 14, paddingHorizontal: 14, height: 50, borderWidth: 1,
    borderColor: '#E5E7EB', gap: 10,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#111827', fontWeight: '500' },
  section:          { paddingHorizontal: 16, paddingTop: 26 },
  sectionHeader:    { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 16 },
  sectionTitleWrap: { flex: 1 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#111827', letterSpacing: -0.4 },
  sectionSub: { fontSize: 11, color: '#9CA3AF', fontWeight: '500', marginTop: 2 },
  viewAllBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12,
    paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#DBEAFE', backgroundColor: '#EFF6FF',
  },
  viewAllText: { fontSize: 12, fontWeight: '700', color: '#2563EB' },
  loadingWrap: { height: 220, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 13, color: '#9CA3AF', fontWeight: '500' },
  emptyWrap: {
    height: 180, alignItems: 'center', justifyContent: 'center', gap: 6,
    borderRadius: 16, borderWidth: 1, borderColor: '#F3F4F6', backgroundColor: '#FAFAFA',
  },
  emptyTitle:   { fontSize: 15, fontWeight: '700', color: '#374151' },
  emptySub:     { fontSize: 13, color: '#9CA3AF' },
  clearBtn:     { marginTop: 8, paddingHorizontal: 18, paddingVertical: 9, backgroundColor: '#2563EB', borderRadius: 20 },
  clearBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  hScrollContent: { paddingRight: 16, gap: 14 },
  mealCard: {
    width: CARD_WIDTH, backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden',
    borderWidth: 1, borderColor: '#E5E7EB', shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10, shadowRadius: 12, elevation: 5,
  },
  mealImage: { width: '100%', height: CARD_WIDTH * 0.88, backgroundColor: '#F3F4F6' },
  mealImagePlaceholder: { justifyContent: 'center', alignItems: 'center' },
  categoryPill: {
    position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(37,99,235,0.85)',
    paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20,
  },
  categoryPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  mealFooter:       { padding: 12, backgroundColor: '#FFFFFF' },
  mealName: { fontSize: 14, fontWeight: '800', color: '#111827', marginBottom: 8, letterSpacing: -0.2 },
  mealPriceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mealPrice:    { fontSize: 14, fontWeight: '800', color: '#2563EB' },
  mealAddBtn: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: '#2563EB',
    alignItems: 'center', justifyContent: 'center',
  },
  categoryCard: {
    alignItems: 'center', paddingVertical: 16, paddingHorizontal: 18,
    backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1, borderColor: '#E5E7EB',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
    minWidth: 88,
  },
  categoryIconWrap: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: '#EFF6FF',
    alignItems: 'center', justifyContent: 'center', marginBottom: 8, borderWidth: 1, borderColor: '#DBEAFE',
  },
  categoryName: { fontSize: 11, fontWeight: '700', color: '#374151', textAlign: 'center' },
  offerCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#EFF6FF',
    borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#DBEAFE', justifyContent: 'space-between',
  },
  offerCardDark: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  offerLeft:     { flex: 1, gap: 4 },
  offerBig:      { fontSize: 20, fontWeight: '900', color: '#111827', letterSpacing: -0.5 },
  offerDesc:     { fontSize: 12, color: '#6B7280', fontWeight: '500' },
  offerCodePill: {
    alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: '#DBEAFE', marginTop: 6,
  },
  offerCode: { fontSize: 11, fontWeight: '800', color: '#2563EB', letterSpacing: 0.5 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1, backgroundColor: '#EFF6FF', borderRadius: 14, paddingVertical: 18,
    alignItems: 'center', borderWidth: 1, borderColor: '#DBEAFE', gap: 4,
  },
  statEmoji: { fontSize: 20, marginBottom: 2 },
  statValue: { fontSize: 22, fontWeight: '900', color: '#2563EB', letterSpacing: -0.5 },
  statLabel: { fontSize: 10, fontWeight: '600', color: '#6B7280', textAlign: 'center' },
});