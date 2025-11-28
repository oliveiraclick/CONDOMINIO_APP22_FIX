import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface HorarioDisponivel {
  dia_semana: number;
  hora_inicio: string;
  hora_fim: string;
  ativo: boolean;
}

const DIAS_SEMANA = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
];

export default function AgendaConfigScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [horarios, setHorarios] = useState<HorarioDisponivel[]>([
    { dia_semana: 0, hora_inicio: '08:00', hora_fim: '18:00', ativo: true },
    { dia_semana: 1, hora_inicio: '08:00', hora_fim: '18:00', ativo: true },
    { dia_semana: 2, hora_inicio: '08:00', hora_fim: '18:00', ativo: true },
    { dia_semana: 3, hora_inicio: '08:00', hora_fim: '18:00', ativo: true },
    { dia_semana: 4, hora_inicio: '08:00', hora_fim: '18:00', ativo: true },
    { dia_semana: 5, hora_inicio: '08:00', hora_fim: '14:00', ativo: false },
    { dia_semana: 6, hora_inicio: '08:00', hora_fim: '14:00', ativo: false },
  ]);

  useEffect(() => {
    loadAgendaConfig();
  }, []);

  const loadAgendaConfig = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/agenda/config`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setHorarios(data.horarios);
      } else if (response.status === 404) {
        // Agenda não configurada ainda, usar padrão
        console.log('Agenda não configurada, usando padrão');
      }
    } catch (error) {
      console.error('Erro ao carregar agenda:', error);
    }
  };

  const handleToggleDia = (diaIndex: number) => {
    const newHorarios = [...horarios];
    newHorarios[diaIndex].ativo = !newHorarios[diaIndex].ativo;
    setHorarios(newHorarios);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/agenda/config`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ horarios }),
      });

      if (response.ok) {
        Alert.alert(
          'Sucesso!',
          'Sua agenda foi configurada com sucesso!',
          [
            {
              text: 'OK',
              onPress: () => router.back(),
            },
          ]
        );
      } else {
        const error = await response.json();
        Alert.alert('Erro', error.detail || 'Não foi possível salvar a agenda');
      }
    } catch (error) {
      console.error('Erro ao salvar agenda:', error);
      Alert.alert('Erro', 'Não foi possível salvar a agenda');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.title}>Configurar Agenda</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Info Card */}
        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={24} color="#3B82F6" />
          <Text style={styles.infoText}>
            Configure os dias e horários em que você estará disponível para atendimentos.
          </Text>
        </View>

        {/* Days List */}
        {horarios.map((horario, index) => (
          <View key={index} style={styles.dayCard}>
            <View style={styles.dayHeader}>
              <View style={styles.dayLeft}>
                <Text style={[styles.dayName, !horario.ativo && styles.dayNameInactive]}>
                  {DIAS_SEMANA[horario.dia_semana]}
                </Text>
                {horario.ativo && (
                  <Text style={styles.dayTime}>
                    {horario.hora_inicio} - {horario.hora_fim}
                  </Text>
                )}
                {!horario.ativo && (
                  <Text style={styles.dayInactive}>Indisponível</Text>
                )}
              </View>
              <Switch
                value={horario.ativo}
                onValueChange={() => handleToggleDia(index)}
                trackColor={{ false: '#E5E7EB', true: '#BEEE02' }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* Time Inputs - Simplified for now */}
            {horario.ativo && (
              <View style={styles.timeInputs}>
                <TouchableOpacity style={styles.timeButton}>
                  <Ionicons name="time-outline" size={20} color="#6B7280" />
                  <Text style={styles.timeButtonText}>Ajustar Horários</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ))}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Save Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          <Ionicons name="checkmark-circle" size={24} color="#202411" />
          <Text style={styles.saveButtonText}>
            {loading ? 'Salvando...' : 'Salvar Agenda'}
          </Text>
        </TouchableOpacity>
      </View>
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
    paddingHorizontal: 24,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#1E40AF',
    lineHeight: 20,
  },
  dayCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayLeft: {
    flex: 1,
  },
  dayName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  dayNameInactive: {
    color: '#9CA3AF',
  },
  dayTime: {
    fontSize: 14,
    color: '#6B7280',
  },
  dayInactive: {
    fontSize: 14,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  timeInputs: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  timeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  timeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  footer: {
    padding: 24,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#BEEE02',
    paddingVertical: 18,
    borderRadius: 12,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
});
