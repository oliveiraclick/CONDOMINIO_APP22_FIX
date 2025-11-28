import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Pedido {
  id: string;
  loja_nome: string;
  status: string;
  valor_total: number;
  itens: any[];
  endereco_entrega: string;
  forma_pagamento: string;
  created_at: string;
}

export default function PedidosScreen() {
  const router = useRouter();
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadPedidos();
  }, []);

  const loadPedidos = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/pedidos`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setPedidos(data);
      }
    } catch (error) {
      console.error('Erro ao carregar pedidos:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPedidos();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    const colors: any = {
      pendente: '#F59E0B',
      preparando: '#3B82F6',
      saiu_entrega: '#8B5CF6',
      entregue: '#10B981',
      cancelado: '#EF4444',
    };
    return colors[status] || '#6B7280';
  };

  const getStatusText = (status: string) => {
    const texts: any = {
      pendente: 'Pendente',
      preparando: 'Preparando',
      saiu_entrega: 'Saiu para Entrega',
      entregue: 'Entregue',
      cancelado: 'Cancelado',
    };
    return texts[status] || status;
  };

  const getStatusIcon = (status: string) => {
    const icons: any = {
      pendente: 'time-outline',
      preparando: 'restaurant-outline',
      saiu_entrega: 'bicycle-outline',
      entregue: 'checkmark-circle',
      cancelado: 'close-circle',
    };
    return icons[status] || 'help-circle-outline';
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Meus Pedidos</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#BEEE02" />
        }
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={styles.loadingState}>
            <Text style={styles.loadingText}>Carregando...</Text>
          </View>
        ) : pedidos.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="receipt-outline" size={48} color="#D0E08B" />
            </View>
            <Text style={styles.emptyTitle}>Nenhum pedido ainda</Text>
            <Text style={styles.emptyText}>Seus pedidos aparecerão aqui</Text>
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{pedidos.length} {pedidos.length === 1 ? 'pedido' : 'pedidos'}</Text>
            
            {pedidos.map((pedido) => (
              <View key={pedido.id} style={styles.pedidoCard}>
                {/* Header do Pedido */}
                <View style={styles.pedidoHeader}>
                  <View style={styles.pedidoHeaderLeft}>
                    <View style={[styles.statusIcon, { backgroundColor: `${getStatusColor(pedido.status)}20` }]}>
                      <Ionicons name={getStatusIcon(pedido.status) as any} size={20} color={getStatusColor(pedido.status)} />
                    </View>
                    <View>
                      <Text style={styles.lojaName}>{pedido.loja_nome}</Text>
                      <Text style={styles.pedidoDate}>
                        {new Date(pedido.created_at).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(pedido.status)}20` }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(pedido.status) }]}>
                      {getStatusText(pedido.status)}
                    </Text>
                  </View>
                </View>

                {/* Itens */}
                <View style={styles.pedidoBody}>
                  <Text style={styles.bodyTitle}>Itens:</Text>
                  {pedido.itens.map((item, index) => (
                    <View key={index} style={styles.itemRow}>
                      <View style={styles.itemQtdBadge}>
                        <Text style={styles.itemQtd}>{item.quantidade}x</Text>
                      </View>
                      <Text style={styles.itemNome}>{item.produto_nome}</Text>
                      <Text style={styles.itemPreco}>R$ {(item.preco_unitario * item.quantidade).toFixed(2)}</Text>
                    </View>
                  ))}

                  <View style={styles.divider} />

                  {/* Informações */}
                  <View style={styles.infoRow}>
                    <Ionicons name="location" size={16} color="#6B7280" />
                    <Text style={styles.infoText}>{pedido.endereco_entrega}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons name="card-outline" size={16} color="#6B7280" />
                    <Text style={styles.infoText}>
                      {pedido.forma_pagamento === 'dinheiro' ? 'Dinheiro' : 
                       pedido.forma_pagamento === 'pix' ? 'PIX' : 'Cartão'}
                    </Text>
                  </View>

                  {/* Total */}
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Total:</Text>
                    <Text style={styles.totalValue}>R$ {pedido.valor_total.toFixed(2)}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 16,
  },
  pedidoCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  pedidoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  pedidoHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  statusIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lojaName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 2,
  },
  pedidoDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pedidoBody: {
    padding: 16,
  },
  bodyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 12,
  },
  itemQtdBadge: {
    backgroundColor: '#D0E08B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    minWidth: 40,
    alignItems: 'center',
  },
  itemQtd: {
    fontSize: 12,
    fontWeight: '700',
    color: '#202411',
  },
  itemNome: {
    flex: 1,
    fontSize: 14,
    color: '#202411',
  },
  itemPreco: {
    fontSize: 14,
    fontWeight: '700',
    color: '#BEEE02',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 2,
    borderTopColor: '#E5E7EB',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#BEEE02',
  },
  loadingState: {
    alignItems: 'center',
    paddingTop: 100,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 24,
    marginTop: 100,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
});
