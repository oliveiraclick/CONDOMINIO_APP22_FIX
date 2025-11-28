import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useCarrinho } from '../../contexts/CarrinhoContext';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function CheckoutScreen() {
  const router = useRouter();
  const carrinho = useCarrinho();
  const [loading, setLoading] = useState(false);
  const [endereco, setEndereco] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [formaPagamento, setFormaPagamento] = useState('dinheiro');

  const handleFinalizarPedido = async () => {
    if (!endereco.trim()) {
      Alert.alert('Erro', 'Informe o endereço de entrega');
      return;
    }

    if (carrinho.itens.length === 0) {
      Alert.alert('Erro', 'Carrinho vazio');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      
      const pedidoData = {
        loja_id: carrinho.getLojaId(),
        itens: carrinho.itens.map(item => ({
          produto_id: item.produto_id,
          produto_nome: item.nome,
          quantidade: item.quantidade,
          preco_unitario: item.preco,
        })),
        endereco_entrega: endereco.trim(),
        observacoes: observacoes.trim() || undefined,
        forma_pagamento: formaPagamento,
        valor_total: carrinho.getTotalValor(),
      };

      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/pedidos`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(pedidoData),
      });

      if (response.ok) {
        Alert.alert('Sucesso', 'Pedido realizado com sucesso!', [
          {
            text: 'OK',
            onPress: () => {
              carrinho.limparCarrinho();
              router.replace('/morador/home' as any);
            },
          },
        ]);
      } else {
        const error = await response.json();
        Alert.alert('Erro', error.detail || 'Não foi possível finalizar o pedido');
      }
    } catch (error) {
      console.error('Erro ao finalizar pedido:', error);
      Alert.alert('Erro', 'Erro ao processar pedido');
    } finally {
      setLoading(false);
    }
  };

  if (carrinho.itens.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#202411" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Checkout</Text>
        </View>
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <Ionicons name="cart-outline" size={56} color="#D0E08B" />
          </View>
          <Text style={styles.emptyTitle}>Carrinho vazio</Text>
          <TouchableOpacity style={styles.backHomeButton} onPress={() => router.back()}>
            <Text style={styles.backHomeButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Finalizar Pedido</Text>
      </View>

      <ScrollView style={styles.content}>
        {/* Resumo do Pedido */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resumo do Pedido</Text>
          <Text style={styles.lojaName}>{carrinho.itens[0]?.loja_nome}</Text>
          {carrinho.itens.map((item) => (
            <View key={item.produto_id} style={styles.itemRow}>
              <Text style={styles.itemQtd}>{item.quantidade}x</Text>
              <Text style={styles.itemNome}>{item.nome}</Text>
              <Text style={styles.itemPreco}>R$ {(item.preco * item.quantidade).toFixed(2)}</Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total:</Text>
            <Text style={styles.totalValue}>R$ {carrinho.getTotalValor().toFixed(2)}</Text>
          </View>
        </View>

        {/* Endereço */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Endereço de Entrega *</Text>
          <TextInput
            style={styles.textArea}
            value={endereco}
            onChangeText={setEndereco}
            placeholder="Ex: Apartamento 101, Bloco A"
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Observações */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Observações (opcional)</Text>
          <TextInput
            style={styles.textArea}
            value={observacoes}
            onChangeText={setObservacoes}
            placeholder="Ex: Sem cebola, bem passado..."
            multiline
            numberOfLines={2}
          />
        </View>

        {/* Forma de Pagamento */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Forma de Pagamento</Text>
          
          <TouchableOpacity
            style={[styles.paymentOption, formaPagamento === 'dinheiro' && styles.paymentOptionActive]}
            onPress={() => setFormaPagamento('dinheiro')}
          >
            <Ionicons name="cash" size={24} color={formaPagamento === 'dinheiro' ? '#202411' : '#6B7280'} />
            <Text style={[styles.paymentText, formaPagamento === 'dinheiro' && styles.paymentTextActive]}>
              Dinheiro
            </Text>
            {formaPagamento === 'dinheiro' && (
              <Ionicons name="checkmark-circle" size={24} color="#202411" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.paymentOption, formaPagamento === 'pix' && styles.paymentOptionActive]}
            onPress={() => setFormaPagamento('pix')}
          >
            <Ionicons name="phone-portrait" size={24} color={formaPagamento === 'pix' ? '#202411' : '#6B7280'} />
            <Text style={[styles.paymentText, formaPagamento === 'pix' && styles.paymentTextActive]}>
              PIX
            </Text>
            {formaPagamento === 'pix' && (
              <Ionicons name="checkmark-circle" size={24} color="#202411" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.paymentOption, formaPagamento === 'cartao' && styles.paymentOptionActive]}
            onPress={() => setFormaPagamento('cartao')}
          >
            <Ionicons name="card" size={24} color={formaPagamento === 'cartao' ? '#202411' : '#6B7280'} />
            <Text style={[styles.paymentText, formaPagamento === 'cartao' && styles.paymentTextActive]}>
              Cartão (na entrega)
            </Text>
            {formaPagamento === 'cartao' && (
              <Ionicons name="checkmark-circle" size={24} color="#202411" />
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.finalizarButton, loading && styles.finalizarButtonDisabled]}
          onPress={handleFinalizarPedido}
          disabled={loading}
        >
          <Text style={styles.finalizarButtonText}>
            {loading ? 'Processando...' : 'Confirmar Pedido'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingTop: 60, paddingBottom: 20, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700', color: '#202411', marginLeft: 8 },
  content: { flex: 1 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 64 },
  emptyIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#202411', marginTop: 16 },
  backHomeButton: { backgroundColor: '#BEEE02', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 12, marginTop: 24 },
  backHomeButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
  section: { backgroundColor: '#F9FAFB', marginHorizontal: 24, marginTop: 16, padding: 20, borderRadius: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#202411', marginBottom: 12 },
  lojaName: { fontSize: 14, fontWeight: '600', color: '#6B7280', marginBottom: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  itemQtd: { fontSize: 14, fontWeight: '600', color: '#6B7280', width: 40 },
  itemNome: { flex: 1, fontSize: 14, color: '#202411' },
  itemPreco: { fontSize: 14, fontWeight: '700', color: '#202411' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTopWidth: 2, borderTopColor: '#E5E7EB' },
  totalLabel: { fontSize: 18, fontWeight: '700', color: '#202411' },
  totalValue: { fontSize: 18, fontWeight: '700', color: '#202411', backgroundColor: '#BEEE02', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 },
  textArea: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, padding: 16, fontSize: 14, minHeight: 80, textAlignVertical: 'top', color: '#202411' },
  paymentOption: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, marginBottom: 12, backgroundColor: '#FFFFFF' },
  paymentOptionActive: { borderColor: '#BEEE02', borderWidth: 2, backgroundColor: '#BEEE02' },
  paymentText: { flex: 1, fontSize: 16, color: '#6B7280' },
  paymentTextActive: { color: '#202411', fontWeight: '700' },
  footer: { padding: 24, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  finalizarButton: { backgroundColor: '#BEEE02', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  finalizarButtonDisabled: { opacity: 0.6 },
  finalizarButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
});
