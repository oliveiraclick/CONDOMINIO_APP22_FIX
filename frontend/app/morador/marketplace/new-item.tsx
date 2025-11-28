import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const CATEGORIAS = ['Móveis', 'Eletrônicos', 'Eletrodomésticos', 'Decoração', 'Roupas', 'Livros', 'Esportes', 'Brinquedos', 'Outro'];
const CONDICOES = ['Novo', 'Semi-novo', 'Usado'];

export default function NewMarketplaceItemScreen() {
  const router = useRouter();
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [preco, setPreco] = useState('');
  const [categoria, setCategoria] = useState('');
  const [condicao, setCondicao] = useState('');
  const [fotos, setFotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    if (fotos.length >= 5) {
      Alert.alert('Limite atingido', 'Você pode adicionar no máximo 5 fotos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images' as any,
      allowsEditing: false,
      allowsMultipleSelection: true,
      quality: 0.5,
      base64: true,
      selectionLimit: 5 - fotos.length,
    });

    if (!result.canceled && result.assets) {
      const newImages = result.assets
        .filter(asset => asset.base64)
        .map(asset => `data:image/jpeg;base64,${asset.base64}`)
        .slice(0, 5 - fotos.length);
      
      setFotos([...fotos, ...newImages]);
    }
  };

  const removePhoto = (index: number) => {
    setFotos(fotos.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!titulo.trim() || !descricao.trim() || !preco.trim() || !categoria || !condicao || fotos.length === 0) {
      Alert.alert('Atenção', 'Preencha todos os campos e adicione pelo menos uma foto');
      return;
    }

    setLoading(true);
    
    try {
      const token = await AsyncStorage.getItem('token');
      
      const requestData = {
        titulo,
        descricao,
        preco: parseFloat(preco),
        categoria,
        condicao: condicao.toLowerCase(),
        fotos,
      };

      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/marketplace`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      if (response.ok) {
        Alert.alert('Sucesso', 'Anúncio criado com sucesso!');
        router.replace('/morador/marketplace/meus-anuncios' as any);
      } else {
        const error = await response.json();
        Alert.alert('Erro', error.detail || 'Erro ao criar anúncio');
      }
    } catch (error) {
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
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Novo Anúncio</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Photos Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fotos ({fotos.length}/5)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photosScroll}>
            {fotos.map((foto, index) => (
              <View key={index} style={styles.photoCard}>
                <Image source={{ uri: foto }} style={styles.photo} />
                <TouchableOpacity style={styles.removePhotoButton} onPress={() => removePhoto(index)}>
                  <Ionicons name="close-circle" size={24} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))}
            
            {fotos.length < 5 && (
              <TouchableOpacity style={styles.addPhotoButton} onPress={pickImage}>
                <Ionicons name="camera-outline" size={32} color="#6B7280" />
                <Text style={styles.addPhotoText}>Adicionar</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>

        {/* Form */}
        <View style={styles.section}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Título *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Sofá 3 lugares"
              value={titulo}
              onChangeText={setTitulo}
              placeholderTextColor="#9CA3AF"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Preço *</Text>
            <View style={styles.priceInput}>
              <Text style={styles.currency}>R$</Text>
              <TextInput
                style={styles.input}
                placeholder="0,00"
                value={preco}
                onChangeText={setPreco}
                keyboardType="decimal-pad"
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Categoria *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
              {CATEGORIAS.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, categoria === cat && styles.chipActive]}
                  onPress={() => setCategoria(cat)}
                >
                  <Text style={[styles.chipText, categoria === cat && styles.chipTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Condição *</Text>
            <View style={styles.row}>
              {CONDICOES.map((cond) => (
                <TouchableOpacity
                  key={cond}
                  style={[styles.conditionButton, condicao === cond && styles.conditionButtonActive]}
                  onPress={() => setCondicao(cond)}
                >
                  <Text style={[styles.conditionText, condicao === cond && styles.conditionTextActive]}>
                    {cond}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Descrição *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Descreva o item..."
              value={descricao}
              onChangeText={setDescricao}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              placeholderTextColor="#9CA3AF"
            />
          </View>
        </View>
      </ScrollView>

      {/* Bottom Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitButtonText}>
            {loading ? 'Publicando...' : 'Publicar Anúncio'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingTop: 60, paddingBottom: 20,
    backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E5E7EB'
  },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#202411' },
  content: { flex: 1 },
  section: { padding: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#202411', marginBottom: 12 },
  photosScroll: { marginHorizontal: -24, paddingHorizontal: 24 },
  photoCard: { position: 'relative', marginRight: 12 },
  photo: { width: 120, height: 120, borderRadius: 12 },
  removePhotoButton: { position: 'absolute', top: -8, right: -8, backgroundColor: '#FFFFFF', borderRadius: 12 },
  addPhotoButton: {
    width: 120, height: 120, borderRadius: 12, backgroundColor: '#F9FAFB',
    borderWidth: 2, borderColor: '#E5E7EB', borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center'
  },
  addPhotoText: { fontSize: 12, color: '#6B7280', marginTop: 8 },
  inputGroup: { marginBottom: 20 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#202411', marginBottom: 8 },
  input: {
    backgroundColor: '#F9FAFB', borderRadius: 12, padding: 16,
    fontSize: 16, color: '#202411', borderWidth: 1, borderColor: '#E5E7EB'
  },
  priceInput: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', borderRadius: 12, paddingLeft: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  currency: { fontSize: 16, fontWeight: '700', color: '#202411', marginRight: 8 },
  textArea: { minHeight: 120, textAlignVertical: 'top' },
  chipsScroll: { marginHorizontal: -24, paddingHorizontal: 24 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
    backgroundColor: '#F9FAFB', marginRight: 8, borderWidth: 1, borderColor: '#E5E7EB'
  },
  chipActive: { backgroundColor: '#BEEE02', borderColor: '#BEEE02' },
  chipText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
  chipTextActive: { color: '#202411' },
  row: { flexDirection: 'row', gap: 12 },
  conditionButton: {
    flex: 1, paddingVertical: 12, borderRadius: 12,
    backgroundColor: '#F9FAFB', alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB'
  },
  conditionButtonActive: { backgroundColor: '#BEEE02', borderColor: '#BEEE02' },
  conditionText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
  conditionTextActive: { color: '#202411' },
  bottomBar: { padding: 24, paddingBottom: 32, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  submitButton: { backgroundColor: '#BEEE02', borderRadius: 12, padding: 18, alignItems: 'center' },
  submitButtonDisabled: { opacity: 0.6 },
  submitButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
});
