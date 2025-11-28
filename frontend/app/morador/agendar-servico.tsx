import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, TextInput } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Disponibilidade {
  id: string;
  data: string;
  horarios: string[];
}

export default function AgendarServicoScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const servicoId = params.servico_id as string;
  const prestadorId = params.prestador_id as string;
  const servicoNome = params.servico_nome as string;
  
  const [disponibilidades, setDisponibilidades] = useState<Disponibilidade[]>([]);
  const [dataSelecionada, setDataSelecionada] = useState('');
  const [horarioSelecionado, setHorarioSelecionado] = useState('');
  const [endereco, setEndereco] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadDisponibilidades();
  }, []);

  const loadDisponibilidades = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(
        `${EXPO_PUBLIC_BACKEND_URL}/api/disponibilidades/prestador/${prestadorId}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (response.ok) {
        const data = await response.json();
        setDisponibilidades(data);
      }
    } catch (error) {
      console.error('Erro ao carregar disponibilidades:', error);
    } finally {
      setLoading(false);
    }
  };

  const confirmarAgendamento = async () => {
    if (!dataSelecionada || !horarioSelecionado || !endereco.trim()) {
      const missing = [];
      if (!dataSelecionada) missing.push('Data');
      if (!horarioSelecionado) missing.push('Horário');
      if (!endereco.trim()) missing.push('Endereço');
      Alert.alert('Atenção', `Preencha os campos obrigatórios: ${missing.join(', ')}`);
      return;
    }

    if (submitting) return; // Prevenir múltiplos cliques

    try {
      setSubmitting(true);
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/agendamentos`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prestador_id: prestadorId,
          servico_id: servicoId,
          data: dataSelecionada,
          horario: horarioSelecionado,
          endereco: endereco,
          observacoes: observacoes
        })
      });

      if (response.ok) {
        // Sucesso! Navegar direto (sem Alert que não funciona na web)
        router.back();
      } else {
        setSubmitting(false);
        const error = await response.json();
        alert(`Erro: ${error.detail || 'Não foi possível realizar o agendamento'}`);
      }
    } catch (error) {
      setSubmitting(false);
      console.error('Erro ao agendar:', error);
      alert('Erro: Não foi possível realizar o agendamento');
    }
  };

  const formatarData = (dataStr: string) => {
    const [ano, mes, dia] = dataStr.split('-');
    return `${dia}/${mes}/${ano}`;
  };

  const horariosSelecionados = disponibilidades.find(d => d.data === dataSelecionada)?.horarios || [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.title}>Agendar Serviço</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.serviceInfo}>
          <Ionicons name="construct-outline" size={24} color="#BEEE02" />
          <Text style={styles.serviceName}>{servicoNome}</Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <Text>Carregando disponibilidades...</Text>
          </View>
        ) : disponibilidades.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={64} color="#9CA3AF" />
            <Text style={styles.emptyText}>Sem horários disponíveis</Text>
            <Text style={styles.emptySubtext}>
              Este prestador ainda não configurou seus horários
            </Text>
          </View>
        ) : (
          <>
            {/* Seleção de Data */}
            <Text style={[styles.sectionLabel, !dataSelecionada && styles.sectionLabelRequired]}>
              Escolha a data: {!dataSelecionada && <Text style={{color: '#EF4444'}}>*</Text>}
            </Text>
            <View style={styles.datasContainer}>
              {disponibilidades.map((disp) => (
                <TouchableOpacity
                  key={disp.id}
                  style={[
                    styles.dataChip,
                    dataSelecionada === disp.data && styles.dataChipSelected
                  ]}
                  onPress={() => {
                    setDataSelecionada(disp.data);
                    setHorarioSelecionado('');
                  }}
                >
                  <Text style={[
                    styles.dataChipText,
                    dataSelecionada === disp.data && styles.dataChipTextSelected
                  ]}>
                    {formatarData(disp.data)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Seleção de Horário */}
            {dataSelecionada && (
              <>
                <Text style={styles.sectionLabel}>Escolha o horário:</Text>
                <View style={styles.horariosContainer}>
                  {horariosSelecionados.map((horario) => (
                    <TouchableOpacity
                      key={horario}
                      style={[
                        styles.horarioChip,
                        horarioSelecionado === horario && styles.horarioChipSelected
                      ]}
                      onPress={() => setHorarioSelecionado(horario)}
                    >
                      <Text style={[
                        styles.horarioChipText,
                        horarioSelecionado === horario && styles.horarioChipTextSelected
                      ]}>
                        {horario}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Endereço */}
            <Text style={styles.sectionLabel}>Endereço: *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Bloco A, Apto 101"
              value={endereco}
              onChangeText={setEndereco}
              multiline
              numberOfLines={2}
            />

            {/* Observações */}
            <Text style={styles.sectionLabel}>Observações:</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              placeholder="Informações adicionais (opcional)"
              value={observacoes}
              onChangeText={setObservacoes}
              multiline
              numberOfLines={4}
            />

            {/* Botão Confirmar */}
            <TouchableOpacity
              style={[
                styles.confirmarButton,
                (!dataSelecionada || !horarioSelecionado || !endereco.trim() || submitting) && styles.confirmarButtonDisabled
              ]}
              onPress={confirmarAgendamento}
              disabled={!dataSelecionada || !horarioSelecionado || !endereco.trim() || submitting}
            >
              <Text style={styles.confirmarButtonText}>
                {submitting ? 'Agendando...' : 'Confirmar Agendamento'}
              </Text>
            </TouchableOpacity>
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
    padding: 24,
  },
  serviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 24,
  },
  serviceName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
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
  sectionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 12,
    marginTop: 8,
  },
  sectionLabelRequired: {
    color: '#EF4444',
  },
  datasContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  dataChip: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  dataChipSelected: {
    backgroundColor: '#202411',
    borderColor: '#202411',
  },
  dataChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
  },
  dataChipTextSelected: {
    color: '#BEEE02',
  },
  horariosContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  horarioChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  horarioChipSelected: {
    backgroundColor: '#BEEE02',
    borderColor: '#BEEE02',
  },
  horarioChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
  },
  horarioChipTextSelected: {
    color: '#202411',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: '#202411',
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
  },
  inputMultiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  confirmarButton: {
    backgroundColor: '#BEEE02',
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 40,
  },
  confirmarButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  confirmarButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
});
