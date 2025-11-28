import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, Switch } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Oferta {
  id?: string;
  titulo: string;
  descricao?: string;
  preco?: string;
  tempo_estimado?: string;
  tipo: 'servico' | 'produto';
  ativo: boolean;
  disponivel_pedido?: boolean;
}

export default function OfertaFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const isEdit = !!params.id;

  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [preco, setPreco] = useState('');
  const [tempoEstimado, setTempoEstimado] = useState('');
  const [tipo, setTipo] = useState<'servico' | 'produto'>('servico');
  const [ativo, setAtivo] = useState(true);
  const [disponivelPedido, setDisponivelPedido] = useState(false);
  const [loading, setLoading] = useState(false);

  const formatarTempo = (text: string) => {
    // Remove tudo que não é número
    const numeros = text.replace(/\D/g, '');
    
    if (numeros === '') return '';
    
    const horas = parseInt(numeros);
    
    if (horas === 0) return '';
    if (horas < 60) return `${horas}min`;
    
    const h = Math.floor(horas / 60);
    const m = horas % 60;
    
    if (m === 0) return `${h}h`;
    return `${h}h${m}min`;
  };

  useEffect(() => {
    if (isEdit && params.id) {
      loadOferta(params.id as string);
    }
  }, [params.id]);

  const loadOferta = async (id: string) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/servicos/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setTitulo(data.titulo);
        setDescricao(data.descricao || '');
        setPreco(data.preco ? data.preco.toString() : '');
        setTempoEstimado(data.tempo_estimado || '');
        setTipo(data.tipo || 'servico');
        setAtivo(data.ativo);
        setDisponivelPedido(data.disponivel_pedido || false);
      }
    } catch (error) {
      console.error('Erro ao carregar oferta:', error);
      Alert.alert('Erro', 'Não foi possível carregar a oferta');
    }
  };

  const handleSave = async () => {
    if (!titulo.trim()) {
      Alert.alert('Atenção', 'O título da oferta é obrigatório');
      return;
    }

    if (tipo === 'servico' && !tempoEstimado.trim()) {
      Alert.alert('Atenção', 'Para serviços, o tempo estimado é obrigatório');
      return;
    }

    if (tipo === 'produto' && !preco) {
      Alert.alert('Atenção', 'Para produtos, o preço é obrigatório');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      
      const ofertaData = {
        titulo: titulo.trim(),
        descricao: descricao.trim() || undefined,
        preco: preco ? parseFloat(preco) : undefined,
        tempo_estimado: tempoEstimado.trim() || undefined,
        tipo,
        ativo,
        disponivel_pedido: tipo === 'produto' ? disponivelPedido : false,
      };

      const url = isEdit 
        ? `${EXPO_PUBLIC_BACKEND_URL}/api/servicos/${params.id}`
        : `${EXPO_PUBLIC_BACKEND_URL}/api/servicos`;
      
      const method = isEdit ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(ofertaData),
      });

      if (response.ok) {
        // Navegar direto (funciona na web e mobile)
        router.back();
      } else {
        const error = await response.json();
        alert(`Erro: ${error.detail || 'Não foi possível salvar a oferta'}`);
      }
    } catch (error) {
      console.error('Erro ao salvar oferta:', error);
      alert('Erro: Não foi possível salvar a oferta');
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
        <Text style={styles.title}>
          {isEdit ? 'Editar Serviço' : 'Novo Serviço'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Tipo de Oferta */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Tipo de Oferta *</Text>
          <View style={styles.tipoContainer}>
            <TouchableOpacity
              style={[styles.tipoButton, tipo === 'servico' && styles.tipoButtonActive]}
              onPress={() => setTipo('servico')}
            >
              <Ionicons name="construct" size={24} color={tipo === 'servico' ? '#202411' : '#6B7280'} />
              <Text style={[styles.tipoText, tipo === 'servico' && styles.tipoTextActive]}>
                Serviço
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tipoButton, tipo === 'produto' && styles.tipoButtonActive]}
              onPress={() => setTipo('produto')}
            >
              <Ionicons name="cube" size={24} color={tipo === 'produto' ? '#202411' : '#6B7280'} />
              <Text style={[styles.tipoText, tipo === 'produto' && styles.tipoTextActive]}>
                Produto
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Título */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Título *</Text>
          <TextInput
            style={styles.input}
            value={titulo}
            onChangeText={setTitulo}
            placeholder={tipo === 'servico' ? 'Ex: Unha da mão' : 'Ex: Sabonete artesanal'}
            placeholderTextColor="#9CA3AF"
          />
        </View>

        {/* Descrição */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Descrição (opcional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={descricao}
            onChangeText={setDescricao}
            placeholder={tipo === 'servico' ? 'Descreva o serviço' : 'Descreva o produto'}
            placeholderTextColor="#9CA3AF"
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Preço */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Preço {tipo === 'produto' ? '*' : '(opcional)'}
          </Text>
          <TextInput
            style={styles.input}
            value={preco}
            onChangeText={setPreco}
            placeholder="Ex: 50.00"
            placeholderTextColor="#9CA3AF"
            keyboardType="decimal-pad"
          />
        </View>

        {/* Tempo Estimado - Apenas para Serviços */}
        {tipo === 'servico' && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Tempo Estimado *</Text>
            <TextInput
              style={styles.input}
              value={tempoEstimado}
              onChangeText={(text) => setTempoEstimado(formatarTempo(text))}
              placeholder="Digite minutos (ex: 30, 60, 120)"
              placeholderTextColor="#9CA3AF"
              keyboardType="numeric"
            />
            <Text style={styles.hint}>Digite em minutos. Ex: 30 = 30min, 60 = 1h</Text>
          </View>
        )}

        {/* Status Ativo */}
        <View style={styles.switchGroup}>
          <View>
            <Text style={styles.label}>Oferta Ativa</Text>
            <Text style={styles.switchHint}>
              Desative se não quiser oferecer temporariamente
            </Text>
          </View>
          <Switch
            value={ativo}
            onValueChange={setAtivo}
            trackColor={{ false: '#E5E7EB', true: '#BEEE02' }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Botão Salvar */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          <Ionicons name="checkmark-circle" size={24} color="#202411" />
          <Text style={styles.saveButtonText}>
            {loading ? 'Salvando...' : isEdit ? 'Atualizar Serviço' : 'Criar Serviço'}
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
    paddingTop: 24,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#202411',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#202411',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
  },
  hint: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    fontStyle: 'italic',
  },
  switchGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  switchHint: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  tipoContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  tipoButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingVertical: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  tipoButtonActive: {
    backgroundColor: '#BEEE02',
    borderColor: '#BEEE02',
  },
  tipoText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  tipoTextActive: {
    color: '#202411',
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
