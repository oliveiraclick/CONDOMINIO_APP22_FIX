import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Notificacao {
  id: string;
  tipo: 'pedido' | 'agendamento' | 'mensagem' | 'sistema';
  titulo: string;
  mensagem: string;
  lida: boolean;
  created_at: string;
}

const NOTIFICATION_ICONS: Record<string, string> = {
  pedido: 'cart-outline',
  agendamento: 'calendar-outline',
  mensagem: 'chatbubble-outline',
  sistema: 'notifications-outline',
};

const NOTIFICATION_COLORS: Record<string, string> = {
  pedido: '#10B981',
  agendamento: '#3B82F6',
  mensagem: '#8B5CF6',
  sistema: '#F59E0B',
};

export default function NotificacoesScreen() {
  const router = useRouter();
  const [notificacoes, setNotificacoes] = useState<Notificacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadNotificacoes();
  }, []);

  const loadNotificacoes = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/notificacoes`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setNotificacoes(data);
      }
    } catch (error) {
      console.error('Erro ao carregar notificações:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleMarcarComoLida = async (notifId: string) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/notificacoes/${notifId}/ler`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        loadNotificacoes();
      }
    } catch (error) {
      console.error('Erro ao marcar como lida:', error);
    }
  };

  const handleMarcarTodasComoLidas = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/notificacoes/ler-todas`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        loadNotificacoes();
        Alert.alert('Sucesso', 'Todas as notificações foram marcadas como lidas');
      }
    } catch (error) {
      console.error('Erro ao marcar todas como lidas:', error);
      Alert.alert('Erro', 'Não foi possível marcar as notificações como lidas');
    }
  };

  const handleDeletar = async (notifId: string) => {
    Alert.alert(
      'Deletar Notificação',
      'Tem certeza que deseja deletar esta notificação?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Deletar',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/notificacoes/${notifId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
              });

              if (response.ok) {
                loadNotificacoes();
              } else {
                Alert.alert('Erro', 'Não foi possível deletar a notificação');
              }
            } catch (error) {
              console.error('Erro ao deletar notificação:', error);
              Alert.alert('Erro', 'Não foi possível deletar a notificação');
            }
          }
        }
      ]
    );
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadNotificacoes();
  };

  const formatarData = (dataStr: string) => {
    const data = new Date(dataStr);
    const agora = new Date();
    const diffMs = agora.getTime() - data.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHoras = Math.floor(diffMs / 3600000);
    const diffDias = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Agora';
    if (diffMins < 60) return `${diffMins}min atrás`;
    if (diffHoras < 24) return `${diffHoras}h atrás`;
    if (diffDias < 7) return `${diffDias}d atrás`;
    
    return data.toLocaleDateString('pt-BR');
  };

  const naoLidas = notificacoes.filter(n => !n.lida).length;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.title}>Notificações</Text>
          {naoLidas > 0 && (
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>{naoLidas}</Text>
            </View>
          )}
        </View>
        {naoLidas > 0 && (
          <TouchableOpacity onPress={handleMarcarTodasComoLidas}>
            <Text style={styles.marcarTodasText}>Marcar todas</Text>
          </TouchableOpacity>
        )}
        {naoLidas === 0 && <View style={{ width: 40 }} />}
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#BEEE02"
            colors={['#BEEE02']}
          />
        }
      >
        {loading ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>Carregando...</Text>
          </View>
        ) : notificacoes.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="notifications-off-outline" size={64} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>Nenhuma notificação</Text>
            <Text style={styles.emptyStateHint}>
              Você será notificado sobre pedidos, agendamentos e mensagens
            </Text>
          </View>
        ) : (
          notificacoes.map((notif) => (
            <TouchableOpacity
              key={notif.id}
              style={[styles.notifCard, !notif.lida && styles.notifCardUnread]}
              onPress={() => handleMarcarComoLida(notif.id)}
              activeOpacity={0.7}
            >
              <View style={styles.notifIconContainer}>
                <View style={[
                  styles.notifIcon,
                  { backgroundColor: NOTIFICATION_COLORS[notif.tipo] + '20' }
                ]}>
                  <Ionicons
                    name={NOTIFICATION_ICONS[notif.tipo] as any}
                    size={24}
                    color={NOTIFICATION_COLORS[notif.tipo]}
                  />
                </View>
                {!notif.lida && <View style={styles.unreadDot} />}
              </View>

              <View style={styles.notifContent}>
                <Text style={styles.notifTitulo}>{notif.titulo}</Text>
                <Text style={styles.notifMensagem} numberOfLines={2}>
                  {notif.mensagem}
                </Text>
                <Text style={styles.notifData}>{formatarData(notif.created_at)}</Text>
              </View>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDeletar(notif.id)}
              >
                <Ionicons name="trash-outline" size={20} color="#EF4444" />
              </TouchableOpacity>
            </TouchableOpacity>
          ))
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
  },
  headerBadge: {
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  headerBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  marcarTodasText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#BEEE02',
  },
  content: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 100,
    paddingHorizontal: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginTop: 16,
  },
  emptyStateHint: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
  notifCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 16,
  },
  notifCardUnread: {
    backgroundColor: '#F9FAFB',
  },
  notifIconContainer: {
    position: 'relative',
  },
  notifIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#EF4444',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  notifContent: {
    flex: 1,
    gap: 4,
  },
  notifTitulo: {
    fontSize: 15,
    fontWeight: '700',
    color: '#202411',
  },
  notifMensagem: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  notifData: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  deleteButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
