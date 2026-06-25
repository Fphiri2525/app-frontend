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
  Platform,
  Modal,
} from "react-native";
import { WebView } from "react-native-webview";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { TopBar } from "./_layout";
import { API_URL as BASE_URL } from "../../constants/api";

type CartItem = {
  id: string;
  name: string;
  price: string;
  quantity: number;
  image?: string;
};

export default function CheckoutScreen() {
  const router = useRouter();
  const { cartItems: cartItemsParam } = useLocalSearchParams();
  const webViewRef = useRef<any>(null);

  const [name, setName]                         = useState("");
  const [phone, setPhone]                       = useState("");
  const [address, setAddress]                   = useState("");
  const [orderType, setOrderType]               = useState<"pickup" | "delivery">("delivery");
  const [showPayment, setShowPayment]           = useState(false);
  const [isLoading, setIsLoading]               = useState(false);
  const [webViewLoading, setWebViewLoading]     = useState(true);
  const [cartItems, setCartItems]               = useState<CartItem[]>([]);
  const [orderId, setOrderId]                   = useState("");
  const [txRef, setTxRef]                       = useState("");
  const [userId, setUserId]                     = useState<number>(1);
  const [checkoutUrl, setCheckoutUrl]           = useState("");
  const [paymentCompleted, setPaymentCompleted] = useState(false);

  // ── Pickup date/time states ──
  const [pickupScheduledAt, setPickupScheduledAt] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker]       = useState(false);
  const [showTimePicker, setShowTimePicker]       = useState(false);
  const [tempDate, setTempDate]                   = useState<Date>(new Date());

  // Minimum pickup = 30 minutes from now
  const getMinPickupTime = () => new Date(Date.now() + 30 * 60 * 1000);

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

      if (cartItemsParam) {
        try { setCartItems(JSON.parse(cartItemsParam as string)); }
        catch { loadMockItems(); }
      } else {
        loadMockItems();
      }
    };
    loadData();
  }, []);

  // Reset pickup time when switching order type
  useEffect(() => {
    if (orderType === "delivery") {
      setPickupScheduledAt(null);
    }
  }, [orderType]);

  useEffect(() => {
    const handler = BackHandler.addEventListener("hardwareBackPress", () => {
      if (showPayment && !paymentCompleted) {
        setShowPayment(false);
        return true;
      }
      return false;
    });
    return () => handler.remove();
  }, [showPayment, paymentCompleted]);

  const loadMockItems = () => {
    setCartItems([
      { id: "1", name: "Beef Burger",  price: "MWK 4500", quantity: 1 },
      { id: "2", name: "French Fries", price: "MWK 2000", quantity: 2 },
    ]);
  };

  const parsePrice  = (p: string) => parseFloat(p.replace("MWK ", "").replace(",", ""));
  const subtotal    = cartItems.reduce((s, i) => s + parsePrice(i.price) * i.quantity, 0);
  const deliveryFee = orderType === "delivery" ? 1500 : 0;
  const serviceFee  = 500;
  const totalAmount = subtotal + deliveryFee + serviceFee;

  const generateOrderId = () => `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const generateTxRef   = () => `tx_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

  // ── Date/Time Picker Handlers ──────────────────────────────────────────

  const openDatePicker = () => {
    setTempDate(pickupScheduledAt || getMinPickupTime());
    setShowDatePicker(true);
  };

  const handleDateChange = (_: any, selected?: Date) => {
    if (Platform.OS === "android") setShowDatePicker(false);
    if (!selected) return;

    // Keep existing time if already set, otherwise default to min pickup time
    const base = pickupScheduledAt || getMinPickupTime();
    const merged = new Date(selected);
    merged.setHours(base.getHours(), base.getMinutes(), 0, 0);

    setTempDate(merged);

    if (Platform.OS === "android") {
      // Auto open time picker after date selected on Android
      setTimeout(() => setShowTimePicker(true), 300);
    }
  };

  const handleTimeChange = (_: any, selected?: Date) => {
    if (Platform.OS === "android") setShowTimePicker(false);
    if (!selected) return;

    const merged = new Date(tempDate);
    merged.setHours(selected.getHours(), selected.getMinutes(), 0, 0);

    const minTime = getMinPickupTime();
    if (merged < minTime) {
      Alert.alert(
        "Invalid Time",
        "Pickup time must be at least 30 minutes from now. Please select a later time."
      );
      return;
    }

    setPickupScheduledAt(merged);
    setTempDate(merged);
    if (Platform.OS === "android") setShowTimePicker(false);
  };

  const confirmIOSPicker = () => {
    const minTime = getMinPickupTime();
    if (tempDate < minTime) {
      Alert.alert(
        "Invalid Time",
        "Pickup time must be at least 30 minutes from now."
      );
      return;
    }
    setPickupScheduledAt(tempDate);
    setShowDatePicker(false);
    setShowTimePicker(false);
  };

  const clearPickupTime = () => setPickupScheduledAt(null);

  const formatPickupDisplay = (date: Date) =>
    date.toLocaleString("en-GB", {
      weekday: "short",
      day:     "2-digit",
      month:   "short",
      year:    "numeric",
      hour:    "2-digit",
      minute:  "2-digit",
    });

  // ── API Calls ──────────────────────────────────────────────────────────

  const saveOrder = async (newOrderId: string, newTxRef: string) => {
    const res = await fetch(`${BASE_URL}/api/payments/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        order_id:            newOrderId,
        tx_ref:              newTxRef,
        user_id:             userId,
        total_amount:        totalAmount,
        order_type:          orderType,
        phone,
        address:             orderType === "delivery" ? address : null,
        pickup_scheduled_at: orderType === "pickup" && pickupScheduledAt
          ? pickupScheduledAt.toISOString()
          : null,
        items: cartItems.map(i => ({
          menu_id:  i.id,
          quantity: i.quantity,
          price:    parsePrice(i.price),
        })),
      }),
    });
    const result = await res.json();
    if (!result.success) throw new Error(result.message || "Failed to save order");
    return result;
  };

  const initiatePayment = async (newOrderId: string, newTxRef: string) => {
    const res = await fetch(`${BASE_URL}/api/payments/initiate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        amount:  totalAmount,
        tx_ref:  newTxRef,
        name,
        phone,
        orderId: newOrderId,
      }),
    });
    const result = await res.json();
    if (!result.success) throw new Error(result.message || "Failed to initiate payment");
    return result.checkout_url;
  };

  const handlePay = async () => {
    if (!name || !phone) {
      Alert.alert("Required Fields", "Please enter your name and phone number");
      return;
    }
    if (orderType === "delivery" && !address) {
      Alert.alert("Required Field", "Please enter your delivery address");
      return;
    }
    if (orderType === "pickup" && !pickupScheduledAt) {
      Alert.alert("Required Field", "Please select a pickup date and time");
      return;
    }
    if (orderType === "pickup" && pickupScheduledAt && pickupScheduledAt < getMinPickupTime()) {
      Alert.alert("Invalid Pickup Time", "Pickup time must be at least 30 minutes from now.");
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
      setPaymentCompleted(false);
      setShowPayment(true);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  const handleNavigationChange = (navState: any) => {
    if (paymentCompleted) return;
    const url = navState.url || "";

    const isSuccess =
      url.includes("/success") ||
      url.includes("status=successful") ||
      url.includes("status=success") ||
      url.includes("payment_status=successful") ||
      url.includes("payment_status=success") ||
      url.includes("success=true") ||
      (url.includes("paychangu") && url.includes("complete")) ||
      navState.title?.toLowerCase().includes("success");

    if (isSuccess && !paymentCompleted) {
      setPaymentCompleted(true);
      setShowPayment(false);
      router.replace({
        pathname: "/success",
        params: {
          orderId,
          amount:        totalAmount.toString(),
          txRef,
          orderType,
          items:         JSON.stringify(cartItems),
          customerName:  name,
          customerPhone: phone,
          pickupTime:    pickupScheduledAt ? pickupScheduledAt.toISOString() : "",
        },
      });
      return;
    }

    const isFailure =
      url.includes("status=failed") ||
      url.includes("status=cancelled") ||
      url.includes("payment_status=failed") ||
      url.includes("error=true");

    if (isFailure && !paymentCompleted) {
      Alert.alert("Payment Failed", "Your payment was not completed. Please try again.", [
        { text: "OK", onPress: () => setShowPayment(false) },
      ]);
    }
  };

  const injectedJavaScript = `
    (function() {
      console.log = function() {};
      console.warn = function() {};
      console.error = function() {};
      function checkPaymentSuccess() {
        if (window.location.href.includes('success') ||
            window.location.href.includes('status=successful') ||
            document.body.innerText.includes('Payment Successful')) {
          window.ReactNativeWebView.postMessage('PAYMENT_SUCCESS');
        }
      }
      setInterval(checkPaymentSuccess, 1000);
      window.addEventListener('beforeunload', function(e) {
        if (window.location.href.includes('ngrok')) {
          e.preventDefault();
          return false;
        }
      });
      return true;
    })();
  `;

  const handleMessage = (event: any) => {
    const message = event.nativeEvent.data;
    if (message === "PAYMENT_SUCCESS" && !paymentCompleted) {
      setPaymentCompleted(true);
      setShowPayment(false);
      router.replace({
        pathname: "/success",
        params: {
          orderId,
          amount:        totalAmount.toString(),
          txRef,
          orderType,
          items:         JSON.stringify(cartItems),
          customerName:  name,
          customerPhone: phone,
          pickupTime:    pickupScheduledAt ? pickupScheduledAt.toISOString() : "",
        },
      });
    }
  };

  // ── WebView Screen ─────────────────────────────────────────────────────
  if (showPayment) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
        <View style={styles.webviewHeader}>
          <TouchableOpacity
            onPress={() => { if (!paymentCompleted) setShowPayment(false); }}
            style={styles.webviewBackBtn}
            disabled={paymentCompleted}
          >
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
            <Text style={styles.webviewLoaderText}>Opening secure payment gateway…</Text>
          </View>
        )}

        <WebView
          ref={webViewRef}
          source={{ uri: checkoutUrl }}
          onNavigationStateChange={handleNavigationChange}
          onLoadStart={() => setWebViewLoading(true)}
          onLoadEnd={() => setWebViewLoading(false)}
          onMessage={handleMessage}
          injectedJavaScript={injectedJavaScript}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.warn("WebView error: ", nativeEvent);
            if (!paymentCompleted) {
              Alert.alert("Error", "Failed to load payment page. Please check your connection.");
              setShowPayment(false);
            }
          }}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          originWhitelist={["*"]}
          mixedContentMode="always"
          thirdPartyCookiesEnabled={true}
          allowsBackForwardNavigationGestures={false}
          style={{ flex: 1, opacity: webViewLoading ? 0 : 1 }}
          cacheEnabled={false}
        />
      </SafeAreaView>
    );
  }

  // ── Checkout Form ──────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <TopBar title="Checkout" showBack onBack={() => router.back()} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Order Summary */}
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
          {orderType === "delivery" && <PriceRow label="Delivery Fee" value="MWK 1,500" />}
          <PriceRow label="Service Fee" value="MWK 500" />
          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>MWK {totalAmount.toLocaleString()}</Text>
          </View>
        </View>

        {/* Order Type */}
        <View style={styles.card}>
          <CardHeader icon="bicycle-outline" title="Order Type" />
          <View style={styles.typeRow}>
            {(["pickup", "delivery"] as const).map(type => (
              <TouchableOpacity
                key={type}
                style={[styles.typeBtn, orderType === type && styles.typeBtnActive]}
                onPress={() => setOrderType(type)}
              >
                <Ionicons
                  name={type === "pickup" ? "business-outline" : "bicycle-outline"}
                  size={20}
                  color={orderType === type ? "#2563EB" : "#9CA3AF"}
                />
                <Text style={[styles.typeBtnText, orderType === type && styles.typeBtnTextActive]}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Pickup Schedule Card (only for pickup) ── */}
        {orderType === "pickup" && (
          <View style={styles.card}>
            <CardHeader icon="time-outline" title="Pickup Schedule" />

            <Text style={styles.pickupHint}>
              Select when you will collect your order. Minimum 30 minutes from now.
            </Text>

            {/* Date selector */}
            <TouchableOpacity style={styles.inputWrap} onPress={openDatePicker}>
              <Ionicons name="calendar-outline" size={16} color="#2563EB" style={styles.inputIcon} />
              <Text style={[styles.input, { color: pickupScheduledAt ? "#111827" : "#B0B7C3" }]}>
                {pickupScheduledAt
                  ? pickupScheduledAt.toLocaleDateString("en-GB", {
                      weekday: "short", day: "2-digit", month: "short", year: "numeric",
                    })
                  : "Select pickup date"}
              </Text>
              <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
            </TouchableOpacity>

            {/* Time selector — only show after date picked */}
            {pickupScheduledAt && (
              <TouchableOpacity
                style={styles.inputWrap}
                onPress={() => {
                  setTempDate(pickupScheduledAt);
                  setShowTimePicker(true);
                }}
              >
                <Ionicons name="alarm-outline" size={16} color="#2563EB" style={styles.inputIcon} />
                <Text style={[styles.input, { color: "#111827" }]}>
                  {pickupScheduledAt.toLocaleTimeString("en-GB", {
                    hour: "2-digit", minute: "2-digit",
                  })}
                </Text>
                <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            )}

            {/* Confirmation banner */}
            {pickupScheduledAt && (
              <View style={styles.pickupConfirmBanner}>
                <View style={styles.pickupConfirmLeft}>
                  <Ionicons name="checkmark-circle" size={18} color="#059669" />
                  <View>
                    <Text style={styles.pickupConfirmLabel}>Pickup scheduled</Text>
                    <Text style={styles.pickupConfirmTime}>
                      {formatPickupDisplay(pickupScheduledAt)}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={clearPickupTime} style={styles.pickupClearBtn}>
                  <Ionicons name="close-circle-outline" size={20} color="#EF4444" />
                </TouchableOpacity>
              </View>
            )}

            {/* Android Date Picker */}
            {showDatePicker && Platform.OS === "android" && (
              <DateTimePicker
                value={tempDate}
                mode="date"
                minimumDate={getMinPickupTime()}
                onChange={handleDateChange}
              />
            )}

            {/* Android Time Picker */}
            {showTimePicker && Platform.OS === "android" && (
              <DateTimePicker
                value={tempDate}
                mode="time"
                minimumDate={getMinPickupTime()}
                minuteInterval={15}
                onChange={handleTimeChange}
              />
            )}

            {/* iOS — single modal with date+time */}
            {Platform.OS === "ios" && (showDatePicker || showTimePicker) && (
              <Modal transparent animationType="slide">
                <View style={styles.iosPickerOverlay}>
                  <View style={styles.iosPickerSheet}>
                    <View style={styles.iosPickerHeader}>
                      <TouchableOpacity
                        onPress={() => {
                          setShowDatePicker(false);
                          setShowTimePicker(false);
                        }}
                      >
                        <Text style={styles.iosPickerCancel}>Cancel</Text>
                      </TouchableOpacity>
                      <Text style={styles.iosPickerTitle}>Select Pickup Time</Text>
                      <TouchableOpacity onPress={confirmIOSPicker}>
                        <Text style={styles.iosPickerDone}>Done</Text>
                      </TouchableOpacity>
                    </View>
                    <DateTimePicker
                      value={tempDate}
                      mode="datetime"
                      minimumDate={getMinPickupTime()}
                      minuteInterval={15}
                      onChange={(_, selected) => {
                        if (selected) setTempDate(selected);
                      }}
                      display="spinner"
                      style={{ backgroundColor: "#fff" }}
                    />
                    <Text style={styles.iosPickerNote}>
                      * Must be at least 30 minutes from now
                    </Text>
                  </View>
                </View>
              </Modal>
            )}
          </View>
        )}

        {/* Customer Details */}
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
            <View style={[styles.inputWrap, { alignItems: "flex-start" }]}>
              <Ionicons
                name="location-outline"
                size={16}
                color="#9CA3AF"
                style={[styles.inputIcon, { marginTop: 14 }]}
              />
              <TextInput
                placeholder="Delivery Address"
                placeholderTextColor="#B0B7C3"
                style={[styles.input, styles.addressInput]}
                multiline
                numberOfLines={2}
                value={address}
                onChangeText={setAddress}
              />
            </View>
          )}
        </View>

        {/* Pay Button */}
        <View style={styles.paySection}>
          <TouchableOpacity style={styles.payBtn} onPress={handlePay} disabled={isLoading}>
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

        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────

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

