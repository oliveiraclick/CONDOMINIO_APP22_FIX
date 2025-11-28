import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const CATEGORIAS = [
  'Encanador',
  'Eletricista',
  'Pintor',
  'Marceneiro',
  'Ar-Condicionado',
  'Limpeza',
  'Jardinagem',
  'Chaveiro',
  'Vidraceiro',
  'Outro',
];

const HORARIOS_MANHA = [
  { label: '08:00 - 11:00', value: '08:00-11:00' },
  { label: '11:01 - 12:00', value: '11:01-12:00' },
];

const HORARIOS_TARDE = [
  { label: '12:00 - 15:00', value: '12:00-15:00' },
  { label: '15:01 - 18:00', value: '15:01-18:00' },
];

export default function NewRequestScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  
  // Check if prestador was pre-selected from card group
  const prestadorId = params.prestador_id as string | undefined;
  const prestadorNome = params.prestador_nome as string | undefined;
  
  const [categoria, setCategoria] = useState('');
  const [descricao, setDescricao] = useState('');
  const [urgente, setUrgente] = useState(false);
  const [fotos, setFotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Agendamento
  const [dataServico, setDataServico] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [periodo, setPeriodo] = useState<'manha' | 'tarde' | ''>('');
  const [horario, setHorario] = useState('');

  useEffect(() => {
    // If prestador is pre-selected, set a default category
    if (prestadorId && prestadorNome) {
      setCategoria('Serviço Solicitado');
    }
  }, [prestadorId, prestadorNome]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images' as any,
      allowsEditing: false,
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setFotos([...fotos, `data:image/jpeg;base64,${result.assets[0].base64}`]);
    }
  };

  const removePhoto = (index: number) => {
    setFotos(fotos.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    console.log('🔍 Validando solicitação...');
    console.log('Categoria:', categoria);
    console.log('Descrição:', descricao);
    console.log('Fotos:', fotos.length);
    console.log('Urgente:', urgente);

    // Validação com mensagens específicas
    if (!categoria) {
      Alert.alert('Erro', 'Por favor, selecione uma categoria');
      return;
    }

    if (!descricao.trim()) {
      Alert.alert('Erro', 'Por favor, descreva o problema');
      return;
    }

    if (fotos.length === 0) {
      Alert.alert('Erro', 'Por favor, adicione pelo menos uma foto do problema');
      return;
    }

    if (!periodo) {
      Alert.alert('Erro', 'Por favor, selecione o período (Manhã ou Tarde)');
      return;
    }

    if (!horario) {
      Alert.alert('Erro', 'Por favor, selecione um horário');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      console.log('📤 Enviando solicitação...');
      
      const requestData: any = {
        categoria,
        descricao,
        urgente,
        fotos,
        data_servico: dataServico.toISOString().split('T')[0], // YYYY-MM-DD
        periodo,
        horario,
      };

      // If prestador was pre-selected, include prestador_id
      if (prestadorId) {
        requestData.prestador_id = prestadorId;
        console.log('🎯 Prestador pré-selecionado:', prestadorNome, prestadorId);
      }

      console.log('📅 Agendamento:', requestData.data_servico, requestData.periodo, requestData.horario);
      
      console.log('Dados:', JSON.stringify(requestData, null, 2));

      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/service-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(requestData),
      });

      console.log('📥 Status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Solicitação criada:', data);
        Alert.alert('Sucesso', 'Solicitação criada com sucesso!', [
          { 
            text: 'OK', 
            onPress: () => {
              console.log('📍 Navegando para home...');
              router.replace('/morador/home' as any);
            }
          }
        ]);
      } else {
        const data = await response.json();
        console.error('❌ Erro do servidor:', data);
        Alert.alert('Erro', data.detail || 'Erro ao criar solicitação');
      }
    } catch (error) {
      console.error('❌ Erro na requisição:', error);
      Alert.alert('Erro', 'Erro ao conectar com o servidor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nova Solicitação</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content}>
        {prestadorId && prestadorNome && (
          <View style={styles.prestadorSelectedCard}>
            <View style={styles.prestadorSelectedHeader}>
              <Ionicons name="checkmark-circle" size={24} color="#202411" />
              <Text style={styles.prestadorSelectedTitle}>Prestador Selecionado</Text>
            </View>
            <View style={styles.prestadorSelectedInfo}>
              <Ionicons name="person" size={20} color="#202411" />
              <Text style={styles.prestadorSelectedName}>{prestadorNome}</Text>
            </View>
            <Text style={styles.prestadorSelectedNote}>
              A solicitação será enviada diretamente para este prestador
            </Text>
          </View>
        )}

        <View style={styles.form}>
          <Text style={styles.label}>Categoria *</Text>
          <View style={styles.categoriesGrid}>
            {CATEGORIAS.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryButton,
                  categoria === cat && styles.categoryButtonActive
                ]}
                onPress={() => setCategoria(cat)}
              >
                <Text style={[
                  styles.categoryButtonText,
                  categoria === cat && styles.categoryButtonTextActive
                ]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Descrição do problema *</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Descreva detalhadamente o problema..."
            value={descricao}
            onChangeText={setDescricao}
            multiline
            numberOfLines={4}
            placeholderTextColor="#9CA3AF"
          />

          <TouchableOpacity
            style={styles.urgentToggle}
            onPress={() => setUrgente(!urgente)}
          >
            <View style={styles.urgentToggleLeft}>
              <Ionicons 
                name={urgente ? "flash" : "flash-outline"} 
                size={24} 
                color={urgente ? "#EF4444" : "#6B7280"}
              />
              <Text style={styles.urgentText}>Urgente</Text>
            </View>
            <View style={[
              styles.switch,
              urgente && styles.switchActive
            ]}>
              <View style={[
                styles.switchKnob,
                urgente && styles.switchKnobActive
              ]} />
            </View>
          </TouchableOpacity>

          <Text style={styles.label}>Fotos do problema *</Text>
          <View style={styles.photosContainer}>
            {fotos.map((foto, index) => (
              <View key={index} style={styles.photoWrapper}>
                <Image source={{ uri: foto }} style={styles.photo} />
                <TouchableOpacity
                  style={styles.removePhotoButton}
                  onPress={() => removePhoto(index)}
                >
                  <Ionicons name="close-circle" size={24} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity style={styles.addPhotoButton} onPress={pickImage}>
              <Ionicons name="camera" size={32} color="#6B7280" />
              <Text style={styles.addPhotoText}>Adicionar foto</Text>
            </TouchableOpacity>
          </View>

          {/* Agendamento */}
          <Text style={styles.label}>Agendamento do Serviço *</Text>
          
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar" size={24} color="#202411" />
            <Text style={styles.dateButtonText}>
              {dataServico.toLocaleDateString('pt-BR')}
            </Text>
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={dataServico}
              mode="date"
              display="default"
              minimumDate={new Date()}
              onChange={(event, selectedDate) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (selectedDate) {
                  setDataServico(selectedDate);
                }
              }}
            />
          )}

          <Text style={styles.subLabel}>Período</Text>
          <View style={styles.periodContainer}>
            <TouchableOpacity
              style={[
                styles.periodButton,
                periodo === 'manha' && styles.periodButtonActive,
              ]}
              onPress={() => {
                setPeriodo('manha');
                setHorario('');
              }}
            >
              <Ionicons
                name="sunny"
                size={24}
                color={periodo === 'manha' ? '#202411' : '#6B7280'}
              />
              <Text
                style={[
                  styles.periodButtonText,
                  periodo === 'manha' && styles.periodButtonTextActive,
                ]}
              >
                Manhã
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.periodButton,
                periodo === 'tarde' && styles.periodButtonActive,
              ]}
              onPress={() => {
                setPeriodo('tarde');
                setHorario('');
              }}
            >
              <Ionicons
                name="partly-sunny"
                size={24}
                color={periodo === 'tarde' ? '#202411' : '#6B7280'}
              />
              <Text
                style={[
                  styles.periodButtonText,
                  periodo === 'tarde' && styles.periodButtonTextActive,
                ]}
              >
                Tarde
              </Text>
            </TouchableOpacity>
          </View>

          {periodo && (
            <>
              <Text style={styles.subLabel}>Horário</Text>
              <View style={styles.horariosContainer}>
                {(periodo === 'manha' ? HORARIOS_MANHA : HORARIOS_TARDE).map((h) => (
                  <TouchableOpacity
                    key={h.value}
                    style={[
                      styles.horarioButton,
                      horario === h.value && styles.horarioButtonActive,
                    ]}
                    onPress={() => setHorario(h.value)}
                  >
                    <Ionicons
                      name="time"
                      size={20}
                      color={horario === h.value ? '#202411' : '#6B7280'}
                    />
                    <Text
                      style={[
                        styles.horarioButtonText,
                        horario === h.value && styles.horarioButtonTextActive,
                      ]}
                    >
                      {h.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.submitButtonText}>
              {loading ? 'Criando...' : 'Criar Solicitação'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  content: {
    flex: 1,
  },
  prestadorSelectedCard: {
    backgroundColor: '#BEEE02',
    marginHorizontal: 24,
    marginTop: 16,
    padding: 20,
    borderRadius: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#202411',
  },
  prestadorSelectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  prestadorSelectedTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
  },
  prestadorSelectedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  prestadorSelectedName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
  prestadorSelectedNote: {
    fontSize: 13,
    color: '#202411',
    fontStyle: 'italic',
  },
  form: {
    padding: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#202411',
    marginBottom: 12,
    marginTop: 16,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  categoryButtonActive: {
    borderColor: '#BEEE02',
    backgroundColor: '#BEEE02',
  },
  categoryButtonText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  categoryButtonTextActive: {
    color: '#202411',
    fontWeight: '700',
  },
  textArea: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minHeight: 120,
    textAlignVertical: 'top',
    color: '#202411',
  },
  urgentToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  urgentToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  urgentText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#202411',
  },
  switch: {
    width: 52,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#D1D5DB',
    padding: 2,
  },
  switchActive: {
    backgroundColor: '#EF4444',
  },
  switchKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  switchKnobActive: {
    transform: [{ translateX: 24 }],
  },
  photosContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  photoWrapper: {
    position: 'relative',
    width: 100,
    height: 100,
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  removePhotoButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
  },
  addPhotoButton: {
    width: 100,
    height: 100,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
  },
  addPhotoText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  subLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#202411',
    marginBottom: 12,
    marginTop: 16,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8,
  },
  dateButtonText: {
    fontSize: 16,
    color: '#202411',
    fontWeight: '500',
  },
  periodContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  periodButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  periodButtonActive: {
    backgroundColor: '#BEEE02',
    borderColor: '#BEEE02',
  },
  periodButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  periodButtonTextActive: {
    color: '#202411',
    fontWeight: '700',
  },
  horariosContainer: {
    gap: 12,
  },
  horarioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  horarioButtonActive: {
    backgroundColor: '#BEEE02',
    borderColor: '#BEEE02',
  },
  horarioButtonText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#6B7280',
  },
  horarioButtonTextActive: {
    color: '#202411',
    fontWeight: '700',
  },
  submitButton: {
    backgroundColor: '#BEEE02',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 32,
    marginBottom: 32,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#202411',
    fontSize: 16,
    fontWeight: '700',
  },
});
