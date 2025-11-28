import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface ItemPedido {
  produto_nome: string;
  quantidade: number;
  produto_preco: number;
  subtotal: number;
}

interface Pedido {
  id: string;
  prestador_id: string;
  items: ItemPedido[];
  total: number;
  status: string;
  observacoes?: string;
  created_at: string;
}

export default function MeusPedidosScreen() {
  const router = useRouter();
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPedido, setSelectedPedido] = useState<Pedido | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    loadPedidos();
  }, []);

  const loadPedidos = async () => {
    try {
      setLoading(true);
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
    switch (status) {
      case 'pendente': return '#F59E0B';
      case 'aceito': return '#10B981';
      case 'em_preparacao': return '#3B82F6';
      case 'pronto': return '#8B5CF6';
      case 'entregue': return '#059669';
      case 'cancelado': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pendente': return 'Aguardando Aceite';
      case 'aceito': return 'Aceito';
      case 'em_preparacao': return 'Em Preparação';
      case 'pronto': return 'Pronto para Retirada';
      case 'entregue': return 'Entregue';
      case 'cancelado': return 'Cancelado';
      default: return status;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pendente': return 'time-outline';
      case 'aceito': return 'checkmark-circle-outline';
      case 'em_preparacao': return 'restaurant-outline';
      case 'pronto': return 'checkmark-done-circle-outline';
      case 'entregue': return 'bag-check-outline';
      case 'cancelado': return 'close-circle-outline';
      default: return 'help-circle-outline';
    }
  };

  const formatarData = (dataStr: string) => {
    const date = new Date(dataStr);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const openDetailModal = (pedido: Pedido) => {
    setSelectedPedido(pedido);
    setModalVisible(true);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.title}>Meus Pedidos</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Carregando pedidos...</Text>
        </View>
      ) : pedidos.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cart-outline" size={80} color="#9CA3AF" />
          <Text style={styles.emptyText}>Nenhum pedido realizado</Text>
          <Text style={styles.emptySubtext}>
            Seus pedidos aparecerão aqui após a compra
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          showsVerticalScrollIndicator={false}
        >
          {pedidos.map((pedido) => (
            <TouchableOpacity
              key={pedido.id}
              style={styles.pedidoCard}
              onPress={() => openDetailModal(pedido)}
            >
              <View style={styles.pedidoHeader}>
                <View style={styles.statusContainer}>
                  <Ionicons
                    name={getStatusIcon(pedido.status) as any}
                    size={20}
                    color={getStatusColor(pedido.status)}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: getStatusColor(pedido.status) },
                    ]}
                  >
                    {getStatusLabel(pedido.status)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: getStatusColor(pedido.status) },
                  ]}
                >
                  <View style={styles.statusDot} />
                </View>
              </View>

              <View style={styles.pedidoInfo}>
                <View style={styles.infoRow}>
                  <Ionicons name="calendar-outline" size={14} color="#6B7280" />
                  <Text style={styles.infoText}>{formatarData(pedido.created_at)}</Text>
                </View>

                <View style={styles.infoRow}>
                  <Ionicons name="cart-outline" size={14} color="#6B7280" />
                  <Text style={styles.infoText}>{pedido.items.length} item(s)</Text>
                </View>
              </View>

              <View style={styles.pedidoFooter}>
                <Text style={styles.totalLabel}>Total:</Text>
                <Text style={styles.totalValue}>R$ {pedido.total.toFixed(2)}</Text>
                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Modal de Detalhes */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Detalhes do Pedido</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={28} color="#202411" />
              </TouchableOpacity>
            </View>

            {selectedPedido && (
              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {/* Status Atual */}
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Status Atual</Text>
                  <View
                    style={[
                      styles.statusCard,
                      { backgroundColor: getStatusColor(selectedPedido.status) + '15' },
                    ]}
                  >
                    <Ionicons
                      name={getStatusIcon(selectedPedido.status) as any}
                      size={32}
                      color={getStatusColor(selectedPedido.status)}
                    />
                    <Text
                      style={[
                        styles.statusCardText,
                        { color: getStatusColor(selectedPedido.status) },
                      ]}
                    >
                      {getStatusLabel(selectedPedido.status)}
                    </Text>
                  </View>
                  <Text style={styles.modalSubtext}>
                    Pedido realizado em {formatarData(selectedPedido.created_at)}
                  </Text>
                </View>

                {/* Itens do Pedido */}
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Itens do Pedido</Text>
                  {selectedPedido.items.map((item, index) => (
                    <View key={index} style={styles.itemRow}>
                      <View style={styles.itemInfo}>
                        <Text style={styles.itemNome}>{item.produto_nome}</Text>
                        <Text style={styles.itemDetails}>
                          {item.quantidade}x R$ {item.produto_preco.toFixed(2)}
                        </Text>
                      </View>
                      <Text style={styles.itemSubtotal}>R$ {item.subtotal.toFixed(2)}</Text>
                    </View>
                  ))}
                </View>

                {/* Total */}
                <View style={styles.modalTotalContainer}>
                  <Text style={styles.modalTotalLabel}>Total do Pedido:</Text>
                  <Text style={styles.modalTotalValue}>
                    R$ {selectedPedido.total.toFixed(2)}
                  </Text>
                </View>

                {/* Observações */}
                {selectedPedido.observacoes && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Observações</Text>
                    <Text style={styles.modalText}>{selectedPedido.observacoes}</Text>
                  </View>
                )}

                <View style={{ height: 40 }} />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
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
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
    textAlign: 'center',
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 24,
  },
  pedidoCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pedidoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '700',
  },
  statusBadge: {
    width: 12,
    height: 12,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  pedidoInfo: {
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  infoText: {
    fontSize: 13,
    color: '#6B7280',
  },
  pedidoFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  totalValue: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#10B981',
    textAlign: 'right',
    marginRight: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
  },
  modalBody: {
    padding: 24,
  },
  modalSection: {
    marginBottom: 24,
  },
  modalSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  statusCardText: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalText: {
    fontSize: 16,
    color: '#202411',
    lineHeight: 22,
  },
  modalSubtext: {
    fontSize: 13,
    color: '#6B7280',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  itemInfo: {
    flex: 1,
  },
  itemNome: {
    fontSize: 15,
    fontWeight: '600',
    color: '#202411',
    marginBottom: 4,
  },
  itemDetails: {
    fontSize: 13,
    color: '#6B7280',
  },
  itemSubtotal: {
    fontSize: 15,
    fontWeight: '700',
    color: '#10B981',
  },
  modalTotalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 24,
  },
  modalTotalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
  },
  modalTotalValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#10B981',
  },
});
