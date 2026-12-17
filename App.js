import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import * as Location from 'expo-location';

const CONDICOES = {
  0: 'Céu limpo',
  1: 'Quase limpo',
  2: 'Parcialmente nublado',
  3: 'Nublado',
  45: 'Neblina',
  48: 'Neblina',
  51: 'Garoa fraca',
  53: 'Garoa',
  55: 'Garoa forte',
  61: 'Chuva fraca',
  63: 'Chuva',
  65: 'Chuva forte',
  80: 'Pancadas de chuva',
  81: 'Pancadas de chuva',
  82: 'Pancadas fortes',
  95: 'Trovoada',
  96: 'Trovoada com granizo',
  99: 'Trovoada com granizo',
};

const porcentagem = (valor) => (valor == null ? '--' : `${valor}%`);

export default function App() {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    async function carregar() {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setErro('Preciso da sua localização para mostrar a previsão.');
          return;
        }

        const pos = await Location.getCurrentPositionAsync({});
        const { latitude, longitude } = pos.coords;

        const lugar = await Location.reverseGeocodeAsync({ latitude, longitude });
        const cidade = lugar[0]?.city || lugar[0]?.subregion || 'Seu local';

        const url =
          'https://api.open-meteo.com/v1/forecast' +
          `?latitude=${latitude}&longitude=${longitude}` +
          '&current=temperature_2m,weather_code' +
          '&daily=precipitation_probability_max,sunshine_duration,daylight_duration' +
          '&timezone=auto&forecast_days=1';

        const resposta = await fetch(url);
        const json = await resposta.json();

        // A Open-Meteo não fornece "probabilidade de sol": calculamos a parte
        // do período de luz do dia que deve ter sol.
        const horasDeSol = json.daily.sunshine_duration?.[0];
        const horasDeLuz = json.daily.daylight_duration?.[0];
        const sol =
          horasDeSol != null && horasDeLuz > 0
            ? Math.min(100, Math.round((horasDeSol / horasDeLuz) * 100))
            : null;

        setDados({
          cidade,
          temperatura: Math.round(json.current.temperature_2m),
          condicao: CONDICOES[json.current.weather_code] || 'Tempo variável',
          chuva: json.daily.precipitation_probability_max?.[0] ?? null,
          sol,
        });
      } catch (e) {
        setErro('Não consegui buscar a previsão agora.');
      }
    }
    carregar();
  }, []);

  if (erro) {
    return (
      <View style={styles.tela}>
        <Text style={styles.msg}>{erro}</Text>
      </View>
    );
  }

  if (!dados) {
    return (
      <View style={styles.tela}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <View style={styles.tela}>
      <Text style={styles.cidade}>{dados.cidade}</Text>
      <Text style={styles.temp}>{dados.temperatura}°</Text>
      <Text style={styles.condicao}>{dados.condicao}</Text>
      <Text style={styles.chuva}>Chance de chuva hoje: {porcentagem(dados.chuva)}</Text>
      <Text style={styles.sol}>Sol previsto hoje: {porcentagem(dados.sol)} do dia</Text>
      <Text style={styles.fonte}>Fonte: Open-Meteo (open-meteo.com)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: '#1e3a5f',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  cidade: { color: '#fff', fontSize: 28, marginBottom: 8 },
  temp: { color: '#fff', fontSize: 96, fontWeight: '200' },
  condicao: { color: '#dbe7f5', fontSize: 24, marginTop: 4 },
  chuva: { color: '#dbe7f5', fontSize: 18, marginTop: 16 },
  sol: { color: '#dbe7f5', fontSize: 18, marginTop: 8 },
  fonte: { color: '#a9bfda', fontSize: 14, marginTop: 32 },
  msg: { color: '#fff', fontSize: 18, textAlign: 'center' },
});
