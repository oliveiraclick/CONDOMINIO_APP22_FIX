import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, Alert, TextInput, Modal } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Material {
  nome: string;
  quantidade: number;
  preco_unitario: number;
}

export default function PrestadorRequestDetailScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { id } = params;
  
  const [request, setRequest] = useState<any>(null);
  const [showOrcamentoModal, setShowOrcamentoModal] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Form states
  const [materiais, setMateriais] = useState<Material[]>([{ nome: '', quantidade: 1, preco_unitario: 0 }]);
  const [valorMaoObra, setValorMaoObra] = useState('');
  const [prazoDias, setPrazoDias] = useState('');
  const [observacoes, setObservacoes] = useState('');

  useEffect(() => {
    loadRequestDetails();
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

  const addMaterial = () => {
    setMateriais([...materiais, { nome: '', quantidade: 1, preco_unitario: 0 }]);
  };

  const removeMaterial = (index: number) => {
    setMateriais(materiais.filter((_, i) => i !== index));
  };

  const updateMaterial = (index: number, field: string, value: any) => {
    const newMateriais = [...materiais];
    newMateriais[index] = { ...newMateriais[index], [field]: value };
    setMateriais(newMateriais);
  };

  const calcularTotal = () => {
    const totalMateriais = materiais.reduce((sum, mat) => 
      sum + (mat.quantidade * mat.preco_unitario), 0
    );
    return totalMateriais + parseFloat(valorMaoObra || '0');
  };

  const handleEnviarOrcamento = async () => {
    if (!valorMaoObra || !prazoDias) {
      Alert.alert('Erro', 'Preencha valor da mão de obra e prazo');
      return;
    }

    if (materiais.some(m => !m.nome || m.preco_unitario <= 0)) {
      Alert.alert('Erro', 'Preencha todos os materiais corretamente');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/budgets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          service_request_id: id,
          valor_mao_obra: parseFloat(valorMaoObra),
          materiais: materiais,
          prazo_dias: parseInt(prazoDias),
          observacoes: observacoes,
        }),
      });

      if (response.ok) {
        setShowOrcamentoModal(false);
        Alert.alert('Sucesso', 'Orçamento enviado com sucesso!');
        router.back();
      } else {
        const data = await response.json();
        Alert.alert('Erro', data.detail || 'Erro ao enviar orçamento');
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao conectar com o servidor');
      console.error(error);
    } finally {
      setLoading(false);
    }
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
        <Text style={styles.headerTitle}>Detalhes do Chamado</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.categoria}>{request.categoria}</Text>
            {request.urgente && (
              <View style={styles.urgentBadge}>
                <Ionicons name="flash" size={16} color="#fff" />
                <Text style={styles.urgentText}>Urgente</Text>
              </View>
            )}
          </View>

          <View style={styles.moradorInfo}>
            <Ionicons name="person-circle" size={40} color="#2563eb" />
            <View style={styles.moradorDetails}>
              <Text style={styles.moradorName}>{request.morador_nome}</Text>
              <Text style={styles.moradorUnit}>{request.morador_unidade}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Descrição do Problema</Text>
          <Text style={styles.descricao}>{request.descricao}</Text>

          {request.fotos && request.fotos.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Fotos</Text>
              <ScrollView horizontal style={styles.photosScroll}>
                {request.fotos.map((foto: string, index: number) => (
                  <Image key={index} source={{ uri: foto }} style={styles.photo} />
                ))}
              </ScrollView>
            </>
          )}

          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={20} color="#6b7280" />
            <Text style={styles.infoText}>
              Criado em: {new Date(request.created_at).toLocaleDateString('pt-BR')}
            </Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.sendBudgetButton}
          onPress={() => setShowOrcamentoModal(true)}
        >
          <Ionicons name="document-text" size={24} color="#fff" />
          <Text style={styles.sendBudgetText}>Enviar Orçamento</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal de Orçamento */}
      <Modal
        visible={showOrcamentoModal}
        animationType="slide"
        onRequestClose={() => setShowOrcamentoModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Novo Orçamento</Text>
            <TouchableOpacity onPress={() => setShowOrcamentoModal(false)}>
              <Ionicons name="close" size={28} color="#1f2937" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <Text style={styles.label}>Materiais Necessários</Text>
            {materiais.map((material, index) => (
              <View key={index} style={styles.materialCard}>
                <View style={styles.materialHeader}>
                  <Text style={styles.materialTitle}>Material {index + 1}</Text>
                  {materiais.length > 1 && (
                    <TouchableOpacity onPress={() => removeMaterial(index)}>
                      <Ionicons name="trash-outline" size={20} color="#ef4444" />
                    </TouchableOpacity>
                  )}
                </View>
                
                <TextInput
                  style={styles.input}
                  placeholder="Nome do material"
                  value={material.nome}
                  onChangeText={(text) => updateMaterial(index, 'nome', text)}
                  placeholderTextColor="#9ca3af"
                />
                
                <View style={styles.row}>
                  <View style={styles.halfInput}>
                    <Text style={styles.smallLabel}>Quantidade</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="0"
                      value={String(material.quantidade)}
                      onChangeText={(text) => updateMaterial(index, 'quantidade', parseInt(text) || 0)}
                      keyboardType="numeric"
                      placeholderTextColor="#9ca3af"
                    />
                  </View>
                  
                  <View style={styles.halfInput}>
                    <Text style={styles.smallLabel}>Preço Unitário (R$)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="0.00"
                      value={String(material.preco_unitario)}
                      onChangeText={(text) => updateMaterial(index, 'preco_unitario', parseFloat(text) || 0)}
                      keyboardType="decimal-pad"
                      placeholderTextColor="#9ca3af"
                    />
                  </View>
                </View>

                <Text style={styles.subtotal}>
                  Subtotal: R$ {(material.quantidade * material.preco_unitario).toFixed(2)}
                </Text>
              </View>
            ))}

            <TouchableOpacity style={styles.addMaterialButton} onPress={addMaterial}>
              <Ionicons name="add-circle-outline" size={20} color="#2563eb" />
              <Text style={styles.addMaterialText}>Adicionar Material</Text>
            </TouchableOpacity>

            <Text style={styles.label}>Valor da Mão de Obra (R$)</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              value={valorMaoObra}
              onChangeText={setValorMaoObra}
              keyboardType="decimal-pad"
              placeholderTextColor="#9ca3af"
            />

            <Text style={styles.label}>Prazo (dias)</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: 3"
              value={prazoDias}
              onChangeText={setPrazoDias}
              keyboardType="numeric"
              placeholderTextColor="#9ca3af"
            />

            <Text style={styles.label}>Observações (opcional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Detalhes adicionais sobre o serviço..."
              value={observacoes}
              onChangeText={setObservacoes}
              multiline
              numberOfLines={4}
              placeholderTextColor="#9ca3af"
            />

            <View style={styles.totalCard}>
              <Text style={styles.totalLabel}>Valor Total</Text>
              <Text style={styles.totalValue}>R$ {calcularTotal().toFixed(2)}</Text>
            </View>

            <TouchableOpacity 
              style={[styles.submitButton, loading && styles.submitButtonDisabled]}
              onPress={handleEnviarOrcamento}
              disabled={loading}
            >
              <Text style={styles.submitButtonText}>
                {loading ? 'Enviando...' : 'Enviar Orçamento'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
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
    color: '#202411',
  },
  content: {
    flex: 1,
  },
  card: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  categoria: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#202411',
  },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ef4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  urgentText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  moradorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  moradorDetails: {
    flex: 1,
  },
  moradorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#202411',
  },
  moradorUnit: {
    fontSize: 14,
    color: '#6b7280',
  },
  divider: {
    height: 1,
    backgroundColor: '#e5e7eb',
    marginVertical: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#202411',
    marginBottom: 8,
  },
  descricao: {
    fontSize: 15,
    color: '#4b5563',
    lineHeight: 22,
    marginBottom: 16,
  },
  photosScroll: {
    marginBottom: 16,
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 8,
    marginRight: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#6b7280',
  },
  sendBudgetButton: {
    backgroundColor: '#BEEE02',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    margin: 16,
    marginTop: 0,
    padding: 18,
    borderRadius: 12,
  },
  sendBudgetText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#202411',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#202411',
    marginBottom: 8,
    marginTop: 16,
  },
  smallLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  materialCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  materialHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  materialTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#202411',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  subtotal: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
    marginTop: 8,
    textAlign: 'right',
  },
  addMaterialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#2563eb',
    borderStyle: 'dashed',
    marginBottom: 16,
  },
  addMaterialText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  totalCard: {
    backgroundColor: '#eff6ff',
    padding: 20,
    borderRadius: 12,
    marginTop: 16,
    marginBottom: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#bfdbfe',
  },
  totalLabel: {
    fontSize: 14,
    color: '#1e40af',
    marginBottom: 4,
  },
  totalValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1e40af',
  },
  submitButton: {
    backgroundColor: '#BEEE02',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 32,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});