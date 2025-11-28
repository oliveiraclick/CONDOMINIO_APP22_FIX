import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Modal, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const PLANOS = {
  prestador: {
    nome: 'Prestador de Serviços',
    preco: 29.90,
  },
  loja: {
    nome: 'Loja',
    preco: 49.90,
  }
};

export default function AssinaturaScreen() {
  const router = useRouter();
  const [selectedType, setSelectedType] = useState<'prestador' | 'loja' | null>(null);
  const [showStripeModal, setShowStripeModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSelectType = (type: 'prestador' | 'loja') => {
    setSelectedType(type);
  };

  const getSelectedPrice = () => {
    return selectedType ? PLANOS[selectedType].preco : 0;
  };

  const handlePagar = () => {
    if (!selectedType) {
      Alert.alert('Atenção', 'Por favor, selecione uma opção');
      return;
    }
    // Abrir modal do Stripe
    setShowStripeModal(true);
  };

  const handleConfirmPayment = async () => {
    setLoading(true);
    try {
      console.log('💳 Iniciando processamento do pagamento...');
      console.log('📦 Plano selecionado:', selectedType);
      
      // Salvar escolha no AsyncStorage
      await AsyncStorage.setItem('tipoEscolhido', selectedType!);
      console.log('✅ Plano salvo no AsyncStorage');
      
      // Simular delay de processamento
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setShowStripeModal(false);
      console.log('🚀 Redirecionando para /prestador/home...');
      
      // Redirecionar imediatamente
      router.replace('/prestador/home');
      
      // Mostrar mensagem de sucesso após redirecionar
      setTimeout(() => {
        Alert.alert(
          '✅ Pagamento Confirmado!',
          `Seu plano ${selectedType === 'prestador' ? 'Prestador de Serviços' : 'Loja'} foi ativado com sucesso!`
        );
      }, 500);
      
    } catch (error) {
      console.error('❌ Erro no pagamento:', error);
      Alert.alert('Erro', 'Não foi possível processar o pagamento. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons name="card" size={48} color="#202411" />
          </View>
          <Text style={styles.title}>Escolha seu Plano</Text>
          <Text style={styles.subtitle}>
            Selecione como você deseja atuar e ative sua assinatura
          </Text>
        </View>

        {/* Options */}
        <View style={styles.optionsContainer}>
          {/* Prestador de Serviços */}
          <TouchableOpacity
            style={[
              styles.optionCard,
              selectedType === 'prestador' && styles.optionCardSelected
            ]}
            onPress={() => handleSelectType('prestador')}
          >
            <View style={styles.optionHeader}>
              <View style={styles.optionIcon}>
                <Ionicons 
                  name="construct" 
                  size={40} 
                  color={selectedType === 'prestador' ? '#202411' : '#6B7280'} 
                />
              </View>
              {selectedType === 'prestador' && (
                <View style={styles.checkBadge}>
                  <Ionicons name="checkmark-circle" size={28} color="#BEEE02" />
                </View>
              )}
            </View>
            
            <Text style={[
              styles.optionTitle,
              selectedType === 'prestador' && styles.optionTitleSelected
            ]}>
              Plano Básico
            </Text>
            
            <View style={styles.priceContainer}>
              <Text style={styles.priceValue}>R$ 29,90</Text>
              <Text style={styles.pricePeriod}>/mês</Text>
            </View>
            
            <Text style={styles.optionDescription}>
             Tenha seu cartão de visita digital dentro do condomínio e comece a ser encontrado pelos moradores.
            </Text>

            <View style={styles.featuresList}>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={20} color="#BEEE02" />
                <Text style={styles.featureText}>Perfil profissional completo</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={20} color="#BEEE02" />
                <Text style={styles.featureText}>Cadastre suas ofertas (serviços ou produtos)</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={20} color="#BEEE02" />
                <Text style={styles.featureText}>Galeria de Fotos e Publicações</Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* Loja */}
          <TouchableOpacity
            style={[
              styles.optionCard,
              selectedType === 'loja' && styles.optionCardSelected
            ]}
            onPress={() => handleSelectType('loja')}
          >
            <View style={styles.optionHeader}>
              <View style={styles.optionIcon}>
                <Ionicons 
                  name="storefront" 
                  size={40} 
                  color={selectedType === 'loja' ? '#202411' : '#6B7280'} 
                />
              </View>
              {selectedType === 'loja' && (
                <View style={styles.checkBadge}>
                  <Ionicons name="checkmark-circle" size={28} color="#BEEE02" />
                </View>
              )}
            </View>
            
            <Text style={[
              styles.optionTitle,
              selectedType === 'loja' && styles.optionTitleSelected
            ]}>
              Plano PRO
            </Text>
            
            <View style={styles.priceContainer}>
              <Text style={styles.priceValue}>R$ 49,90</Text>
              <Text style={styles.pricePeriod}>/mês</Text>
            </View>
            
            <Text style={styles.optionDescription}>
              Tudo do Básico + agenda e pedidos para organizar seu dia a dia.
            </Text>

            <View style={styles.featuresList}>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={20} color="#BEEE02" />
                <Text style={styles.featureText}>Agenda de serviços para agendamentos</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={20} color="#BEEE02" />
                <Text style={styles.featureText}>Catálogo de produtos com pedidos pelo app (sem pagamento)</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={20} color="#BEEE02" />
                <Text style={styles.featureText}>Dashboard com visão de desempenho</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Footer Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.payButton,
            !selectedType && styles.payButtonDisabled
          ]}
          onPress={handlePagar}
          disabled={!selectedType || loading}
        >
          <Ionicons name="card-outline" size={24} color="#202411" />
          <Text style={styles.payButtonText}>
            {loading ? 'Processando...' : 'Pagar com Stripe'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Stripe Modal */}
      <Modal
        visible={showStripeModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowStripeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity 
              style={styles.modalClose}
              onPress={() => setShowStripeModal(false)}
            >
              <Ionicons name="close" size={28} color="#202411" />
            </TouchableOpacity>

            <View style={styles.modalHeader}>
              <Ionicons name="card" size={64} color="#BEEE02" />
              <Text style={styles.modalTitle}>Pagamento Seguro</Text>
              <Text style={styles.modalSubtitle}>Processado pelo Stripe</Text>
            </View>

            <View style={styles.paymentSummary}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Plano:</Text>
                <Text style={styles.summaryValue}>
                  {selectedType === 'prestador' ? 'Prestador de Serviços' : 'Loja'}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Valor:</Text>
                <Text style={styles.summaryValue}>R$ {getSelectedPrice().toFixed(2)}/mês</Text>
              </View>
              <View style={[styles.summaryRow, styles.summaryTotal]}>
                <Text style={styles.summaryTotalLabel}>Total:</Text>
                <Text style={styles.summaryTotalValue}>R$ {getSelectedPrice().toFixed(2)}</Text>
              </View>
            </View>

            <View style={styles.stripeInfo}>
              <Ionicons name="shield-checkmark" size={24} color="#BEEE02" />
              <Text style={styles.stripeInfoText}>
                Pagamento 100% seguro processado pelo Stripe
              </Text>
            </View>

            <TouchableOpacity
              style={styles.confirmButton}
              onPress={handleConfirmPayment}
              disabled={loading}
            >
              {loading ? (
                <Text style={styles.confirmButtonText}>Processando...</Text>
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={24} color="#202411" />
                  <Text style={styles.confirmButtonText}>Confirmar Pagamento</Text>
                </>
              )}
            </TouchableOpacity>

            <Text style={styles.mockNote}>
              * Modo demonstração - Pagamento simulado
            </Text>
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
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#BEEE02',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#202411',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  pricingCard: {
    backgroundColor: '#F9FAFB',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#BEEE02',
  },
  pricingLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  pricingRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  pricingValue: {
    fontSize: 48,
    fontWeight: '700',
    color: '#202411',
  },
  pricingPeriod: {
    fontSize: 20,
    color: '#6B7280',
    marginLeft: 8,
  },
  pricingNote: {
    fontSize: 12,
    color: '#6B7280',
  },
  optionsContainer: {
    gap: 16,
    marginBottom: 24,
  },
  optionCard: {
    backgroundColor: '#F9FAFB',
    padding: 24,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  optionCardSelected: {
    borderColor: '#BEEE02',
    backgroundColor: '#FFFFFF',
  },
  optionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  optionIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
  },
  optionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 8,
  },
  optionTitleSelected: {
    color: '#202411',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  priceValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#202411',
  },
  pricePeriod: {
    fontSize: 16,
    color: '#6B7280',
    marginLeft: 4,
  },
  optionDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 20,
  },
  featuresList: {
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureText: {
    fontSize: 14,
    color: '#202411',
    flex: 1,
  },
  footer: {
    padding: 24,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  payButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#BEEE02',
    paddingVertical: 18,
    borderRadius: 12,
  },
  payButtonDisabled: {
    opacity: 0.5,
  },
  payButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 32,
    width: '100%',
    maxWidth: 500,
    position: 'relative',
  },
  modalClose: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 1,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#202411',
    marginTop: 16,
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  paymentSummary: {
    backgroundColor: '#F9FAFB',
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#202411',
  },
  summaryTotal: {
    borderTopWidth: 2,
    borderTopColor: '#E5E7EB',
    marginTop: 8,
    paddingTop: 16,
  },
  summaryTotalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
  summaryTotalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
  stripeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 24,
  },
  stripeInfoText: {
    flex: 1,
    fontSize: 13,
    color: '#6B7280',
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#BEEE02',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
  },
  mockNote: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
