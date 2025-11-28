import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function RegisterChoiceScreen() {
  const router = useRouter();

  const handleChoice = (type: string) => {
    router.push({
      pathname: '/register-info' as any,
      params: { userType: type },
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#202411" />
          </TouchableOpacity>
        </View>

        {/* Title */}
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Criar Conta</Text>
          <Text style={styles.subtitle}>Escolha o tipo de cadastro</Text>
        </View>

        {/* Options */}
        <View style={styles.optionsContainer}>
          {/* Morador Option */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => handleChoice('morador')}
            activeOpacity={0.7}
          >
            <View style={[styles.iconContainer, { backgroundColor: '#D0E08B' }]}>
              <Ionicons name="home" size={28} color="#202411" />
            </View>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>Sou Morador</Text>
              <Text style={styles.optionDescription}>
                Solicite serviços para seu apartamento ou casa
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#9CA3AF" />
          </TouchableOpacity>

          {/* Prestador Option */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => handleChoice('prestador')}
            activeOpacity={0.7}
          >
            <View style={[styles.iconContainer, { backgroundColor: '#D0E08B' }]}>
              <Ionicons name="construct" size={28} color="#202411" />
            </View>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>Sou Prestador</Text>
              <Text style={styles.optionDescription}>
                Serviços residenciais (encanador, eletricista, etc)
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#9CA3AF" />
          </TouchableOpacity>

          {/* Entretenimento Option */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => handleChoice('entretenimento')}
            activeOpacity={0.7}
          >
            <View style={[styles.iconContainer, { backgroundColor: '#D0E08B' }]}>
              <Ionicons name="musical-notes" size={28} color="#202411" />
            </View>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>Entretenimento</Text>
              <Text style={styles.optionDescription}>
                Festas e eventos (churrasqueiro, músico, disk bebida)
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        {/* Login Link */}
        <View style={styles.loginContainer}>
          <Text style={styles.loginText}>Já tem conta? </Text>
          <TouchableOpacity onPress={() => router.push('/login' as any)}>
            <Text style={styles.loginLink}>Faça login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 60,
  },
  header: {
    marginBottom: 32,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  titleContainer: {
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
  },
  optionsContainer: {
    gap: 16,
    marginBottom: 32,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  loginText: {
    fontSize: 14,
    color: '#6B7280',
  },
  loginLink: {
    fontSize: 14,
    color: '#BEEE02',
    fontWeight: '600',
  },
});