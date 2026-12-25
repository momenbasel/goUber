import React, { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { parseDestination, uberUrl } from './destination';

export default function App() {
  const [link, setLink] = useState('');
  const [destination, setDestination] = useState(null);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);

  const updateLink = (value) => {
    setLink(value);
    setDestination(null);
    setError('');
  };

  const preview = () => {
    try {
      setDestination(parseDestination(link));
      setError('');
    } catch (reason) {
      setDestination(null);
      setError(reason.message);
    }
  };

  const openUber = async () => {
    if (!destination || opening) return;
    setOpening(true);
    try {
      await Linking.openURL(uberUrl(destination));
    } catch {
      setError('Unable to open Uber. Try again or copy the coordinates below.');
    } finally {
      setOpening(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.screen}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <Text style={styles.brand}>goUber</Text>
          <Text accessibilityRole="header" style={styles.title}>Where to?</Text>
          <Text style={styles.hint}>Paste a Google Maps link or coordinates. Review your destination before opening Uber.</Text>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Destination</Text>
            {link.length > 0 && (
              <Pressable onPress={() => updateLink('')} accessibilityRole="button" disabled={opening} hitSlop={8}>
                <Text style={styles.clear}>Clear</Text>
              </Pressable>
            )}
          </View>
          <TextInput
            style={styles.input}
            accessibilityLabel="Google Maps link or coordinates"
            placeholder="30.0444, 31.2357"
            placeholderTextColor="#687480"
            onChangeText={updateLink}
            value={link}
            autoCapitalize="none"
            autoCorrect={false}
            editable={!opening}
            onSubmitEditing={preview}
            returnKeyType="done"
          />
          {error ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
          {destination && (
            <View style={styles.preview} accessibilityLiveRegion="polite">
              <Text style={styles.label}>{destination.address || 'Drop-off coordinates'}</Text>
              <Text selectable style={styles.coordinates}>{destination.latitude}, {destination.longitude}</Text>
              {destination.camera && (
                <Text style={styles.warning}>This link only gives the map center. Check the pin in Uber before requesting a ride.</Text>
              )}
            </View>
          )}
          <Pressable
            onPress={destination ? openUber : preview}
            accessibilityRole="button"
            accessibilityState={{ disabled: opening || !link.trim(), busy: opening }}
            disabled={opening || !link.trim()}
            style={({ pressed }) => [styles.action, (pressed || opening || !link.trim()) && styles.dim]}
          >
            <Text style={styles.actionText}>{opening ? 'Opening Uber…' : destination ? 'Open in Uber' : 'Preview destination'}</Text>
          </Pressable>
          <Text style={styles.note}>Preview works offline. Opening Uber does not book a ride.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F6F8F9' },
  content: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 24, paddingVertical: 56 },
  brand: { fontSize: 20, fontWeight: '800', color: '#096754', marginBottom: 36 },
  title: { fontSize: 38, fontWeight: '700', color: '#132029' },
  hint: { fontSize: 16, lineHeight: 24, color: '#4C5962', marginTop: 8, marginBottom: 28 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  label: { fontSize: 15, fontWeight: '600', color: '#132029' },
  clear: { color: '#096754', fontWeight: '600', paddingVertical: 6 },
  input: { fontSize: 17, padding: 16, color: '#132029', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#9CAAB2', borderRadius: 12 },
  error: { marginTop: 10, color: '#9B2B20', lineHeight: 21 },
  preview: { marginTop: 16, backgroundColor: '#E2F2EB', borderRadius: 12, padding: 16 },
  coordinates: { marginTop: 6, color: '#125642', fontSize: 17, fontVariant: ['tabular-nums'] },
  warning: { marginTop: 10, fontSize: 14, lineHeight: 21, color: '#734015' },
  action: { padding: 17, borderRadius: 12, backgroundColor: '#132029', marginTop: 20, alignItems: 'center' },
  actionText: { color: '#FFFFFF', fontWeight: '600', fontSize: 17 },
  dim: { opacity: 0.6 },
  note: { marginTop: 14, color: '#4C5962', textAlign: 'center', lineHeight: 20 },
});
