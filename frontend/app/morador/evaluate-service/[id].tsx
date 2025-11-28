import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function EvaluateServiceScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { id } = params; // service_request_id
  
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [request, setRequest] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadServiceData();
  }, [id]);

  const loadServiceData = async () => {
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
      console.error('Erro ao carregar dados do serviço:', error);
    }
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert('Atenção', 'Por favor, selecione uma avaliação');
      return;
    }

    if (!comment.trim()) {
      Alert.alert('Atenção', 'Por favor, escreva um comentário sobre o serviço');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/service-requests/${id}/rate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          service_request_id: id,
          nota: rating,
          comentario: comment,
        }),
      });

      if (response.ok) {
        Alert.alert(
          'Sucesso!',
          'Avaliação enviada com sucesso',
          [{ text: 'OK', onPress: () => router.replace('/morador/home' as any) }]
        );
      } else {
        const errorData = await response.json();
        Alert.alert('Erro', errorData.detail || 'Erro ao enviar avaliação');
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível conectar ao servidor');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (!request) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1f2937" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Avaliar Serviço</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text>Carregando...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1f2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Avaliar Serviço</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.serviceCard}>
          <View style={styles.serviceHeader}>
            <Ionicons name="checkmark-circle" size={48} color="#10b981" />
            <Text style={styles.serviceTitle}>Serviço Concluído!</Text>
          </View>
          
          <View style={styles.serviceInfo}>
            <View style={styles.infoRow}>
              <Ionicons name="construct" size={20} color="#6b7280" />
              <Text style={styles.infoText}>{request.categoria}</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="person" size={20} color="#6b7280" />
              <Text style={styles.infoText}>{request.prestador_nome || 'Prestador'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.ratingSection}>
          <Text style={styles.sectionTitle}>Como foi o serviço?</Text>
          <Text style={styles.sectionSubtitle}>Sua avaliação é importante para nós</Text>
          
          <View style={styles.starsContainer}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                onPress={() => setRating(star)}
                style={styles.starButton}
              >
                <Ionicons
                  name={star <= rating ? 'star' : 'star-outline'}
                  size={48}
                  color={star <= rating ? '#fbbf24' : '#d1d5db'}
                />
              </TouchableOpacity>
            ))}
          </View>

          {rating > 0 && (
            <View style={styles.ratingLabel}>
              <Text style={styles.ratingLabelText}>
                {rating === 1 && 'Muito Ruim'}
                {rating === 2 && 'Ruim'}
                {rating === 3 && 'Regular'}
                {rating === 4 && 'Bom'}
                {rating === 5 && 'Excelente'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.commentSection}>
          <Text style={styles.sectionTitle}>Conte-nos mais</Text>
          <Text style={styles.sectionSubtitle}>O que você achou do serviço?</Text>
          
          <TextInput
            style={styles.commentInput}
            placeholder="Escreva seu comentário aqui..."
            placeholderTextColor="#9ca3af"
            multiline
            numberOfLines={6}
            value={comment}
            onChangeText={setComment}
            textAlignVertical="top"
          />
        </View>

        <TouchableOpacity
          style={[styles.submitButton, (rating === 0 || loading) && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={rating === 0 || loading}
        >
          <Ionicons name="send" size={20} color="#fff" />
          <Text style={styles.submitButtonText}>
            {loading ? 'Enviando...' : 'Enviar Avaliação'}
          </Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  serviceCard: {
    backgroundColor: '#BEEE02',
    marginHorizontal: 24,
    marginTop: 16,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  serviceHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  serviceTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#202411',
    marginTop: 12,
  },
  serviceInfo: {
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
  },
  infoText: {
    fontSize: 15,
    color: '#202411',
    fontWeight: '500',
  },
  ratingSection: {
    backgroundColor: '#F9FAFB',
    marginHorizontal: 24,
    marginTop: 16,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
  },
  starsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  starButton: {
    padding: 4,
  },
  ratingLabel: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  ratingLabelText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
  commentSection: {
    backgroundColor: '#F9FAFB',
    marginHorizontal: 24,
    marginTop: 16,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  commentInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minHeight: 150,
    color: '#202411',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#BEEE02',
    marginHorizontal: 24,
    marginTop: 24,
    marginBottom: 24,
    paddingVertical: 18,
    borderRadius: 12,
  },
  submitButtonDisabled: {
    backgroundColor: '#9CA3AF',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitButtonText: {
    color: '#202411',
    fontSize: 16,
    fontWeight: '700',
  },
});