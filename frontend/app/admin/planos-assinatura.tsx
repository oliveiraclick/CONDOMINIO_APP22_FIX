import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Alert, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Plano {
  id: string;
  nome: string;
  min_condominios: number;
  max_condominios?: number;
  valor_mensal: number;
  descricao?: string;
  ativo: boolean;
}

export default function PlanosAssinaturaScreen() {
  const router = useRouter();
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPlano, setEditingPlano] = useState<Plano | null>(null);
  
  // Form states
  const [nome, setNome] = useState('');
  const [minCondominios, setMinCondominios] = useState('');
  const [maxCondominios, setMaxCondominios] = useState('');
  const [valorMensal, setValorMensal] = useState('');
  const [descricao, setDescricao] = useState('');

  useEffect(() => {
    loadPlanos();
  }, []);

  const loadPlanos = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/planos-assinatura`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setPlanos(data);
      }
    } catch (error) {
      console.error('Erro ao carregar planos:', error);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingPlano(null);
    setNome('');
    setMinCondominios('');
    setMaxCondominios('');
    setValorMensal('');
    setDescricao('');
    setShowModal(true);
  };

  const openEditModal = (plano: Plano) => {
    setEditingPlano(plano);
    setNome(plano.nome);
    setMinCondominios(plano.min_condominios.toString());
    setMaxCondominios(plano.max_condominios ? plano.max_condominios.toString() : '');
    setValorMensal(plano.valor_mensal.toString());
    setDescricao(plano.descricao || '');
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!nome.trim() || !minCondominios || !valorMensal) {
      Alert.alert('Erro', 'Preencha nome, mínimo de condomínios e valor mensal');
      return;
    }

    const min = parseInt(minCondominios);
    const max = maxCondominios ? parseInt(maxCondominios) : null;
    const valor = parseFloat(valorMensal.replace(',', '.'));

    if (isNaN(min) || min < 0) {
      Alert.alert('Erro', 'Mínimo de condomínios inválido');
      return;
    }

    if (max !== null && (isNaN(max) || max < min)) {
      Alert.alert('Erro', 'Máximo de condomínios inválido');
      return;
    }

    if (isNaN(valor) || valor <= 0) {
      Alert.alert('Erro', 'Valor mensal inválido');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const planoData = {
        nome: nome.trim(),
        min_condominios: min,
        max_condominios: max,
        valor_mensal: valor,
        descricao: descricao.trim() || undefined,
        ativo: true,
      };

      const url = editingPlano
        ? `${EXPO_PUBLIC_BACKEND_URL}/api/planos-assinatura/${editingPlano.id}`
        : `${EXPO_PUBLIC_BACKEND_URL}/api/planos-assinatura`;
      
      const method = editingPlano ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(planoData),
      });

      if (response.ok) {
        setShowModal(false);
        await loadPlanos();
        Alert.alert('Sucesso!', editingPlano ? 'Plano atualizado com sucesso!' : 'Plano criado com sucesso!');
      } else {
        const error = await response.json();
        Alert.alert('Erro', error.detail || 'Erro ao salvar plano');
        console.error('Erro do servidor:', error);
      }
    } catch (error) {
      console.error('Erro ao salvar:', error);
      Alert.alert('Erro', `Erro ao conectar com servidor: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (plano: Plano) => {
    Alert.alert(
      'Confirmar Exclusão',
      `Deseja desativar o plano "${plano.nome}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desativar',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/planos-assinatura/${plano.id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              if (response.ok) {
                Alert.alert('Sucesso', 'Plano desativado');
                await loadPlanos();
              }
            } catch (error) {
              Alert.alert('Erro', 'Erro ao desativar plano');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Planos de Assinatura</Text>
        <TouchableOpacity onPress={openCreateModal} style={styles.addButton}>
          <Ionicons name="add" size={24} color="#202411" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={24} color="#202411" />
          <Text style={styles.infoText}>
            Planos são baseados na quantidade de condomínios que o prestador atende. Ex: Prata (1), Ouro (2-5), Platinum (6+)
          </Text>
        </View>

        {loading && planos.length === 0 ? (
          <Text style={styles.loadingText}>Carregando...</Text>
        ) : planos.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="diamond-outline" size={56} color="#D0E08B" />
            </View>
            <Text style={styles.emptyTitle}>Nenhum plano cadastrado</Text>
            <TouchableOpacity style={styles.createButton} onPress={openCreateModal}>
              <Text style={styles.createButtonText}>Criar Primeiro Plano</Text>
            </TouchableOpacity>
          </View>
        ) : (
          planos.map((plano) => (
            <View key={plano.id} style={styles.planoCard}>
              <View style={styles.planoHeader}>
                <Text style={styles.planoNome}>{plano.nome}</Text>
                <Text style={styles.planoValor}>R$ {plano.valor_mensal.toFixed(2)}/mês</Text>
              </View>
              
              <View style={styles.planoBody}>
                <View style={styles.planoInfoRow}>
                  <Ionicons name="business" size={18} color="#202411" />
                  <Text style={styles.planoInfoText}>
                    {plano.min_condominios} {plano.max_condominios ? `- ${plano.max_condominios}` : '+'} condomínios
                  </Text>
                </View>
                
                {plano.descricao && (
                  <Text style={styles.planoDescricao}>{plano.descricao}</Text>
                )}
              </View>

              <View style={styles.planoActions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => openEditModal(plano)}
                >
                  <Ionicons name="pencil" size={18} color="#202411" />
                  <Text style={[styles.actionButtonText, { color: '#202411' }]}>Editar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleDelete(plano)}
                >
                  <Ionicons name="trash" size={18} color="#EF4444" />
                  <Text style={[styles.actionButtonText, { color: '#EF4444' }]}>Desativar</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Modal */}
      <Modal visible={showModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingPlano ? 'Editar' : 'Novo'} Plano</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={28} color="#202411" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.label}>Nome do Plano *</Text>
              <TextInput
                style={styles.input}
                value={nome}
                onChangeText={setNome}
                placeholder="Ex: Prata, Ouro, Platinum"
              />

              <Text style={styles.label}>Mínimo de Condomínios *</Text>
              <TextInput
                style={styles.input}
                value={minCondominios}
                onChangeText={setMinCondominios}
                placeholder="Ex: 1"
                keyboardType="number-pad"
              />

              <Text style={styles.label}>Máximo de Condomínios (deixe vazio para ilimitado)</Text>
              <TextInput
                style={styles.input}
                value={maxCondominios}
                onChangeText={setMaxCondominios}
                placeholder="Ex: 5 (ou vazio para ilimitado)"
                keyboardType="number-pad"
              />

              <Text style={styles.label}>Valor Mensal (R$) *</Text>
              <TextInput
                style={styles.input}
                value={valorMensal}
                onChangeText={setValorMensal}
                placeholder="Ex: 29.90"
                keyboardType="decimal-pad"
              />

              <Text style={styles.label}>Descrição (opcional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={descricao}
                onChangeText={setDescricao}
                placeholder="Descrição do plano..."
                multiline
                numberOfLines={3}
              />

              <TouchableOpacity
                style={[styles.saveButton, loading && styles.saveButtonDisabled]}
                onPress={handleSave}
                disabled={loading}
              >
                <Text style={styles.saveButtonText}>
                  {loading ? 'Salvando...' : 'Salvar Plano'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 60, paddingBottom: 20, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  addButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#BEEE02', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700', color: '#202411', marginLeft: 8 },
  content: { flex: 1, padding: 24 },
  infoCard: { flexDirection: 'row', backgroundColor: '#F9FAFB', padding: 16, borderRadius: 16, gap: 12, borderWidth: 1, borderColor: '#E5E7EB', marginBottom: 24 },
  infoText: { flex: 1, fontSize: 14, color: '#6B7280', lineHeight: 20 },
  loadingText: { fontSize: 16, color: '#6B7280', textAlign: 'center', marginTop: 48 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 64, marginTop: 60 },
  emptyIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#202411', marginTop: 16, marginBottom: 24 },
  createButton: { backgroundColor: '#BEEE02', paddingVertical: 16, paddingHorizontal: 32, borderRadius: 12 },
  createButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
  planoCard: { backgroundColor: '#FFFFFF', marginBottom: 16, borderRadius: 16, borderWidth: 1, borderColor: '#E5E7EB', overflow: 'hidden' },
  planoHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#F9FAFB', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  planoNome: { fontSize: 20, fontWeight: '700', color: '#202411' },
  planoValor: { fontSize: 20, fontWeight: '700', color: '#202411', backgroundColor: '#BEEE02', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  planoBody: { padding: 20 },
  planoInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  planoInfoText: { fontSize: 15, color: '#202411', fontWeight: '500' },
  planoDescricao: { fontSize: 14, color: '#6B7280', marginTop: 8, lineHeight: 20 },
  planoActions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  actionButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 16 },
  actionButtonText: { fontSize: 14, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#202411' },
  modalBody: { padding: 24 },
  label: { fontSize: 14, fontWeight: '600', color: '#202411', marginTop: 12, marginBottom: 8 },
  input: { backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, padding: 16, fontSize: 16, color: '#202411' },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  saveButton: { backgroundColor: '#BEEE02', paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginTop: 24, marginBottom: 32 },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
});