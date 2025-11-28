import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, Image } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function EditarCadastroScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  
  const [nomeNegocio, setNomeNegocio] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [redeSocial, setRedeSocial] = useState('');
  const [descricaoNegocio, setDescricaoNegocio] = useState('');
  const [fotoPerfil, setFotoPerfil] = useState('');
  const [fotoCapa, setFotoCapa] = useState('');

  const formatarData = (text: string) => {
    // Remove tudo que não é número
    const numeros = text.replace(/\D/g, '');
    
    // Aplica a máscara DD/MM/AAAA
    if (numeros.length <= 2) {
      return numeros;
    } else if (numeros.length <= 4) {
      return `${numeros.slice(0, 2)}/${numeros.slice(2)}`;
    } else {
      return `${numeros.slice(0, 2)}/${numeros.slice(2, 4)}/${numeros.slice(4, 8)}`;
    }
  };

  const pickImagePerfil = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert('Permissão necessária', 'É necessário permitir acesso à galeria de fotos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setFotoPerfil(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  const pickImageCapa = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert('Permissão necessária', 'É necessário permitir acesso à galeria de fotos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setFotoCapa(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  useEffect(() => {
    loadDados();
  }, []);

  const loadDados = async () => {
    const userData = await AsyncStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      setNomeNegocio(user.nome_negocio || '');
      setDataNascimento(user.data_nascimento || '');
      setRedeSocial(user.rede_social || '');
      setDescricaoNegocio(user.descricao_negocio || '');
      setFotoPerfil(user.foto_perfil || '');
      setFotoCapa(user.foto_capa || '');
    }
  };

  const handleSalvar = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      
      // Enviar apenas os campos que foram preenchidos
      const updateData: any = {};
      if (nomeNegocio.trim()) updateData.nome_negocio = nomeNegocio.trim();
      if (dataNascimento.trim()) updateData.data_nascimento = dataNascimento.trim();
      if (redeSocial.trim()) updateData.rede_social = redeSocial.trim();
      if (descricaoNegocio.trim()) updateData.descricao_negocio = descricaoNegocio.trim();
      if (fotoPerfil) updateData.foto_perfil = fotoPerfil;
      if (fotoCapa) updateData.foto_capa = fotoCapa;
      
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/prestadores/perfil`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        const updatedUser = await response.json();
        await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
        
        // Recarregar todos os dados do AsyncStorage
        await loadDados();
        
        // Navegar direto (funciona na web e mobile)
        router.back();
      } else {
        const error = await response.json();
        alert(`Erro: ${error.detail || 'Não foi possível salvar'}`);
      }
    } catch (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro: Não foi possível salvar os dados');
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
        <Text style={styles.title}>Editar Cadastro</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Foto de Perfil */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Foto de Perfil/Avatar</Text>
          <Text style={styles.hint}>Foto que aparece no seu perfil público (quadrada)</Text>
          
          <TouchableOpacity style={styles.imageUploadButton} onPress={pickImagePerfil}>
            {fotoPerfil ? (
              <Image source={{ uri: fotoPerfil }} style={styles.imagePreview} resizeMode="cover" />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Ionicons name="person" size={40} color="#9CA3AF" />
                <Text style={styles.imagePlaceholderText}>Selecionar Foto</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Foto de Capa */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Foto de Capa/Banner</Text>
          <Text style={styles.hint}>Imagem de fundo do seu perfil (paisagem/horizontal)</Text>
          
          <TouchableOpacity style={styles.imageCoverUploadButton} onPress={pickImageCapa}>
            {fotoCapa ? (
              <Image source={{ uri: fotoCapa }} style={styles.imageCoverPreview} resizeMode="cover" />
            ) : (
              <View style={styles.imageCoverPlaceholder}>
                <Ionicons name="image" size={40} color="#9CA3AF" />
                <Text style={styles.imagePlaceholderText}>Selecionar Foto de Capa</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Nome do Negócio */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Nome do Negócio/Profissional</Text>
          <TextInput
            style={styles.input}
            value={nomeNegocio}
            onChangeText={setNomeNegocio}
            placeholder="Ex: Studio de Beleza"
            placeholderTextColor="#9CA3AF"
          />
        </View>

        {/* Data de Nascimento */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Data de Nascimento</Text>
          <TextInput
            style={styles.input}
            value={dataNascimento}
            onChangeText={(text) => setDataNascimento(formatarData(text))}
            placeholder="DD/MM/AAAA"
            placeholderTextColor="#9CA3AF"
            keyboardType="numeric"
            maxLength={10}
          />
        </View>

        {/* Rede Social */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Instagram/Facebook</Text>
          <TextInput
            style={styles.input}
            value={redeSocial}
            onChangeText={setRedeSocial}
            placeholder="@seu_usuario"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
          />
        </View>

        {/* Descrição */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Descrição do Negócio</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={descricaoNegocio}
            onChangeText={setDescricaoNegocio}
            placeholder="Conte um pouco sobre seu negócio..."
            placeholderTextColor="#9CA3AF"
            multiline
            numberOfLines={6}
          />
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Botão Salvar */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSalvar}
          disabled={loading}
        >
          <Ionicons name="checkmark-circle" size={24} color="#202411" />
          <Text style={styles.saveButtonText}>
            {loading ? 'Salvando...' : 'Salvar Dados'}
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
    height: 140,
    textAlignVertical: 'top',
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
  hint: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 12,
  },
  imageUploadButton: {
    width: 150,
    height: 150,
    borderRadius: 75,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    borderRadius: 75,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 8,
    textAlign: 'center',
  },
  imageCoverUploadButton: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
  },
  imageCoverPreview: {
    width: '100%',
    height: '100%',
  },
  imageCoverPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
