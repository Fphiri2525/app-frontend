import { FlatList, Text, View, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';

export default function PaymentsScreen() {
  const [activePeriod, setActivePeriod] = useState('today');

  const payments = [
    { id: '1023', amount: 'MWK 8,500', method: 'Airtel Money', status: 'paid', time: '10:30 AM', orderId: '#1023' },
    { id: '1022', amount: 'MWK 12,300', method: 'Mpamba', status: 'paid', time: '10:15 AM', orderId: '#1022' },
    { id: '1021', amount: 'MWK 6,700', method: 'Cash', status: 'pending', time: '9:45 AM', orderId: '#1021' },
    { id: '1020', amount: 'MWK 15,200', method: 'Airtel Money', status: 'paid', time: '9:20 AM', orderId: '#1020' },
    { id: '1019', amount: 'MWK 9,800', method: 'Mpamba', status: 'failed', time: '9:05 AM', orderId: '#1019' },
  ];

  const periods = [
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'This Week' },
    { id: 'month', label: 'This Month' },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return '#10b981';
      case 'pending': return '#f59e0b';
      case 'failed': return '#ef4444';
      default: return '#64748b';
    }
  };

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'Airtel Money': return 'phone-portrait';
      case 'Mpamba': return 'wallet';
      case 'Cash': return 'cash';
      default: return 'card';
    }
  };

  const totalRevenue = payments
    .filter(p => p.status === 'paid')
    .reduce((sum, p) => sum + parseInt(p.amount.replace('MWK ', '').replace(',', '')), 0);

  const renderPaymentItem = ({ item }: any) => (
    <View style={styles.paymentCard}>
      <View style={styles.paymentHeader}>
        <View style={styles.orderInfo}>
          <Text style={styles.orderId}>{item.orderId}</Text>
          <Text style={styles.paymentTime}>{item.time}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(item.status)}15` }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.paymentDetails}>
        <View style={styles.amountContainer}>
          <Text style={styles.amountLabel}>Amount</Text>
          <Text style={styles.amount}>{item.amount}</Text>
        </View>
        
        <View style={styles.methodContainer}>
          <View style={styles.method}>
            <Ionicons name={getMethodIcon(item.method)} size={16} color="#3b82f6" />
            <Text style={styles.methodText}>{item.method}</Text>
          </View>
          <TouchableOpacity style={styles.viewButton}>
            <Text style={styles.viewButtonText}>View Details</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Payments</Text>
        <Text style={styles.subtitle}>Track financial transactions</Text>
      </View>

      {/* Revenue Summary */}
      <View style={styles.revenueCard}>
        <Text style={styles.revenueLabel}>Total Revenue ({activePeriod})</Text>
        <Text style={styles.revenueAmount}>MWK {totalRevenue.toLocaleString()}</Text>
        <View style={styles.revenueBreakdown}>
          <View style={styles.breakdownItem}>
            <View style={[styles.statusDot, { backgroundColor: '#10b981' }]} />
            <Text style={styles.breakdownText}>Paid: 3</Text>
          </View>
          <View style={styles.breakdownItem}>
            <View style={[styles.statusDot, { backgroundColor: '#f59e0b' }]} />
            <Text style={styles.breakdownText}>Pending: 1</Text>
          </View>
          <View style={styles.breakdownItem}>
            <View style={[styles.statusDot, { backgroundColor: '#ef4444' }]} />
            <Text style={styles.breakdownText}>Failed: 1</Text>
          </View>
        </View>
      </View>

      {/* Period Filter */}
      <View style={styles.periodContainer}>
        {periods.map((period) => (
          <TouchableOpacity
            key={period.id}
            style={[
              styles.periodButton,
              activePeriod === period.id && styles.activePeriodButton,
            ]}
            onPress={() => setActivePeriod(period.id)}
          >
            <Text
              style={[
                styles.periodText,
                activePeriod === period.id && styles.activePeriodText,
              ]}
            >
              {period.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Payments List Header */}
      <View style={styles.listHeader}>
        <Text style={styles.listHeaderTitle}>Recent Transactions</Text>
        <TouchableOpacity>
          <Text style={styles.exportText}>Export →</Text>
        </TouchableOpacity>
      </View>

      {/* Payments List */}
      <FlatList
        data={payments}
        renderItem={renderPaymentItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    padding: 20,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  revenueCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 15,
    marginTop: 15,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  revenueLabel: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 8,
  },
  revenueAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#3b82f6',
    marginBottom: 16,
  },
  revenueBreakdown: {
    flexDirection: 'row',
    gap: 20,
  },
  breakdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  breakdownText: {
    fontSize: 14,
    color: '#475569',
  },
  periodContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    paddingVertical: 15,
    backgroundColor: '#ffffff',
    marginTop: 15,
  },
  periodButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginRight: 10,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
  },
  activePeriodButton: {
    backgroundColor: '#3b82f6',
  },
  periodText: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  activePeriodText: {
    color: '#ffffff',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 15,
  },
  listHeaderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  exportText: {
    color: '#3b82f6',
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: 15,
    paddingBottom: 20,
  },
  paymentCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderInfo: {
    flex: 1,
  },
  orderId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
  },
  paymentTime: {
    fontSize: 14,
    color: '#94a3b8',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  paymentDetails: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 12,
  },
  amountContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  amountLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  amount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  methodContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  method: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  methodText: {
    fontSize: 14,
    color: '#475569',
  },
  viewButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#f1f5f9',
  },
  viewButtonText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
});