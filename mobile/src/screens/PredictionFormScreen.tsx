import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { apiService } from '../services/api.service';
import { predictionsService } from '../services/predictions.service';
import { ScreenShell } from '../components/organisms/ScreenShell';
import PredictionFormFactory, { ScoringRule } from '../components/predictions/PredictionFormFactory';

const PredictionFormScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { eventId, sportSlug, homeTeam, awayTeam, startsAt } = route.params;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [baseRules, setBaseRules] = useState<ScoringRule[]>([]);
  const [buteursEnabled, setButeursEnabled] = useState(false);
  const [initialValues, setInitialValues] = useState<Record<string, any> | undefined>();
  const [isUpdate, setIsUpdate] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [rulesRes, settingsRes, myPredictions] = await Promise.all([
          apiService.get<{ category: string; rules: ScoringRule[] }[]>(
            `/api/scoring/rules?sport=${sportSlug}`,
          ).catch(() => [] as { category: string; rules: ScoringRule[] }[]),
          apiService.get<{ key: string; value: unknown }[]>('/api/scoring/settings').catch(() => []),
          predictionsService.getMyPredictions({ eventId }).catch(() => []),
        ]);

        const allRules: ScoringRule[] = rulesRes.flatMap((g) =>
          g.rules.map((r) => ({ ...r, category: g.category })),
        );
        setBaseRules(allRules);

        const buteursSetting = (settingsRes as { key: string; value: unknown }[]).find(
          (s) => s.key === 'features.buteurs_enabled',
        );
        setButeursEnabled(Boolean(buteursSetting?.value));

        if (myPredictions.length > 0) {
          setInitialValues(myPredictions[0].prediction);
          setIsUpdate(true);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [eventId, sportSlug]);

  const handleSubmit = async (prediction: Record<string, any>) => {
    setSubmitting(true);
    try {
      await predictionsService.createPrediction(eventId, prediction as any);
      Alert.alert(
        isUpdate ? '✓ Prono mis à jour' : '✓ Prono enregistré',
        isUpdate
          ? 'Ton pronostic a été mis à jour.'
          : 'Ton pronostic a été enregistré avec succès.',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (error: any) {
      Alert.alert('Erreur', error?.message ?? 'Impossible de soumettre le pronostic');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenShell
      title={isUpdate ? 'Modifier mon prono' : 'Mon pronostic'}
      onBack={() => navigation.goBack()}
      scrollable={false}
      noPadding
      loading={loading}
    >
      <PredictionFormFactory
        sportSlug={sportSlug}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        startsAt={startsAt}
        baseRules={baseRules}
        buteursEnabled={buteursEnabled}
        onSubmit={handleSubmit}
        initialValues={initialValues}
        submitting={submitting}
      />
    </ScreenShell>
  );
};

export default PredictionFormScreen;
