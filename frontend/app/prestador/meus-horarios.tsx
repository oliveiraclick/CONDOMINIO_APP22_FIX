import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Disponibilidade {
  id: string;
  data: string;
  horarios: string[];
  created_at: string;
}

export default function MeusHorariosScreen() {
  const router = useRouter();
  const [disponibilidades, setDisponibilidades] = useState<Disponibilidade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDisponibilidades();
  }, []);

  const loadDisponibilidades = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/disponibilidades/minhas`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setDisponibilidades(data);
      }
    } catch (error) {
      console.error('Erro ao carregar:', error);
      Alert.alert('Erro', 'Não foi possível carregar os horários');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (data: string) => {
    Alert.alert(
      'Deletar Disponibilidade',
      `Tem certeza que deseja deletar todos os horários de ${formatarData(data)}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Deletar',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/disponibilidades/data/${data}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              if (response.ok) {
                await loadDisponibilidades();
                Alert.alert('Sucesso', 'Horários deletados');
              }
            } catch (error) {
              console.error('Erro ao deletar:', error);
              Alert.alert('Erro', 'Não foi possível deletar');
            }
          },
        },
      ]
    );
  };

  const formatarData = (data: string) => {
    const [ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}`;
  };

  const getDiaSemana = (data: string) => {
    const dias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const [ano, mes, dia] = data.split('-').map(Number);
    const date = new Date(ano, mes - 1, dia);
    return dias[date.getDay()];
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.title}>Meus Horários</Text>
        <TouchableOpacity onPress={() => router.push('/prestador/configurar-agenda')} style={styles.addButton}>
          <Ionicons name="add" size={24} color="#202411" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>Carregando...</Text>
          </View>
        ) : disponibilidades.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={64} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>Nenhum horário configurado</Text>
            <Text style={styles.emptyStateHint}>Configure sua agenda para receber agendamentos</Text>
            <TouchableOpacity 
              style={styles.emptyStateButton}
              onPress={() => router.push('/prestador/configurar-agenda')}
            >
              <Text style={styles.emptyStateButtonText}>Configurar Agenda</Text>
            </TouchableOpacity>
          </View>
        ) : (
          disponibilidades.map((disp) => (
            <View key={disp.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.cardDate}>{formatarData(disp.data)}</Text>
                  <Text style={styles.cardDay}>{getDiaSemana(disp.data)}</Text>
                </View>
                <View style={styles.cardActions}>
                  <TouchableOpacity 
                    style={styles.editButton}
                    onPress={() => {
                      router.push({
                        pathname: '/prestador/configurar-agenda',
                        params: { 
                          data: disp.data, 
                          horarios: disp.horarios.join(',') 
                        }
                      });
                    }}
                  >
                    <Ionicons name="create-outline" size={20} color="#202411" />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.deleteButton}
                    onPress={() => handleDelete(disp.data)}
                  >
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.horariosContainer}>
                <Text style={styles.horariosTitle}>
                  {disp.horarios.length} horário(s) disponível(is):
                </Text>
                <View style={styles.horariosGrid}>
                  {disp.horarios.map((horario) => (
                    <View key={horario} style={styles.horarioChip}>
                      <Text style={styles.horarioChipText}>{horario}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          ))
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
  addButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
  },
  emptyStateHint: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
    marginBottom: 24,
    textAlign: 'center',
  },
  emptyStateButton: {
    backgroundColor: '#BEEE02',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  emptyStateButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
  },
  card: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  cardDate: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  cardDay: {
    fontSize: 13,
    color: '#6B7280',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
  },
  editButton: {
    padding: 8,
  },
  deleteButton: {
    padding: 8,
  },
  horariosContainer: {
    gap: 12,
  },
  horariosTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  horariosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  horarioChip: {
    backgroundColor: '#BEEE02',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  horarioChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#202411',
  },
});
