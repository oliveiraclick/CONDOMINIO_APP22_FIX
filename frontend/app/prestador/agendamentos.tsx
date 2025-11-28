import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const STATUS_CONFIG: any = {
  pendente: { label: '🟡 Pendente', color: '#F59E0B', bgColor: '#FEF3C7' },
  confirmado: { label: '🟢 Confirmado', color: '#10B981', bgColor: '#D1FAE5' },
  concluido: { label: '✅ Concluído', color: '#059669', bgColor: '#A7F3D0' },
  cancelado: { label: '❌ Cancelado', color: '#EF4444', bgColor: '#FEE2E2' },
};

interface Agendamento {
  id: string;
  morador_nome: string;
  servico_titulo: string;
  data: string;
  horario: string;
  endereco: string;
  status: string;
  observacoes?: string;
  created_at: string;
}

export default function AgendamentosScreen() {
  const router = useRouter();
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [filtroStatus, setFiltroStatus] = useState<string>('todos');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAgendamentos();
  }, []);

  const loadAgendamentos = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      // Carregar pendentes e confirmados
      const [pendentes, confirmados, concluidos] = await Promise.all([
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/agendamentos/prestador?status=pendente`, {
          headers: { 'Authorization': `Bearer ${token}` },
        }).then(r => r.ok ? r.json() : []),
        
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/agendamentos/prestador?status=confirmado`, {
          headers: { 'Authorization': `Bearer ${token}` },
        }).then(r => r.ok ? r.json() : []),
        
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/agendamentos/prestador?status=concluido`, {
          headers: { 'Authorization': `Bearer ${token}` },
        }).then(r => r.ok ? r.json() : []),
      ]);

      const todos = [...pendentes, ...confirmados, ...concluidos].sort((a, b) => {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });

      setAgendamentos(todos);
    } catch (error) {
      console.error('Erro ao carregar agendamentos:', error);
      Alert.alert('Erro', 'Não foi possível carregar os agendamentos');
    } finally {
      setLoading(false);
    }
  };

  const handleAceitar = (agendamentoId: string) => {
    Alert.alert(
      'Aceitar Agendamento',
      'Confirmar este agendamento?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/agendamentos/${agendamentoId}`, {
                method: 'PATCH',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ status: 'confirmado' }),
              });

              if (response.ok) {
                await loadAgendamentos();
                Alert.alert('Sucesso', 'Agendamento confirmado!');
              } else {
                const error = await response.json();
                Alert.alert('Erro', error.detail || 'Não foi possível confirmar');
              }
            } catch (error) {
              console.error('Erro ao aceitar:', error);
              Alert.alert('Erro', 'Não foi possível confirmar o agendamento');
            }
          },
        },
      ]
    );
  };

  const handleRejeitar = (agendamentoId: string) => {
    Alert.alert(
      'Rejeitar Agendamento',
      'Tem certeza que deseja cancelar este agendamento?',
      [
        { text: 'Não', style: 'cancel' },
        {
          text: 'Sim, Cancelar',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/agendamentos/${agendamentoId}`, {
                method: 'PATCH',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ status: 'cancelado' }),
              });

              if (response.ok) {
                await loadAgendamentos();
                Alert.alert('Agendamento Cancelado', 'O agendamento foi cancelado.');
              } else {
                const error = await response.json();
                Alert.alert('Erro', error.detail || 'Não foi possível cancelar');
              }
            } catch (error) {
              console.error('Erro ao rejeitar:', error);
              Alert.alert('Erro', 'Não foi possível cancelar o agendamento');
            }
          },
        },
      ]
    );
  };

  const handleConcluir = (agendamentoId: string) => {
    Alert.alert(
      'Concluir Agendamento',
      'Marcar este agendamento como concluído?',
      [
        { text: 'Não', style: 'cancel' },
        {
          text: 'Sim, Concluir',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/agendamentos/${agendamentoId}`, {
                method: 'PATCH',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ status: 'concluido' }),
              });

              if (response.ok) {
                await loadAgendamentos();
                Alert.alert('Sucesso', 'Agendamento marcado como concluído!');
              } else {
                const error = await response.json();
                Alert.alert('Erro', error.detail || 'Não foi possível concluir');
              }
            } catch (error) {
              console.error('Erro ao concluir:', error);
              Alert.alert('Erro', 'Não foi possível concluir o agendamento');
            }
          },
        },
      ]
    );
  };

  const formatData = (data: string) => {
    const [ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}`;
  };

  const agendamentosFiltrados = filtroStatus === 'todos' 
    ? agendamentos 
    : agendamentos.filter(a => a.status === filtroStatus);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.title}>Agendamentos</Text>
        <TouchableOpacity onPress={loadAgendamentos} style={styles.refreshButton}>
          <Ionicons name="refresh" size={24} color="#202411" />
        </TouchableOpacity>
      </View>

      {/* Filtros */}
      <View style={styles.filtrosContainer}>
        <TouchableOpacity
          style={[styles.filtroChip, filtroStatus === 'todos' && styles.filtroChipActive]}
          onPress={() => setFiltroStatus('todos')}
        >
          <Text style={[styles.filtroText, filtroStatus === 'todos' && styles.filtroTextActive]}>
            Todos
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filtroChip, filtroStatus === 'pendente' && styles.filtroChipActive]}
          onPress={() => setFiltroStatus('pendente')}
        >
          <Text style={[styles.filtroText, filtroStatus === 'pendente' && styles.filtroTextActive]}>
            🟡 Pend.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filtroChip, filtroStatus === 'confirmado' && styles.filtroChipActive]}
          onPress={() => setFiltroStatus('confirmado')}
        >
          <Text style={[styles.filtroText, filtroStatus === 'confirmado' && styles.filtroTextActive]}>
            🟢 Conf.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filtroChip, filtroStatus === 'concluido' && styles.filtroChipActive]}
          onPress={() => setFiltroStatus('concluido')}
        >
          <Text style={[styles.filtroText, filtroStatus === 'concluido' && styles.filtroTextActive]}>
            ✅ Concl.
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>Carregando...</Text>
          </View>
        ) : agendamentosFiltrados.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={64} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>Nenhum agendamento</Text>
            <Text style={styles.emptyStateHint}>
              {filtroStatus === 'todos' 
                ? 'Aguarde clientes agendarem seus serviços' 
                : `Nenhum agendamento ${filtroStatus}`}
            </Text>
          </View>
        ) : (
          agendamentosFiltrados.map((agendamento) => {
            const statusInfo = STATUS_CONFIG[agendamento.status] || STATUS_CONFIG.pendente;
            
            return (
              <View key={agendamento.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <Text style={styles.clienteNome}>👤 {agendamento.morador_nome}</Text>
                    <Text style={styles.servicoTitulo}>{agendamento.servico_titulo}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: statusInfo.bgColor }]}>
                    <Text style={[styles.statusText, { color: statusInfo.color }]}>
                      {statusInfo.label}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.infoRow}>
                    <Ionicons name="calendar" size={16} color="#6B7280" />
                    <Text style={styles.infoText}>{formatData(agendamento.data)}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons name="time" size={16} color="#6B7280" />
                    <Text style={styles.infoText}>{agendamento.horario}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons name="location" size={16} color="#6B7280" />
                    <Text style={styles.infoText}>{agendamento.endereco}</Text>
                  </View>

                  {agendamento.observacoes && (
                    <View style={styles.observacoes}>
                      <Text style={styles.observacoesLabel}>Observações:</Text>
                      <Text style={styles.observacoesText}>{agendamento.observacoes}</Text>
                    </View>
                  )}
                </View>

                {/* Ações */}
                {agendamento.status === 'pendente' && (
                  <View style={styles.cardActions}>
                    <TouchableOpacity 
                      style={[styles.actionButton, styles.rejectButton]}
                      onPress={() => handleRejeitar(agendamento.id)}
                    >
                      <Ionicons name="close-circle" size={18} color="#EF4444" />
                      <Text style={[styles.actionButtonText, { color: '#EF4444' }]}>Rejeitar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.actionButton, styles.acceptButton]}
                      onPress={() => handleAceitar(agendamento.id)}
                    >
                      <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                      <Text style={[styles.actionButtonText, { color: '#FFFFFF' }]}>Aceitar</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {agendamento.status === 'confirmado' && (
                  <View style={styles.cardActions}>
                    <TouchableOpacity 
                      style={[styles.actionButton, styles.rejectButton]}
                      onPress={() => handleRejeitar(agendamento.id)}
                    >
                      <Ionicons name="close-circle" size={18} color="#EF4444" />
                      <Text style={[styles.actionButtonText, { color: '#EF4444' }]}>Cancelar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.actionButton, styles.concludeButton]}
                      onPress={() => handleConcluir(agendamento.id)}
                    >
                      <Ionicons name="checkmark-done" size={18} color="#FFFFFF" />
                      <Text style={[styles.actionButtonText, { color: '#FFFFFF' }]}>Concluir</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })
        )}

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
  refreshButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  filtrosContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filtroChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filtroChipActive: {
    backgroundColor: '#BEEE02',
  },
  filtroText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  filtroTextActive: {
    color: '#202411',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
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
  card: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  cardHeaderLeft: {
    flex: 1,
  },
  clienteNome: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  servicoTitulo: {
    fontSize: 14,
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
  cardBody: {
    marginBottom: 16,
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#202411',
  },
  observacoes: {
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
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
  cardActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 8,
  },
  rejectButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  acceptButton: {
    backgroundColor: '#10B981',
  },
  concludeButton: {
    backgroundColor: '#059669',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