// ── Styles ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: "#F9FAFB" },
  scrollContent:{ paddingBottom: 20 },

  card: {
    backgroundColor: "#FFFFFF", marginHorizontal: 16, marginTop: 14,
    padding: 16, borderRadius: 14, borderWidth: 1, borderColor: "#E5E7EB",
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  cardHeader:  { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  cardIconWrap:{ width: 32, height: 32, borderRadius: 9, backgroundColor: "#EFF6FF",
                 alignItems: "center", justifyContent: "center" },
  cardTitle:   { fontSize: 16, fontWeight: "800", color: "#111827" },

  itemsCount:    { fontSize: 12, color: "#9CA3AF", fontWeight: "600", marginBottom: 10 },
  orderItem:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center",
                   paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  orderItemLeft: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  orderItemName: { fontSize: 13, fontWeight: "600", color: "#111827", flex: 1 },
  orderItemQty:  { fontSize: 12, color: "#9CA3AF" },
  orderItemPrice:{ fontSize: 13, fontWeight: "700", color: "#374151" },
  divider:       { height: 1, backgroundColor: "#F3F4F6", marginVertical: 12 },
  priceRow:      { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  priceLabel:    { fontSize: 13, color: "#6B7280" },
  priceValue:    { fontSize: 13, fontWeight: "600", color: "#374151" },
  totalRow:      { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  totalLabel:    { fontSize: 16, fontWeight: "700", color: "#111827" },
  totalValue:    { fontSize: 22, fontWeight: "900", color: "#2563EB" },

  typeRow:          { flexDirection: "row", gap: 10 },
  typeBtn:          { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
                      gap: 8, paddingVertical: 13, borderRadius: 11, borderWidth: 1, borderColor: "#E5E7EB" },
  typeBtnActive:    { borderColor: "#2563EB", backgroundColor: "#EFF6FF" },
  typeBtnText:      { fontSize: 14, fontWeight: "600", color: "#9CA3AF" },
  typeBtnTextActive:{ color: "#2563EB" },

  inputWrap: {
    flexDirection: "row", alignItems: "center", backgroundColor: "#F9FAFB",
    borderRadius: 11, borderWidth: 1, borderColor: "#E5E7EB", marginBottom: 10,
    paddingHorizontal: 12,
  },
  inputIcon:   { marginRight: 8 },
  input:       { flex: 1, fontSize: 14, color: "#111827", paddingVertical: 13, fontWeight: "500" },
  addressInput:{ minHeight: 72, textAlignVertical: "top", paddingTop: 14 },

  // Pickup schedule
  pickupHint: {
    fontSize: 12, color: "#6B7280", marginBottom: 12, lineHeight: 18,
  },
  pickupConfirmBanner: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: "#D1FAE5", borderRadius: 10, padding: 12, marginTop: 4,
  },
  pickupConfirmLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  pickupConfirmLabel:{ fontSize: 11, color: "#059669", fontWeight: "600" },
  pickupConfirmTime: { fontSize: 13, color: "#065F46", fontWeight: "700", marginTop: 2 },
  pickupClearBtn:    { padding: 4 },

  // iOS modal picker
  iosPickerOverlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  iosPickerSheet: {
    backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingBottom: 30,
  },
  iosPickerHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: "#F3F4F6",
  },
  iosPickerTitle:  { fontSize: 15, fontWeight: "700", color: "#111827" },
  iosPickerCancel: { fontSize: 15, color: "#6B7280", fontWeight: "500" },
  iosPickerDone:   { fontSize: 15, color: "#2563EB", fontWeight: "700" },
  iosPickerNote:   { fontSize: 11, color: "#9CA3AF", textAlign: "center", marginTop: 8 },

  paySection: { marginHorizontal: 16, marginTop: 22 },
  payBtn: {
    backgroundColor: "#2563EB", borderRadius: 13, paddingVertical: 16,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    shadowColor: "#2563EB", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25, shadowRadius: 8, elevation: 4,
  },
  payBtnText: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  payNote:    { fontSize: 12, color: "#9CA3AF", textAlign: "center", marginTop: 10 },

  // WebView
  webviewHeader: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 13,
    backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "#F3F4F6", gap: 12,
  },
  webviewBackBtn: {
    width: 36, height: 36, borderRadius: 9, backgroundColor: "#F3F4F6",
    alignItems: "center", justifyContent: "center",
  },
  webviewTitle: { flex: 1, fontSize: 16, fontWeight: "700", color: "#111827" },
  secureTag:    {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#D1FAE5", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20,
  },
  secureText:   { fontSize: 11, fontWeight: "700", color: "#059669" },
  webviewLoader:{
    position: "absolute", top: 60, left: 0, right: 0, bottom: 0,
    justifyContent: "center", alignItems: "center",
    backgroundColor: "#FFFFFF", zIndex: 10, gap: 10,
  },
  webviewLoaderText: { fontSize: 13, color: "#9CA3AF" },
});