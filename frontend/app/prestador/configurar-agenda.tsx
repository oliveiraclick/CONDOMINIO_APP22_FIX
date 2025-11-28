import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const HORARIOS = [
  '07:00', '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'
];

export default function ConfigurarAgendaScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedHorarios, setSelectedHorarios] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Carregar parâmetros de edição da URL
  useEffect(() => {
    console.log('📅 Parâmetros recebidos:', params);
    
    if (params.data && typeof params.data === 'string') {
      console.log('📅 Setando data:', params.data);
      setSelectedDate(params.data);
    }
    
    if (params.horarios && typeof params.horarios === 'string') {
      console.log('📅 Setando horários:', params.horarios.split(','));
      setSelectedHorarios(params.horarios.split(','));
    }
  }, [params]);

  const toggleHorario = (horario: string) => {
    console.log('🕐 Toggle horário chamado:', horario);
    console.log('🕐 Horários atuais:', selectedHorarios);
    
    if (selectedHorarios.includes(horario)) {
      console.log('🕐 Removendo horário');
      setSelectedHorarios(selectedHorarios.filter(h => h !== horario));
    } else {
      console.log('🕐 Adicionando horário');
      setSelectedHorarios([...selectedHorarios, horario]);
    }
  };

  const handleSalvar = async () => {
    if (!selectedDate) {
      Alert.alert('Atenção', 'Selecione uma data no calendário');
      return;
    }

    if (selectedHorarios.length === 0) {
      Alert.alert('Atenção', 'Selecione pelo menos um horário');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/disponibilidades`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          data: selectedDate,
          horarios: selectedHorarios,
        }),
      });

      if (response.ok) {
        // Voltar imediatamente após salvar
        router.back();
        
        // Mostrar alert depois de voltar
        setTimeout(() => {
          Alert.alert('Sucesso!', `Disponibilidade salva para ${selectedDate}`);
        }, 300);
      } else {
        const error = await response.json();
        Alert.alert('Erro', error.detail || 'Não foi possível salvar');
      }
    } catch (error) {
      console.error('Erro ao salvar:', error);
      Alert.alert('Erro', 'Não foi possível salvar a disponibilidade');
    } finally {
      setLoading(false);
    }
  };

  const markedDates = selectedDate ? {
    [selectedDate]: {
      selected: true,
      selectedColor: '#BEEE02',
      selectedTextColor: '#202411',
    }
  } : {};

  // Data mínima = hoje
  const hoje = new Date().toISOString().split('T')[0];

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
        {/* Calendário */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Selecione a data</Text>
          <Calendar
            minDate={hoje}
            onDayPress={(day) => {
              setSelectedDate(day.dateString);
            }}
            markedDates={markedDates}
            theme={{
              todayTextColor: '#BEEE02',
              arrowColor: '#202411',
              monthTextColor: '#202411',
              textMonthFontWeight: '700',
              textMonthFontSize: 18,
              textDayFontSize: 14,
              textDayHeaderFontSize: 12,
            }}
            style={styles.calendar}
          />
        </View>

        {selectedDate && (
          <>
            {/* Horários */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Qual período do dia você está disponível?
              </Text>
              <Text style={styles.sectionHint}>
                Selecione os horários disponíveis
              </Text>
              
              <View style={styles.horariosGrid}>
                {HORARIOS.map((horario) => {
                  const isSelected = selectedHorarios.includes(horario);
                  return (
                    <TouchableOpacity
                      key={horario}
                      style={[
                        styles.horarioButton,
                        isSelected && styles.horarioButtonSelected
                      ]}
                      onPress={() => toggleHorario(horario)}
                    >
                      <Text style={[
                        styles.horarioText,
                        isSelected && styles.horarioTextSelected
                      ]}>
                        {horario}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Resumo */}
            {selectedHorarios.length > 0 && (
              <View style={styles.resumo}>
                <Text style={styles.resumoTitle}>
                  📅 {selectedDate}
                </Text>
                <Text style={styles.resumoText}>
                  {selectedHorarios.length} horário(s) selecionado(s)
                </Text>
              </View>
            )}

            {/* Botão Salvar */}
            <TouchableOpacity
              style={[styles.salvarButton, loading && styles.salvarButtonDisabled]}
              onPress={handleSalvar}
              disabled={loading}
            >
              <Text style={styles.salvarButtonText}>
                {loading ? 'Salvando...' : 'Salvar Disponibilidade'}
              </Text>
            </TouchableOpacity>
          </>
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
  content: {
    flex: 1,
  },
  section: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 8,
  },
  sectionHint: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 16,
  },
  calendar: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  horariosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  horarioButton: {
    width: '30%',
    backgroundColor: '#F9FAFB',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  horarioButtonSelected: {
    backgroundColor: '#BEEE02',
    borderColor: '#BEEE02',
  },
  horarioText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
  },
  horarioTextSelected: {
    color: '#202411',
    fontWeight: '700',
  },
  resumo: {
    marginHorizontal: 24,
    backgroundColor: '#F9FAFB',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BEEE02',
    marginBottom: 24,
  },
  resumoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 8,
  },
  resumoText: {
    fontSize: 14,
    color: '#6B7280',
  },
  salvarButton: {
    marginHorizontal: 24,
    backgroundColor: '#BEEE02',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 24,
  },
  salvarButtonDisabled: {
    opacity: 0.5,
  },
  salvarButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
  },
});
