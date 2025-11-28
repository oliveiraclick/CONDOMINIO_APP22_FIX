import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function BudgetDetailsScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { id } = params;
  
  const [budget, setBudget] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadBudget();
  }, [id]);

  const loadBudget = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/budgets/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setBudget(data);
      }
    } catch (error) {
      console.error('Erro ao carregar orçamento:', error);
    }
  };

  const handleApprove = async (apenasMaoObra: boolean) => {
    const confirmar = window.confirm(
      apenasMaoObra 
        ? 'Aprovar apenas mão de obra? Você deverá comprar os materiais.'
        : 'Aprovar orçamento completo? PINs serão gerados.'
    );

    if (!confirmar) return;

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/budgets/${id}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          apenas_mao_obra: apenasMaoObra,
        }),
      });

      if (response.ok) {
        alert('Orçamento aprovado! PINs foram gerados.');
        router.replace('/morador/home' as any);
      } else {
        const data = await response.json();
        alert('Erro: ' + (data.detail || 'Erro ao aprovar orçamento'));
      }
    } catch (error) {
      alert('Erro ao conectar com o servidor');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    const confirmar = window.confirm('Tem certeza que deseja rejeitar este orçamento?');
    if (!confirmar) return;

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/budgets/${id}/reject`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        alert('Orçamento rejeitado.');
        router.back();
      } else {
        alert('Erro ao rejeitar orçamento');
      }
    } catch (error) {
      alert('Erro ao conectar com o servidor');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (!budget) {
    return (
      <View style={styles.container}>
        <Text>Carregando...</Text>
      </View>
    );
  }

  const totalMateriais = budget.materiais?.reduce((sum: number, mat: any) => 
    sum + (mat.quantidade * mat.preco_unitario), 0
  ) || 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detalhes do Orçamento</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.card}>
          <View style={styles.prestadorInfo}>
            <Ionicons name="person-circle" size={48} color="#202411" />
            <View style={styles.prestadorDetails}>
              <Text style={styles.prestadorName}>{budget.prestador_nome}</Text>
              <Text style={styles.badge}>Prestador de Serviços</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {budget.materiais && budget.materiais.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Materiais</Text>
              {budget.materiais.map((mat: any, index: number) => (
                <View key={index} style={styles.materialRow}>
                  <View style={styles.materialInfo}>
                    <Text style={styles.materialName}>{mat.nome}</Text>
                    <Text style={styles.materialQty}>
                      {mat.quantidade} x R$ {mat.preco_unitario.toFixed(2)}
                    </Text>
                  </View>
                  <Text style={styles.materialTotal}>
                    R$ {(mat.quantidade * mat.preco_unitario).toFixed(2)}
                  </Text>
                </View>
              ))}
              <View style={styles.subtotalRow}>
                <Text style={styles.subtotalLabel}>Subtotal Materiais</Text>
                <Text style={styles.subtotalValue}>R$ {totalMateriais.toFixed(2)}</Text>
              </View>
              <View style={styles.divider} />
            </>
          )}

          <View style={styles.valueRow}>
            <Text style={styles.valueLabel}>Mão de Obra</Text>
            <Text style={styles.valueAmount}>R$ {budget.valor_mao_obra.toFixed(2)}</Text>
          </View>

          <View style={styles.valueRow}>
            <Text style={styles.valueLabel}>Prazo</Text>
            <Text style={styles.valueAmount}>{budget.prazo_dias} dia(s)</Text>
          </View>

          {budget.observacoes && (
            <>
              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>Observações</Text>
              <Text style={styles.observacoes}>{budget.observacoes}</Text>
            </>
          )}

          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Valor Total</Text>
            <Text style={styles.totalValue}>R$ {budget.valor_total.toFixed(2)}</Text>
          </View>

          {budget.alerta_preco_alto && (
            <View style={styles.alertCard}>
              <Ionicons name="warning" size={20} color="#f59e0b" />
              <Text style={styles.alertText}>
                Este orçamento está acima da média. Considere solicitar mais orçamentos.
              </Text>
            </View>
          )}
        </View>

        {budget.status === 'pending' && (
          <View style={styles.actionsContainer}>
            <Text style={styles.actionsTitle}>Escolha uma opção:</Text>
            
            <TouchableOpacity 
              style={[styles.actionButton, styles.approveFullButton]}
              onPress={() => handleApprove(false)}
              disabled={loading}
            >
              <Ionicons name="checkmark-circle" size={24} color="#fff" />
              <View style={styles.actionButtonText}>
                <Text style={styles.actionButtonTitle}>Aprovar Completo</Text>
                <Text style={styles.actionButtonSubtitle}>Materiais + Mão de Obra</Text>
              </View>
            </TouchableOpacity>

            {budget.materiais && budget.materiais.length > 0 && (
              <TouchableOpacity 
                style={[styles.actionButton, styles.approveLaborButton]}
                onPress={() => handleApprove(true)}
                disabled={loading}
              >
                <Ionicons name="build" size={24} color="#fff" />
                <View style={styles.actionButtonText}>
                  <Text style={styles.actionButtonTitle}>Apenas Mão de Obra</Text>
                  <Text style={styles.actionButtonSubtitle}>Você compra os materiais</Text>
                </View>
              </TouchableOpacity>
            )}

            <TouchableOpacity 
              style={[styles.actionButton, styles.rejectButton]}
              onPress={handleReject}
              disabled={loading}
            >
              <Ionicons name="close-circle" size={24} color="#fff" />
              <Text style={styles.rejectButtonText}>Rejeitar Orçamento</Text>
            </TouchableOpacity>
          </View>
        )}

        {budget.status === 'approved' && (
          <View style={styles.statusCard}>
            <Ionicons name="checkmark-circle" size={48} color="#10b981" />
            <Text style={styles.statusTitle}>Orçamento Aprovado</Text>
            <Text style={styles.statusText}>PINs foram gerados para o serviço</Text>
            <TouchableOpacity 
              style={styles.viewPinsButton}
              onPress={() => router.push(`/morador/pins/${budget.service_request_id}` as any)}
            >
              <Text style={styles.viewPinsText}>Ver PINs</Text>
            </TouchableOpacity>
          </View>
        )}

        {budget.status === 'rejected' && (
          <View style={[styles.statusCard, { backgroundColor: '#fee2e2' }]}>
            <Ionicons name="close-circle" size={48} color="#ef4444" />
            <Text style={[styles.statusTitle, { color: '#991b1b' }]}>Orçamento Rejeitado</Text>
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
  card: {
    backgroundColor: '#F9FAFB',
    marginHorizontal: 24,
    marginTop: 16,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  prestadorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
  },
  prestadorDetails: {
    flex: 1,
  },
  prestadorName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  badge: {
    fontSize: 14,
    color: '#6B7280',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 12,
  },
  materialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  materialInfo: {
    flex: 1,
  },
  materialName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#1f2937',
    marginBottom: 2,
  },
  materialQty: {
    fontSize: 13,
    color: '#6b7280',
  },
  materialTotal: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1f2937',
  },
  subtotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
  },
  subtotalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  subtotalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  valueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  valueLabel: {
    fontSize: 15,
    color: '#6b7280',
  },
  valueAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  observacoes: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  totalCard: {
    backgroundColor: '#BEEE02',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
    borderWidth: 2,
    borderColor: '#202411',
  },
  totalLabel: {
    fontSize: 14,
    color: '#202411',
    marginBottom: 4,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#202411',
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  alertText: {
    flex: 1,
    fontSize: 13,
    color: '#92400E',
  },
  actionsContainer: {
    margin: 16,
    marginTop: 0,
  },
  actionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 18,
    borderRadius: 12,
    marginBottom: 12,
  },
  approveFullButton: {
    backgroundColor: '#BEEE02',
  },
  approveLaborButton: {
    backgroundColor: '#D0E08B',
  },
  rejectButton: {
    backgroundColor: '#EF4444',
    justifyContent: 'center',
  },
  actionButtonText: {
    flex: 1,
  },
  actionButtonTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 2,
  },
  actionButtonSubtitle: {
    fontSize: 13,
    color: '#202411',
    opacity: 0.8,
  },
  rejectButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statusCard: {
    backgroundColor: '#BEEE02',
    marginHorizontal: 24,
    marginTop: 0,
    marginBottom: 24,
    padding: 32,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
    marginTop: 16,
    marginBottom: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#202411',
    marginBottom: 16,
  },
  viewPinsButton: {
    backgroundColor: '#202411',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  viewPinsText: {
    color: '#BEEE02',
    fontSize: 16,
    fontWeight: '700',
  },
});