import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  BackHandler,
  Modal,
  FlatList,
} from "react-native";

import { WebView } from "react-native-webview";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { TopBar } from "./_layout";
import {API_URL} from '../../constants/api'
// ─────────────────────────────────────────────
// 👇 UPDATE YOUR API URL HERE WHEN IT CHANGES

// ─────────────────────────────────────────────

type CartItem = {
  id: string;
  name: string;
  price: string | number;
  quantity: number;
  image?: string;
};

type OrderType = "pickup" | "delivery" | "dine_in";

// ── Delivery locations & fees ─────────────────────────────────────────────────
const DELIVERY_LOCATIONS: { name: string; fee: number }[] = [
  { name: "Town",            fee: 1000 },
  { name: "Hilltop",         fee: 1000 },
  { name: "SOS",             fee: 1000 },
  { name: "Chibavi",         fee: 1500 },
  { name: "Mchenga Utuwa",   fee: 1500 },
  { name: "Luwinga",         fee: 2000 },
  { name: "Sonda",           fee: 2000 },
  { name: "Lupaso",          fee: 2500 },
  { name: "Zolozolo",        fee: 2500 },
  { name: "Chiputula",       fee: 2500 },
  { name: "Area One B",      fee: 3000 },
];

// ── Date / Time helpers ───────────────────────────────────────────────────────
const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

const formatTime = (date: Date) =>
  date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });

const toSQLDate = (date: Date) => date.toISOString().split("T")[0];

const toSQLTime = (date: Date) =>
  date.toTimeString().split(" ")[0].substring(0, 5);

// ── Pure-JS Date Picker ───────────────────────────────────────────────────────
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function buildDays(year: number, month: number): number[] {
  const count = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: count }, (_, i) => i + 1);
}

function buildYears(): number[] {
  const y = new Date().getFullYear();
  return Array.from({ length: 5 }, (_, i) => y + i);
}

interface DatePickerModalProps {
  visible: boolean;
  value: Date;
  onConfirm: (d: Date) => void;
  onCancel: () => void;
}

