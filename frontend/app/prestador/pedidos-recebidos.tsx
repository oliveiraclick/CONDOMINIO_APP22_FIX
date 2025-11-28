import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl, Alert, Modal } from 'react-native';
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
  morador_id: string;
  morador_nome: string;
  items: ItemPedido[];
  total: number;
  status: string;
  observacoes?: string;
  created_at: string;
}

export default function PedidosRecebidosScreen() {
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
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/pedidos/prestador`, {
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

  const updateStatus = async (pedidoId: string, newStatus: string) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(
        `${EXPO_PUBLIC_BACKEND_URL}/api/pedidos/${pedidoId}/status?status=${newStatus}`,
        {
          method: 'PATCH',
          headers: { 'Authorization': `Bearer ${token}` },
        }
      );

      if (response.ok) {
        Alert.alert('Sucesso!', 'Status do pedido atualizado');
        await loadPedidos();
        setModalVisible(false);
      } else {
        Alert.alert('Erro', 'Não foi possível atualizar o status');
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao atualizar status');
    }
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
      case 'pendente': return 'Pendente';
      case 'aceito': return 'Aceito';
      case 'em_preparacao': return 'Em Preparação';
      case 'pronto': return 'Pronto';
      case 'entregue': return 'Entregue';
      case 'cancelado': return 'Cancelado';
      default: return status;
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

  const renderStatusActions = () => {
    if (!selectedPedido) return null;

    const actions = [];
    const currentStatus = selectedPedido.status;

    if (currentStatus === 'pendente') {
      actions.push(
        <TouchableOpacity
          key="aceitar"
          style={[styles.actionButton, { backgroundColor: '#10B981' }]}
          onPress={() => updateStatus(selectedPedido.id, 'aceito')}
        >
          <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Aceitar Pedido</Text>
        </TouchableOpacity>
      );
      actions.push(
        <TouchableOpacity
          key="cancelar"
          style={[styles.actionButton, { backgroundColor: '#EF4444' }]}
          onPress={() => updateStatus(selectedPedido.id, 'cancelado')}
        >
          <Ionicons name="close-circle" size={20} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Recusar Pedido</Text>
        </TouchableOpacity>
      );
    } else if (currentStatus === 'aceito') {
      actions.push(
        <TouchableOpacity
          key="preparacao"
          style={[styles.actionButton, { backgroundColor: '#3B82F6' }]}
          onPress={() => updateStatus(selectedPedido.id, 'em_preparacao')}
        >
          <Ionicons name="time" size={20} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Iniciar Preparação</Text>
        </TouchableOpacity>
      );
    } else if (currentStatus === 'em_preparacao') {
      actions.push(
        <TouchableOpacity
          key="pronto"
          style={[styles.actionButton, { backgroundColor: '#8B5CF6' }]}
          onPress={() => updateStatus(selectedPedido.id, 'pronto')}
        >
          <Ionicons name="checkmark-done" size={20} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Marcar como Pronto</Text>
        </TouchableOpacity>
      );
    } else if (currentStatus === 'pronto') {
      actions.push(
        <TouchableOpacity
          key="entregue"
          style={[styles.actionButton, { backgroundColor: '#059669' }]}
          onPress={() => updateStatus(selectedPedido.id, 'entregue')}
        >
          <Ionicons name="checkmark-done-circle" size={20} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Marcar como Entregue</Text>
        </TouchableOpacity>
      );
    }

    return actions;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.title}>Pedidos Recebidos</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Carregando pedidos...</Text>
        </View>
      ) : pedidos.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cart-outline" size={80} color="#9CA3AF" />
          <Text style={styles.emptyText}>Nenhum pedido recebido</Text>
          <Text style={styles.emptySubtext}>
            Os pedidos dos moradores aparecerão aqui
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
                <View style={styles.pedidoHeaderLeft}>
                  <Ionicons name="person" size={18} color="#6B7280" />
                  <Text style={styles.moradorNome}>{pedido.morador_nome}</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: getStatusColor(pedido.status) },
                  ]}
                >
                  <Text style={styles.statusText}>{getStatusLabel(pedido.status)}</Text>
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
                {/* Info Cliente */}
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Cliente</Text>
                  <Text style={styles.modalText}>{selectedPedido.morador_nome}</Text>
                  <Text style={styles.modalSubtext}>
                    {formatarData(selectedPedido.created_at)}
                  </Text>
                </View>

                {/* Itens do Pedido */}
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Itens do Pedido</Text>
                  {selectedPedido.items.map((item, index) => (
                    <View key={index} style={styles.itemRow}>
                      <View style={styles.itemInfo}>
                        <Text style={styles.itemNome}>{item.produto_nome}</Text>
                        <Text style={styles.itemQtd}>Qtd: {item.quantidade}</Text>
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

                {/* Ações */}
                <View style={styles.actionsContainer}>{renderStatusActions()}</View>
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
  pedidoHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  moradorNome: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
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
    fontSize: 18,
    fontWeight: '700',
    color: '#10B981',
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
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  modalText: {
    fontSize: 16,
    color: '#202411',
    marginBottom: 4,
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
    marginBottom: 2,
  },
  itemQtd: {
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
  actionsContainer: {
    gap: 12,
    marginBottom: 24,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 12,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
