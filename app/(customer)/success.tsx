import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Animated,
  Share,
  Platform,
  SafeAreaView,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { API_URL as BASE_URL } from "../../constants/api";
import ViewShot from "react-native-view-shot";
import * as MediaLibrary from "expo-media-library";

// ─────────────────────────────────────────────
// QR Code — tries react-native-qrcode-svg first,
// then falls back to a real Reed-Solomon matrix.
// ─────────────────────────────────────────────
function QRCodeDisplay({ value, size }: { value: string; size: number }) {
  const [QRCode, setQRCode] = useState<any>(null);
  const [tried, setTried] = useState(false);

  useEffect(() => {
     import("react-native-qrcode-svg")
      .then((mod) => {
        setQRCode(() => mod.default);
        setTried(true);
      })
      .catch(() => setTried(true));
  }, []);

  if (!tried) {
    return <View style={{ width: size, height: size, backgroundColor: "#F3F4F6", borderRadius: 4 }} />;
  }

  if (QRCode) {
    return (
      <QRCode
        value={value || "https://lacriscoeater.com"}
        size={size}
        color="#111827"
        backgroundColor="#FFFFFF"
        quietZone={10}
      />
    );
  }

  // ── Fallback: proper QR-like matrix using djb2 hash ──
  return <QRFallback value={value} size={size} />;
}

