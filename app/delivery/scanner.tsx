// app/delivery/scanner.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { API_URL } from '../../constants/api';

const BLUE = '#2563EB';
const GREEN = '#16A34A';
const RED = '#DC2626';
const TEXT_DARK = '#1F2937';
const TEXT_MUTED = '#6B7280';

type VerifyResult = {
  valid: boolean;
  message?: string;
  data?: {
    order_id?: string;
    customer_name?: string;
  };
};

export default function ScannerScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);

  const verifyTicket = async (code: string) => {
    setIsVerifying(true);
    try {
      const response = await fetch(`${API_URL}/api/orders/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ code }),
      });

      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error('Invalid response from server');
      }

      if (data.valid) {
        setResult({
          valid: true,
          data: {
            order_id: data.data?.order_id,
            customer_name: data.data?.customer_name,
          },
        });
      } else {
        setResult({
          valid: false,
          message: data.message || 'This ticket could not be verified.',
        });
      }
    } catch (error) {
      if (error instanceof TypeError && error.message.includes('Network request failed')) {
        setResult({
          valid: false,
          message: `Cannot connect to server.\n\n• Ensure backend is running\n• Phone and PC must be on same WiFi\n• API: ${API_URL}`,
        });
      } else {
        setResult({
          valid: false,
          message: error instanceof Error ? error.message : 'Failed to verify ticket. Please try again.',
        });
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    verifyTicket(data);
  };

  const handleScanAgain = () => {
    setResult(null);
    setScanned(false);
  };

  if (!permission) {
    // Permissions still loading
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <Ionicons name="camera-outline" size={48} color={TEXT_MUTED} />
        <Text style={styles.permissionTitle}>Camera access needed</Text>
        <Text style={styles.permissionSubtitle}>
          We need access to your camera to scan QR codes.
        </Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // ── Result card screen (camera is unmounted while this is shown) ──
  if (result) {
    const isValid = result.valid;
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <SafeAreaView style={styles.resultScreen} edges={['top', 'bottom']}>
          <TouchableOpacity style={styles.closeButtonLight} onPress={() => router.back()}>
            <Ionicons name="close" size={24} color={TEXT_DARK} />
          </TouchableOpacity>

          <View style={styles.resultCardWrapper}>
            <View style={styles.resultCard}>
              <View
                style={[
                  styles.resultIconCircle,
                  { backgroundColor: isValid ? '#EFF6FF' : '#FEF2F2' },
                ]}
              >
                <Ionicons
                  name={isValid ? 'checkmark-circle' : 'close-circle'}
                  size={64}
                  color={isValid ? BLUE : RED}
                />
              </View>

              <Text style={styles.resultTitle}>
                {isValid ? 'Ticket Verified' : 'Invalid Ticket'}
              </Text>

              {isValid ? (
                <View style={styles.resultDetails}>
                  <View style={styles.resultRow}>
                    <Text style={styles.resultLabel}>Order</Text>
                    <Text style={styles.resultValue}>{result.data?.order_id ?? 'N/A'}</Text>
                  </View>
                  <View style={styles.resultRow}>
                    <Text style={styles.resultLabel}>Customer</Text>
                    <Text style={styles.resultValue}>{result.data?.customer_name ?? 'N/A'}</Text>
                  </View>
                  <View style={styles.resultRow}>
                    <Text style={styles.resultLabel}>Status</Text>
                    <Text style={[styles.resultValue, { color: GREEN, fontWeight: '700' }]}>
                      Delivered
                    </Text>
                  </View>
                </View>
              ) : (
                <Text style={styles.resultMessage}>{result.message}</Text>
              )}

              <TouchableOpacity style={styles.scanAgainButton} onPress={handleScanAgain}>
                <Ionicons name="scan-outline" size={18} color="#FFFFFF" />
                <Text style={styles.scanAgainButtonText}>Scan Again</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Camera only mounts while there's no result to show — this is what "stops" it */}
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
        onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
      />

      {/* Top bar */}
      <SafeAreaView edges={['top']} style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="close" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Scan QR Code</Text>
        <View style={{ width: 40 }} />
      </SafeAreaView>

      {/* Scan frame overlay */}
      <View style={styles.overlay}>
        <View style={styles.scanFrame} />
        <Text style={styles.overlayText}>
          {isVerifying ? 'Verifying ticket...' : 'Align the QR code within the frame'}
        </Text>
      </View>

      {/* Verifying spinner */}
      {isVerifying && (
        <View style={styles.verifyingBanner}>
          <ActivityIndicator size="small" color="#FFFFFF" />
          <Text style={styles.verifyingText}>Verifying...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    zIndex: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 3,
    borderColor: BLUE,
    borderRadius: 16,
    backgroundColor: 'transparent',
  },
  overlayText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 20,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  verifyingBanner: {
    position: 'absolute',
    top: '50%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
  },
  verifyingText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  permissionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: '#FFFFFF',
  },
  permissionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_DARK,
    marginTop: 16,
    marginBottom: 6,
  },
  permissionSubtitle: {
    fontSize: 13,
    color: TEXT_MUTED,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 19,
  },
  permissionButton: {
    backgroundColor: BLUE,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  permissionButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },

  // ── Result screen ──
  resultScreen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  closeButtonLight: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 16,
    marginTop: 4,
  },
  resultCardWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  resultCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 6,
  },
  resultIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: TEXT_DARK,
    marginBottom: 18,
  },
  resultDetails: {
    width: '100%',
    marginBottom: 24,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  resultLabel: {
    fontSize: 13,
    color: TEXT_MUTED,
    fontWeight: '500',
  },
  resultValue: {
    fontSize: 13,
    color: TEXT_DARK,
    fontWeight: '600',
  },
  resultMessage: {
    fontSize: 13,
    color: TEXT_MUTED,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 24,
  },
  scanAgainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BLUE,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
    gap: 8,
  },
  scanAgainButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});