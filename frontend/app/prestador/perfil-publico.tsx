import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, Linking, Dimensions, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
const { width } = Dimensions.get('window');

interface Oferta {
  id: string;
  titulo: string;
  descricao?: string;
  preco?: number;
  tempo_estimado?: string;
  tipo: string;
  foto?: string;
}

interface Post {
  id: string;
  texto?: string;
  imagem?: string;
  created_at?: string;
}

interface GaleriaFoto {
  id: string;
  imagem?: string;
  legenda?: string;
}

interface Avaliacao {
  id: string;
  morador_nome: string;
  nota: number;
  comentario?: string;
  created_at?: string;
}

interface PerfilPublico {
  id: string;
  nome: string;
  nome_negocio: string;
  descricao_negocio?: string;
  telefone?: string;
  email?: string;
  rede_social?: string;
  foto_perfil?: string;
  foto_capa?: string;
  no_condominio: boolean;
  is_morador: boolean;
  media_avaliacoes: number;
  total_avaliacoes: number;
  ofertas: Oferta[];
  posts: Post[];
  galeria: GaleriaFoto[];
  avaliacoes: Avaliacao[];
}

export default function PerfilPublicoScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const prestadorId = params.id as string;
  
  const [perfil, setPerfil] = useState<PerfilPublico | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [mostrarAvaliacoes, setMostrarAvaliacoes] = useState(false);

  useEffect(() => {
    if (prestadorId) {
      loadPerfilPublico();
    }
  }, [prestadorId]);

  const loadPerfilPublico = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');
      
      const response = await fetch(
        `${EXPO_PUBLIC_BACKEND_URL}/api/prestadores/${prestadorId}/perfil-publico`,
        {
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        setPerfil(data);
      }
    } catch (error) {
      console.error('Erro ao carregar perfil público:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenWhatsApp = () => {
    if (perfil?.telefone) {
      const phone = perfil.telefone.replace(/\D/g, '');
      Linking.openURL(`https://wa.me/55${phone}`);
    }
  };

  const handleOpenSocial = () => {
    if (perfil?.rede_social) {
      const username = perfil.rede_social.replace('@', '');
      Linking.openURL(`https://instagram.com/${username}`);
    }
  };

  const renderStars = (media: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Ionicons
          key={i}
          name={i <= media ? 'star' : i - 0.5 <= media ? 'star-half' : 'star-outline'}
          size={18}
          color="#FFB800"
        />
      );
    }
    return stars;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Carregando perfil...</Text>
      </View>
    );
  }

  if (!perfil) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#EF4444" />
        <Text style={styles.errorText}>Perfil não encontrado</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero Section com Foto de Capa e Avatar */}
        <View style={styles.heroSection}>
          {/* Foto de Capa */}
          {perfil.foto_capa ? (
            <Image source={{ uri: perfil.foto_capa }} style={styles.coverImage} resizeMode="cover" />
          ) : (
            <View style={[styles.coverImage, styles.coverPlaceholder]} />
          )}

          {/* Botão Voltar */}
          <TouchableOpacity style={styles.backIconButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Avatar sobreposto */}
          <View style={styles.avatarContainer}>
            {perfil.foto_perfil ? (
              <Image source={{ uri: perfil.foto_perfil }} style={styles.avatar} resizeMode="cover" />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Ionicons name="person" size={40} color="#9CA3AF" />
              </View>
            )}
          </View>
        </View>

        {/* Informações Principais */}
        <View style={styles.mainInfo}>
          <Text style={styles.businessName}>{perfil.nome_negocio}</Text>
          
          {/* Tags */}
          <View style={styles.tagsRow}>
            <View style={[styles.badge, perfil.is_morador ? styles.badgeMorador : styles.badgeExterno]}>
              <Text style={[styles.badgeText, !perfil.is_morador && styles.badgeTextExterno]}>
                {perfil.is_morador ? 'Morador' : 'Externo'}
              </Text>
            </View>
            
            {perfil.no_condominio && (
              <View style={styles.badgeStatus}>
                <Ionicons name="checkmark-circle" size={14} color="#FFFFFF" />
                <Text style={styles.badgeText}>No condomínio</Text>
              </View>
            )}
          </View>

          {/* Avaliações */}
          <View style={styles.ratingsSection}>
            <View style={styles.starsRow}>
              {renderStars(perfil.media_avaliacoes)}
              <Text style={styles.ratingText}>
                {perfil.media_avaliacoes.toFixed(1)} ({perfil.total_avaliacoes} avaliações)
              </Text>
            </View>
          </View>

          {/* Descrição */}
          {perfil.descricao_negocio && (
            <Text style={styles.description}>{perfil.descricao_negocio}</Text>
          )}

          {/* Botões de Ação */}
          <View style={styles.actionButtons}>
            {perfil.telefone && (
              <TouchableOpacity style={styles.actionButton} onPress={handleOpenWhatsApp}>
                <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>WhatsApp</Text>
              </TouchableOpacity>
            )}
            
            {perfil.rede_social && (
              <TouchableOpacity style={[styles.actionButton, styles.actionButtonSecondary]} onPress={handleOpenSocial}>
                <Ionicons name="logo-instagram" size={20} color="#202411" />
                <Text style={[styles.actionButtonText, styles.actionButtonTextSecondary]}>Instagram</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Serviços/Produtos */}
        {perfil.ofertas.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Serviços e Produtos</Text>
            {perfil.ofertas.map((oferta) => (
              <View key={oferta.id} style={styles.ofertaCard}>
                {oferta.foto && (
                  <Image source={{ uri: oferta.foto }} style={styles.ofertaImage} resizeMode="cover" />
                )}
                <View style={styles.ofertaInfo}>
                  <Text style={styles.ofertaTitulo}>{oferta.titulo}</Text>
                  {oferta.descricao && (
                    <Text style={styles.ofertaDescricao} numberOfLines={2}>{oferta.descricao}</Text>
                  )}
                  <View style={styles.ofertaFooter}>
                    {oferta.preco && (
                      <Text style={styles.ofertaPreco}>R$ {oferta.preco.toFixed(2)}</Text>
                    )}
                    {oferta.tempo_estimado && (
                      <Text style={styles.ofertaTempo}>{oferta.tempo_estimado}</Text>
                    )}
                  </View>
                  {oferta.tipo === 'produto' && (
                    <TouchableOpacity 
                      style={styles.addCarrinhoButton}
                      onPress={async () => {
                        try {
                          const token = await AsyncStorage.getItem('token');
                          const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/carrinho`, {
                            method: 'POST',
                            headers: {
                              'Authorization': `Bearer ${token}`,
                              'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({ produto_id: oferta.id, quantidade: 1 })
                          });
                          if (response.ok) {
                            Alert.alert('Sucesso', 'Produto adicionado ao carrinho!');
                          }
                        } catch (error) {
                          Alert.alert('Erro', 'Não foi possível adicionar ao carrinho');
                        }
                      }}
                    >
                      <Ionicons name="cart-outline" size={16} color="#202411" />
                      <Text style={styles.addCarrinhoButtonText}>Adicionar</Text>
                    </TouchableOpacity>
                  )}
                  {oferta.tipo === 'servico' && (
                    <TouchableOpacity 
                      style={styles.agendarButton}
                      onPress={() => {
                        router.push(`/morador/agendar-servico?servico_id=${oferta.id}&prestador_id=${perfil.id}&servico_nome=${encodeURIComponent(oferta.titulo)}` as any);
                      }}
                    >
                      <Ionicons name="calendar-outline" size={16} color="#FFFFFF" />
                      <Text style={styles.agendarButtonText}>Agendar</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Galeria */}
        {perfil.galeria.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Galeria</Text>
            <View style={styles.galeriaGrid}>
              {perfil.galeria.map((foto) => (
                <View key={foto.id} style={styles.galeriaItem}>
                  {foto.imagem && (
                    <Image source={{ uri: foto.imagem }} style={styles.galeriaImage} resizeMode="cover" />
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Posts */}
        {perfil.posts.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Novidades</Text>
            {perfil.posts.map((post) => (
              <View key={post.id} style={styles.postCard}>
                {post.imagem && (
                  <Image source={{ uri: post.imagem }} style={styles.postImage} resizeMode="cover" />
                )}
                {post.texto && (
                  <Text style={styles.postTexto}>{post.texto}</Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Avaliações */}
        {perfil.avaliacoes.length > 0 && (
          <View style={styles.section}>
            <TouchableOpacity 
              style={styles.avaliacoesHeader}
              onPress={() => setMostrarAvaliacoes(!mostrarAvaliacoes)}
            >
              <Text style={styles.sectionTitle}>Avaliações ({perfil.total_avaliacoes})</Text>
              <Ionicons 
                name={mostrarAvaliacoes ? 'chevron-up' : 'chevron-down'} 
                size={24} 
                color="#202411" 
              />
            </TouchableOpacity>
            
            {mostrarAvaliacoes && perfil.avaliacoes.map((avaliacao) => (
              <View key={avaliacao.id} style={styles.avaliacaoCard}>
                <View style={styles.avaliacaoHeader}>
                  <Text style={styles.avaliacaoNome}>{avaliacao.morador_nome}</Text>
                  <View style={styles.avaliacaoStars}>
                    {renderStars(avaliacao.nota)}
                  </View>
                </View>
                {avaliacao.comentario && (
                  <Text style={styles.avaliacaoComentario}>{avaliacao.comentario}</Text>
                )}
              </View>
            ))}
          </View>
        )}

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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 24,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#EF4444',
    marginTop: 16,
    marginBottom: 24,
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#BEEE02',
    borderRadius: 8,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
  },
  heroSection: {
    position: 'relative',
    height: 250,
  },
  coverImage: {
    width: '100%',
    height: 200,
  },
  coverPlaceholder: {
    backgroundColor: '#BEEE02',
  },
  backIconButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 24,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    borderRadius: 60,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainInfo: {
    padding: 24,
    paddingTop: 16,
  },
  businessName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  badgeMorador: {
    backgroundColor: '#10B981',
  },
  badgeExterno: {
    backgroundColor: '#E5E7EB',
  },
  badgeStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#BEEE02',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  badgeTextExterno: {
    color: '#202411',
  },
  ratingsSection: {
    marginBottom: 16,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ratingText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: '#6B7280',
    marginBottom: 24,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#25D366',
  },
  actionButtonSecondary: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  actionButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  actionButtonTextSecondary: {
    color: '#202411',
  },
  section: {
    padding: 24,
    borderTopWidth: 8,
    borderTopColor: '#F9FAFB',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 16,
  },
  ofertaCard: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
  },
  ofertaImage: {
    width: 100,
    height: 100,
  },
  ofertaInfo: {
    flex: 1,
    padding: 12,
  },
  ofertaTitulo: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  ofertaDescricao: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 8,
  },
  ofertaFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ofertaPreco: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
  },
  ofertaTempo: {
    fontSize: 12,
    color: '#6B7280',
  },
  galeriaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  galeriaItem: {
    width: (width - 64) / 3,
    height: (width - 64) / 3,
  },
  galeriaImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  postCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
  },
  postImage: {
    width: '100%',
    height: 200,
  },
  postTexto: {
    padding: 16,
    fontSize: 14,
    lineHeight: 20,
    color: '#202411',
  },
  avaliacoesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  avaliacaoCard: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  avaliacaoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  avaliacaoNome: {
    fontSize: 14,
    fontWeight: '700',
    color: '#202411',
  },
  avaliacaoStars: {
    flexDirection: 'row',
    gap: 2,
  },
  avaliacaoComentario: {
    fontSize: 13,
    lineHeight: 18,
    color: '#6B7280',
  },
  addCarrinhoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#BEEE02',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 8,
  },
  addCarrinhoButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#202411',
  },
  agendarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#202411',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 8,
  },
  agendarButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#BEEE02',
  },
});