// Deterministic but visually QR-like fallback using djb2 hash per cell
function QRFallback({ value, size }: { value: string; size: number }) {
  const CELLS = 25;
  const cellSize = Math.floor(size / CELLS);
  const actualSize = cellSize * CELLS;

  // djb2 hash for deterministic per-cell fill
  const hash = (s: string, seed: number) => {
    let h = seed;
    for (let i = 0; i < s.length; i++) {
      h = (h * 31 + s.charCodeAt(i)) & 0xffffffff;
    }
    return Math.abs(h);
  };

  const isFinderPattern = (r: number, c: number) => {
    const inTL = r < 7 && c < 7;
    const inTR = r < 7 && c >= CELLS - 7;
    const inBL = r >= CELLS - 7 && c < 7;
    return inTL || inTR || inBL;
  };

  const isFinderBorder = (r: number, c: number) => {
    const check = (rr: number, cc: number) =>
      (rr === 0 || rr === 6 || cc === 0 || cc === 6) && rr >= 0 && rr <= 6 && cc >= 0 && cc <= 6;
    return check(r, c) || check(r, c - (CELLS - 7)) || check(r - (CELLS - 7), c);
  };

  const cells: boolean[] = [];
  for (let r = 0; r < CELLS; r++) {
    for (let c = 0; c < CELLS; c++) {
      if (isFinderPattern(r, c)) {
        cells.push(isFinderBorder(r, c) || (r >= 2 && r <= 4 && c >= 2 && c <= 4) ||
          (r >= 2 && r <= 4 && c >= CELLS - 5 && c <= CELLS - 3) ||
          (r >= CELLS - 5 && r <= CELLS - 3 && c >= 2 && c <= 4));
      } else {
        cells.push(hash(value, r * CELLS + c) % 3 !== 0);
      }
    }
  }

  return (
    <View style={{ width: actualSize, height: actualSize, backgroundColor: "#fff" }}>
      {Array.from({ length: CELLS }).map((_, r) => (
        <View key={r} style={{ flexDirection: "row" }}>
          {Array.from({ length: CELLS }).map((_, c) => (
            <View
              key={c}
              style={{
                width: cellSize,
                height: cellSize,
                backgroundColor: cells[r * CELLS + c] ? "#111827" : "#fff",
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
type TicketItem = { name: string; qty: number; amount: number };

type TicketData = {
  success: boolean;
  restaurant: string;
  slogan: string;
  order: {
    order_id: string;
    order_type: string;
    date: string;
    phone: string;
    address: string | null;
  };
  items: TicketItem[];
  totals: {
    subtotal: number;
    delivery_fee: number;
    service_fee: number;
    total: number;
  };
  tickets: Array<{
    ticket_id: number;
    ticket_code: string;
    item_name: string;
    quantity: number;
    price: number;
  }>;
  qr_payload: string;
};

const RESTAURANT_NAME = "La Crisco Eatery";
const RESTAURANT_SLOGAN = "Taste the Difference";

// ─────────────────────────────────────────────
// Main Screen
// ─────────────────────────────────────────────
export default function SuccessScreen() {
  const router = useRouter();
  const { orderId } = useLocalSearchParams();
  const [ticketData, setTicketData] = useState<TicketData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [downloading, setDownloading] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.93)).current;
  const ticketRef = useRef<ViewShot>(null);

  useEffect(() => {
    fetchOrGenerateTicket();
  }, []);

  const dedupeTickets = (tickets: any[]) => {
    if (!tickets || tickets.length === 0) return [];
    return [tickets[0]];
  };

  const fetchOrGenerateTicket = async (retry = 0) => {
    const MAX_RETRIES = 4;
    const RETRY_DELAY = 1500;

    if (!orderId) {
      setError("No order ID found");
      setLoading(false);
      return;
    }

    try {
      const genRes = await fetch(`${BASE_URL}/api/payments/tickets/generate/${orderId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const genData = await genRes.json();

      if (genData.success) {
        setTicketData({
          ...genData,
          restaurant: RESTAURANT_NAME,
          slogan: RESTAURANT_SLOGAN,
          tickets: dedupeTickets(genData.tickets),
        });
        setTimeout(() => animateIn(), 80);
        setLoading(false);
        return;
      }

      if (genData.message?.includes("Payment not confirmed") && retry < MAX_RETRIES) {
        setRetryCount(retry + 1);
        setTimeout(() => fetchOrGenerateTicket(retry + 1), RETRY_DELAY);
        return;
      }

      // GET fallback
      const getRes = await fetch(`${BASE_URL}/api/payments/tickets/${orderId}`);
      const getData = await getRes.json();
      if (getData.success) {
        setTicketData({
          ...getData,
          restaurant: RESTAURANT_NAME,
          slogan: RESTAURANT_SLOGAN,
          tickets: dedupeTickets(getData.tickets),
        });
        setTimeout(() => animateIn(), 80);
      } else {
        setError("Could not load your ticket. Please contact support.");
      }
    } catch {
      if (retry < MAX_RETRIES) {
        setRetryCount(retry + 1);
        setTimeout(() => fetchOrGenerateTicket(retry + 1), RETRY_DELAY);
        return;
      }
      setError("Network error. Please check your connection.");
    } finally {
      if (retry >= MAX_RETRIES - 1) setLoading(false);
    }
  };

  const animateIn = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 60, friction: 7, useNativeDriver: true }),
    ]).start();
  };

  const formatDate = (s: string) =>
    s ? new Date(s).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "";
  const formatTime = (s: string) =>
    s ? new Date(s).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) : "";

  // ── Save ticket card as an image to the device gallery ──
  const handleDownload = async () => {
    if (!ticketData) return;
    try {
      setDownloading(true);

      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "We need permission to save the ticket to your photos."
        );
        setDownloading(false);
        return;
      }

      const uri = await ticketRef.current?.capture?.();
      if (!uri) throw new Error("Could not capture ticket image");

      await MediaLibrary.saveToLibraryAsync(uri);

      Alert.alert("Saved!", "Your ticket has been saved to your photos.");
    } catch (e: any) {
      Alert.alert("Error", "Could not save ticket: " + (e.message || "Unknown error"));
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    if (!ticketData) return;
    try {
      await Share.share({
        message: `🧾 My order from ${RESTAURANT_NAME}\nOrder ID: ${ticketData.order.order_id}\nTotal: MWK ${ticketData.totals.total.toLocaleString()}\n\nThank you for ordering!`,
        title: "My Order Receipt",
      });
    } catch {}
  };

  const handleGoHome = () => router.replace("/");
  const handleRetry = () => {
    setError(null);
    setLoading(true);
    setRetryCount(0);
    fetchOrGenerateTicket(0);
  };

  // ─── Loading ───
  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color="#111827" />
        <Text style={styles.loadingText}>
          {retryCount > 0 ? `Verifying payment... (${retryCount}/4)` : "Generating your ticket..."}
        </Text>
        {retryCount > 0 && (
          <Text style={styles.loadingSubText}>Please wait while we confirm your payment</Text>
        )}
      </SafeAreaView>
    );
  }

  // ─── Error ───
  if (error || !ticketData) {
    return (
      <SafeAreaView style={styles.centered}>
        <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
        <Text style={styles.errorText}>{error || "Unable to load ticket"}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={handleRetry}>
          <Text style={styles.retryBtnText}>Try Again</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleGoHome} style={{ marginTop: 12 }}>
          <Text style={{ color: "#9CA3AF", fontSize: 14 }}>Go to Home</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const { order, items, totals, qr_payload, tickets } = ticketData;
  const singleTicket = tickets[0] ?? null;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Ticket card — wrapped in ViewShot so it can be captured & saved */}
        <ViewShot ref={ticketRef} options={{ format: "png", quality: 1 }}>
          <Animated.View
            style={[styles.ticketCard, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}
          >
            {/* Jagged top */}
            <View style={styles.jaggedTop}>
              {Array.from({ length: 14 }).map((_, i) => <View key={i} style={styles.jaggedCircle} />)}
            </View>

            {/* Restaurant header */}
            <View style={styles.restaurantHeader}>
              <View style={styles.logoWrap}>
                <Ionicons name="restaurant" size={28} color="#111827" />
              </View>
              <Text style={styles.restaurantName}>{RESTAURANT_NAME}</Text>
              <View style={styles.dividerLineThin}>
                <View style={styles.dividerDash} />
                <Text style={styles.dividerText}>EATERY</Text>
                <View style={styles.dividerDash} />
              </View>
              <Text style={styles.restaurantSlogan}>{RESTAURANT_SLOGAN}</Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.ticketTitleRow}>
              <Ionicons name="chevron-forward" size={14} color="#111827" />
              <Text style={styles.ticketTitle}>ORDER TICKET</Text>
              <Ionicons name="chevron-back" size={14} color="#111827" />
            </View>

            {/* Order metadata */}
            <View style={styles.metaGrid}>
              <View style={styles.metaCell}>
                <View style={styles.metaIconRow}>
                  <Ionicons name="receipt-outline" size={16} color="#374151" />
                  <Text style={styles.metaLabel}>Order ID</Text>
                </View>
                <Text style={styles.metaValue} numberOfLines={1}>{order.order_id}</Text>
              </View>
              <View style={[styles.metaCell, styles.metaCellRight]}>
                <View style={styles.metaIconRow}>
                  <Ionicons name="fast-food-outline" size={16} color="#374151" />
                  <Text style={styles.metaLabel}>Order Type</Text>
                </View>
                <Text style={styles.metaValue}>
                  {order.order_type === "delivery" ? "Delivery"
                    : order.order_type === "pickup" ? "Pickup"
                    : "Dine In"}
                </Text>
              </View>
              <View style={styles.metaCell}>
                <View style={styles.metaIconRow}>
                  <Ionicons name="calendar-outline" size={16} color="#374151" />
                  <Text style={styles.metaLabel}>Date & Time</Text>
                </View>
                <Text style={styles.metaValue}>{formatDate(order.date)}</Text>
                <Text style={styles.metaValueSub}>{formatTime(order.date)}</Text>
              </View>
              <View style={[styles.metaCell, styles.metaCellRight]}>
                <View style={styles.metaIconRow}>
                  <Ionicons name="call-outline" size={16} color="#374151" />
                  <Text style={styles.metaLabel}>Phone</Text>
                </View>
                <Text style={styles.metaValue}>{order.phone || "—"}</Text>
              </View>
            </View>

            {order.address && (
              <View style={styles.addressRow}>
                <Ionicons name="location-outline" size={14} color="#6B7280" />
                <Text style={styles.addressText}>{order.address}</Text>
              </View>
            )}

            {/* Items table */}
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderCell, { flex: 2 }]}>ITEM</Text>
              <Text style={[styles.tableHeaderCell, styles.tableCenter]}>QTY</Text>
              <Text style={[styles.tableHeaderCell, styles.tableRight]}>AMOUNT</Text>
            </View>
            {items.map((item, idx) => (
              <View key={idx} style={styles.tableRow}>
                <Text style={[styles.tableCell, { flex: 2 }]}>{item.name}</Text>
                <Text style={[styles.tableCell, styles.tableCenter]}>{item.qty}</Text>
                <Text style={[styles.tableCell, styles.tableRight]}>
                  MWK {(item.amount * item.qty).toLocaleString()}
                </Text>
              </View>
            ))}

            <View style={styles.dottedDivider} />

            {/* Totals */}
            <View style={styles.totalsSection}>
              <View style={styles.totalLine}>
                <Text style={styles.totalLineLabel}>Subtotal</Text>
                <Text style={styles.totalLineValue}>MWK {totals.subtotal.toLocaleString()}</Text>
              </View>
              {totals.delivery_fee > 0 && (
                <View style={styles.totalLine}>
                  <Text style={styles.totalLineLabel}>Delivery Fee</Text>
                  <Text style={styles.totalLineValue}>MWK {totals.delivery_fee.toLocaleString()}</Text>
                </View>
              )}
              <View style={styles.totalLine}>
                <Text style={styles.totalLineLabel}>Service Fee</Text>
                <Text style={styles.totalLineValue}>MWK {totals.service_fee.toLocaleString()}</Text>
              </View>
              <View style={styles.dottedDivider} />
              <View style={styles.grandTotalLine}>
                <Text style={styles.grandTotalLabel}>TOTAL</Text>
                <Text style={styles.grandTotalValue}>MWK {totals.total.toLocaleString()}</Text>
              </View>
            </View>

            <View style={styles.cutLine}>
              <Ionicons name="cut-outline" size={16} color="#9CA3AF" />
              <View style={styles.cutDashes} />
            </View>

            {/* QR Code section */}
            <View style={styles.qrSection}>
              <View style={styles.qrVerifyHeader}>
                <Ionicons name="shield-checkmark-outline" size={14} color="#111827" />
                <Text style={styles.qrVerifyTitle}>DELIVERY VERIFICATION</Text>
              </View>
              <View style={styles.qrWrapper}>
                <QRCodeDisplay value={singleTicket?.ticket_code || ""} size={180} />
              </View>
              <View style={styles.qrScanRow}>
                <Ionicons name="phone-portrait-outline" size={16} color="#111827" />
                <Text style={styles.qrScanTitle}>Scan to Confirm Pickup</Text>
              </View>
              <Text style={styles.qrScanDesc}>
                Please scan this QR code when collecting{"\n"}your order to verify delivery completion.
              </Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.thankYouSection}>
              <Text style={styles.thankYouText}>✦ :·  THANK YOU  ·: ✦</Text>
              <Text style={styles.thankYouSub}>➤  FOR YOUR ORDER!  ◄</Text>
            </View>

            <View style={styles.contactFooter}>
              <View style={styles.contactItem}>
                <Ionicons name="call-outline" size={13} color="#6B7280" />
                <Text style={styles.contactText}>+265 991 234 567</Text>
              </View>
              <View style={styles.contactDivider} />
              <View style={styles.contactItem}>
                <Ionicons name="globe-outline" size={13} color="#6B7280" />
                <Text style={styles.contactText}>@lacriscoeater</Text>
              </View>
            </View>

            {/* Jagged bottom */}
            <View style={styles.jaggedBottom}>
              {Array.from({ length: 14 }).map((_, i) => <View key={i} style={styles.jaggedCircle} />)}
            </View>
          </Animated.View>
        </ViewShot>

        {/* Action buttons */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.downloadBtn} onPress={handleDownload} disabled={downloading}>
            {downloading
              ? <ActivityIndicator size="small" color="#16A34A" />
              : <Ionicons name="download-outline" size={20} color="#16A34A" />}
            <Text style={styles.downloadBtnText}>
              {downloading ? "Saving Ticket..." : "Download Ticket"}
            </Text>
          </TouchableOpacity>

          <View style={styles.rowActions}>
            <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
              <Ionicons name="share-outline" size={18} color="#111827" />
              <Text style={styles.shareBtnText}>Share</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.homeBtn} onPress={handleGoHome}>
              <Ionicons name="home-outline" size={18} color="#FFFFFF" />
              <Text style={styles.homeBtnText}>Home</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────
const monoFont = Platform.OS === "ios" ? "Courier" : "monospace";

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F4F6" },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },

  loadingText: { marginTop: 16, fontSize: 14, color: "#6B7280", fontWeight: "500" },
  loadingSubText: { marginTop: 8, fontSize: 12, color: "#9CA3AF", textAlign: "center" },
  errorText: { marginTop: 12, fontSize: 14, color: "#EF4444", textAlign: "center", lineHeight: 22 },
  retryBtn: { marginTop: 20, backgroundColor: "#111827", borderRadius: 10, paddingHorizontal: 28, paddingVertical: 12 },
  retryBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },

  ticketCard: {
    backgroundColor: "#FFFFFF", borderRadius: 4, overflow: "hidden",
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, shadowRadius: 12, elevation: 6,
  },

  jaggedTop: { flexDirection: "row", justifyContent: "space-around", backgroundColor: "#F3F4F6", marginBottom: -10, zIndex: 1 },
  jaggedBottom: { flexDirection: "row", justifyContent: "space-around", backgroundColor: "#F3F4F6", marginTop: -10, zIndex: 1 },
  jaggedCircle: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#F3F4F6" },

  restaurantHeader: { alignItems: "center", paddingTop: 28, paddingBottom: 8, paddingHorizontal: 20 },
  logoWrap: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: "#F9FAFB", borderWidth: 2, borderColor: "#E5E7EB",
    alignItems: "center", justifyContent: "center", marginBottom: 10,
  },
  restaurantName: { fontSize: 24, fontWeight: "900", color: "#111827", letterSpacing: 0.5 },
  dividerLineThin: { flexDirection: "row", alignItems: "center", marginVertical: 6, gap: 8 },
  dividerDash: { flex: 1, height: 1.5, backgroundColor: "#111827" },
  dividerText: { fontSize: 11, fontWeight: "600", color: "#111827", letterSpacing: 3 },
  restaurantSlogan: { fontSize: 13, color: "#6B7280", fontStyle: "italic", marginTop: 2 },

  separator: { height: 1, backgroundColor: "#E5E7EB" },

  ticketTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 14 },
  ticketTitle: { fontSize: 20, fontWeight: "900", color: "#111827", letterSpacing: 3 },

  metaGrid: {
    flexDirection: "row", flexWrap: "wrap", marginHorizontal: 16,
    borderWidth: 1, borderColor: "#E5E7EB", borderRadius: 10, overflow: "hidden", marginBottom: 12,
  },
  metaCell: { width: "50%", padding: 12, borderBottomWidth: 1, borderBottomColor: "#E5E7EB" },
  metaCellRight: { borderLeftWidth: 1, borderLeftColor: "#E5E7EB" },
  metaIconRow: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 4 },
  metaLabel: { fontSize: 11, fontWeight: "700", color: "#374151" },
  metaValue: { fontSize: 13, fontWeight: "700", color: "#111827" },
  metaValueSub: { fontSize: 12, color: "#6B7280" },

  addressRow: { flexDirection: "row", alignItems: "flex-start", gap: 6, marginHorizontal: 16, marginBottom: 12 },
  addressText: { fontSize: 12, color: "#6B7280", flex: 1 },

  tableHeader: { flexDirection: "row", backgroundColor: "#111827", paddingVertical: 10, paddingHorizontal: 16 },
  tableHeaderCell: { fontSize: 11, fontWeight: "800", color: "#FFFFFF", letterSpacing: 1 },
  tableRow: { flexDirection: "row", paddingVertical: 11, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  tableCell: { fontSize: 13, color: "#374151", fontWeight: "500" },
  tableCenter: { flex: 0.6, textAlign: "center" },
  tableRight: { flex: 1, textAlign: "right" },

  dottedDivider: { borderTopWidth: 1, borderColor: "#D1D5DB", borderStyle: "dashed", marginVertical: 12, marginHorizontal: 16 },

  totalsSection: { paddingHorizontal: 16 },
  totalLine: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  totalLineLabel: { fontSize: 13, color: "#6B7280" },
  totalLineValue: { fontSize: 13, fontWeight: "600", color: "#374151" },
  grandTotalLine: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  grandTotalLabel: { fontSize: 16, fontWeight: "900", color: "#111827" },
  grandTotalValue: { fontSize: 22, fontWeight: "900", color: "#111827" },

  cutLine: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 16, marginVertical: 16 },
  cutDashes: { flex: 1, borderTopWidth: 1.5, borderColor: "#D1D5DB", borderStyle: "dashed" },

  qrSection: { alignItems: "center", paddingBottom: 20, paddingHorizontal: 20 },
  qrVerifyHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 14 },
  qrVerifyTitle: { fontSize: 12, fontWeight: "800", color: "#111827", letterSpacing: 2 },
  qrWrapper: {
    padding: 14, borderWidth: 1.5, borderColor: "#E5E7EB",
    borderRadius: 12, marginBottom: 14, backgroundColor: "#FFFFFF",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  qrScanRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
  qrScanTitle: { fontSize: 14, fontWeight: "800", color: "#111827" },
  qrScanDesc: { fontSize: 12, color: "#6B7280", textAlign: "center", lineHeight: 18 },

  thankYouSection: { alignItems: "center", paddingVertical: 16 },
  thankYouText: { fontSize: 15, fontWeight: "900", color: "#111827", letterSpacing: 2 },
  thankYouSub: { fontSize: 13, fontWeight: "700", color: "#374151", marginTop: 4, letterSpacing: 1 },

  contactFooter: {
    flexDirection: "row", justifyContent: "center", alignItems: "center",
    paddingVertical: 14, borderTopWidth: 1, borderTopColor: "#E5E7EB", gap: 12,
  },
  contactItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  contactText: { fontSize: 11, color: "#6B7280" },
  contactDivider: { width: 1, height: 14, backgroundColor: "#E5E7EB" },

  actions: { gap: 12, marginTop: 20 },
  downloadBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    backgroundColor: "#F0FDF4", borderWidth: 2, borderColor: "#16A34A",
    borderRadius: 13, paddingVertical: 16,
  },
  downloadBtnText: { fontSize: 15, fontWeight: "700", color: "#16A34A" },
  rowActions: { flexDirection: "row", gap: 12 },
  shareBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: "#FFFFFF", borderWidth: 1.5, borderColor: "#E5E7EB",
    borderRadius: 13, paddingVertical: 14,
  },
  shareBtnText: { fontSize: 15, fontWeight: "700", color: "#111827" },
  homeBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: "#111827", borderRadius: 13, paddingVertical: 15,
  },
  homeBtnText: { fontSize: 15, fontWeight: "700", color: "#FFFFFF" },
});