import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function AssinaturaScreen() {
  const router = useRouter();
  const [currentSubscription, setCurrentSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'basico' | 'plus'>('basico');
  const [selectedPeriodo, setSelectedPeriodo] = useState<'mensal' | 'anual'>('mensal');

  useEffect(() => {
    loadCurrentSubscription();
  }, []);

  const loadCurrentSubscription = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/subscriptions/my-subscription`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      
      if (response.ok) {
        const data = await response.json();
        setCurrentSubscription(data);
      }
    } catch (error) {
      console.log('Sem assinatura ativa');
    }
  };

  const handleSubscribe = async () => {
    if (!selectedPlan) {
      Alert.alert('Atenção', 'Por favor, selecione um plano');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const tipoEscolhido = await AsyncStorage.getItem('tipoEscolhido');
      
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/subscriptions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          plano: selectedPlan,
          periodo: selectedPeriodo,
          payment_method: 'mock', // Simular pagamento
        }),
      });

      if (response.ok) {
        // Redirecionar baseado na escolha
        const destino = tipoEscolhido === 'loja' ? '/loja/visualizar' : '/prestador/home';
        
        Alert.alert(
          '✅ Pagamento Confirmado!',
          `Assinatura ${selectedPlan} ativada com sucesso! Bem-vindo ao Service Condos.`,
          [
            {
              text: 'Começar',
              onPress: () => {
                router.replace(destino as any);
              },
            },
          ]
        );
      } else {
        const errorData = await response.json();
        Alert.alert('Erro', errorData.detail || 'Erro ao criar assinatura');
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível conectar ao servidor');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    Alert.alert(
      'Cancelar Assinatura',
      'Tem certeza que deseja cancelar sua assinatura?',
      [
        { text: 'Não', style: 'cancel' },
        {
          text: 'Sim, cancelar',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/subscriptions/cancel`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              if (response.ok) {
                Alert.alert('Sucesso', 'Assinatura cancelada');
                setCurrentSubscription(null);
              }
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível cancelar');
              console.error(error);
            }
          },
        },
      ]
    );
  };

  const getPrice = (plan: string, period: string) => {
    const prices: any = {
      basico: { mensal: 29.90, anual: 299.00 },
      plus: { mensal: 49.90, anual: 499.00 },
    };
    return prices[plan][period];
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Assinatura</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content}>
        {currentSubscription ? (
          <View style={styles.currentPlanCard}>
            <View style={styles.currentPlanHeader}>
              <Ionicons name="checkmark-circle" size={48} color="#10b981" />
              <Text style={styles.currentPlanTitle}>Plano Ativo</Text>
            </View>
            
            <View style={styles.planDetail}>
              <Text style={styles.planDetailLabel}>Plano:</Text>
              <Text style={styles.planDetailValue}>
                {currentSubscription.plano.toUpperCase()} 
                {currentSubscription.plano === 'plus' && ' ⭐'}
              </Text>
            </View>
            
            <View style={styles.planDetail}>
              <Text style={styles.planDetailLabel}>Período:</Text>
              <Text style={styles.planDetailValue}>{currentSubscription.periodo}</Text>
            </View>
            
            <View style={styles.planDetail}>
              <Text style={styles.planDetailLabel}>Valor:</Text>
              <Text style={styles.planDetailValue}>R$ {currentSubscription.valor.toFixed(2)}</Text>
            </View>
            
            <View style={styles.planDetail}>
              <Text style={styles.planDetailLabel}>Status:</Text>
              <View style={[
                styles.statusBadge,
                currentSubscription.status === 'active' ? styles.statusActive : styles.statusPending
              ]}>
                <Text style={styles.statusText}>
                  {currentSubscription.status === 'active' ? 'Ativo' : 'Pendente'}
                </Text>
              </View>
            </View>
            
            <View style={styles.planDetail}>
              <Text style={styles.planDetailLabel}>Vence em:</Text>
              <Text style={styles.planDetailValue}>
                {new Date(currentSubscription.vencimento).toLocaleDateString('pt-BR')}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancelSubscription}
            >
              <Text style={styles.cancelButtonText}>Cancelar Assinatura</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Text style={styles.sectionTitle}>Escolha seu Plano</Text>
            <Text style={styles.sectionSubtitle}>
              Destaque seu perfil e receba mais contatos
            </Text>

            {/* Plano Básico */}
            <TouchableOpacity
              style={[
                styles.planCard,
                selectedPlan === 'basico' && styles.planCardSelected,
              ]}
              onPress={() => setSelectedPlan('basico')}
            >
              <View style={styles.planHeader}>
                <Ionicons name="person" size={32} color="#6b7280" />
                <Text style={styles.planName}>Básico</Text>
                {selectedPlan === 'basico' && (
                  <Ionicons name="checkmark-circle" size={24} color="#2563eb" />
                )}
              </View>
              
              <View style={styles.planFeatures}>
                <View style={styles.feature}>
                  <Ionicons name="checkmark" size={20} color="#10b981" />
                  <Text style={styles.featureText}>Perfil na plataforma</Text>
                </View>
                <View style={styles.feature}>
                  <Ionicons name="checkmark" size={20} color="#10b981" />
                  <Text style={styles.featureText}>Receba contatos</Text>
                </View>
                <View style={styles.feature}>
                  <Ionicons name="checkmark" size={20} color="#10b981" />
                  <Text style={styles.featureText}>Sistema de avaliações</Text>
                </View>
              </View>
            </TouchableOpacity>

            {/* Plano Plus */}
            <TouchableOpacity
              style={[
                styles.planCard,
                styles.planCardPlus,
                selectedPlan === 'plus' && styles.planCardSelected,
              ]}
              onPress={() => setSelectedPlan('plus')}
            >
              <View style={styles.plusBadgeTop}>
                <Ionicons name="star" size={16} color="#f59e0b" />
                <Text style={styles.plusBadgeText}>RECOMENDADO</Text>
              </View>
              
              <View style={styles.planHeader}>
                <Ionicons name="star" size={32} color="#f59e0b" />
                <Text style={styles.planName}>Plus ⭐</Text>
                {selectedPlan === 'plus' && (
                  <Ionicons name="checkmark-circle" size={24} color="#2563eb" />
                )}
              </View>
              
              <View style={styles.planFeatures}>
                <View style={styles.feature}>
                  <Ionicons name="checkmark" size={20} color="#10b981" />
                  <Text style={styles.featureText}>Tudo do Básico +</Text>
                </View>
                <View style={styles.feature}>
                  <Ionicons name="star" size={20} color="#f59e0b" />
                  <Text style={[styles.featureText, styles.featureTextBold]}>
                    Destaque nos resultados
                  </Text>
                </View>
                <View style={styles.feature}>
                  <Ionicons name="star" size={20} color="#f59e0b" />
                  <Text style={[styles.featureText, styles.featureTextBold]}>
                    Badge PLUS no perfil
                  </Text>
                </View>
                <View style={styles.feature}>
                  <Ionicons name="star" size={20} color="#f59e0b" />
                  <Text style={[styles.featureText, styles.featureTextBold]}>
                    Prioridade no suporte
                  </Text>
                </View>
              </View>
            </TouchableOpacity>

            {/* Período */}
            <Text style={styles.sectionTitle}>Período de Pagamento</Text>
            <View style={styles.periodoContainer}>
              <TouchableOpacity
                style={[
                  styles.periodoButton,
                  selectedPeriodo === 'mensal' && styles.periodoButtonSelected,
                ]}
                onPress={() => setSelectedPeriodo('mensal')}
              >
                <Text style={[
                  styles.periodoButtonText,
                  selectedPeriodo === 'mensal' && styles.periodoButtonTextSelected,
                ]}>
                  Mensal
                </Text>
                <Text style={styles.periodoPrice}>
                  R$ {getPrice(selectedPlan, 'mensal').toFixed(2)}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.periodoButton,
                  selectedPeriodo === 'anual' && styles.periodoButtonSelected,
                ]}
                onPress={() => setSelectedPeriodo('anual')}
              >
                <View style={styles.saveBadge}>
                  <Text style={styles.saveBadgeText}>Economize 17%</Text>
                </View>
                <Text style={[
                  styles.periodoButtonText,
                  selectedPeriodo === 'anual' && styles.periodoButtonTextSelected,
                ]}>
                  Anual
                </Text>
                <Text style={styles.periodoPrice}>
                  R$ {getPrice(selectedPlan, 'anual').toFixed(2)}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.subscribeButton, loading && styles.subscribeButtonDisabled]}
              onPress={handleSubscribe}
              disabled={loading}
            >
              <Ionicons name="card" size={24} color="#fff" />
              <Text style={styles.subscribeButtonText}>
                {loading ? 'Processando...' : 'Assinar Agora'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.disclaimer}>
              * Ao clicar em "Assinar Agora", você será redirecionado para o gateway de pagamento seguro.
              Em ambiente de desenvolvimento, o pagamento é simulado.
            </Text>
          </>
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
    padding: 24,
  },
  currentPlanCard: {
    backgroundColor: '#BEEE02',
    padding: 24,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  currentPlanHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  currentPlanTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#202411',
    marginTop: 12,
  },
  planDetail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#202411',
    opacity: 0.3,
  },
  planDetailLabel: {
    fontSize: 16,
    color: '#202411',
    fontWeight: '600',
  },
  planDetailValue: {
    fontSize: 16,
    color: '#202411',
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: '#202411',
  },
  statusPending: {
    backgroundColor: '#D0E08B',
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  cancelButton: {
    marginTop: 24,
    paddingVertical: 16,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 24,
  },
  planCard: {
    backgroundColor: '#F9FAFB',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    position: 'relative',
  },
  planCardPlus: {
    borderColor: '#BEEE02',
  },
  planCardSelected: {
    borderColor: '#BEEE02',
    backgroundColor: '#BEEE02',
  },
  plusBadgeTop: {
    position: 'absolute',
    top: -12,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#BEEE02',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  plusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#202411',
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  planName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#202411',
    flex: 1,
  },
  planFeatures: {
    gap: 12,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureText: {
    fontSize: 15,
    color: '#202411',
  },
  featureTextBold: {
    fontWeight: '600',
    color: '#202411',
  },
  periodoContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  periodoButton: {
    flex: 1,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    position: 'relative',
  },
  periodoButtonSelected: {
    borderColor: '#BEEE02',
    backgroundColor: '#BEEE02',
  },
  periodoButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 8,
  },
  periodoButtonTextSelected: {
    color: '#202411',
  },
  periodoPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
  },
  saveBadge: {
    position: 'absolute',
    top: -10,
    right: 10,
    backgroundColor: '#202411',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  saveBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  subscribeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#BEEE02',
    paddingVertical: 18,
    borderRadius: 12,
    marginBottom: 16,
  },
  subscribeButtonDisabled: {
    opacity: 0.6,
  },
  subscribeButtonText: {
    color: '#202411',
    fontSize: 18,
    fontWeight: '700',
  },
  disclaimer: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