function DatePickerModal({ visible, value, onConfirm, onCancel }: DatePickerModalProps) {
  const [day, setDay]     = useState(value.getDate());
  const [month, setMonth] = useState(value.getMonth());
  const [year, setYear]   = useState(value.getFullYear());

  const days  = buildDays(year, month);
  const years = buildYears();

  // clamp day if month changes
  useEffect(() => {
    const max = buildDays(year, month).length;
    if (day > max) setDay(max);
  }, [month, year]);

  const confirm = () => {
    const d = new Date(year, month, day, 0, 0, 0);
    if (d < new Date(new Date().setHours(0,0,0,0))) {
      Alert.alert("Invalid date", "Please choose today or a future date.");
      return;
    }
    onConfirm(d);
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={ps.overlay}>
        <View style={ps.sheet}>
          <Text style={ps.sheetTitle}>Select Date</Text>

          <View style={ps.columns}>
            {/* Day */}
            <View style={ps.col}>
              <Text style={ps.colLabel}>Day</Text>
              <ScrollView style={ps.scroll} showsVerticalScrollIndicator={false}>
                {days.map(d => (
                  <TouchableOpacity
                    key={d}
                    style={[ps.option, d === day && ps.optionActive]}
                    onPress={() => setDay(d)}
                  >
                    <Text style={[ps.optionText, d === day && ps.optionTextActive]}>
                      {String(d).padStart(2, "0")}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Month */}
            <View style={ps.col}>
              <Text style={ps.colLabel}>Month</Text>
              <ScrollView style={ps.scroll} showsVerticalScrollIndicator={false}>
                {MONTHS.map((m, i) => (
                  <TouchableOpacity
                    key={m}
                    style={[ps.option, i === month && ps.optionActive]}
                    onPress={() => setMonth(i)}
                  >
                    <Text style={[ps.optionText, i === month && ps.optionTextActive]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Year */}
            <View style={ps.col}>
              <Text style={ps.colLabel}>Year</Text>
              <ScrollView style={ps.scroll} showsVerticalScrollIndicator={false}>
                {years.map(y => (
                  <TouchableOpacity
                    key={y}
                    style={[ps.option, y === year && ps.optionActive]}
                    onPress={() => setYear(y)}
                  >
                    <Text style={[ps.optionText, y === year && ps.optionTextActive]}>{y}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>

          <View style={ps.actions}>
            <TouchableOpacity style={ps.cancelBtn} onPress={onCancel}>
              <Text style={ps.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={ps.confirmBtn} onPress={confirm}>
              <Text style={ps.confirmText}>Confirm</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ── Pure-JS Time Picker ───────────────────────────────────────────────────────
const HOURS   = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
const PERIODS = ["AM", "PM"];

interface TimePickerModalProps {
  visible: boolean;
  value: Date;
  onConfirm: (d: Date) => void;
  onCancel: () => void;
}

function TimePickerModal({ visible, value, onConfirm, onCancel }: TimePickerModalProps) {
  const raw    = value.getHours();
  const initH  = raw === 0 ? 12 : raw > 12 ? raw - 12 : raw;
  const initP  = raw >= 12 ? "PM" : "AM";

  const [hour,   setHour]   = useState(String(initH).padStart(2, "0"));
  const [minute, setMinute] = useState(String(value.getMinutes()).padStart(2, "0"));
  const [period, setPeriod] = useState<"AM" | "PM">(initP as "AM" | "PM");

  const confirm = () => {
    let h = parseInt(hour, 10);
    if (period === "AM" && h === 12) h = 0;
    if (period === "PM" && h !== 12) h += 12;
    const d = new Date(value);
    d.setHours(h, parseInt(minute, 10), 0, 0);
    onConfirm(d);
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={ps.overlay}>
        <View style={ps.sheet}>
          <Text style={ps.sheetTitle}>Select Time</Text>

          <View style={ps.columns}>
            {/* Hour */}
            <View style={ps.col}>
              <Text style={ps.colLabel}>Hour</Text>
              <ScrollView style={ps.scroll} showsVerticalScrollIndicator={false}>
                {HOURS.map(h => (
                  <TouchableOpacity
                    key={h}
                    style={[ps.option, h === hour && ps.optionActive]}
                    onPress={() => setHour(h)}
                  >
                    <Text style={[ps.optionText, h === hour && ps.optionTextActive]}>{h}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Minute */}
            <View style={ps.col}>
              <Text style={ps.colLabel}>Min</Text>
              <ScrollView style={ps.scroll} showsVerticalScrollIndicator={false}>
                {MINUTES.map(m => (
                  <TouchableOpacity
                    key={m}
                    style={[ps.option, m === minute && ps.optionActive]}
                    onPress={() => setMinute(m)}
                  >
                    <Text style={[ps.optionText, m === minute && ps.optionTextActive]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* AM / PM */}
            <View style={[ps.col, { flex: 0.7 }]}>
              <Text style={ps.colLabel}>Period</Text>
              <View style={{ marginTop: 8 }}>
                {PERIODS.map(p => (
                  <TouchableOpacity
                    key={p}
                    style={[ps.option, p === period && ps.optionActive, { marginBottom: 8 }]}
                    onPress={() => setPeriod(p as "AM" | "PM")}
                  >
                    <Text style={[ps.optionText, p === period && ps.optionTextActive]}>{p}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <View style={ps.actions}>
            <TouchableOpacity style={ps.cancelBtn} onPress={onCancel}>
              <Text style={ps.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={ps.confirmBtn} onPress={confirm}>
              <Text style={ps.confirmText}>Confirm</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ── Pure-JS Location Picker ────────────────────────────────────────────────────
interface LocationPickerModalProps {
  visible: boolean;
  value: string | null;
  onConfirm: (loc: { name: string; fee: number }) => void;
  onCancel: () => void;
}

function LocationPickerModal({ visible, value, onConfirm, onCancel }: LocationPickerModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={ps.overlay}>
        <View style={ps.sheet}>
          <Text style={ps.sheetTitle}>Select Delivery Location</Text>

          <FlatList
            data={DELIVERY_LOCATIONS}
            keyExtractor={(item) => item.name}
            style={{ maxHeight: 320 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const active = item.name === value;
              return (
                <TouchableOpacity
                  style={[lp.row, active && lp.rowActive]}
                  onPress={() => onConfirm(item)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[lp.rowName, active && lp.rowNameActive]}>{item.name}</Text>
                  </View>
                  <Text style={[lp.rowFee, active && lp.rowFeeActive]}>
                    MWK {item.fee.toLocaleString()}
                  </Text>
                  {active && (
                    <Ionicons name="checkmark-circle" size={18} color="#2563EB" style={{ marginLeft: 8 }} />
                  )}
                </TouchableOpacity>
              );
            }}
          />

          <View style={ps.actions}>
            <TouchableOpacity style={ps.cancelBtn} onPress={onCancel}>
              <Text style={ps.cancelText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const lp = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: 11,
    marginBottom: 6,
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  rowActive: { backgroundColor: "#EFF6FF", borderColor: "#2563EB" },
  rowName: { fontSize: 14, fontWeight: "600", color: "#111827" },
  rowNameActive: { color: "#2563EB" },
  rowFee: { fontSize: 13, fontWeight: "700", color: "#6B7280" },
  rowFeeActive: { color: "#2563EB" },
});

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function CheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const webViewRef = useRef<any>(null);

  const [name, setName]       = useState("");
  const [phone, setPhone]     = useState("");
  const [selectedLocation, setSelectedLocation] = useState<{ name: string; fee: number } | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [orderType, setOrderType] = useState<OrderType>("delivery");
  const [showPayment, setShowPayment] = useState(false);
  const [isLoading, setIsLoading]     = useState(false);
  const [webViewLoading, setWebViewLoading] = useState(true);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [orderId, setOrderId]   = useState("");
  const [txRef, setTxRef]       = useState("");
  const [userId, setUserId]     = useState<number>(1);
  const [checkoutUrl, setCheckoutUrl] = useState("");

  // Date & Time state
  const [scheduledDate, setScheduledDate] = useState<Date>(new Date());
  const [scheduledTime, setScheduledTime] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // ── Load user + cart ─────────────────────────────────────────────────────
  useEffect(() => {
    const loadData = async () => {
      try {
        const userData = await AsyncStorage.getItem("userData");
        if (userData) {
          const parsed = JSON.parse(userData);
          setUserId(parsed.id || 1);
          setName(parsed.fullname || "");
          setPhone(parsed.contact_info || "");
        }
      } catch (e) {
        console.error("Error loading user:", e);
      }

      if (params.cartItems) {
        try {
          setCartItems(JSON.parse(params.cartItems as string));
        } catch {
          loadMockItems();
        }
      } else {
        loadMockItems();
      }
    };
    loadData();
  }, [params.cartItems]);

  // ── Hardware back intercept ──────────────────────────────────────────────
  useEffect(() => {
    const handler = BackHandler.addEventListener("hardwareBackPress", () => {
      if (showPayment) { setShowPayment(false); return true; }
      return false;
    });
    return () => handler.remove();
  }, [showPayment]);

  const loadMockItems = () => {
    setCartItems([
      { id: "1", name: "Beef Burger",  price: "MWK 4500", quantity: 1 },
      { id: "2", name: "French Fries", price: "MWK 2000", quantity: 2 },
    ]);
  };

  // ── Price helpers ────────────────────────────────────────────────────────
  // Handles both a raw number (e.g. from the menu screen) and a pre-formatted
  // "MWK x,xxx" string (e.g. from mock data) — and never throws on
  // undefined/null, which is what was crashing this screen.
  const parsePrice = (p: string | number | undefined | null): number => {
    if (typeof p === "number") return p;
    if (typeof p === "string") {
      const cleaned = p.replace(/[^0-9.]/g, "");
      return parseFloat(cleaned) || 0;
    }
    return 0;
  };

  const subtotal    = cartItems.reduce((s, i) => s + parsePrice(i.price) * i.quantity, 0);
  const isPickup     = orderType === "pickup";
  const deliveryFee = orderType === "delivery" ? (selectedLocation?.fee ?? 0) : 0;
  const totalAmount = subtotal + deliveryFee;

  const generateOrderId = () => `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const generateTxRef   = () => `tx_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

  // ── Schedule label per order type ────────────────────────────────────────
  const scheduleLabel = () => {
    if (orderType === "pickup")   return { icon: "storefront-outline",  title: "Pickup Schedule",   dateLbl: "Pickup Date",   timeLbl: "Pickup Time"   };
    if (orderType === "dine_in")  return { icon: "restaurant-outline",  title: "Dine-In Schedule",  dateLbl: "Visit Date",    timeLbl: "Arrival Time"  };
    return                               { icon: "bicycle-outline",     title: "Delivery Schedule", dateLbl: "Delivery Date", timeLbl: "Delivery Time" };
  };
  const sched = scheduleLabel();

  // ── API calls ────────────────────────────────────────────────────────────
  const saveOrder = async (newOrderId: string, newTxRef: string) => {
    const res = await fetch(`${API_URL}/api/payments/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        order_id: newOrderId,
        tx_ref: newTxRef,
        user_id: userId,
        total_amount: totalAmount,
        order_type: orderType,
        phone,
        items: cartItems.map(i => ({
          menu_id: i.id,
          quantity: i.quantity,
          price: parsePrice(i.price),
        })),
      }),
    });
    const result = await res.json();
    if (!result.success) throw new Error(result.message || "Failed to save order");

    const deliveryRes = await fetch(`${API_URL}/api/deliveries/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        order_id: newOrderId,
        location: orderType === "delivery" ? selectedLocation?.name ?? null : null,
        delivery_fee: deliveryFee,
        scheduled_date: toSQLDate(scheduledDate),
        scheduled_time: toSQLTime(scheduledTime),
      }),
    });
    const deliveryResult = await deliveryRes.json();
    if (!deliveryResult.success) {
      console.warn("Delivery record warning:", deliveryResult.message);
    }

    return result;
  };

  const initiatePayment = async (newOrderId: string, newTxRef: string) => {
    const res = await fetch(`${API_URL}/api/payments/initiate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ amount: totalAmount, tx_ref: newTxRef, name, phone, orderId: newOrderId }),
    });
    const result = await res.json();
    if (!result.success) throw new Error(result.message || "Failed to initiate payment");
    return result.checkout_url;
  };

  // ── Pay handler ──────────────────────────────────────────────────────────
  const handlePay = async () => {
    if (!name || !phone) {
      Alert.alert("Required Fields", "Please enter your name and phone number");
      return;
    }
    if (orderType === "delivery" && !selectedLocation) {
      Alert.alert("Required Field", "Please choose your delivery location");
      return;
    }

    setIsLoading(true);
    try {
      const newOrderId = generateOrderId();
      const newTxRef   = generateTxRef();
      await saveOrder(newOrderId, newTxRef);
      const url = await initiatePayment(newOrderId, newTxRef);
      setOrderId(newOrderId);
      setTxRef(newTxRef);
      setCheckoutUrl(url);
      setWebViewLoading(true);
      setShowPayment(true);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  // ── WebView handler ──────────────────────────────────────────────────────
  const handleNavigationChange = (navState: any) => {
    const url = navState.url || "";
    if (
      url.includes("/success") ||
      url.includes("status=successful") ||
      url.includes("status=success") ||
      url.includes("payment_status=successful")
    ) {
      router.replace({
        pathname: "/(customer)/success",
        params: { orderId, amount: totalAmount.toString(), txRef },
      });
      return;
    }
    if (
      url.includes("status=failed") ||
      url.includes("status=cancelled") ||
      url.includes("payment_status=failed")
    ) {
      Alert.alert("Payment Failed", "Your payment was not completed.", [
        { text: "OK", onPress: () => setShowPayment(false) },
      ]);
    }
  };

  // ── WebView screen ───────────────────────────────────────────────────────
  if (showPayment) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
        <View style={styles.webviewHeader}>
          <TouchableOpacity onPress={() => setShowPayment(false)} style={styles.webviewBackBtn}>
            <Ionicons name="arrow-back" size={20} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.webviewTitle}>Secure Payment</Text>
          <View style={styles.secureTag}>
            <Ionicons name="lock-closed" size={11} color="#059669" />
            <Text style={styles.secureText}>SSL</Text>
          </View>
        </View>

        {webViewLoading && (
          <View style={styles.webviewLoader}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.webviewLoaderText}>Opening PayChangu…</Text>
          </View>
        )}

        <WebView
          ref={webViewRef}
          source={{ uri: checkoutUrl }}
          onNavigationStateChange={handleNavigationChange}
          onLoadStart={() => setWebViewLoading(true)}
          onLoadEnd={() => setWebViewLoading(false)}
          onError={() => {
            Alert.alert("Error", "Failed to load payment page.");
            setShowPayment(false);
          }}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={["*"]}
          mixedContentMode="always"
          thirdPartyCookiesEnabled
          style={{ flex: 1, opacity: webViewLoading ? 0 : 1 }}
        />
      </SafeAreaView>
    );
  }

  // ── Order type options ───────────────────────────────────────────────────
  const orderTypes: { type: OrderType; icon: string; label: string }[] = [
    { type: "pickup",   icon: "storefront-outline",  label: "Pickup"   },
    { type: "delivery", icon: "bicycle-outline",     label: "Delivery" },
    { type: "dine_in",  icon: "restaurant-outline",  label: "Dine In"  },
  ];

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <TopBar title="Checkout" showBack onBack={() => router.back()} />

      {/* Pure-JS pickers (no native module needed) */}
      <DatePickerModal
        visible={showDatePicker}
        value={scheduledDate}
        onConfirm={(d) => { setScheduledDate(d); setShowDatePicker(false); }}
        onCancel={() => setShowDatePicker(false)}
      />
      <TimePickerModal
        visible={showTimePicker}
        value={scheduledTime}
        onConfirm={(d) => { setScheduledTime(d); setShowTimePicker(false); }}
        onCancel={() => setShowTimePicker(false)}
      />
      <LocationPickerModal
        visible={showLocationPicker}
        value={selectedLocation?.name ?? null}
        onConfirm={(loc) => { setSelectedLocation(loc); setShowLocationPicker(false); }}
        onCancel={() => setShowLocationPicker(false)}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* ── Order Summary ── */}
        <View style={styles.card}>
          <CardHeader icon="receipt-outline" title="Order Summary" />
          <Text style={styles.itemsCount}>
            {cartItems.length} item{cartItems.length !== 1 ? "s" : ""}
          </Text>

          {cartItems.map(item => (
            <View key={item.id} style={styles.orderItem}>
              <View style={styles.orderItemLeft}>
                <Text style={styles.orderItemName}>{item.name}</Text>
                <Text style={styles.orderItemQty}>×{item.quantity}</Text>
              </View>
              <Text style={styles.orderItemPrice}>
                MWK {(parsePrice(item.price) * item.quantity).toLocaleString()}
              </Text>
            </View>
          ))}

          <View style={styles.divider} />
          <PriceRow label="Subtotal"    value={`MWK ${subtotal.toLocaleString()}`} />
          {orderType === "delivery" && (
            <PriceRow
              label="Delivery Fee"
              value={selectedLocation ? `MWK ${deliveryFee.toLocaleString()}` : "Select location"}
            />
          )}
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>MWK {totalAmount.toLocaleString()}</Text>
          </View>
        </View>

        {/* ── Order Type ── */}
        <View style={styles.card}>
          <CardHeader icon="apps-outline" title="Order Type" />
          <View style={styles.typeRow}>
            {orderTypes.map(({ type, icon, label }) => (
              <TouchableOpacity
                key={type}
                style={[styles.typeBtn, orderType === type && styles.typeBtnActive]}
                onPress={() => setOrderType(type)}
              >
                <Ionicons
                  name={icon as any}
                  size={20}
                  color={orderType === type ? "#2563EB" : "#9CA3AF"}
                />
                <Text style={[styles.typeBtnText, orderType === type && styles.typeBtnTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Schedule — shown for ALL order types ── */}
        <View style={styles.card}>
          <CardHeader icon={sched.icon as any} title={sched.title} />

          {/* Contextual hint */}
          <View style={styles.schedHint}>
            <Ionicons name="information-circle-outline" size={14} color="#2563EB" />
            <Text style={styles.schedHintText}>
              {orderType === "pickup"   && "Tell us when you'll come to collect your order."}
              {orderType === "delivery" && "Choose when you'd like your order delivered."}
              {orderType === "dine_in"  && "Let us know your expected arrival date and time."}
            </Text>
          </View>

          {/* Date button */}
          <TouchableOpacity style={styles.dateTimeBtn} onPress={() => setShowDatePicker(true)}>
            <View style={styles.dateTimeIcon}>
              <Ionicons name="calendar-outline" size={16} color="#2563EB" />
            </View>
            <View style={styles.dateTimeContent}>
              <Text style={styles.dateTimeLabel}>{sched.dateLbl}</Text>
              <Text style={styles.dateTimeValue}>{formatDate(scheduledDate)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
          </TouchableOpacity>

          <View style={{ height: 10 }} />

          {/* Time button */}
          <TouchableOpacity style={styles.dateTimeBtn} onPress={() => setShowTimePicker(true)}>
            <View style={styles.dateTimeIcon}>
              <Ionicons name="time-outline" size={16} color="#2563EB" />
            </View>
            <View style={styles.dateTimeContent}>
              <Text style={styles.dateTimeLabel}>{sched.timeLbl}</Text>
              <Text style={styles.dateTimeValue}>{formatTime(scheduledTime)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        {/* ── Customer Details ── */}
        <View style={styles.card}>
          <CardHeader icon="person-outline" title="Your Details" />

          <View style={styles.inputWrap}>
            <Ionicons name="person-outline" size={16} color="#9CA3AF" style={styles.inputIcon} />
            <TextInput
              placeholder="Full Name"
              placeholderTextColor="#B0B7C3"
              style={styles.input}
              value={name}
              onChangeText={setName}
            />
          </View>

          <View style={styles.inputWrap}>
            <Ionicons name="call-outline" size={16} color="#9CA3AF" style={styles.inputIcon} />
            <TextInput
              placeholder="Phone Number"
              placeholderTextColor="#B0B7C3"
              style={styles.input}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
          </View>

          {orderType === "delivery" && (
            <TouchableOpacity style={styles.dateTimeBtn} onPress={() => setShowLocationPicker(true)}>
              <View style={styles.dateTimeIcon}>
                <Ionicons name="location-outline" size={16} color="#2563EB" />
              </View>
              <View style={styles.dateTimeContent}>
                <Text style={styles.dateTimeLabel}>Delivery Location</Text>
                <Text style={styles.dateTimeValue}>
                  {selectedLocation ? selectedLocation.name : "Tap to choose"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
            </TouchableOpacity>
          )}

          {orderType === "dine_in" && (
            <View style={styles.infoNote}>
              <Ionicons name="information-circle-outline" size={16} color="#2563EB" />
              <Text style={styles.infoNoteText}>
                Please let the staff know your table number after payment.
              </Text>
            </View>
          )}

          {isPickup && (
            <View style={styles.infoNote}>
              <Ionicons name="information-circle-outline" size={16} color="#2563EB" />
              <Text style={styles.infoNoteText}>
                No delivery fee for pickup orders.
              </Text>
            </View>
          )}
        </View>

        {/* ── Pay Button ── */}
        <View style={styles.paySection}>
          <TouchableOpacity
            style={[styles.payBtn, isLoading && { opacity: 0.7 }]}
            onPress={handlePay}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="lock-closed-outline" size={18} color="#fff" />
                <Text style={styles.payBtnText}>Pay MWK {totalAmount.toLocaleString()}</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </>
            )}
          </TouchableOpacity>
          <Text style={styles.payNote}>🔒 Secured by PayChangu</Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

// ── Reusable sub-components ───────────────────────────────────────────────────
function CardHeader({ icon, title }: { icon: string; title: string }) {
  return (
    <View style={styles.cardHeader}>
      <View style={styles.cardIconWrap}>
        <Ionicons name={icon as any} size={18} color="#2563EB" />
      </View>
      <Text style={styles.cardTitle}>{title}</Text>
    </View>
  );
}

function PriceRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.priceRow}>
      <Text style={styles.priceLabel}>{label}</Text>
      <Text style={styles.priceValue}>{value}</Text>
    </View>
  );
}

// ── Picker styles ─────────────────────────────────────────────────────────────
const ps = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 34,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#111827",
    textAlign: "center",
    marginBottom: 16,
  },
  columns: {
    flexDirection: "row",
    gap: 8,
    height: 200,
  },
  col: { flex: 1 },
  colLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#9CA3AF",
    textAlign: "center",
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  scroll: { flex: 1 },
  option: {
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: "center",
    marginBottom: 2,
  },
  optionActive: { backgroundColor: "#EFF6FF" },
  optionText: { fontSize: 15, color: "#6B7280", fontWeight: "500" },
  optionTextActive: { color: "#2563EB", fontWeight: "800" },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
  },
  cancelText: { fontSize: 15, fontWeight: "700", color: "#6B7280" },
  confirmBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#2563EB",
    alignItems: "center",
  },
  confirmText: { fontSize: 15, fontWeight: "700", color: "#FFFFFF" },
});

// ── Main styles ───────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: "#F9FAFB" },
  scrollContent: { paddingBottom: 20 },

  card: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginTop: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  cardIconWrap: {
    width: 32, height: 32, borderRadius: 9,
    backgroundColor: "#EFF6FF", alignItems: "center", justifyContent: "center",
  },
  cardTitle: { fontSize: 16, fontWeight: "800", color: "#111827" },

  itemsCount: { fontSize: 12, color: "#9CA3AF", fontWeight: "600", marginBottom: 10 },
  orderItem: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: "#F3F4F6",
  },
  orderItemLeft: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  orderItemName: { fontSize: 13, fontWeight: "600", color: "#111827", flex: 1 },
  orderItemQty:  { fontSize: 12, color: "#9CA3AF" },
  orderItemPrice: { fontSize: 13, fontWeight: "700", color: "#374151" },

  divider: { height: 1, backgroundColor: "#F3F4F6", marginVertical: 12 },

  priceRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  priceLabel: { fontSize: 13, color: "#6B7280" },
  priceValue: { fontSize: 13, fontWeight: "600", color: "#374151" },

  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  totalLabel: { fontSize: 16, fontWeight: "700", color: "#111827" },
  totalValue: { fontSize: 22, fontWeight: "900", color: "#2563EB" },

  typeRow: { flexDirection: "row", gap: 8 },
  typeBtn: {
    flex: 1, alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 12, borderRadius: 11,
    borderWidth: 1, borderColor: "#E5E7EB", backgroundColor: "#F9FAFB",
  },
  typeBtnActive: { borderColor: "#2563EB", backgroundColor: "#EFF6FF" },
  typeBtnText: { fontSize: 12, fontWeight: "600", color: "#9CA3AF" },
  typeBtnTextActive: { color: "#2563EB" },

  schedHint: {
    flexDirection: "row", alignItems: "flex-start", gap: 6,
    backgroundColor: "#EFF6FF", borderRadius: 9, padding: 10, marginBottom: 14,
  },
  schedHintText: { flex: 1, fontSize: 12, color: "#2563EB", fontWeight: "500", lineHeight: 17 },

  dateTimeBtn: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "#F9FAFB", borderRadius: 11, borderWidth: 1,
    borderColor: "#E5E7EB", paddingHorizontal: 14, paddingVertical: 13,
    marginBottom: 10,
  },
  dateTimeIcon: {
    width: 30, height: 30, borderRadius: 8, backgroundColor: "#EFF6FF",
    alignItems: "center", justifyContent: "center",
  },
  dateTimeContent: { flex: 1 },
  dateTimeLabel: { fontSize: 11, color: "#9CA3AF", fontWeight: "600", marginBottom: 2 },
  dateTimeValue: { fontSize: 14, color: "#111827", fontWeight: "700" },

  inputWrap: {
    flexDirection: "row", alignItems: "center", backgroundColor: "#F9FAFB",
    borderRadius: 11, borderWidth: 1, borderColor: "#E5E7EB",
    marginBottom: 10, paddingHorizontal: 12,
  },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, fontSize: 14, color: "#111827", paddingVertical: 13, fontWeight: "500" },
  addressInput: { minHeight: 72, textAlignVertical: "top", paddingTop: 14 },

  infoNote: {
    flexDirection: "row", alignItems: "flex-start", gap: 8,
    backgroundColor: "#EFF6FF", borderRadius: 10, padding: 12, marginTop: 4,
  },
  infoNoteText: { flex: 1, fontSize: 13, color: "#2563EB", fontWeight: "500", lineHeight: 18 },

  paySection: { marginHorizontal: 16, marginTop: 22 },
  payBtn: {
    backgroundColor: "#2563EB", borderRadius: 13, paddingVertical: 16,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    shadowColor: "#2563EB", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25, shadowRadius: 8, elevation: 4,
  },
  payBtnText: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  payNote: { fontSize: 12, color: "#9CA3AF", textAlign: "center", marginTop: 10 },

  webviewHeader: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 13,
    backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "#F3F4F6", gap: 12,
  },
  webviewBackBtn: {
    width: 36, height: 36, borderRadius: 9, backgroundColor: "#F3F4F6",
    alignItems: "center", justifyContent: "center",
  },
  webviewTitle: { flex: 1, fontSize: 16, fontWeight: "700", color: "#111827" },
  secureTag: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#D1FAE5", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20,
  },
  secureText: { fontSize: 11, fontWeight: "700", color: "#059669" },
  webviewLoader: {
    position: "absolute", top: 60, left: 0, right: 0, bottom: 0,
    justifyContent: "center", alignItems: "center",
    backgroundColor: "#FFFFFF", zIndex: 10, gap: 10,
  },
  webviewLoaderText: { fontSize: 13, color: "#9CA3AF" },
});