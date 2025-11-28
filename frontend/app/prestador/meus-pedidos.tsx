import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const STATUS_LABELS: any = {
  pendente: { label: '🟡 Pendente', color: '#F59E0B' },
  aceito: { label: '🟢 Aceito', color: '#10B981' },
  em_preparacao: { label: '🔵 Em Preparação', color: '#3B82F6' },
  enviado: { label: '🟣 Enviado', color: '#8B5CF6' },
  entregue: { label: '✅ Entregue', color: '#059669' },
  cancelado: { label: '❌ Cancelado', color: '#EF4444' },
};

interface Pedido {
  id: string;
  morador_nome: string;
  items: any[];
  total: number;
  status: string;
  observacoes?: string;
  created_at: string;
}

export default function MeusPedidosScreen() {
  const router = useRouter();
  const [carrinhoAtivo, setCarrinhoAtivo] = useState(false);
  const [atualizadorAtivo, setAtualizadorAtivo] = useState(false);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadConfiguracoes();
    loadPedidos();
  }, []);

  const loadConfiguracoes = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        setCarrinhoAtivo(user.carrinho_ativo || false);
        setAtualizadorAtivo(user.atualizador_status_ativo || false);
      }
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
    }
  };

  const loadPedidos = async () => {
    try {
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

  const handleToggleCarrinho = async (value: boolean) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/prestadores/toggle-carrinho`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setCarrinhoAtivo(data.carrinho_ativo);
        
        // Atualizar AsyncStorage
        const userData = await AsyncStorage.getItem('user');
        if (userData) {
          const user = JSON.parse(userData);
          user.carrinho_ativo = data.carrinho_ativo;
          await AsyncStorage.setItem('user', JSON.stringify(user));
        }

        Alert.alert(
          'Sucesso',
          data.carrinho_ativo 
            ? 'Carrinho ativado! Clientes podem fazer pedidos.' 
            : 'Carrinho desativado.'
        );
      }
    } catch (error) {
      console.error('Erro ao toggle carrinho:', error);
      setCarrinhoAtivo(!value);
    }
  };

  const handleToggleAtualizador = async (value: boolean) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/prestadores/toggle-atualizador-status`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setAtualizadorAtivo(data.atualizador_status_ativo);
        
        // Atualizar AsyncStorage
        const userData = await AsyncStorage.getItem('user');
        if (userData) {
          const user = JSON.parse(userData);
          user.atualizador_status_ativo = data.atualizador_status_ativo;
          await AsyncStorage.setItem('user', JSON.stringify(user));
        }

        Alert.alert(
          'Sucesso',
          data.atualizador_status_ativo 
            ? 'Atualizador ativado! Você pode mudar status dos pedidos.' 
            : 'Atualizador desativado.'
        );
      }
    } catch (error) {
      console.error('Erro ao toggle atualizador:', error);
      setAtualizadorAtivo(!value);
    }
  };

  const handleUpdateStatus = async (pedidoId: string, novoStatus: string) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/pedidos/${pedidoId}/status?status=${novoStatus}`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        await loadPedidos();
        Alert.alert('Sucesso', 'Status atualizado!');
      } else {
        const error = await response.json();
        Alert.alert('Erro', error.detail || 'Não foi possível atualizar');
      }
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      Alert.alert('Erro', 'Não foi possível atualizar o status');
    }
  };

  const formatData = (data: string) => {
    const date = new Date(data);
    return date.toLocaleDateString('pt-BR') + ' ' + date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.title}>Meus Pedidos</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Configurações */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Configurações</Text>

          {/* Toggle Carrinho */}
          <View style={styles.toggleContainer}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleLabel}>Ativar Carrinho de Pedido</Text>
              <Text style={styles.toggleHint}>
                Clientes poderão escolher seus produtos e fazer pedidos
              </Text>
            </View>
            <Switch
              value={carrinhoAtivo}
              onValueChange={handleToggleCarrinho}
              trackColor={{ false: '#D1D5DB', true: '#BEEE02' }}
              thumbColor={carrinhoAtivo ? '#202411' : '#F3F4F6'}
            />
          </View>

          {/* Toggle Atualizador Status */}
          <View style={styles.toggleContainer}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleLabel}>Ativar Atualizador de Status</Text>
              <Text style={styles.toggleHint}>
                Você poderá mudar os status dos pedidos
              </Text>
            </View>
            <Switch
              value={atualizadorAtivo}
              onValueChange={handleToggleAtualizador}
              trackColor={{ false: '#D1D5DB', true: '#BEEE02' }}
              thumbColor={atualizadorAtivo ? '#202411' : '#F3F4F6'}
            />
          </View>
        </View>

        {/* Lista de Pedidos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pedidos Recebidos</Text>

          {loading ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>Carregando...</Text>
            </View>
          ) : pedidos.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="cart-outline" size={64} color="#9CA3AF" />
              <Text style={styles.emptyStateText}>Nenhum pedido ainda</Text>
              <Text style={styles.emptyStateHint}>
                {carrinhoAtivo 
                  ? 'Aguarde os clientes fazerem pedidos' 
                  : 'Ative o carrinho para receber pedidos'}
              </Text>
            </View>
          ) : (
            pedidos.map((pedido) => (
              <View key={pedido.id} style={styles.pedidoCard}>
                <View style={styles.pedidoHeader}>
                  <View>
                    <Text style={styles.pedidoCliente}>👤 {pedido.morador_nome}</Text>
                    <Text style={styles.pedidoData}>{formatData(pedido.created_at)}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: STATUS_LABELS[pedido.status]?.color + '20' }]}>
                    <Text style={[styles.statusText, { color: STATUS_LABELS[pedido.status]?.color }]}>
                      {STATUS_LABELS[pedido.status]?.label || pedido.status}
                    </Text>
                  </View>
                </View>

                {/* Itens */}
                <View style={styles.pedidoItens}>
                  {pedido.items.map((item: any, index: number) => (
                    <View key={index} style={styles.itemRow}>
                      <Text style={styles.itemNome}>{item.quantidade}x {item.produto_nome}</Text>
                      <Text style={styles.itemPreco}>R$ {item.subtotal.toFixed(2)}</Text>
                    </View>
                  ))}
                </View>

                {/* Total */}
                <View style={styles.pedidoTotal}>
                  <Text style={styles.totalLabel}>Total:</Text>
                  <Text style={styles.totalValue}>R$ {pedido.total.toFixed(2)}</Text>
                </View>

                {/* Observações */}
                {pedido.observacoes && (
                  <View style={styles.observacoes}>
                    <Text style={styles.observacoesLabel}>Observações:</Text>
                    <Text style={styles.observacoesText}>{pedido.observacoes}</Text>
                  </View>
                )}

                {/* Atualizar Status */}
                {atualizadorAtivo && (
                  <View style={styles.statusSelector}>
                    <Text style={styles.statusSelectorLabel}>Atualizar Status:</Text>
                    <View style={styles.pickerContainer}>
                      <Picker
                        selectedValue={pedido.status}
                        onValueChange={(value) => handleUpdateStatus(pedido.id, value)}
                        style={styles.picker}
                      >
                        <Picker.Item label="🟡 Pendente" value="pendente" />
                        <Picker.Item label="🟢 Aceito" value="aceito" />
                        <Picker.Item label="🔵 Em Preparação" value="em_preparacao" />
                        <Picker.Item label="🟣 Enviado" value="enviado" />
                        <Picker.Item label="✅ Entregue" value="entregue" />
                        <Picker.Item label="❌ Cancelado" value="cancelado" />
                      </Picker>
                    </View>
                  </View>
                )}
              </View>
            ))
          )}
        </View>

        <View style={{ height: 100 }} />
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
    paddingBottom: 24,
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
  content: {
    flex: 1,
  },
  section: {
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 16,
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  toggleInfo: {
    flex: 1,
    marginRight: 16,
  },
  toggleLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#202411',
    marginBottom: 4,
  },
  toggleHint: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
  },
  emptyStateHint: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
    textAlign: 'center',
  },
  pedidoCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pedidoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  pedidoCliente: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  pedidoData: {
    fontSize: 12,
    color: '#6B7280',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  pedidoItens: {
    marginBottom: 12,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  itemNome: {
    fontSize: 14,
    color: '#202411',
    flex: 1,
  },
  itemPreco: {
    fontSize: 14,
    fontWeight: '600',
    color: '#202411',
  },
  pedidoTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    marginBottom: 12,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
  observacoes: {
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  observacoesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
    marginBottom: 4,
  },
  observacoesText: {
    fontSize: 13,
    color: '#78350F',
    lineHeight: 18,
  },
  statusSelector: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statusSelectorLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#202411',
    marginBottom: 8,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
});
