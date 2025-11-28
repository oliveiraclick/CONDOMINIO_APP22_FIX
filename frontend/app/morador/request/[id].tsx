import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, RefreshControl, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Budget {
  id: string;
  prestador_nome: string;
  valor_mao_obra: number;
  materiais: any[];
  valor_total: number;
  status: string;
  observacoes?: string;
  prazo_dias: number;
  alerta_preco_alto: boolean;
}

export default function RequestDetailsScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { id } = params;
  
  const [request, setRequest] = useState<any>(null);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [pins, setPins] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadRequestDetails();
    loadBudgets();
    if (request?.status === 'approved' || request?.status === 'in_progress' || request?.status === 'completed') {
      loadPins();
    }
  }, [id]);

  const loadRequestDetails = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/service-requests/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setRequest(data);
      }
    } catch (error) {
      console.error('Erro ao carregar detalhes:', error);
    }
  };

  const loadBudgets = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/budgets/service-request/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setBudgets(data);
      }
    } catch (error) {
      console.error('Erro ao carregar orçamentos:', error);
    }
  };

  const loadPins = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/pins/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setPins(data);
      }
    } catch (error) {
      console.error('Erro ao carregar PINs:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRequestDetails();
    await loadBudgets();
    setRefreshing(false);
  };

  const handleDelete = async () => {
    if (budgets.length > 0) {
      alert('Não é possível excluir uma solicitação que já tem orçamentos.');
      return;
    }

    const confirmar = window.confirm('Tem certeza que deseja excluir esta solicitação?');
    if (!confirmar) return;

    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/service-requests/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        router.replace('/morador/home' as any);
      } else {
        const data = await response.json();
        alert('Erro: ' + (data.detail || 'Não foi possível excluir'));
      }
    } catch (error) {
      alert('Erro ao conectar com o servidor');
      console.error(error);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: any = {
      pending: '#f59e0b',
      budgeted: '#3b82f6',
      approved: '#10b981',
      in_progress: '#8b5cf6',
      completed: '#059669',
      cancelled: '#ef4444',
    };
    return colors[status] || '#6b7280';
  };

  const getStatusText = (status: string) => {
    const texts: any = {
      pending: 'Aguardando Orçamentos',
      budgeted: 'Orçamento Recebido',
      approved: 'Aprovado - Aguardando Execução',
      in_progress: 'Em Andamento',
      completed: 'Concluído',
      cancelled: 'Cancelado',
    };
    return texts[status] || status;
  };

  if (!request) {
    return (
      <View style={styles.container}>
        <Text>Carregando...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1f2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detalhes da Solicitação</Text>
        {budgets.length === 0 && (
          <TouchableOpacity onPress={handleDelete} style={styles.deleteButton}>
            <Ionicons name="trash-outline" size={24} color="#ef4444" />
          </TouchableOpacity>
        )}
        {budgets.length > 0 && <View style={{ width: 40 }} />}
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Status Card */}
        <View style={[styles.statusCard, { backgroundColor: getStatusColor(request.status) }]}>
          <Ionicons name="information-circle" size={32} color="#fff" />
          <Text style={styles.statusText}>{getStatusText(request.status)}</Text>
        </View>

        {/* Request Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Informações</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Categoria:</Text>
            <Text style={styles.infoValue}>{request.categoria}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Data:</Text>
            <Text style={styles.infoValue}>
              {new Date(request.created_at).toLocaleDateString('pt-BR')}
            </Text>
          </View>
          {request.urgente && (
            <View style={styles.urgentBadge}>
              <Ionicons name="flash" size={16} color="#ef4444" />
              <Text style={styles.urgentText}>URGENTE</Text>
            </View>
          )}
          <View style={styles.divider} />
          <Text style={styles.infoLabel}>Descrição:</Text>
          <Text style={styles.description}>{request.descricao}</Text>
        </View>

        {/* Fotos */}
        {request.fotos && request.fotos.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Fotos do Problema</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.photosContainer}>
                {request.fotos.map((foto: string, index: number) => (
                  <Image key={index} source={{ uri: foto }} style={styles.photo} />
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* PINs (se aprovado) */}
        {pins && (request.status === 'approved' || request.status === 'in_progress') && (
          <TouchableOpacity
            style={styles.pinsCard}
            onPress={() => router.push(`/morador/pins/${id}` as any)}
          >
            <View style={styles.pinsLeft}>
              <Ionicons name="key" size={32} color="#2563eb" />
              <View>
                <Text style={styles.pinsTitle}>PINs de Segurança</Text>
                <Text style={styles.pinsSubtitle}>Toque para visualizar</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#2563eb" />
          </TouchableOpacity>
        )}

        {/* Orçamentos */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Orçamentos Recebidos ({budgets.length})
          </Text>
          {budgets.length === 0 ? (
            <Text style={styles.emptyText}>Nenhum orçamento recebido ainda</Text>
          ) : (
            budgets.map((budget) => (
              <TouchableOpacity
                key={budget.id}
                style={styles.budgetItem}
                onPress={() => router.push(`/morador/budget/${budget.id}` as any)}
              >
                <View style={styles.budgetHeader}>
                  <Text style={styles.budgetPrestador}>{budget.prestador_nome}</Text>
                  {budget.alerta_preco_alto && (
                    <View style={styles.alertBadge}>
                      <Ionicons name="warning" size={14} color="#f59e0b" />
                      <Text style={styles.alertText}>Preço Alto</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.budgetValue}>
                  R$ {budget.valor_total.toFixed(2)}
                </Text>
                <Text style={styles.budgetPrazo}>Prazo: {budget.prazo_dias} dias</Text>
                <View style={styles.budgetStatus}>
                  <Text style={[
                    styles.budgetStatusText,
                    { color: budget.status === 'approved' ? '#10b981' : '#6b7280' }
                  ]}>
                    {budget.status === 'pending' ? 'Pendente' : budget.status === 'approved' ? 'Aprovado' : 'Rejeitado'}
                  </Text>
                  <Ionicons name="chevron-forward" size={20} color="#6b7280" />
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Avaliar (se concluído) */}
        {request.status === 'completed' && (
          <TouchableOpacity
            style={styles.ratingButton}
            onPress={() => router.push(`/morador/rate/${id}` as any)}
          >
            <Ionicons name="star" size={24} color="#fff" />
            <Text style={styles.ratingButtonText}>Avaliar Serviço</Text>
          </TouchableOpacity>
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
    padding: 16,
    paddingTop: 60,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    gap: 12,
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  infoValue: {
    fontSize: 14,
    color: '#1f2937',
  },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginTop: 8,
    gap: 4,
  },
  urgentText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#ef4444',
  },
  divider: {
    height: 1,
    backgroundColor: '#e5e7eb',
    marginVertical: 12,
  },
  description: {
    fontSize: 14,
    color: '#1f2937',
    lineHeight: 20,
    marginTop: 4,
  },
  photosContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 8,
  },
  pinsCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#2563eb',
  },
  pinsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pinsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  pinsSubtitle: {
    fontSize: 12,
    color: '#6b7280',
  },
  budgetItem: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginBottom: 12,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  budgetPrestador: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  alertBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  alertText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#f59e0b',
  },
  budgetValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#10b981',
    marginBottom: 4,
  },
  budgetPrazo: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 8,
  },
  budgetStatus: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  budgetStatusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    paddingVertical: 24,
  },
  ratingButton: {
    flexDirection: 'row',
    backgroundColor: '#f59e0b',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  ratingButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
});