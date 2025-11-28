import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function PinsScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { id } = params; // service_request_id
  
  const [pins, setPins] = useState<any>(null);
  const [request, setRequest] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      // Load PINs
      const pinsResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/pins/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (pinsResponse.ok) {
        const pinsData = await pinsResponse.json();
        setPins(pinsData);
      }

      // Load request details
      const requestResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/service-requests/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (requestResponse.ok) {
        const requestData = await requestResponse.json();
        setRequest(requestData);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const getStatusInfo = () => {
    if (!pins) return { text: 'Carregando...', color: '#6b7280', icon: 'time' };

    if (pins.pin_saida_validado) {
      return {
        text: 'Serviço Concluído',
        color: '#10b981',
        icon: 'checkmark-circle',
        description: 'O prestador já finalizou o serviço',
      };
    }

    if (pins.pin_chegada_validado) {
      return {
        text: 'Em Andamento',
        color: '#3b82f6',
        icon: 'construct',
        description: 'O prestador está executando o serviço',
      };
    }

    return {
      text: 'Aguardando Início',
      color: '#f59e0b',
      icon: 'hourglass',
      description: 'Aguardando a chegada do prestador',
    };
  };

  if (!pins || !request) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1f2937" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>PINs de Acesso</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text>Carregando...</Text>
        </View>
      </View>
    );
  }

  const statusInfo = getStatusInfo();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1f2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>PINs de Acesso</Text>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Ionicons name="refresh" size={24} color="#2563eb" />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={[styles.statusCard, { backgroundColor: `${statusInfo.color}20` }]}>
          <Ionicons name={statusInfo.icon as any} size={48} color={statusInfo.color} />
          <Text style={[styles.statusTitle, { color: statusInfo.color }]}>
            {statusInfo.text}
          </Text>
          <Text style={styles.statusDescription}>{statusInfo.description}</Text>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Informações do Serviço</Text>
          <View style={styles.infoRow}>
            <Ionicons name="construct" size={20} color="#6b7280" />
            <Text style={styles.infoText}>{request.categoria}</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="person" size={20} color="#6b7280" />
            <Text style={styles.infoText}>{request.prestador_nome || 'Prestador'}</Text>
          </View>
        </View>

        {/* PIN de Chegada */}
        <View style={styles.pinCard}>
          <View style={styles.pinHeader}>
            <View style={styles.pinHeaderLeft}>
              <Ionicons name="log-in" size={24} color="#2563eb" />
              <Text style={styles.pinTitle}>PIN de Chegada</Text>
            </View>
            {pins.pin_chegada_validado && (
              <Ionicons name="checkmark-circle" size={24} color="#10b981" />
            )}
          </View>
          
          <View style={[styles.pinCodeContainer, pins.pin_chegada_validado && styles.pinValidado]}>
            <Text style={styles.pinCode}>{pins.pin_chegada}</Text>
          </View>
          
          <Text style={styles.pinDescription}>
            {pins.pin_chegada_validado 
              ? `Validado em ${new Date(pins.pin_chegada_validado_at).toLocaleString('pt-BR')}`
              : 'Forneça este PIN quando o prestador chegar'}
          </Text>
        </View>

        {/* PIN de Saída */}
        <View style={styles.pinCard}>
          <View style={styles.pinHeader}>
            <View style={styles.pinHeaderLeft}>
              <Ionicons name="log-out" size={24} color="#ef4444" />
              <Text style={styles.pinTitle}>PIN de Saída</Text>
            </View>
            {pins.pin_saida_validado && (
              <Ionicons name="checkmark-circle" size={24} color="#10b981" />
            )}
          </View>
          
          <View style={[styles.pinCodeContainer, pins.pin_saida_validado && styles.pinValidado]}>
            <Text style={styles.pinCode}>{pins.pin_saida}</Text>
          </View>
          
          <Text style={styles.pinDescription}>
            {pins.pin_saida_validado 
              ? `Validado em ${new Date(pins.pin_saida_validado_at).toLocaleString('pt-BR')}`
              : pins.pin_chegada_validado
                ? 'Forneça este PIN quando o serviço for concluído'
                : 'Disponível após validar PIN de chegada'}
          </Text>
        </View>

        {!pins.pin_chegada_validado && (
          <View style={styles.instructionsCard}>
            <Ionicons name="information-circle" size={24} color="#2563eb" />
            <View style={styles.instructionsContent}>
              <Text style={styles.instructionsTitle}>Como funciona?</Text>
              <Text style={styles.instructionsText}>
                1. Quando o prestador chegar, ele solicitará o PIN de chegada{'\n'}
                2. Forneça o código para validar o início do serviço{'\n'}
                3. Após concluído, forneça o PIN de saída para finalizar
              </Text>
            </View>
          </View>
        )}

        {pins.pin_saida_validado && (
          <View style={styles.completedCard}>
            <Ionicons name="trophy" size={48} color="#10b981" />
            <Text style={styles.completedTitle}>Serviço Concluído!</Text>
            <Text style={styles.completedText}>
              Agora você pode avaliar o serviço prestado
            </Text>
            <TouchableOpacity 
              style={styles.rateButton}
              onPress={() => router.push(`/morador/evaluate-service/${id}` as any)}
            >
              <Ionicons name="star" size={20} color="#fff" />
              <Text style={styles.rateButtonText}>Avaliar Serviço</Text>
            </TouchableOpacity>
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
    padding: 16,
    paddingTop: 60,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 8,
  },
  refreshButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  statusCard: {
    margin: 16,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 4,
  },
  statusDescription: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 15,
    color: '#4b5563',
  },
  pinCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pinHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  pinHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pinTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  pinCodeContainer: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderStyle: 'dashed',
    marginBottom: 12,
  },
  pinValidado: {
    backgroundColor: '#d1fae5',
    borderColor: '#10b981',
    borderStyle: 'solid',
  },
  pinCode: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#1f2937',
    letterSpacing: 8,
  },
  pinDescription: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  instructionsCard: {
    flexDirection: 'row',
    backgroundColor: '#eff6ff',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  instructionsContent: {
    flex: 1,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e40af',
    marginBottom: 8,
  },
  instructionsText: {
    fontSize: 14,
    color: '#1e40af',
    lineHeight: 20,
  },
  completedCard: {
    backgroundColor: '#d1fae5',
    marginHorizontal: 16,
    marginBottom: 32,
    padding: 32,
    borderRadius: 16,
    alignItems: 'center',
  },
  completedTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#065f46',
    marginTop: 16,
    marginBottom: 8,
  },
  completedText: {
    fontSize: 14,
    color: '#047857',
    marginBottom: 24,
    textAlign: 'center',
  },
  rateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#10b981',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  rateButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});